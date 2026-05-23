import { describe, expect, it, vi } from "vitest";
import { AgentContextPackService } from "../src/modules/agent-context/service.js";

const projectId = "11111111-1111-4111-8111-111111111111";
const userId = "22222222-2222-4222-8222-222222222222";

function buildService() {
  const prisma = {
    project: {
      findUnique: vi.fn(async () => ({ id: projectId, orgId: "33333333-3333-4333-8333-333333333333", name: "Project" }))
    },
    artifactVersion: { findFirst: vi.fn() },
    brainNode: { findFirst: vi.fn(), findMany: vi.fn() },
    documentSection: { findFirst: vi.fn(), findMany: vi.fn() },
    specChangeProposal: { findMany: vi.fn() },
    decisionRecord: { findMany: vi.fn() },
    communicationMessage: { findMany: vi.fn() },
    dashboardSnapshot: { findFirst: vi.fn() },
    agentContextPack: { create: vi.fn() },
    $transaction: vi.fn()
  };
  const projectService = { ensureProjectAccess: vi.fn(async () => ({ id: projectId })) };
  const auditService = { record: vi.fn() };
  return {
    prisma,
    service: new AgentContextPackService(prisma as any, {} as any, projectService as any, auditService as any)
  };
}

describe("AgentContextPackService audit hardening", () => {
  it("requires project-scoped seed references for seeded source modes before generation", async () => {
    const { service, prisma } = buildService();

    await expect(
      service.createPack(projectId, userId, {
        taskPrompt: "Implement checkout",
        taskType: "implementation",
        sourceMode: "document_section",
        budgetPreset: "normal",
        visibility: "internal"
      })
    ).rejects.toMatchObject({ code: "agent_context_seed_required", statusCode: 400 });
    expect(prisma.agentContextPack.create).not.toHaveBeenCalled();
  });

  it("rejects seed references that do not match the requested source mode", async () => {
    const { service, prisma } = buildService();

    await expect(
      service.createPack(projectId, userId, {
        taskPrompt: "Implement checkout",
        taskType: "implementation",
        sourceMode: "document_section",
        seedReference: { type: "brain_node", id: "node-1" },
        budgetPreset: "normal",
        visibility: "internal"
      })
    ).rejects.toMatchObject({ code: "agent_context_seed_type_mismatch", statusCode: 400 });
    expect(prisma.agentContextPack.create).not.toHaveBeenCalled();
  });

  it("redacts source excerpts, provider metadata, and body evidence in redacted responses", () => {
    const { service } = buildService();
    const now = new Date("2026-01-01T00:00:00.000Z");
    const dto = (service as any).toDto({
      id: "44444444-4444-4444-8444-444444444444",
      status: "active",
      title: "Redacted",
      taskPrompt: "Review private evidence",
      taskType: "review",
      sourceMode: "task_prompt",
      seedRefJson: null,
      targetAgentJson: null,
      budgetPreset: "normal",
      visibility: "redacted",
      sectionsJson: {
        mission: { title: "Mission", items: ["Review private evidence"] },
        currentAcceptedTruth: { title: "Current accepted truth", items: ["Private customer statement should not echo."] },
        relevantSourceEvidence: {
          title: "Relevant source evidence",
          items: [{ title: "Private message", excerpt: "Private customer statement should not echo.", evidenceStatus: "communication_evidence" }]
        },
        implementationConstraints: { title: "Implementation constraints", items: [] },
        relevantImplementationSurfaces: { title: "Relevant implementation surfaces", items: [] },
        openQuestions: { title: "Open questions", items: [] },
        acceptanceChecklist: { title: "Acceptance checklist", items: [] },
        limitations: { title: "Limitations", items: [] }
      },
      bodyMarkdown: "Private customer statement should not echo.",
      sourceCount: 1,
      evidenceCount: 1,
      citationCount: 0,
      openTargetCount: 0,
      tokenEstimate: 100,
      tokenEstimateMethod: "chars_div_4",
      productBrainVersionId: null,
      liveDocVersionId: null,
      documentVersionId: null,
      artifactVersionId: null,
      limitationsJson: [],
      warningsJson: [],
      errorsJson: null,
      generatedAt: now,
      refreshedAt: null,
      archivedAt: null,
      deletedAt: null,
      createdByUserId: userId,
      updatedByUserId: userId,
      createdAt: now,
      updatedAt: now,
      sources: [
        {
          id: "55555555-5555-4555-8555-555555555555",
          sourceType: "communication_message",
          sourceRefType: "communication_message",
          sourceRefId: "66666666-6666-4666-8666-666666666666",
          relationship: "communication_evidence",
          title: "Private message",
          excerpt: "Private customer statement should not echo.",
          summary: null,
          whyItMatters: "Relevant",
          citationJson: null,
          openTargetJson: null,
          evidenceStatus: "communication_evidence",
          confidence: 0.5,
          sortOrder: 0,
          provider: "slack",
          sourceDomain: "communication_messages",
          visibility: "internal",
          createdAt: now
        }
      ]
    });

    expect(dto.bodyMarkdown).not.toContain("Private customer statement should not echo");
    expect(dto.sources[0].excerpt).toBeNull();
    expect(dto.sources[0].provider).toBeNull();
    expect(dto.sources[0].sourceDomain).toBeNull();
    expect(dto.sections.relevantSourceEvidence.items[0].excerpt).toBe("[redacted]");
  });
});

