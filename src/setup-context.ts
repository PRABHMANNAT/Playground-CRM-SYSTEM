import type { Logger } from "pino";
import type { PrismaClient } from "@prisma/client";
import type { AppEnv } from "./config/env.js";
import type { EmbeddingProvider, GenerationProvider, TranscriptionProvider } from "./lib/ai/provider.js";
import { BullMqDispatcher, InlineJobDispatcher } from "./lib/jobs/queue.js";
import type { TelemetryService } from "./lib/observability/telemetry.js";
import type { StorageDriver } from "./lib/storage/types.js";
import { AuditService } from "./modules/audit/service.js";
import { AuthService } from "./modules/auth/service.js";
import { BrainService } from "./modules/brain/service.js";
import { ChangeProposalService } from "./modules/changes/service.js";
import { DashboardService } from "./modules/dashboard/service.js";
import { DocumentService } from "./modules/documents/service.js";
import { LiveDocService } from "./modules/live-doc/service.js";
import { CommunicationsService } from "./modules/communications/communications.service.js";
import { ProjectOpsService } from "./modules/project-ops/service.js";
import { RecurringService } from "./modules/project-ops/recurring.service.js";
import { CalendarConnectionsService } from "./modules/project-ops/calendar-connections.service.js";
import { CostEntriesService } from "./modules/project-ops/cost-entries.service.js";
import { RollupsService } from "./modules/project-ops/rollups.service.js";
import { ProjectService } from "./modules/projects/service.js";
import { SocratesService } from "./modules/socrates/service.js";
import { ClientSharesService } from "./modules/client-view/client-shares.service.js";
import { ClientViewService } from "./modules/client-view/client-view.service.js";
import type { AppContext } from "./types/index.js";

