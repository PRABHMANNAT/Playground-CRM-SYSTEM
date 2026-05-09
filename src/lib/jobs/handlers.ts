import type { AppContext } from "../../types/index.js";
import type { JobHandler } from "./queue.js";
import { JobNames, type JobName } from "./types.js";

type HandlerContext = Pick<AppContext, "services">;

export function createJobHandlers(context: HandlerContext): Record<JobName, JobHandler> {
  return {
    [JobNames.parseDocument]: async (payload) => {
      const { documentVersionId, parseRevision } = payload as { documentVersionId: string; parseRevision: number };
      await context.services.documentService.processDocumentVersion(documentVersionId, parseRevision);
    },
    [JobNames.chunkDocument]: async (payload) => {
      const { documentVersionId, parseRevision } = payload as { documentVersionId: string; parseRevision: number };
      await context.services.documentService.chunkDocumentVersion(documentVersionId, parseRevision);
    },
    [JobNames.embedDocumentChunks]: async (payload) => {
      const { documentVersionId, parseRevision } = payload as { documentVersionId: string; parseRevision: number };
      await context.services.documentService.embedDocumentChunks(documentVersionId, parseRevision);
    },
    [JobNames.generateSourcePackage]: async (payload) => {
      const { projectId } = payload as { projectId: string };
      await context.services.brainService.generateSourcePackage(projectId);
    },
    [JobNames.generateClarifiedBrief]: async (payload) => {
      const { projectId } = payload as { projectId: string };
      await context.services.brainService.generateClarifiedBrief(projectId);
    },
    [JobNames.generateBrainGraph]: async (payload) => {
      const { projectId } = payload as { projectId: string };
      await context.services.brainService.generateBrainGraph(projectId);
    },
    [JobNames.generateProductBrain]: async (payload) => {
      const { projectId } = payload as { projectId: string };
      await context.services.brainService.generateProductBrain(projectId);
    },
    [JobNames.generateLiveDoc]: async (payload) => {
      const typed = payload as {
        projectId: string;
        actorUserId?: string | null;
        proposalId?: string | null;
        reason?: string | null;
      };
      await context.services.liveDocService.refreshCurrentArtifact(typed.projectId, typed.actorUserId ?? null, {
        proposalId: typed.proposalId ?? null,
        reason: typed.reason ?? null
      });
    },
    [JobNames.applyAcceptedChange]: async (payload) => {
      const { projectId, proposalId } = payload as { projectId: string; proposalId: string };
      await context.services.changeProposalService.applyAcceptedProposal(projectId, proposalId);
    },
    [JobNames.precomputeSocratesSuggestions]: async (payload) => {
      const { projectId, sessionId } = payload as { projectId: string; sessionId: string };
      await context.services.socratesService.precomputeSuggestions(projectId, sessionId);
    },
    [JobNames.refreshDashboardSnapshot]: async (payload) => {
      await context.services.dashboardService.refreshSnapshotJob(
        payload as { scope: "general" | "project"; orgId: string; projectId?: string | null; reason?: string }
      );
    },
    [JobNames.syncCommunicationConnector]: async (payload) => {
      await context.services.communicationsService.sync.runSyncJob(
        payload as {
          connectorId: string;
          projectId: string;
          syncType: "manual" | "webhook" | "backfill" | "incremental";
          syncRunId: string;
          idempotencyKey?: string;
        }
      );
    },
    [JobNames.ingestCommunicationBatch]: async (payload) => {
      await context.services.communicationsService.ingestion.runIngestBatchJob(payload as Parameters<typeof context.services.communicationsService.ingestion.runIngestBatchJob>[0]);
    },
    [JobNames.indexCommunicationMessage]: async (payload) => {
      await context.services.communicationsService.indexing.runIndexJob(
        payload as { messageId: string; idempotencyKey?: string }
      );
    },
    [JobNames.classifyMessageInsight]: async (payload) => {
      await context.services.communicationsService.messageInsights.runClassificationJob(
        payload as { projectId: string; messageId: string; idempotencyKey?: string }
      );
    },
    [JobNames.classifyThreadInsight]: async (payload) => {
      await context.services.communicationsService.threadInsights.runClassificationJob(
        payload as { projectId: string; threadId: string; idempotencyKey?: string }
      );
    },
    [JobNames.generateChangeProposalFromInsight]: async (payload) => {
      const typed = payload as { projectId: string; insightId?: string; threadInsightId?: string };
      if (typed.insightId) {
        await context.services.communicationsService.messageInsights.autoCreateProposal(typed.projectId, typed.insightId);
      } else if (typed.threadInsightId) {
        await context.services.communicationsService.threadInsights.autoCreateProposal(
          typed.projectId,
          typed.threadInsightId
        );
      }
    },
    [JobNames.syncCalendarConnection]: async (payload) => {
      await context.services.calendarConnectionsService.runSyncJob(
        payload as {
          connectionId: string;
          projectId: string;
          syncType: "backfill" | "incremental" | "manual";
          syncRunId: string;
          idempotencyKey?: string;
        }
      );
    }
  };
}
