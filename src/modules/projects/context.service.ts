import { createHash } from "node:crypto";
import type {
  Prisma,
  PrismaClient,
  ProjectContextImportance,
  ProjectContextStatus,
  ProjectContextType
} from "@prisma/client";
import { AppError } from "../../app/errors.js";
import type { AppEnv } from "../../config/env.js";
import type { EmbeddingProvider } from "../../lib/ai/provider.js";
import { enqueueProjectDashboardRefreshByProjectId } from "../../lib/dashboard/refresh.js";
import { jobKeys } from "../../lib/jobs/keys.js";
import { JobNames, type JobDispatcher } from "../../lib/jobs/types.js";
import { chunkText, estimateTokenCount } from "../../lib/retrieval/chunking.js";
import type { TelemetryService } from "../../lib/observability/telemetry.js";
import { AuditService } from "../audit/service.js";
import { ProjectService } from "./service.js";
import type {
  CreateProjectContextEntryInput,
  ListProjectContextEntriesQuery,
  UpdateProjectContextEntryInput
} from "./context.schemas.js";

type ContextRow = Prisma.ProjectContextEntryGetPayload<{
  include: {
    linkedMember: {
      include: {
        user: {
          select: {
            id: true;
            email: true;
            displayName: true;
          };
        };
      };
    };
    chunks: {
      select: {
        id: true;
        createdAt: true;
      };
    };
    attachments: true;
  };
}>;

type TxClient = Prisma.TransactionClient;

const chunkingTypes = new Set<ProjectContextType>(["chat_export", "manual_transcript", "meeting_note"]);

