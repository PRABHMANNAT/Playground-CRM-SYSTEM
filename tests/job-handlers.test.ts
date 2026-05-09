import { describe, expect, it, vi } from "vitest";
import { createJobHandlers } from "../src/lib/jobs/handlers.js";
import { JobNames } from "../src/lib/jobs/types.js";

function createContext() {
  const services = {
    documentService: {
      processDocumentVersion: vi.fn(),
      chunkDocumentVersion: vi.fn(),
      embedDocumentChunks: vi.fn()
    },
    brainService: {
      generateSourcePackage: vi.fn(),
      generateClarifiedBrief: vi.fn(),
      generateBrainGraph: vi.fn(),
      generateProductBrain: vi.fn()
    },
    liveDocService: {
      refreshCurrentArtifact: vi.fn()
    },
    changeProposalService: {
      applyAcceptedProposal: vi.fn()
    },
    socratesService: {
      precomputeSuggestions: vi.fn()
    },
    dashboardService: {
      refreshSnapshotJob: vi.fn()
    },
    communicationsService: {
      sync: {
        runSyncJob: vi.fn()
      },
      ingestion: {
        runIngestBatchJob: vi.fn()
      },
      indexing: {
        runIndexJob: vi.fn()
      },
      messageInsights: {
        runClassificationJob: vi.fn(),
        autoCreateProposal: vi.fn()
      },
      threadInsights: {
        runClassificationJob: vi.fn(),
        autoCreateProposal: vi.fn()
      }
    },
    calendarConnectionsService: {
      runSyncJob: vi.fn()
    }
  };

  return { services } as any;
}

describe("createJobHandlers", () => {
  it("registers a handler for every defined job name", () => {
    const handlers = createJobHandlers(createContext());

    for (const jobName of Object.values(JobNames)) {
      expect(handlers[jobName]).toBeTypeOf("function");
    }
  });

  it("routes communication batch ingestion to the communications ingestion service", async () => {
    const context = createContext();
    const handlers = createJobHandlers(context);

    await handlers[JobNames.ingestCommunicationBatch]?.({
      connectorId: "connector-1",
      projectId: "project-1",
      syncRunId: "sync-run-1",
      messages: []
    });

    expect(context.services.communicationsService.ingestion.runIngestBatchJob).toHaveBeenCalledWith({
      connectorId: "connector-1",
      projectId: "project-1",
      syncRunId: "sync-run-1",
      messages: []
    });
  });
});
