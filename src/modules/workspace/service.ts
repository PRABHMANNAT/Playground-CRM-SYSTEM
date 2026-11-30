import type { Prisma, PrismaClient, ProjectRelationship, ProjectResponsibility } from "@prisma/client";
import { AppError } from "../../app/errors.js";
import type { ProjectService } from "../projects/service.js";
import type { AuditService } from "../audit/service.js";
import { batchSchema, relationshipValues, taskValues } from "./schemas.js";
import { taskPlanError, type RecordKind, type RecordLink, type RecordOperation, type RecordPatch, type WorkspaceRecord, type WorkspaceBatchResult, type WorkspaceSnapshot } from "../../../shared/workspace.js";
import { withTaskAssignment } from "../../../shared/task-assignment.js";
import { readPipelineSettings } from "./pipeline.js";
import type { DesktopAlertsService } from "../desktop-alerts/service.js";

async function validateCategory(db: Prisma.TransactionClient, projectId: string, category: unknown) {
  if (typeof category !== "string" || !category.startsWith("custom-")) return;
  if (!(await readPipelineSettings(db, projectId)).categories.some((entry) => entry.key === category)) {
    throw new AppError(422, "Select a category from this Pipeline.", "invalid_pipeline_category");
  }
}
const statusToDb = { "To do": "open", "In progress": "in_progress", Blocked: "blocked", Done: "done" } as const;
const statusFromDb = { open: "To do", in_progress: "In progress", blocked: "Blocked", done: "Done" };
const day = (d: Date | null) => d?.toISOString().slice(0, 10) ?? "";
export function relationshipDto(r: ProjectRelationship): WorkspaceRecord {
  return { id: r.id, version: r.version, name: r.name, company: r.company, contact: r.contact, owner: r.ownerKey as WorkspaceRecord["owner"], category: r.category, status: r.status, notes: r.notes, lastContacted: day(r.lastContacted), nextAction: r.nextAction, followUpDate: day(r.followUpDate), links: r.linksJson as RecordLink[], createdAt: r.createdAt.toISOString(), updatedAt: r.updatedAt.toISOString() };
}
export function taskDto(r: ProjectResponsibility): WorkspaceRecord {
  const saved = r.assignmentJson as unknown as WorkspaceRecord["assignment"];
  return { id: r.id, version: r.version, name: r.title, owner: r.ownerKey as WorkspaceRecord["owner"], status: statusFromDb[r.status], category: r.category, notes: r.description ?? "", priority: r.priority, deadline: day(r.deadline), plannedDate: day(r.plannedDate), planLocked: r.planLocked ?? false, workType: r.workType, links: r.linksJson as RecordLink[], createdAt: r.createdAt.toISOString(), updatedAt: r.updatedAt.toISOString(), ...(Array.isArray(saved?.history) ? { assignment: saved } : {}) };
}
export class WorkspaceService {
  constructor(private readonly prisma: PrismaClient, private readonly projects: ProjectService, private readonly audit: AuditService, private readonly alerts?: Pick<DesktopAlertsService, "recordTask">) {}
  async list(projectId: string, actor: string): Promise<WorkspaceSnapshot> {
    await this.projects.ensureProjectMemberCanUseSocrates(projectId, actor);
    const [relationships, tasks, costs] = await Promise.all([
      this.prisma.projectRelationship.findMany({ where: { projectId, deletedAt: null }, orderBy: { createdAt: "asc" }, take: 10001 }),
      this.prisma.projectResponsibility.findMany({ where: { projectId, deletedAt: null }, orderBy: { createdAt: "asc" }, take: 10001 }),
      this.prisma.projectCostEntry.groupBy({ by: ["currency"], where: { projectId }, _sum: { amount: true } }),
    ]);
    return { expenses: costs.map((c) => ({ currency: c.currency, amount: String(c._sum.amount ?? 0) })), revenue: null, relationships: relationships.slice(0, 10000).map(relationshipDto), tasks: tasks.slice(0, 10000).map(taskDto), truncated: relationships.length > 10000 || tasks.length > 10000 };
  }
  async history(projectId: string, actor: string, kind: RecordKind, id: string) {
    await this.projects.ensureProjectMemberCanViewProjectAudit(projectId, actor);
    const row = await this.find(this.prisma, projectId, kind, id);
    if (!row) throw new AppError(404, "Record not found", "record_not_found");
    return this.prisma.auditEvent.findMany({ where: { projectId, entityId: id, entityType: kind === "task" ? "project_responsibility" : "project_relationship" }, orderBy: { createdAt: "desc" }, take: 100, select: { id: true, eventType: true, createdAt: true, payloadJson: true } });
  }
  async addInteraction(projectId: string, actor: string, kind: RecordKind, id: string, note: string) {
    await this.projects.ensureProjectMemberCanManageTeamContext(projectId, actor);
    const row = await this.find(this.prisma, projectId, kind, id);
    if (!row || row.deletedAt) throw new AppError(404, "Record not found", "record_not_found");
    await this.audit.record({ orgId: row.orgId, projectId, actorUserId: actor, entityType: kind === "task" ? "project_responsibility" : "project_relationship", entityId: id, eventType: "interaction_recorded", payload: { note } });
    return { ok: true };
  }
  async prepareProposal(projectId: string, actor: string, operations: RecordOperation[]) {
    await this.projects.ensureProjectMemberCanManageTeamContext(projectId, actor);
    const parsed = batchSchema.parse({ operations });
    const before: Array<{ kind: RecordKind; id: string; name: string; values: RecordPatch }> = [];
    for (const op of parsed.operations) {
      if (op.kind === "relationship") await validateCategory(this.prisma, projectId, op.values?.category);
      if (op.id) {
        const row = await this.find(this.prisma, projectId, op.kind, op.id);
        if (!row || row.deletedAt) throw new AppError(404, "Record not found in this workspace", "record_not_found");
        if (row.version !== op.version) throw new AppError(409, "Record changed. Request a fresh proposal.", "record_conflict");
        const dto = op.kind === "task" ? taskDto(row as ProjectResponsibility) : relationshipDto(row as ProjectRelationship);
        before.push({ kind: op.kind, id: row.id, name: dto.name, values: Object.fromEntries(Object.keys(op.values ?? {}).map((key) => [key, dto[key as keyof WorkspaceRecord]])) as RecordPatch });
      }
      await this.validateLinks(this.prisma, projectId, op.values?.links as RecordLink[] | undefined);
    }
    return before;
  }
  async batch(projectId: string, actor: string, operations: RecordOperation[], source: "manual" | "socrates" = "manual", transaction?: Prisma.TransactionClient): Promise<WorkspaceBatchResult> {
    await this.projects.ensureProjectMemberCanManageTeamContext(projectId, actor);
    const parsed = batchSchema.parse({ operations });
    const project = await this.prisma.project.findUniqueOrThrow({ where: { id: projectId }, select: { orgId: true } });
    const assigningActor = parsed.operations.some((op) => op.kind === "task") ? await this.prisma.user.findUniqueOrThrow({ where: { id: actor }, select: { id: true, displayName: true } }) : null;
    const apply = async (tx: Prisma.TransactionClient) => {
      const result: WorkspaceBatchResult = { records: [], undo: [] };
      for (const op of parsed.operations) {
        const values: RecordPatch = (op.kind === "task" ? taskValues : relationshipValues).parse(op.values ?? {});
        if (op.kind === "relationship") await validateCategory(tx, projectId, values.category);
        await this.validateLinks(tx, projectId, values.links);
        const existing = op.id ? await this.find(tx, projectId, op.kind, op.id) : null;
        if (op.op !== "create" && (!existing || (op.op === "restore" ? !existing.deletedAt : !!existing.deletedAt))) throw new AppError(404, "Record not found in this workspace", "record_not_found");
        if (existing && existing.version !== op.version) throw new AppError(409, "This record changed since you opened it. Refresh and try again.", "record_conflict");
        const before = existing ? (op.kind === "task" ? taskDto(existing as ProjectResponsibility) : relationshipDto(existing as ProjectRelationship)) : null;
        if (op.kind === "task" && (values.plannedDate !== undefined || values.planLocked !== undefined)) {
          const error = taskPlanError(values, before);
          if (error) throw new AppError(error.status, error.message, error.code);
        }
        const mapped = this.mapValues(op.kind, values);
        let row: ProjectRelationship | ProjectResponsibility;
        if (op.op === "create") {
          const common = { projectId, orgId: project.orgId, createdByUserId: actor, updatedByUserId: actor };
          row = op.kind === "task"
            ? await tx.projectResponsibility.create({ data: { ...common, title: values.name!, area: "other", assigneeName: "Unassigned", source, ...mapped } as Prisma.ProjectResponsibilityUncheckedCreateInput })
            : await tx.projectRelationship.create({ data: { ...common, name: values.name!, ...mapped } as Prisma.ProjectRelationshipUncheckedCreateInput });
        } else {
          const where = { id: op.id, projectId, version: op.version };
          const data = { ...mapped, updatedByUserId: actor, version: { increment: 1 }, ...(op.op === "delete" ? { deletedAt: new Date() } : op.op === "restore" ? { deletedAt: null } : {}) };
          const updated = op.kind === "task" ? await tx.projectResponsibility.updateMany({ where, data }) : await tx.projectRelationship.updateMany({ where, data });
          if (updated.count !== 1) throw new AppError(409, "Another edit was saved first. Refresh and retry.", "record_conflict");
          row = (await this.find(tx, projectId, op.kind, op.id!))!;
        }
        if (op.kind === "task" && assigningActor && ["create", "update"].includes(op.op) && (!before || before.owner !== row.ownerKey)) {
          const attributed = withTaskAssignment(taskDto(row as ProjectResponsibility), before ?? undefined, { id: actor, name: assigningActor.displayName });
          row = await tx.projectResponsibility.update({ where: { id: row.id }, data: { assignmentJson: attributed.assignment as unknown as Prisma.InputJsonValue } });
        }
        const after = op.kind === "task" ? taskDto(row as ProjectResponsibility) : relationshipDto(row as ProjectRelationship);
        if (op.kind === "task" && (op.op === "create" || op.op === "update") && after.owner && after.owner !== before?.owner) {
          await this.alerts?.recordTask(tx, projectId, actor, row.id, after.owner);
        }
        await this.audit.recordWithClient(tx as Pick<PrismaClient, "auditEvent">, { orgId: project.orgId, projectId, actorUserId: actor, entityType: op.kind === "task" ? "project_responsibility" : "project_relationship", entityId: row.id, eventType: `workspace_${op.op}`, payload: { source, before, after } });
        const undo: RecordOperation = { kind: op.kind, id: row.id, version: row.version, op: op.op === "create" ? "delete" : op.op === "delete" ? "restore" : op.op === "restore" ? "delete" : "update" };
        if (op.op === "update" && before) undo.values = Object.fromEntries(Object.keys(values).map((key) => [key, before[key as keyof WorkspaceRecord]])) as RecordPatch;
        result.records.push({ kind: op.kind, record: after, deleted: !!row.deletedAt }); result.undo.unshift(undo);
      }
      return result;
    };
    return transaction ? apply(transaction) : this.prisma.$transaction(apply, { timeout: 20000 });
  }
  private find(tx: Prisma.TransactionClient, projectId: string, kind: RecordKind, id: string) {
    return kind === "task" ? tx.projectResponsibility.findFirst({ where: { id, projectId } }) : tx.projectRelationship.findFirst({ where: { id, projectId } });
  }
  private mapValues(kind: RecordKind, input: RecordPatch): Record<string, unknown> {
    const data: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(input)) {
      const target = key === "owner" ? "ownerKey" : key === "links" ? "linksJson" : kind === "task" && key === "name" ? "title" : kind === "task" && key === "notes" ? "description" : key;
      data[target] = ["deadline", "plannedDate", "lastContacted", "followUpDate"].includes(key) ? (value ? new Date(`${value}T00:00:00Z`) : null) : kind === "task" && key === "status" ? statusToDb[value as keyof typeof statusToDb] : value;
    }
    if (kind === "task" && input.owner !== undefined) { data.assigneeName = input.owner ? input.owner[0].toUpperCase() + input.owner.slice(1) : "Unassigned"; data.memberId = null; }
    if (kind === "task" && input.category) data.area = input.category === "Engineering" ? "backend" : input.category === "Product" ? "product" : "other";
    return data;
  }
  private async validateLinks(tx: Prisma.TransactionClient, projectId: string, links?: RecordLink[]) {
    for (const link of links ?? []) {
      const where = { id: link.id, projectId };
      const found = link.type === "relationship" ? await tx.projectRelationship.findFirst({ where: { ...where, deletedAt: null }, select: { id: true } })
        : link.type === "task" ? await tx.projectResponsibility.findFirst({ where: { ...where, deletedAt: null }, select: { id: true } })
        : link.type === "document" ? await tx.document.findFirst({ where, select: { id: true } })
        : link.type === "meeting" ? await tx.projectEvent.findFirst({ where, select: { id: true } })
        : link.type === "decision" ? await tx.specChangeProposal.findFirst({ where, select: { id: true } })
        : await tx.projectContextEntry.findFirst({ where, select: { id: true } });
      if (!found) throw new AppError(422, "Linked record is not available in this workspace", "invalid_workspace_link");
    }
  }
}