export class ProjectContextService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly env: AppEnv,
    private readonly projectService: ProjectService,
    private readonly auditService: AuditService,
    private readonly jobs: JobDispatcher,
    private readonly embeddingProvider: EmbeddingProvider,
    private readonly telemetry?: TelemetryService
  ) {}

  async listContext(projectId: string, actorUserId: string, query: ListProjectContextEntriesQuery) {
    if (query.includeDeleted) {
      await this.projectService.ensureProjectMemberCanManageTeamContext(projectId, actorUserId);
    } else {
      await this.projectService.ensureProjectMemberCanUseSocrates(projectId, actorUserId);
    }
    const page = Math.max(query.page ?? 1, 1);
    const pageSize = Math.min(query.pageSize ?? 25, 100);
    const where = this.buildListWhere(projectId, query);
    const [totalCount, rows] = await Promise.all([
      this.prisma.projectContextEntry.count({ where }),
      this.prisma.projectContextEntry.findMany({
        where,
        include: this.contextInclude(),
        orderBy: [{ importance: "desc" }, { updatedAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize
      })
    ]);

    return {
      items: rows.map((row) => this.toDto(row)),
      meta: {
        page,
        pageSize,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / pageSize))
      }
    };
  }

  async getContext(projectId: string, contextId: string, actorUserId: string) {
    await this.projectService.ensureProjectMemberCanUseSocrates(projectId, actorUserId);
    const row = await this.prisma.projectContextEntry.findFirst({
      where: { id: contextId, projectId, status: "active" },
      include: this.contextInclude()
    });
    if (!row) {
      throw new AppError(404, "Context entry not found", "project_context_not_found");
    }
    return this.toDto(row);
  }

  async createContext(projectId: string, actorUserId: string, input: CreateProjectContextEntryInput) {
    await this.projectService.ensureProjectMemberCanManageTeamContext(projectId, actorUserId);
    const project = await this.loadProject(projectId);
    const linkedMember = input.linkedMemberId ? await this.ensureActiveProjectMember(projectId, input.linkedMemberId) : null;
    const normalized = this.normalizeInput(input);
    const bodyHash = computeProjectContextBodyHash(normalized);

    const created = await this.withTransaction(async (tx) => {
      const row = await tx.projectContextEntry.create({
        data: {
          orgId: project.orgId,
          projectId,
          type: normalized.type,
          title: normalized.title,
          body: normalized.body,
          sourceDate: normalized.sourceDate ? new Date(normalized.sourceDate) : null,
          participantsJson: normalized.participants,
          tagsJson: normalized.tags,
          linkedMemberId: linkedMember?.id ?? null,
          importance: normalized.importance,
          source: "manual",
          status: "active",
          bodyHash,
          createdByUserId: actorUserId,
          updatedByUserId: actorUserId,
          attachments: normalized.attachments.length
            ? {
                createMany: {
                  data: normalized.attachments.map((attachment) => ({
                    orgId: project.orgId,
                    projectId,
                    filename: attachment.filename ?? null,
                    mimeType: attachment.mimeType ?? null,
                    fileSize: attachment.fileSize ?? null,
                    providerUrl: attachment.providerUrl ?? null,
                    storageStatus: "metadata_only",
                    metadataJson: (attachment.metadata ?? {}) as Prisma.InputJsonValue
                  }))
                }
              }
            : undefined
        },
        include: this.contextInclude()
      }) as ContextRow;

      await this.recordAudit(tx, {
        orgId: project.orgId,
        projectId,
        actorUserId,
        eventType: "project_context_created",
        entityType: "project_context",
        entityId: row.id,
        payload: this.auditSnapshot(row)
      });
      return row;
    });

    await this.enqueueIndexJob(created.id, created.bodyHash);
    await this.enqueueDashboardRefresh(projectId, "project_context_created");
    this.telemetry?.increment("project_context_created_total", { type: created.type });

    return this.toDto(created);
  }

  async updateContext(
    projectId: string,
    contextId: string,
    actorUserId: string,
    input: UpdateProjectContextEntryInput
  ) {
    await this.projectService.ensureProjectMemberCanManageTeamContext(projectId, actorUserId);
    const existing = await this.loadActiveContext(projectId, contextId);
    const linkedMember = Object.prototype.hasOwnProperty.call(input, "linkedMemberId") && input.linkedMemberId
      ? await this.ensureActiveProjectMember(projectId, input.linkedMemberId)
      : null;
    const next = this.mergeForUpdate(existing, input, linkedMember?.id ?? null);
    const bodyHash = computeProjectContextBodyHash(next);
    const needsReindex = bodyHash !== existing.bodyHash;

    const updated = await this.withTransaction(async (tx) => {
      if (input.attachments) {
        await tx.projectContextAttachment.deleteMany({ where: { contextEntryId: existing.id } });
      }
      const row = await tx.projectContextEntry.update({
        where: { id: existing.id },
        data: {
          type: next.type,
          title: next.title,
          body: next.body,
          sourceDate: next.sourceDate ? new Date(next.sourceDate) : null,
          participantsJson: next.participants,
          tagsJson: next.tags,
          linkedMemberId: next.linkedMemberId,
          importance: next.importance,
          bodyHash,
          updatedByUserId: actorUserId,
          attachments: input.attachments?.length
            ? {
                createMany: {
                  data: input.attachments.map((attachment) => ({
                    orgId: existing.orgId,
                    projectId,
                    filename: attachment.filename ?? null,
                    mimeType: attachment.mimeType ?? null,
                    fileSize: attachment.fileSize ?? null,
                    providerUrl: attachment.providerUrl ?? null,
                    storageStatus: "metadata_only",
                    metadataJson: (attachment.metadata ?? {}) as Prisma.InputJsonValue
                  }))
                }
              }
            : undefined
        },
        include: this.contextInclude()
      }) as ContextRow;

      await this.recordAudit(tx, {
        orgId: existing.orgId,
        projectId,
        actorUserId,
        eventType: "project_context_updated",
        entityType: "project_context",
        entityId: row.id,
        payload: {
          contextId: row.id,
          before: this.auditSnapshot(existing),
          after: this.auditSnapshot(row)
        }
      });
      return row;
    });

    if (needsReindex) {
      await this.enqueueIndexJob(updated.id, updated.bodyHash);
    }
    await this.enqueueDashboardRefresh(projectId, "project_context_updated");

    return this.toDto(updated);
  }

  async deleteContext(projectId: string, contextId: string, actorUserId: string) {
    await this.projectService.ensureProjectMemberCanManageTeamContext(projectId, actorUserId);
    const existing = await this.loadActiveContext(projectId, contextId);

    await this.withTransaction(async (tx) => {
      await tx.projectContextEntry.update({
        where: { id: existing.id },
        data: {
          status: "deleted",
          deletedAt: new Date(),
          deletedByUserId: actorUserId,
          updatedByUserId: actorUserId
        }
      });
      await tx.projectContextChunk.deleteMany({ where: { contextEntryId: existing.id } });
      await this.recordAudit(tx, {
        orgId: existing.orgId,
        projectId,
        actorUserId,
        eventType: "project_context_deleted",
        entityType: "project_context",
        entityId: existing.id,
        payload: {
          contextId: existing.id,
          deleted: this.auditSnapshot(existing)
        }
      });
    });
    await this.enqueueDashboardRefresh(projectId, "project_context_deleted");

    return { ok: true, deletedId: existing.id };
  }

  async reindexContext(projectId: string, contextId: string, actorUserId: string) {
    await this.projectService.ensureProjectMemberCanManageTeamContext(projectId, actorUserId);
    const existing = await this.loadActiveContext(projectId, contextId);
    await this.enqueueIndexJob(existing.id, existing.bodyHash);
    await this.withTransaction(async (tx) => {
      await this.recordAudit(tx, {
        orgId: existing.orgId,
        projectId,
        actorUserId,
        eventType: "project_context_reindexed",
        entityType: "project_context",
        entityId: existing.id,
        payload: this.auditSnapshot(existing)
      });
    });
    await this.enqueueDashboardRefresh(projectId, "project_context_reindexed");

    return { ok: true, contextId: existing.id, status: "queued" as const };
  }

  async indexContextEntry(contextId: string) {
    const entry = await this.prisma.projectContextEntry.findUnique({
      where: { id: contextId },
      include: this.contextInclude()
    });
    if (!entry) {
      throw new AppError(404, "Context entry not found", "project_context_not_found");
    }
    if (entry.status !== "active") {
      await this.prisma.projectContextChunk.deleteMany({ where: { contextEntryId: contextId } });
      return { ok: true, contextId, chunkCount: 0, skipped: "deleted" as const };
    }

    const chunks = buildContextChunks(entry);
    const chunksWithEmbeddings = await Promise.all(
      chunks.map(async (chunk) => ({
        ...chunk,
        embedding: await this.embeddingProvider.embedText(chunk.contextualText)
      }))
    );

    await this.withTransaction(async (tx) => {
      await tx.projectContextChunk.deleteMany({ where: { contextEntryId: contextId } });
      for (const chunk of chunksWithEmbeddings) {
        const created = await tx.projectContextChunk.create({
          data: {
            orgId: entry.orgId,
            projectId: entry.projectId,
            contextEntryId: entry.id,
            chunkIndex: chunk.chunkIndex,
            rawText: chunk.rawText,
            contextualText: chunk.contextualText,
            lexicalText: chunk.lexicalText,
            tokenEstimate: chunk.tokenEstimate,
            metadataJson: chunk.metadataJson
          }
        });
        await tx.$executeRawUnsafe(
          "UPDATE project_context_chunks SET embedding = CAST($1 AS vector) WHERE id = CAST($2 AS uuid)",
          `[${chunk.embedding.join(",")}]`,
          created.id
        );
      }
    });

    return { ok: true, contextId, chunkCount: chunks.length };
  }

  async getContextEvidenceForRetrieval(projectId: string, query: string, limit = 8) {
    const tokens = tokenize(query);
    const rows = await this.prisma.projectContextChunk.findMany({
      where: {
        projectId,
        contextEntry: { status: "active" }
      },
      include: {
        contextEntry: {
          include: {
            linkedMember: {
              include: { user: { select: { id: true, email: true, displayName: true } } }
            },
            chunks: { select: { id: true, createdAt: true } },
            attachments: true
          }
        }
      },
      take: 100,
      orderBy: { updatedAt: "desc" }
    });

    return rows
      .map((row) => ({ row, score: scoreContextChunk(row.contextualText, tokens) }))
      .filter((item) => item.score > 0)
      .sort((left, right) => right.score - left.score)
      .slice(0, limit);
  }

  async buildContextSummary(projectId: string) {
    const rows = await this.prisma.projectContextEntry.findMany({
      where: { projectId, status: "active" },
      include: this.contextInclude(),
      orderBy: { updatedAt: "desc" },
      take: 200
    });
    return buildManualContextSummary(projectId, rows);
  }

  private buildListWhere(projectId: string, query: ListProjectContextEntriesQuery): Prisma.ProjectContextEntryWhereInput {
    const tag = query.tag?.trim().toLowerCase();
    return {
      projectId,
      ...(query.includeDeleted ? {} : { status: "active" as ProjectContextStatus }),
      ...(query.type ? { type: query.type } : {}),
      ...(query.importance ? { importance: query.importance } : {}),
      ...(query.linkedMemberId ? { linkedMemberId: query.linkedMemberId } : {}),
      ...(tag ? { tagsJson: { array_contains: [tag] } } : {}),
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q, mode: "insensitive" } },
              { body: { contains: query.q, mode: "insensitive" } },
              { linkedMember: { user: { displayName: { contains: query.q, mode: "insensitive" } } } }
            ]
          }
        : {})
    };
  }

  private async loadProject(projectId: string) {
    const project = await this.prisma.project.findUnique({ where: { id: projectId }, select: { id: true, orgId: true } });
    if (!project) {
      throw new AppError(404, "Project not found", "project_not_found");
    }
    return project;
  }

  private async ensureActiveProjectMember(projectId: string, memberId: string) {
    const member = await this.prisma.projectMember.findFirst({
      where: { id: memberId, projectId, isActive: true },
      include: { user: { select: { id: true, email: true, displayName: true } } }
    });
    if (!member) {
      throw new AppError(422, "linkedMemberId must be an active member of this project", "invalid_context_linked_member");
    }
    return member;
  }

  private async loadActiveContext(projectId: string, contextId: string) {
    const row = await this.prisma.projectContextEntry.findFirst({
      where: { id: contextId, projectId, status: "active" },
      include: this.contextInclude()
    });
    if (!row) {
      throw new AppError(404, "Context entry not found", "project_context_not_found");
    }
    return row;
  }

  private normalizeInput(input: CreateProjectContextEntryInput) {
    return {
      type: input.type,
      title: input.title,
      body: input.body,
      sourceDate: input.sourceDate ?? null,
      participants: input.participants ?? [],
      tags: normalizeTags(input.tags ?? []),
      linkedMemberId: input.linkedMemberId ?? null,
      importance: input.importance ?? "normal",
      attachments: input.attachments ?? []
    };
  }

  private mergeForUpdate(existing: ContextRow, input: UpdateProjectContextEntryInput, validatedLinkedMemberId: string | null) {
    return {
      type: input.type ?? existing.type,
      title: input.title ?? existing.title,
      body: input.body ?? existing.body,
      sourceDate: Object.prototype.hasOwnProperty.call(input, "sourceDate")
        ? input.sourceDate ?? null
        : existing.sourceDate?.toISOString() ?? null,
      participants: input.participants ?? jsonStringArray(existing.participantsJson),
      tags: input.tags ? normalizeTags(input.tags) : jsonStringArray(existing.tagsJson),
      linkedMemberId: Object.prototype.hasOwnProperty.call(input, "linkedMemberId")
        ? input.linkedMemberId ? validatedLinkedMemberId : null
        : existing.linkedMemberId,
      importance: input.importance ?? existing.importance,
      attachments: input.attachments ?? []
    };
  }

  private async enqueueIndexJob(contextId: string, bodyHash: string) {
    const key = jobKeys.indexProjectContextEntry(contextId, bodyHash);
    await this.recordQueuedJob(JobNames.indexProjectContextEntry, key, { contextId });
    await this.jobs.enqueue(JobNames.indexProjectContextEntry, { contextId }, key);
  }

  private async recordQueuedJob(jobType: string, idempotencyKey: string, payload: unknown) {
    if (!("jobRun" in this.prisma) || typeof this.prisma.jobRun?.upsert !== "function") {
      return;
    }
    await this.prisma.jobRun.upsert({
      where: { idempotencyKey },
      update: {
        jobType,
        status: "pending",
        payloadJson: payload as Prisma.InputJsonValue,
        finishedAt: null,
        lastError: null
      },
      create: {
        jobType,
        status: "pending",
        idempotencyKey,
        payloadJson: payload as Prisma.InputJsonValue
      }
    });
  }

  private async enqueueDashboardRefresh(projectId: string, reason: string) {
    await enqueueProjectDashboardRefreshByProjectId(this.prisma, this.jobs, projectId, reason);
  }

  private async withTransaction<T>(callback: (tx: TxClient) => Promise<T>) {
    if (typeof this.prisma.$transaction === "function") {
      return this.prisma.$transaction(callback);
    }
    return callback(this.prisma as unknown as TxClient);
  }

  private async recordAudit(
    tx: TxClient,
    input: {
      orgId: string;
      eventType: string;
      entityType: string;
      entityId?: string | null;
      projectId?: string | null;
      actorUserId?: string | null;
      payload: unknown;
    }
  ) {
    if (typeof this.auditService.recordWithClient === "function") {
      await this.auditService.recordWithClient(tx as unknown as Pick<PrismaClient, "auditEvent">, input);
      return;
    }
    await this.auditService.record(input);
  }

  private contextInclude() {
    return {
      linkedMember: {
        include: {
          user: {
            select: {
              id: true,
              email: true,
              displayName: true
            }
          }
        }
      },
      chunks: {
        select: {
          id: true,
          createdAt: true
        }
      },
      attachments: true
    } satisfies Prisma.ProjectContextEntryInclude;
  }

  private auditSnapshot(row: ContextRow) {
    return {
      contextId: row.id,
      type: row.type,
      title: row.title,
      linkedMemberId: row.linkedMemberId,
      importance: row.importance,
      participants: jsonStringArray(row.participantsJson),
      tags: jsonStringArray(row.tagsJson),
      status: row.status,
      bodyHash: row.bodyHash,
      bodyLength: row.body.length,
      sourceDate: row.sourceDate?.toISOString() ?? null,
      updatedAt: row.updatedAt.toISOString()
    };
  }

  private toDto(row: ContextRow) {
    const latestChunk = row.chunks
      .slice()
      .sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime())[0];
    return {
      id: row.id,
      projectId: row.projectId,
      type: row.type,
      title: row.title,
      body: row.body,
      sourceDate: row.sourceDate?.toISOString() ?? null,
      participants: jsonStringArray(row.participantsJson),
      tags: jsonStringArray(row.tagsJson),
      linkedMemberId: row.linkedMemberId,
      linkedMember: row.linkedMember
        ? {
            memberId: row.linkedMember.id,
            userId: row.linkedMember.userId,
            displayName: row.linkedMember.user.displayName,
            email: row.linkedMember.user.email,
            roleInProject: row.linkedMember.roleInProject
          }
        : null,
      importance: row.importance,
      source: row.source,
      status: row.status,
      createdByUserId: row.createdByUserId,
      updatedByUserId: row.updatedByUserId,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      deletedAt: row.deletedAt?.toISOString() ?? null,
      attachments: (Array.isArray(row.attachments) ? row.attachments : []).map((attachment) => ({
        id: attachment.id,
        filename: attachment.filename,
        mimeType: attachment.mimeType,
        fileSize: attachment.fileSize?.toString() ?? null,
        providerUrl: attachment.providerUrl,
        storageStatus: attachment.storageStatus,
        metadata: attachment.metadataJson
      })),
      chunksSummary: {
        count: row.chunks.length,
        lastIndexedAt: latestChunk?.createdAt.toISOString() ?? null
      }
    };
  }
}

