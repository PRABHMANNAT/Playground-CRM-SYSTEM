import { describe, expect, it, vi } from "vitest";
import { hybridRetrieveDetailed } from "../src/lib/retrieval/hybrid.js";
import { buildRetrievalPlan, domainsFromPlan } from "../src/lib/retrieval/planner.js";
import { rerank } from "../src/lib/retrieval/rerank.js";

const baseInput = {
  projectId: "project-1",
  queryEmbedding: [0.1, 0.2],
  topK: 8,
  minScore: 0,
  isClientContext: false,
  acceptedTruthBoost: 1.2,
  docWeight: 1,
  commWeight: 0.8,
};

function makePrisma() {
  const artifactVersion = {
    findFirst: vi.fn(async ({ where }: any) => {
      if (where.artifactType === "product_brain") {
        return {
          id: "brain-1",
          versionNumber: 5,
          sourceRefsJson: { documentSectionIds: ["section-1"] },
          payloadJson: {
            whatTheProductIs: "Current accepted reporting requires managers to get weekly exception reports.",
            modules: ["Manager reporting"],
          },
        };
      }
      return null;
    }),
  };

  return {
    artifactVersion,
    documentSection: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    specChangeLink: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    specChangeProposal: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: "proposal-1",
          title: "Weekly exception reporting",
          summary: "Accepted change: managers get weekly exception reports.",
        },
      ]),
    },
    decisionRecord: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    communicationMessage: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    dashboardSnapshot: {
      findFirst: vi.fn().mockResolvedValue({
        id: "snapshot-1",
        payloadJson: { brainFreshness: { status: "fresh" }, communicationSummary: { openItems: 1 } },
      }),
    },
    $queryRawUnsafe: vi.fn().mockResolvedValue([
      {
        id: "chunk-1",
        section_id: "section-1",
        content: "Old PRD says managers get monthly static reports.",
        contextual_content: "Reporting\nOld PRD says managers get monthly static reports.",
        lexical_content: "reporting managers monthly static reports",
        page_number: 2,
        document_version_id: "version-1",
        metadata_json: {},
        visibility: "internal",
        doc_title: "Original PRD",
        anchor_id: "anchor-reporting",
        vec_dist: 0.05,
      },
    ]),
  } as any;
}

describe("brain-centric retrieval orchestration", () => {
  it("ranks accepted Product Brain before stale source chunks for current-truth questions", async () => {
    const plan = buildRetrievalPlan({
      intent: "current_truth",
      pageContext: "brain_overview",
      selectedRefType: null,
      selectedRefId: null,
      viewerState: null,
      isClientContext: false,
      retrievalTopK: 32,
      rerankTopK: 8,
    });

    const raw = await hybridRetrieveDetailed(makePrisma(), {} as any, "org-1", {
      ...baseInput,
      query: "What is the current reporting requirement?",
      intent: "current_truth",
      domains: domainsFromPlan(plan),
      plan,
    });
    const ranked = rerank({
      candidates: raw.candidates,
      pageContext: "brain_overview",
      intent: "current_truth",
      topK: 8,
      isClientContext: false,
      plan,
    });

    expect(raw.telemetry.brainCandidateCount).toBe(1);
    expect(ranked[0].sourceType).toBe("product_brain");
  });

  it("ranks original source evidence before Product Brain for provenance questions", async () => {
    const plan = buildRetrievalPlan({
      intent: "original_source",
      pageContext: "doc_viewer",
      selectedRefType: null,
      selectedRefId: null,
      viewerState: null,
      isClientContext: false,
      retrievalTopK: 32,
      rerankTopK: 8,
    });

    const raw = await hybridRetrieveDetailed(makePrisma(), {} as any, "org-1", {
      ...baseInput,
      query: "Where was reporting first mentioned?",
      intent: "original_source",
      domains: domainsFromPlan(plan),
      plan,
    });
    const ranked = rerank({
      candidates: raw.candidates,
      pageContext: "doc_viewer",
      intent: "original_source",
      topK: 8,
      isClientContext: false,
      plan,
    });

    expect(ranked[0].sourceType).toBe("document_chunk");
  });

  it("ranks dashboard snapshot first for dashboard status questions", async () => {
    const plan = buildRetrievalPlan({
      intent: "dashboard_status",
      pageContext: "dashboard_project",
      selectedRefType: null,
      selectedRefId: null,
      viewerState: null,
      isClientContext: false,
      retrievalTopK: 32,
      rerankTopK: 8,
    });

    const raw = await hybridRetrieveDetailed(makePrisma(), {} as any, "org-1", {
      ...baseInput,
      query: "What is the project status?",
      intent: "dashboard_status",
      domains: domainsFromPlan(plan),
      plan,
    });
    const ranked = rerank({
      candidates: raw.candidates,
      pageContext: "dashboard_project",
      intent: "dashboard_status",
      topK: 8,
      isClientContext: false,
      plan,
    });

    expect(ranked[0].sourceType).toBe("dashboard_snapshot");
  });

  it("does not use flat chunks as the universal first path", async () => {
    const plan = buildRetrievalPlan({
      intent: "current_truth",
      pageContext: "brain_overview",
      selectedRefType: null,
      selectedRefId: null,
      viewerState: null,
      isClientContext: false,
      retrievalTopK: 32,
      rerankTopK: 8,
    });

    const raw = await hybridRetrieveDetailed(makePrisma(), {} as any, "org-1", {
      ...baseInput,
      query: "What is current truth?",
      intent: "current_truth",
      domains: domainsFromPlan(plan),
      plan,
    });

    expect(raw.candidates[0].sourceType).toBe("product_brain");
  });
});
