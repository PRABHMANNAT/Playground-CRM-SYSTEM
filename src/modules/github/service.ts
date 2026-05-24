import { createHash, randomBytes } from "node:crypto";
import type { IncomingHttpHeaders } from "node:http";
import type { Prisma, PrismaClient } from "@prisma/client";
import type { AppEnv } from "../../config/env.js";
import { AppError } from "../../app/errors.js";
import type { AuditService } from "../audit/service.js";
import type { ProjectService } from "../projects/service.js";
import {
  normalizeInstallation,
  normalizeRepository,
  normalizeWebhookEvidence,
  sanitizePayload,
  type NormalizedGitHubEvidence
} from "./normalizers.js";
import { verifyGitHubWebhookSignature } from "./signature.js";

const SUPPORTED_WEBHOOK_EVENTS = [
  "installation",
  "installation_repositories",
  "pull_request",
  "pull_request_review",
  "pull_request_review_comment",
  "push",
  "check_suite",
  "check_run",
  "deployment",
  "deployment_status",
  "issue_comment"
];

type Actor = {
  userId: string;
  orgId: string;
};

type LinkRepositoryInput = {
  installationId?: string;
  githubInstallationId?: string;
  githubRepositoryId: string;
  owner: string;
  name: string;
  fullName?: string;
  defaultBranch?: string;
  private: boolean;
  fork: boolean;
  htmlUrl?: string;
};

type BackfillInput = {
  repoLinkId?: string;
  dryRun: boolean;
  mode: "repository_metadata" | "incremental" | "full";
};