export type ProjectContextDto = ReturnType<ProjectContextService["toDto"]>;

export function computeProjectContextBodyHash(input: {
  type: ProjectContextType;
  title: string;
  body: string;
  sourceDate: string | null;
  participants: string[];
  tags: string[];
  linkedMemberId: string | null;
  importance: ProjectContextImportance;
}) {
  return createHash("sha256")
    .update(
      JSON.stringify({
        type: input.type,
        title: input.title,
        body: input.body,
        sourceDate: input.sourceDate,
        participants: input.participants,
        tags: input.tags,
        linkedMemberId: input.linkedMemberId,
        importance: input.importance
      })
    )
    .digest("hex");
}

export function buildManualContextSummary(projectId: string, rows: ContextRow[]) {
  const active = rows.filter((row) => row.status === "active");
  const latestContextAt =
    active
      .map((row) => row.updatedAt)
      .sort((left, right) => right.getTime() - left.getTime())[0]
      ?.toISOString() ?? null;
  return {
    totalCount: active.length,
    highImportanceCount: active.filter((row) => row.importance === "high").length,
    decisionNoteCount: active.filter((row) => row.type === "decision_note").length,
    manualTranscriptCount: active.filter((row) => row.type === "manual_transcript").length,
    latestContextAt,
    teamNoteCount: active.filter((row) => row.type === "team_note").length,
    taskNoteCount: active.filter((row) => row.type === "task_note").length,
    quickLinks: {
      contextPath: `/projects/${projectId}/context`
    }
  };
}