export function buildContext(input: {
  env: AppEnv;
  prisma: PrismaClient;
  logger: Logger;
  storage: StorageDriver;
  generationProvider: GenerationProvider;
  embeddingProvider: EmbeddingProvider;
  transcriptionProvider: TranscriptionProvider;
  telemetry: TelemetryService;
}): AppContext {
  const jobs =
    input.env.QUEUE_MODE === "inline"
      ? new InlineJobDispatcher({})
      : new BullMqDispatcher(input.env.REDIS_URL, `${input.env.QUEUE_PREFIX}-jobs`);
  const auditService = new AuditService(input.prisma);
  const projectService = new ProjectService(input.prisma, auditService, jobs);

  const brainService = new BrainService(input.prisma, input.generationProvider, jobs, projectService, auditService);
  const documentService = new DocumentService(
    input.prisma,
    input.storage,
    jobs,
    input.embeddingProvider,
    input.transcriptionProvider,
    projectService,
    auditService,
    input.telemetry
  );
  const changeProposalService = new ChangeProposalService(
    input.prisma,
    jobs,
    projectService,
    brainService,
    auditService
  );
  const liveDocService = new LiveDocService(
    input.prisma,
    input.generationProvider,
    projectService,
    auditService,
    changeProposalService
  );
  const projectOpsService = new ProjectOpsService(input.prisma, projectService, auditService, jobs);
  const recurringService = new RecurringService(input.prisma, projectService, auditService, jobs);
  const calendarConnectionsService = new CalendarConnectionsService(
    input.prisma,
    input.env,
    projectService,
    auditService,
    jobs
  );
  const costEntriesService = new CostEntriesService(input.prisma, projectService, auditService, jobs);
  const rollupsService = new RollupsService(input.prisma, projectService);

  const socratesService = new SocratesService(
    input.prisma,
    input.env,
    input.generationProvider,
    input.embeddingProvider,
    projectService,
    auditService
  );
  const dashboardService = new DashboardService(
    input.prisma,
    projectService,
    auditService,
    input.telemetry,
    projectOpsService
  );
  const communicationsService = new CommunicationsService(
    input.prisma,
    input.env,
    projectService,
    auditService,
    jobs,
    input.generationProvider,
    input.embeddingProvider,
    input.telemetry
  );

  const clientSharesService = new ClientSharesService(
    input.prisma,
    projectService,
    auditService,
    input.env.CLIENT_SHARE_TOKEN_SECRET,
    input.env.APP_BASE_URL
  );
  const clientViewService = new ClientViewService(
    input.prisma,
    brainService,
    clientSharesService,
    auditService
  );

  const services = {
    auditService,
    authService: new AuthService(input.prisma, input.env, auditService),
    projectService,
    documentService,
    brainService,
    changeProposalService,
    liveDocService,
    socratesService,
    dashboardService,
    communicationsService,
    projectOpsService,
    recurringService,
    calendarConnectionsService,
    costEntriesService,
    rollupsService,
    clientSharesService,
    clientViewService
  };

  if (jobs instanceof InlineJobDispatcher) {
    jobs.handlers = {
      parse_document: async (payload) =>
        void (await services.documentService.processDocumentVersion(
          (payload as { documentVersionId: string; parseRevision: number }).documentVersionId,
          (payload as { documentVersionId: string; parseRevision: number }).parseRevision
        )),
      chunk_document: async (payload) =>
        void (await services.documentService.chunkDocumentVersion(
          (payload as { documentVersionId: string; parseRevision: number }).documentVersionId,
          (payload as { documentVersionId: string; parseRevision: number }).parseRevision
        )),
      embed_document_chunks: async (payload) =>
        void (await services.documentService.embedDocumentChunks(
          (payload as { documentVersionId: string; parseRevision: number }).documentVersionId,
          (payload as { documentVersionId: string; parseRevision: number }).parseRevision
        )),
      generate_source_package: async (payload) => {
        await services.brainService.generateSourcePackage((payload as { projectId: string }).projectId);
      },
      generate_clarified_brief: async (payload) => {
        await services.brainService.generateClarifiedBrief((payload as { projectId: string }).projectId);
      },
      generate_brain_graph: async (payload) => {
        await services.brainService.generateBrainGraph((payload as { projectId: string }).projectId);
      },
      generate_product_brain: async (payload) => {
        await services.brainService.generateProductBrain((payload as { projectId: string }).projectId);
      },
      generate_live_doc: async (payload) => {
        const typed = payload as { projectId: string; actorUserId?: string | null; proposalId?: string | null; reason?: string | null };
        await services.liveDocService.refreshCurrentArtifact(typed.projectId, typed.actorUserId ?? null, {
          proposalId: typed.proposalId ?? null,
          reason: typed.reason ?? null
        });
      },
      apply_accepted_change: async (payload) => {
        await services.changeProposalService.applyAcceptedProposal(
          (payload as { projectId: string; proposalId: string }).projectId,
          (payload as { projectId: string; proposalId: string }).proposalId
        );
      },
      precompute_socrates_suggestions: async (payload) => {
        const { projectId, sessionId } = payload as { projectId: string; sessionId: string };
        await services.socratesService.precomputeSuggestions(projectId, sessionId);
      },
      refresh_dashboard_snapshot: async (payload) => {
        await services.dashboardService.refreshSnapshotJob(
          payload as { scope: "general" | "project"; orgId: string; projectId?: string | null; reason?: string }
        );
      },
      sync_communication_connector: async (payload) => {
        await services.communicationsService.sync.runSyncJob(
          payload as {
            connectorId: string;
            projectId: string;
            syncType: "manual" | "webhook" | "backfill" | "incremental";
            syncRunId: string;
            idempotencyKey?: string;
          }
        );
      },
      index_communication_message: async (payload) => {
        await services.communicationsService.indexing.runIndexJob(
          payload as { messageId: string; idempotencyKey?: string }
        );
      },
      classify_message_insight: async (payload) => {
        await services.communicationsService.messageInsights.runClassificationJob(
          payload as { projectId: string; messageId: string; idempotencyKey?: string }
        );
      },
      classify_thread_insight: async (payload) => {
        await services.communicationsService.threadInsights.runClassificationJob(
          payload as { projectId: string; threadId: string; idempotencyKey?: string }
        );
      },
      generate_change_proposal_from_insight: async (payload) => {
        const typed = payload as {
          projectId: string;
          insightId?: string;
          threadInsightId?: string;
          idempotencyKey?: string;
        };
        if (typed.insightId) {
          await services.communicationsService.messageInsights.autoCreateProposal(typed.projectId, typed.insightId);
        } else if (typed.threadInsightId) {
          await services.communicationsService.threadInsights.autoCreateProposal(
            typed.projectId,
            typed.threadInsightId
          );
        }
      },
      sync_calendar_connection: async (payload) => {
        await services.calendarConnectionsService.runSyncJob(
          payload as { connectionId: string; projectId: string; syncType: "backfill" | "incremental" | "manual"; syncRunId: string; idempotencyKey?: string }
        );
      }
    };
  }

  return {
    ...input,
    jobs,
    services
  };
}