export class GitHubIntegrationService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly env: AppEnv,
    private readonly projectService: ProjectService,
    private readonly auditService: AuditService
  ) {}

  getReadiness(actor?: Actor) {
    const missingConfiguration = this.getMissingConfiguration();
    const readiness = {
      enabled: this.env.GITHUB_INTEGRATION_ENABLED,
      configured: missingConfiguration.length === 0,
      missingConfiguration,
      webhooksEnabled: this.env.GITHUB_WEBHOOKS_ENABLED,
      backfillEnabled: this.env.GITHUB_BACKFILL_ENABLED,
      userLinkingEnabled: this.env.GITHUB_USER_LINKING_ENABLED,
      readOnlyMode: this.env.GITHUB_READ_ONLY_MODE,
      writeActionsEnabled: false,
      contentScanEnabled: false,
      supportedWebhookEvents: SUPPORTED_WEBHOOK_EVENTS,
      limits: {
        pageSize: this.env.GITHUB_SYNC_PAGE_SIZE,
        maxReposPerInstallation: this.env.GITHUB_SYNC_MAX_REPOS_PER_INSTALLATION,
        maxPrBackfill: this.env.GITHUB_SYNC_MAX_PR_BACKFILL,
        maxCommitBackfill: this.env.GITHUB_SYNC_MAX_COMMIT_BACKFILL,
        webhookMaxPayloadBytes: this.env.GITHUB_WEBHOOK_MAX_PAYLOAD_BYTES
      },
      truthModel: {
        githubDataIsEngineeringEvidence: true,
        productBrainMutationAllowed: false,
        liveDocMutationAllowed: false,
        proposalAcceptRejectAllowed: false,
        githubWritesAllowed: false,
        autoMergeAllowed: false
      }
    };

    if (actor) {
      void this.auditService.record({
        orgId: actor.orgId,
        actorUserId: actor.userId,
        eventType: "github.readiness.checked",
        entityType: "github_integration",
        payload: {
          enabled: readiness.enabled,
          configured: readiness.configured,
          writeActionsEnabled: false,
          contentScanEnabled: false
        }
      });
    }

    return readiness;
  }

  getInstallUrl(actor: Actor) {
    this.assertIntegrationEnabled();
    void this.auditService.record({
      orgId: actor.orgId,
      actorUserId: actor.userId,
      eventType: "github.installation.install_url_requested",
      entityType: "github_installation",
      payload: { configured: Boolean(this.env.GITHUB_APP_SETUP_URL), readOnlyMode: true }
    });
    return {
      enabled: true,
      installUrl: this.env.GITHUB_APP_SETUP_URL ?? null,
      callbackUrl: this.env.GITHUB_APP_CALLBACK_URL ?? null,
      readOnlyMode: true,
      writeActionsEnabled: false,
      message: this.env.GITHUB_APP_SETUP_URL
        ? "Install the Orchestra GitHub App on selected repositories."
        : "GITHUB_APP_SETUP_URL is not configured."
    };
  }

  async handleInstallationCallback(actor: Actor, input: { installationId: string; setupAction?: string; state?: string }) {
    this.assertIntegrationEnabled();
    await this.auditService.record({
      orgId: actor.orgId,
      actorUserId: actor.userId,
      eventType: "github.installation.callback_received",
      entityType: "github_installation",
      payload: { githubInstallationId: input.installationId, setupAction: input.setupAction ?? null }
    });

    const installation = await this.prisma.gitHubInstallation.upsert({
      where: {
        orgId_githubInstallationId: {
          orgId: actor.orgId,
          githubInstallationId: input.installationId
        }
      },
      create: {
        orgId: actor.orgId,
        githubInstallationId: input.installationId,
        status: "active",
        installedAt: new Date(),
        eventsJson: SUPPORTED_WEBHOOK_EVENTS
      },
      update: {
        status: input.setupAction === "request" ? "pending" : "active",
        archivedAt: null,
        installedAt: new Date()
      }
    });

    await this.auditService.record({
      orgId: actor.orgId,
      actorUserId: actor.userId,
      eventType: "github.installation.updated",
      entityType: "github_installation",
      entityId: installation.id,
      payload: { githubInstallationId: installation.githubInstallationId, status: installation.status }
    });

    return this.toInstallationDto(installation);
  }

  async listInstallations(actor: Actor) {
    this.assertIntegrationEnabled();
    const rows = await this.prisma.gitHubInstallation.findMany({
      where: { orgId: actor.orgId, archivedAt: null },
      orderBy: { updatedAt: "desc" }
    });
    return rows.map((row) => this.toInstallationDto(row));
  }

  async listInstallationRepositories(actor: Actor, installationId: string) {
    this.assertIntegrationEnabled();
    const installation = await this.getInstallationById(actor.orgId, installationId);
    const rows = await this.prisma.gitHubRepository.findMany({
      where: { orgId: actor.orgId, installationId: installation.id, archivedAt: null },
      orderBy: [{ owner: "asc" }, { name: "asc" }]
    });
    return rows.map((row) => this.toRepositoryDto(row));
  }

  async linkRepository(projectId: string, actor: Actor, input: LinkRepositoryInput) {
    this.assertIntegrationEnabled();
    await this.projectService.ensureProjectManager(projectId, actor.userId);
    this.assertOwnerAllowed(input.owner);

    const project = await this.prisma.project.findFirstOrThrow({
      where: { id: projectId, orgId: actor.orgId },
      select: { id: true, orgId: true }
    });
    const installation = input.installationId
      ? await this.getInstallationById(actor.orgId, input.installationId)
      : await this.getInstallationByGitHubId(actor.orgId, input.githubInstallationId!);

    const repository = await this.prisma.gitHubRepository.upsert({
      where: {
        installationId_githubRepositoryId: {
          installationId: installation.id,
          githubRepositoryId: input.githubRepositoryId
        }
      },
      create: {
        orgId: actor.orgId,
        installationId: installation.id,
        githubRepositoryId: input.githubRepositoryId,
        owner: input.owner,
        name: input.name,
        fullName: input.fullName ?? `${input.owner}/${input.name}`,
        defaultBranch: input.defaultBranch ?? null,
        private: input.private,
        fork: input.fork,
        htmlUrl: input.htmlUrl ?? null,
        status: "active"
      },
      update: {
        owner: input.owner,
        name: input.name,
        fullName: input.fullName ?? `${input.owner}/${input.name}`,
        defaultBranch: input.defaultBranch ?? null,
        private: input.private,
        fork: input.fork,
        htmlUrl: input.htmlUrl ?? null,
        status: "active",
        archivedAt: null
      }
    });

    const link = await this.prisma.gitHubRepositoryProjectLink.upsert({
      where: {
        projectId_repositoryId: {
          projectId: project.id,
          repositoryId: repository.id
        }
      },
      create: {
        orgId: actor.orgId,
        projectId: project.id,
        installationId: installation.id,
        repositoryId: repository.id,
        linkedByUserId: actor.userId,
        status: "active"
      },
      update: {
        status: "active",
        archivedAt: null,
        linkedByUserId: actor.userId
      },
      include: { repository: true, installation: true }
    });

    await this.writeEvidenceForRepository(link.id, project.id, actor.orgId, installation.id, repository.id, repository);
    await this.auditService.record({
      orgId: actor.orgId,
      projectId,
      actorUserId: actor.userId,
      eventType: "github.repository.linked_to_project",
      entityType: "github_repository_project_link",
      entityId: link.id,
      payload: {
        installationId: installation.id,
        repositoryId: repository.id,
        repository: repository.fullName,
        readOnlyMode: true,
        writeActionsEnabled: false
      }
    });

    return this.toRepositoryLinkDto(link);
  }

  async getProjectIntegration(projectId: string, actor: Actor) {
    await this.projectService.ensureProjectAccess(projectId, actor.userId);
    const [links, syncRuns] = await Promise.all([
      this.prisma.gitHubRepositoryProjectLink.findMany({
        where: { orgId: actor.orgId, projectId, archivedAt: null },
        include: { repository: true, installation: true },
        orderBy: { updatedAt: "desc" }
      }),
      this.prisma.gitHubSyncRun.findMany({
        where: { orgId: actor.orgId, projectId },
        orderBy: { createdAt: "desc" },
        take: 5
      })
    ]);

    return {
      readiness: this.getReadiness(),
      projectId,
      readOnlyMode: true,
      writeActionsEnabled: false,
      linkedRepositories: links.map((link) => this.toRepositoryLinkDto(link)),
      latestSyncRuns: syncRuns.map((run) => this.toSyncRunDto(run)),
      truthModel: {
        githubDataIsEngineeringEvidence: true,
        productBrainMutationAllowed: false,
        liveDocMutationAllowed: false,
        proposalAcceptRejectAllowed: false
      }
    };
  }

  async archiveRepositoryLink(projectId: string, repoLinkId: string, actor: Actor) {
    await this.projectService.ensureProjectManager(projectId, actor.userId);
    const link = await this.prisma.gitHubRepositoryProjectLink.findFirst({
      where: { id: repoLinkId, projectId, orgId: actor.orgId, archivedAt: null },
      include: { repository: true }
    });
    if (!link) {
      throw new AppError(404, "GitHub repository link not found", "github_repository_link_not_found");
    }

    const archived = await this.prisma.gitHubRepositoryProjectLink.update({
      where: { id: link.id },
      data: { status: "archived", archivedAt: new Date() },
      include: { repository: true, installation: true }
    });
    await this.auditService.record({
      orgId: actor.orgId,
      projectId,
      actorUserId: actor.userId,
      eventType: "github.repository.unlinked_from_project",
      entityType: "github_repository_project_link",
      entityId: archived.id,
      payload: { repository: link.repository.fullName }
    });
    return this.toRepositoryLinkDto(archived);
  }

  async triggerBackfill(projectId: string, actor: Actor, input: BackfillInput) {
    this.assertIntegrationEnabled();
    await this.projectService.ensureProjectManager(projectId, actor.userId);
    const link = input.repoLinkId
      ? await this.prisma.gitHubRepositoryProjectLink.findFirst({
          where: { id: input.repoLinkId, projectId, orgId: actor.orgId, archivedAt: null },
          include: { repository: true, installation: true }
        })
      : await this.prisma.gitHubRepositoryProjectLink.findFirst({
          where: { projectId, orgId: actor.orgId, archivedAt: null },
          include: { repository: true, installation: true },
          orderBy: { updatedAt: "desc" }
        });

    if (!link) {
      throw new AppError(404, "No linked GitHub repository found", "github_repository_link_not_found");
    }

    const syncRun = await this.prisma.gitHubSyncRun.create({
      data: {
        orgId: actor.orgId,
        projectId,
        installationId: link.installationId,
        repositoryLinkId: link.id,
        mode: input.mode,
        status: this.env.GITHUB_BACKFILL_ENABLED && !input.dryRun ? "completed_with_warnings" : "completed_with_warnings",
        startedByUserId: actor.userId,
        finishedAt: new Date(),
        countsJson: { repositories: 1, evidenceItems: 1 },
        warningsJson: [
          input.dryRun
            ? "Dry-run backfill recorded readiness only; no GitHub API was called."
            : "Backfill foundation is read-only and stores repository metadata only until live GitHub API credentials are enabled."
        ]
      }
    });

    await this.writeEvidenceForRepository(link.id, projectId, actor.orgId, link.installationId, link.repositoryId, link.repository);
    await this.auditService.record({
      orgId: actor.orgId,
      projectId,
      actorUserId: actor.userId,
      eventType: "github.backfill.started",
      entityType: "github_sync_run",
      entityId: syncRun.id,
      payload: { repoLinkId: link.id, dryRun: input.dryRun, mode: input.mode, readOnlyMode: true }
    });
    await this.auditService.record({
      orgId: actor.orgId,
      projectId,
      actorUserId: actor.userId,
      eventType: "github.backfill.completed",
      entityType: "github_sync_run",
      entityId: syncRun.id,
      payload: { repoLinkId: link.id, status: syncRun.status, writeActionsEnabled: false }
    });
    return this.toSyncRunDto(syncRun);
  }

  async listSyncRuns(projectId: string, actor: Actor, limit: number) {
    await this.projectService.ensureProjectAccess(projectId, actor.userId);
    const runs = await this.prisma.gitHubSyncRun.findMany({
      where: { orgId: actor.orgId, projectId },
      orderBy: { createdAt: "desc" },
      take: limit
    });
    return runs.map((run) => this.toSyncRunDto(run));
  }

  async getUserLinkStatus(actor: Actor) {
    const link = await this.prisma.gitHubUserLink.findFirst({
      where: { orgId: actor.orgId, userId: actor.userId, status: "active" },
      orderBy: { linkedAt: "desc" }
    });
    return link ? this.toUserLinkDto(link) : { linked: false, userId: actor.userId };
  }

  getUserLinkStart(actor: Actor) {
    if (!this.env.GITHUB_USER_LINKING_ENABLED) {
      throw new AppError(403, "GitHub user linking is disabled", "github_user_linking_disabled");
    }
    const state = randomBytes(16).toString("hex");
    const url = this.env.GITHUB_APP_CLIENT_ID
      ? new URL("https://github.com/login/oauth/authorize")
      : null;
    if (url) {
      url.searchParams.set("client_id", this.env.GITHUB_APP_CLIENT_ID!);
      url.searchParams.set("state", state);
      url.searchParams.set("scope", "read:user user:email");
      if (this.env.GITHUB_APP_CALLBACK_URL) {
        url.searchParams.set("redirect_uri", this.env.GITHUB_APP_CALLBACK_URL);
      }
    }
    void this.auditService.record({
      orgId: actor.orgId,
      actorUserId: actor.userId,
      eventType: "github.user_link.started",
      entityType: "github_user_link",
      payload: { configured: Boolean(url), tokenStored: false }
    });
    return { authorizationUrl: url?.toString() ?? null, state, tokenStored: false };
  }

  async handleUserLinkCallback(
    actor: Actor,
    input: { code?: string; githubUserId?: string; githubLogin?: string; githubAvatarUrl?: string; githubEmail?: string }
  ) {
    if (!this.env.GITHUB_USER_LINKING_ENABLED) {
      throw new AppError(403, "GitHub user linking is disabled", "github_user_linking_disabled");
    }
    const identity =
      input.githubUserId && input.githubLogin
        ? {
            githubUserId: input.githubUserId,
            githubLogin: input.githubLogin,
            githubAvatarUrl: input.githubAvatarUrl ?? null,
            githubEmailHash: input.githubEmail ? hashEmail(input.githubEmail) : null
          }
        : input.code
          ? await this.exchangeUserCodeForIdentity(input.code)
          : null;

    if (!identity) {
      throw new AppError(400, "GitHub identity callback did not include linkable identity", "github_user_identity_missing");
    }

    const link = await this.prisma.gitHubUserLink.upsert({
      where: {
        orgId_userId_githubUserId: {
          orgId: actor.orgId,
          userId: actor.userId,
          githubUserId: identity.githubUserId
        }
      },
      create: {
        orgId: actor.orgId,
        userId: actor.userId,
        githubUserId: identity.githubUserId,
        githubLogin: identity.githubLogin,
        githubAvatarUrl: identity.githubAvatarUrl,
        githubEmailHash: identity.githubEmailHash,
        status: "active",
        lastSeenAt: new Date()
      },
      update: {
        githubLogin: identity.githubLogin,
        githubAvatarUrl: identity.githubAvatarUrl,
        githubEmailHash: identity.githubEmailHash,
        status: "active",
        revokedAt: null,
        lastSeenAt: new Date()
      }
    });

    await this.auditService.record({
      orgId: actor.orgId,
      actorUserId: actor.userId,
      eventType: "github.user_link.completed",
      entityType: "github_user_link",
      entityId: link.id,
      payload: { githubUserId: link.githubUserId, githubLogin: link.githubLogin, tokenStored: false }
    });
    return this.toUserLinkDto(link);
  }

  async revokeUserLink(actor: Actor) {
    const link = await this.prisma.gitHubUserLink.findFirst({
      where: { orgId: actor.orgId, userId: actor.userId, status: "active" },
      orderBy: { linkedAt: "desc" }
    });
    if (!link) {
      return { linked: false, revoked: false };
    }
    const revoked = await this.prisma.gitHubUserLink.update({
      where: { id: link.id },
      data: { status: "revoked", revokedAt: new Date() }
    });
    await this.auditService.record({
      orgId: actor.orgId,
      actorUserId: actor.userId,
      eventType: "github.user_link.revoked",
      entityType: "github_user_link",
      entityId: revoked.id,
      payload: { githubLogin: revoked.githubLogin }
    });
    return { ...this.toUserLinkDto(revoked), revoked: true };
  }

  async handleWebhook(input: { headers: IncomingHttpHeaders; rawBody: string; body: unknown }) {
    if (!this.env.GITHUB_WEBHOOKS_ENABLED) {
      throw new AppError(403, "GitHub webhooks are disabled", "github_webhooks_disabled");
    }
    if (!this.env.GITHUB_APP_WEBHOOK_SECRET) {
      throw new AppError(503, "GitHub webhook secret is not configured", "github_webhook_secret_missing");
    }
    const rawBytes = Buffer.byteLength(input.rawBody, "utf8");
    if (rawBytes > this.env.GITHUB_WEBHOOK_MAX_PAYLOAD_BYTES) {
      throw new AppError(413, "GitHub webhook payload too large", "github_webhook_payload_too_large");
    }

    const deliveryId = getHeader(input.headers, "x-github-delivery");
    const eventType = getHeader(input.headers, "x-github-event");
    const signature = getHeader(input.headers, "x-hub-signature-256");
    if (!deliveryId || !eventType) {
      throw new AppError(400, "GitHub webhook missing delivery or event header", "github_webhook_headers_missing");
    }
    if (!verifyGitHubWebhookSignature(input.rawBody, signature, this.env.GITHUB_APP_WEBHOOK_SECRET)) {
      await this.storeUnauthenticatedWebhook(deliveryId, eventType, input.body);
      throw new AppError(401, "Invalid GitHub webhook signature", "github_webhook_invalid_signature");
    }

    const body = asRecord(input.body);
    const installationPayload = normalizeInstallation(input.body);
    const githubInstallationId = installationPayload.githubInstallationId;
    const repositoryPayload = body.repository ? normalizeRepository(body.repository) : null;
    const installation = githubInstallationId !== "unknown"
      ? await this.prisma.gitHubInstallation.findFirst({
          where: { githubInstallationId, archivedAt: null }
        })
      : null;
    const repository = installation && repositoryPayload
      ? await this.prisma.gitHubRepository.findFirst({
          where: {
            installationId: installation.id,
            githubRepositoryId: repositoryPayload.githubRepositoryId
          }
        })
      : null;
    const repositoryLink = repository
      ? await this.prisma.gitHubRepositoryProjectLink.findFirst({
          where: { repositoryId: repository.id, archivedAt: null },
          orderBy: { updatedAt: "desc" }
        })
      : null;

    const existing = await this.prisma.gitHubWebhookEvent.findFirst({
      where: { githubDeliveryId: deliveryId, eventType, installationId: installation?.id ?? null }
    });
    if (existing) {
      await this.prisma.gitHubWebhookEvent.update({
        where: { id: existing.id },
        data: { status: "duplicate", processedAt: new Date() }
      });
      return { status: "duplicate", deliveryId, eventType };
    }

    const webhookEvent = await this.prisma.gitHubWebhookEvent.create({
      data: {
        orgId: installation?.orgId ?? repositoryLink?.orgId ?? null,
        installationId: installation?.id ?? null,
        repositoryId: repository?.id ?? null,
        repositoryLinkId: repositoryLink?.id ?? null,
        githubDeliveryId: deliveryId,
        eventType,
        action: typeof body.action === "string" ? body.action : null,
        status: "received",
        payloadJson: this.toSafeWebhookPayload(input.body) as Prisma.InputJsonValue
      }
    });

    if (!SUPPORTED_WEBHOOK_EVENTS.includes(eventType)) {
      await this.prisma.gitHubWebhookEvent.update({
        where: { id: webhookEvent.id },
        data: { status: "ignored", processedAt: new Date() }
      });
      return { status: "ignored", deliveryId, eventType };
    }

    try {
      await this.processWebhookEvent(eventType, input.body, {
        installation,
        repository,
        repositoryLink,
        webhookEventId: webhookEvent.id
      });
      const processed = await this.prisma.gitHubWebhookEvent.update({
        where: { id: webhookEvent.id },
        data: { status: repositoryLink || ["installation", "installation_repositories"].includes(eventType) ? "processed" : "ignored", processedAt: new Date() }
      });
      if (processed.orgId) {
        await this.auditService.record({
          orgId: processed.orgId,
          projectId: repositoryLink?.projectId ?? null,
          eventType: "github.webhook.processed",
          entityType: "github_webhook_event",
          entityId: processed.id,
          payload: { eventType, deliveryId, repositoryLinked: Boolean(repositoryLink) }
        });
      }
      return { status: processed.status, deliveryId, eventType };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Webhook processing failed";
      await this.prisma.gitHubWebhookEvent.update({
        where: { id: webhookEvent.id },
        data: { status: "failed", errorMessage: message.slice(0, 500), processedAt: new Date() }
      });
      throw new AppError(500, "GitHub webhook processing failed", "github_webhook_processing_failed");
    }
  }

  assertWriteActionDenied(action: string) {
    throw new AppError(403, `GitHub write action is disabled for Feature 13 Part 1: ${action}`, "github_write_action_disabled");
  }

  private async processWebhookEvent(
    eventType: string,
    payload: unknown,
    context: {
      installation: { id: string; orgId: string } | null;
      repository: { id: string; githubRepositoryId: string; owner: string; name: string; fullName: string; htmlUrl: string | null } | null;
      repositoryLink: { id: string; orgId: string; projectId: string; installationId: string; repositoryId: string } | null;
      webhookEventId: string;
    }
  ) {
    if (eventType === "installation") {
      await this.upsertInstallationFromPayload(payload, context.installation?.orgId);
      return;
    }
    if (eventType === "installation_repositories") {
      await this.upsertInstallationRepositoriesFromPayload(payload, context.installation);
      return;
    }
    if (!context.repositoryLink || !context.repository) {
      return;
    }
    const normalized = normalizeWebhookEvidence(eventType, payload);
    for (const item of normalized) {
      await this.writeEvidence(context.repositoryLink, context.repository, item);
    }
  }

  private async upsertInstallationFromPayload(payload: unknown, fallbackOrgId?: string) {
    const normalized = normalizeInstallation(payload);
    const orgId = fallbackOrgId;
    if (!orgId || normalized.githubInstallationId === "unknown") return;
    await this.prisma.gitHubInstallation.upsert({
      where: {
        orgId_githubInstallationId: {
          orgId,
          githubInstallationId: normalized.githubInstallationId
        }
      },
      create: {
        orgId,
        githubInstallationId: normalized.githubInstallationId,
        githubAccountId: normalized.githubAccountId,
        githubAccountLogin: normalized.githubAccountLogin,
        githubAccountType: normalized.githubAccountType,
        repositorySelection: normalized.repositorySelection,
        permissionsJson: normalized.permissions as Prisma.InputJsonValue,
        eventsJson: normalized.events as Prisma.InputJsonValue,
        status: normalized.suspendedAt ? "suspended" : "active",
        installedAt: normalized.installedAt
      },
      update: {
        githubAccountId: normalized.githubAccountId,
        githubAccountLogin: normalized.githubAccountLogin,
        githubAccountType: normalized.githubAccountType,
        repositorySelection: normalized.repositorySelection,
        permissionsJson: normalized.permissions as Prisma.InputJsonValue,
        eventsJson: normalized.events as Prisma.InputJsonValue,
        status: normalized.suspendedAt ? "suspended" : "active",
        suspendedAt: normalized.suspendedAt
      }
    });
  }

  private async upsertInstallationRepositoriesFromPayload(
    payload: unknown,
    installation: { id: string; orgId: string } | null
  ) {
    if (!installation) return;
    const body = asRecord(payload);
    const repositories = [
      ...(Array.isArray(body.repositories_added) ? body.repositories_added : []),
      ...(Array.isArray(body.repositories) ? body.repositories : [])
    ];
    for (const repositoryPayload of repositories) {
      const repository = normalizeRepository(repositoryPayload);
      if (repository.githubRepositoryId === "unknown") continue;
      await this.prisma.gitHubRepository.upsert({
        where: {
          installationId_githubRepositoryId: {
            installationId: installation.id,
            githubRepositoryId: repository.githubRepositoryId
          }
        },
        create: {
          orgId: installation.orgId,
          installationId: installation.id,
          githubRepositoryId: repository.githubRepositoryId,
          owner: repository.owner,
          name: repository.name,
          fullName: repository.fullName,
          defaultBranch: repository.defaultBranch,
          private: repository.private,
          fork: repository.fork,
          htmlUrl: repository.htmlUrl,
          status: "active"
        },
        update: {
          owner: repository.owner,
          name: repository.name,
          fullName: repository.fullName,
          defaultBranch: repository.defaultBranch,
          private: repository.private,
          fork: repository.fork,
          htmlUrl: repository.htmlUrl,
          status: "active",
          archivedAt: null
        }
      });
    }
  }

  private async writeEvidence(
    link: { id: string; orgId: string; projectId: string; installationId: string; repositoryId: string },
    repository: { githubRepositoryId: string; owner: string; name: string; fullName: string; htmlUrl: string | null },
    item: NormalizedGitHubEvidence
  ) {
    const mappedUser = await this.findMappedUser(link.orgId, item.actorGithubUserId, item.actorGithubLogin);
    await this.prisma.gitHubEngineeringEvidence.upsert({
      where: {
        repositoryLinkId_evidenceType_providerId: {
          repositoryLinkId: link.id,
          evidenceType: item.evidenceType,
          providerId: item.providerId
        }
      },
      create: {
        orgId: link.orgId,
        projectId: link.projectId,
        installationId: link.installationId,
        repositoryId: link.repositoryId,
        repositoryLinkId: link.id,
        githubRepositoryId: repository.githubRepositoryId,
        repositoryOwner: repository.owner,
        repositoryName: repository.name,
        evidenceType: item.evidenceType,
        providerId: item.providerId,
        title: item.title ?? null,
        summary: item.summary ?? null,
        branch: item.branch ?? null,
        sha: item.sha ?? null,
        pullRequestNumber: item.pullRequestNumber ?? null,
        path: item.path ?? null,
        status: item.status ?? null,
        actorGithubUserId: item.actorGithubUserId ?? null,
        actorGithubLogin: item.actorGithubLogin ?? null,
        mappedUserId: mappedUser?.userId ?? null,
        sourceUrl: item.sourceUrl ?? null,
        occurredAt: item.occurredAt ?? null,
        payloadJson: item.payload as Prisma.InputJsonValue,
        citationJson: {
          source: "github",
          evidenceType: item.evidenceType,
          providerId: item.providerId,
          repository: repository.fullName
        },
        openTargetJson: {
          type: item.evidenceType,
          url: item.sourceUrl ?? repository.htmlUrl,
          repository: repository.fullName
        }
      },
      update: {
        title: item.title ?? null,
        summary: item.summary ?? null,
        branch: item.branch ?? null,
        sha: item.sha ?? null,
        pullRequestNumber: item.pullRequestNumber ?? null,
        path: item.path ?? null,
        status: item.status ?? null,
        actorGithubUserId: item.actorGithubUserId ?? null,
        actorGithubLogin: item.actorGithubLogin ?? null,
        mappedUserId: mappedUser?.userId ?? null,
        sourceUrl: item.sourceUrl ?? null,
        occurredAt: item.occurredAt ?? null,
        payloadJson: item.payload as Prisma.InputJsonValue,
        evidenceStatus: "active"
      }
    });
  }

  private async writeEvidenceForRepository(
    repositoryLinkId: string,
    projectId: string,
    orgId: string,
    installationId: string,
    repositoryId: string,
    repository: { githubRepositoryId: string; owner: string; name: string; fullName: string; defaultBranch: string | null; htmlUrl: string | null; private: boolean }
  ) {
    await this.writeEvidence(
      { id: repositoryLinkId, projectId, orgId, installationId, repositoryId },
      repository,
      {
        evidenceType: "github_repository",
        providerId: `repository:${repository.githubRepositoryId}`,
        title: repository.fullName,
        summary: "GitHub repository mapped to this Orchestra project. This is engineering evidence, not Product Brain truth.",
        branch: repository.defaultBranch,
        status: "linked",
        sourceUrl: repository.htmlUrl,
        occurredAt: new Date(),
        payload: sanitizePayload({ private: repository.private, defaultBranch: repository.defaultBranch })
      }
    );
  }

  private async storeUnauthenticatedWebhook(deliveryId: string, eventType: string, payload: unknown) {
    await this.prisma.gitHubWebhookEvent
      .create({
        data: {
          githubDeliveryId: deliveryId,
          eventType,
          status: "invalid_signature",
          payloadJson: this.toSafeWebhookPayload(payload) as Prisma.InputJsonValue,
          errorMessage: "Invalid signature"
        }
      })
      .catch(() => undefined);
  }

  private async findMappedUser(orgId: string, githubUserId?: string | null, githubLogin?: string | null) {
    if (!githubUserId && !githubLogin) return null;
    return this.prisma.gitHubUserLink.findFirst({
      where: {
        orgId,
        status: "active",
        OR: [
          ...(githubUserId ? [{ githubUserId }] : []),
          ...(githubLogin ? [{ githubLogin: { equals: githubLogin, mode: "insensitive" as const } }] : [])
        ]
      },
      select: { userId: true }
    });
  }

  private async exchangeUserCodeForIdentity(code: string) {
    if (!this.env.GITHUB_APP_CLIENT_ID || !this.env.GITHUB_APP_CLIENT_SECRET) {
      throw new AppError(503, "GitHub user linking OAuth is not configured", "github_user_oauth_not_configured");
    }
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: this.env.GITHUB_APP_CLIENT_ID,
        client_secret: this.env.GITHUB_APP_CLIENT_SECRET,
        code,
        redirect_uri: this.env.GITHUB_APP_CALLBACK_URL
      })
    });
    const tokenJson = asRecord(await tokenResponse.json());
    const accessToken = typeof tokenJson.access_token === "string" ? tokenJson.access_token : null;
    if (!accessToken) {
      throw new AppError(502, "GitHub user linking token exchange failed", "github_user_oauth_exchange_failed");
    }
    const userResponse = await fetch("https://api.github.com/user", {
      headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${accessToken}` }
    });
    const user = asRecord(await userResponse.json());
    const githubUserId = typeof user.id === "number" || typeof user.id === "string" ? String(user.id) : null;
    const githubLogin = typeof user.login === "string" ? user.login : null;
    if (!githubUserId || !githubLogin) {
      throw new AppError(502, "GitHub user identity was incomplete", "github_user_identity_incomplete");
    }
    return {
      githubUserId,
      githubLogin,
      githubAvatarUrl: typeof user.avatar_url === "string" ? user.avatar_url : null,
      githubEmailHash: typeof user.email === "string" ? hashEmail(user.email) : null
    };
  }

  private toSafeWebhookPayload(payload: unknown) {
    const body = asRecord(payload);
    return sanitizePayload({
      action: body.action,
      installation: body.installation,
      repository: body.repository,
      sender: body.sender,
      pull_request: summarizeRecord(body.pull_request, ["id", "number", "title", "state", "html_url", "created_at", "updated_at"]),
      review: summarizeRecord(body.review, ["id", "state", "html_url", "submitted_at"]),
      comment: summarizeRecord(body.comment, ["id", "html_url", "created_at", "updated_at", "path"]),
      check_run: summarizeRecord(body.check_run, ["id", "name", "status", "conclusion", "html_url", "head_sha"]),
      deployment: summarizeRecord(body.deployment, ["id", "environment", "ref", "sha", "created_at"]),
      deployment_status: summarizeRecord(body.deployment_status, ["id", "state", "target_url", "created_at"])
    });
  }

  private assertIntegrationEnabled() {
    if (!this.env.GITHUB_INTEGRATION_ENABLED) {
      throw new AppError(403, "GitHub integration is disabled", "github_integration_disabled");
    }
  }

  private assertOwnerAllowed(owner: string) {
    const allowlist = this.env.GITHUB_ALLOWED_REPO_OWNER_ALLOWLIST.split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);
    if (allowlist.length > 0 && !allowlist.includes(owner.toLowerCase())) {
      throw new AppError(403, "GitHub repository owner is not allowlisted", "github_repo_owner_not_allowlisted");
    }
  }

  private getMissingConfiguration() {
    const missing = [] as string[];
    if (!this.env.GITHUB_APP_ID) missing.push("GITHUB_APP_ID");
    if (!this.env.GITHUB_APP_PRIVATE_KEY) missing.push("GITHUB_APP_PRIVATE_KEY");
    if (!this.env.GITHUB_APP_SETUP_URL) missing.push("GITHUB_APP_SETUP_URL");
    if (this.env.GITHUB_WEBHOOKS_ENABLED && !this.env.GITHUB_APP_WEBHOOK_SECRET) missing.push("GITHUB_APP_WEBHOOK_SECRET");
    return missing;
  }

  private async getInstallationById(orgId: string, installationId: string) {
    const installation = await this.prisma.gitHubInstallation.findFirst({
      where: { id: installationId, orgId, archivedAt: null }
    });
    if (!installation) throw new AppError(404, "GitHub installation not found", "github_installation_not_found");
    return installation;
  }

  private async getInstallationByGitHubId(orgId: string, githubInstallationId: string) {
    const installation = await this.prisma.gitHubInstallation.findFirst({
      where: { githubInstallationId, orgId, archivedAt: null }
    });
    if (!installation) throw new AppError(404, "GitHub installation not found", "github_installation_not_found");
    return installation;
  }

  private toInstallationDto(row: {
    id: string;
    orgId: string;
    githubInstallationId: string;
    githubAccountLogin: string | null;
    githubAccountType: string | null;
    repositorySelection: string | null;
    status: string;
    installedAt: Date | null;
    suspendedAt: Date | null;
    archivedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: row.id,
      orgId: row.orgId,
      githubInstallationId: row.githubInstallationId,
      githubAccountLogin: row.githubAccountLogin,
      githubAccountType: row.githubAccountType,
      repositorySelection: row.repositorySelection,
      status: row.status,
      installedAt: row.installedAt?.toISOString() ?? null,
      suspendedAt: row.suspendedAt?.toISOString() ?? null,
      archivedAt: row.archivedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      readOnlyMode: true,
      writeActionsEnabled: false
    };
  }

  private toRepositoryDto(row: {
    id: string;
    installationId: string;
    githubRepositoryId: string;
    owner: string;
    name: string;
    fullName: string;
    defaultBranch: string | null;
    private: boolean;
    fork: boolean;
    htmlUrl: string | null;
    status: string;
    lastSyncedAt: Date | null;
  }) {
    return {
      id: row.id,
      installationId: row.installationId,
      githubRepositoryId: row.githubRepositoryId,
      owner: row.owner,
      name: row.name,
      fullName: row.fullName,
      defaultBranch: row.defaultBranch,
      private: row.private,
      fork: row.fork,
      htmlUrl: row.htmlUrl,
      status: row.status,
      lastSyncedAt: row.lastSyncedAt?.toISOString() ?? null
    };
  }

  private toRepositoryLinkDto(row: {
    id: string;
    projectId: string;
    installationId: string;
    repositoryId: string;
    linkedByUserId: string | null;
    status: string;
    lastSyncedAt: Date | null;
    archivedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    repository?: {
      id: string;
      installationId: string;
      githubRepositoryId: string;
      owner: string;
      name: string;
      fullName: string;
      defaultBranch: string | null;
      private: boolean;
      fork: boolean;
      htmlUrl: string | null;
      status: string;
      lastSyncedAt: Date | null;
    };
    installation?: { githubInstallationId: string; githubAccountLogin: string | null };
  }) {
    return {
      id: row.id,
      projectId: row.projectId,
      installationId: row.installationId,
      githubInstallationId: row.installation?.githubInstallationId ?? null,
      repositoryId: row.repositoryId,
      linkedByUserId: row.linkedByUserId,
      status: row.status,
      lastSyncedAt: row.lastSyncedAt?.toISOString() ?? null,
      archivedAt: row.archivedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      repository: row.repository ? this.toRepositoryDto(row.repository) : null,
      readOnlyMode: true,
      writeActionsEnabled: false
    };
  }

  private toSyncRunDto(row: {
    id: string;
    projectId: string | null;
    repositoryLinkId: string | null;
    mode: string;
    status: string;
    startedByUserId: string | null;
    startedAt: Date;
    finishedAt: Date | null;
    countsJson: unknown;
    warningsJson: unknown;
    errorsJson: unknown;
    createdAt: Date;
  }) {
    return {
      id: row.id,
      projectId: row.projectId,
      repositoryLinkId: row.repositoryLinkId,
      mode: row.mode,
      status: row.status,
      startedByUserId: row.startedByUserId,
      startedAt: row.startedAt.toISOString(),
      finishedAt: row.finishedAt?.toISOString() ?? null,
      counts: row.countsJson,
      warnings: row.warningsJson,
      errors: row.errorsJson,
      createdAt: row.createdAt.toISOString(),
      readOnlyMode: true,
      writeActionsEnabled: false
    };
  }

  private toUserLinkDto(row: {
    id: string;
    userId: string;
    githubUserId: string;
    githubLogin: string;
    githubAvatarUrl: string | null;
    status: string;
    linkedAt: Date;
    revokedAt: Date | null;
    lastSeenAt: Date | null;
  }) {
    return {
      linked: row.status === "active",
      id: row.id,
      userId: row.userId,
      githubUserId: row.githubUserId,
      githubLogin: row.githubLogin,
      githubAvatarUrl: row.githubAvatarUrl,
      status: row.status,
      linkedAt: row.linkedAt.toISOString(),
      revokedAt: row.revokedAt?.toISOString() ?? null,
      lastSeenAt: row.lastSeenAt?.toISOString() ?? null,
      tokenStored: false
    };
  }
}

function getHeader(headers: IncomingHttpHeaders, name: string) {
  const value = headers[name];
  return Array.isArray(value) ? value[0] : value;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function summarizeRecord(value: unknown, keys: string[]) {
  const record = asRecord(value);
  return Object.fromEntries(keys.filter((key) => record[key] !== undefined).map((key) => [key, record[key]]));
}

function hashEmail(email: string) {
  return createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
}