export function buildContextChunks(entry: ContextRow) {
  const participants = jsonStringArray(entry.participantsJson);
  const tags = jsonStringArray(entry.tagsJson);
  const linkedMember = entry.linkedMember?.user.displayName ?? null;
  const prefixParts = [
    `Manual context: ${entry.type} / ${entry.title}`,
    participants.length ? `participants ${participants.join(", ")}` : null,
    tags.length ? `tags ${tags.join(", ")}` : null,
    entry.sourceDate ? entry.sourceDate.toISOString().slice(0, 10) : null,
    linkedMember ? `linked member ${linkedMember}` : null
  ].filter(Boolean);
  const prefix = `${prefixParts.join(" / ")} — `;
  const chunkSize = chunkingTypes.has(entry.type) ? 500 : 900;
  const chunks = chunkText({
    content: entry.body,
    documentTitle: entry.title,
    kind: entry.type,
    headingPath: [entry.type, entry.title],
    pageNumber: null,
    chunkSize,
    overlapSize: 80
  });
  const baseChunks = chunks.length
    ? chunks
    : [{ chunkIndex: 0, content: entry.body, contextualContent: entry.body, tokenCount: estimateTokenCount(entry.body) }];

  return baseChunks.map((chunk) => {
    const contextualText = `${prefix}${chunk.content}`;
    return {
      chunkIndex: chunk.chunkIndex,
      rawText: chunk.content,
      contextualText,
      lexicalText: `${entry.title}\n${entry.type}\n${participants.join(" ")}\n${tags.join(" ")}\n${linkedMember ?? ""}\n${entry.body}`,
      tokenEstimate: chunk.tokenCount,
      metadataJson: {
        contextType: entry.type,
        importance: entry.importance,
        participants,
        tags,
        sourceDate: entry.sourceDate?.toISOString() ?? null,
        linkedMemberId: entry.linkedMemberId
      }
    };
  });
}

function jsonStringArray(value: Prisma.JsonValue) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function normalizeTags(tags: string[]) {
  return Array.from(new Set(tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean)));
}

function tokenize(query: string) {
  return Array.from(new Set(query.toLowerCase().match(/[a-z0-9]+/g) ?? []));
}

function scoreContextChunk(text: string, tokens: string[]) {
  if (tokens.length === 0) return 0.1;
  const haystack = text.toLowerCase();
  return tokens.filter((token) => haystack.includes(token)).length;
}
