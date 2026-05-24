import { describe, expect, it, vi } from "vitest";
import { DEFAULT_AGENT_MARKDOWN_FILES } from "../src/modules/agent-files/default-files.js";
import { AgentFilesService } from "../src/modules/agent-files/service.js";

const projectId = "37e6d602-cc1b-4cc9-bc6c-5547241fbf90";
const orgId = "11111111-1111-4111-8111-111111111111";
const actorUserId = "22222222-2222-4222-8222-222222222222";
const fileSetId = "33333333-3333-4333-8333-333333333333";

function createHarness() {
  const fileSets: any[] = [];
  const files: any[] = [];
  const versions: any[] = [];
  const syncRuns: any[] = [];

  const prisma = {
    project: {
      findUnique: vi.fn(async () => ({
        id: projectId,
        orgId,
        name: "Orchestra Backend",
        description: "Product Brain for humans and agents. OPENAI_API_KEY=sk-testsecret000000000000 DATABASE_URL=postgresql://example"
      }))
    },
    agentMarkdownFileSet: {
      create: vi.fn(async ({ data }: any) => {
        const row = { id: fileSetId, ...data, createdAt: new Date("2026-05-01T00:00:00.000Z"), updatedAt: new Date("2026-05-01T00:00:00.000Z"), archivedAt: null };
        fileSets.push(row);
        return row;
      }),
      findFirst: vi.fn(async ({ where }: any) => {
        const row = fileSets.find((item) => item.id === where.id || item.projectId === where.projectId);
        return row ? { ...row, files: files.filter((file) => file.fileSetId === row.id).sort((a, b) => a.generationOrder - b.generationOrder).map((file) => ({ ...file, versions: versions.filter((version) => version.fileId === file.id).sort((a, b) => b.versionNumber - a.versionNumber).slice(0, 1) })) } : null;
      }),
      findMany: vi.fn(async () => fileSets.map((row) => ({ ...row, files: files.filter((file) => file.fileSetId === row.id) }))),
      update: vi.fn(async ({ where, data }: any) => ({ ...fileSets.find((item) => item.id === where.id), ...data, updatedAt: new Date("2026-05-02T00:00:00.000Z") }))
    },
    agentMarkdownFile: {
      createMany: vi.fn(async ({ data }: any) => {
        data.forEach((item: any, index: number) => files.push({ id: `file-${index + 1}`, ...item, createdAt: new Date("2026-05-01T00:00:00.000Z"), updatedAt: new Date("2026-05-01T00:00:00.000Z"), archivedAt: null }));
        return { count: data.length };
      }),
      findFirst: vi.fn(async ({ where }: any) => {
        const file = files.find((item) => item.id === where.id && item.fileSetId === where.fileSetId);
        return file ? { ...file, versions: versions.filter((version) => version.fileId === file.id).sort((a, b) => b.versionNumber - a.versionNumber).slice(0, 1) } : null;
      })
    },
    agentMarkdownFileVersion: {
      findFirst: vi.fn(async ({ where }: any) => versions.filter((version) => version.fileId === where.fileId).sort((a, b) => b.versionNumber - a.versionNumber)[0] ?? null),
      create: vi.fn(async ({ data }: any) => {
        const row = { id: `version-${versions.length + 1}`, ...data, createdAt: new Date("2026-05-03T00:00:00.000Z") };
        versions.push(row);
        return row;
      }),
      findMany: vi.fn(async ({ where }: any) => versions.filter((version) => version.fileId === where.fileId))
    },
    agentMarkdownSyncRun: {
      create: vi.fn(async ({ data }: any) => {
        const row = { id: `sync-${syncRuns.length + 1}`, ...data, createdAt: new Date("2026-05-03T00:00:00.000Z") };
        syncRuns.push(row);
        return row;
      })
    },
    artifactVersion: {
      findFirst: vi.fn(async ({ where }: any) =>
        where.artifactType === "product_brain"
          ? { id: "brain-v1", projectId, artifactType: "product_brain", versionNumber: 1, status: "accepted", payloadJson: { mission: "Keep Product Brain current." }, changeSummary: "Accepted truth", createdAt: new Date("2026-05-01T00:00:00.000Z") }
          : { id: "live-v1", projectId, artifactType: "live_doc", versionNumber: 1, status: "accepted", payloadJson: { summary: "Live Doc current layer." }, changeSummary: "Current live doc", createdAt: new Date("2026-05-01T00:00:00.000Z") }
      )
    },
    brainNode: { findMany: vi.fn(async () => [{ id: "node-1", title: "Agent safety", summary: "Agents cannot mutate Product Brain.", status: "accepted", createdAt: new Date("2026-05-01T00:00:00.000Z") }]) },
    specChangeProposal: { findMany: vi.fn(async () => [{ id: "change-1", title: "Accepted MCP safety", summary: "MCP is read-only by default.", status: "accepted", acceptedAt: new Date("2026-05-01T00:00:00.000Z") }]) },
    decisionRecord: { findMany: vi.fn(async () => [{ id: "decision-1", title: "Branch safety", statement: "Do not merge main into mvp-v0.", status: "accepted", acceptedAt: new Date("2026-05-01T00:00:00.000Z") }]) },
    projectCodingRequirements: { findMany: vi.fn(async () => [{ id: "coding-1", artifactVersionId: "coding-v1", artifactVersion: { payloadJson: { backend: "Project-scoped APIs only." } } }]) },
    projectDiagram: { findMany: vi.fn(async () => []) },
    projectResponsibility: { findMany: vi.fn(async () => []) },
    projectContextEntry: {
      findMany: vi.fn(async () => [
        {
          id: "ctx-1",
          title: "Manual note",
          body: "Do not guess open questions. OPENAI_API_KEY=sk-testsecret000000000000 DATABASE_URL=postgresql://example"
        }
      ])
    },
    communicationMessage: {
      findMany: vi.fn(async () => [
        { id: "slack-1", provider: "slack", bodyText: "hidden Slack text should not leak", sentAt: new Date("2026-05-01T00:00:00.000Z") },
        { id: "ff-1", provider: "fireflies_ai", bodyText: "Fireflies evidence says preserve citations.", sentAt: new Date("2026-05-01T00:00:00.000Z") }
      ])
    },
    agentContextPack: { findMany: vi.fn(async () => [{ id: "pack-1", title: "MCP pack", taskPrompt: "Implement safely.", generatedAt: new Date("2026-05-01T00:00:00.000Z") }]) },
    agentRun: { findMany: vi.fn(async () => [{ id: "run-1", taskTitle: "Codex implementation", provider: "codex", status: "completed", branchName: "feature/x", humanReviewResult: "unreviewed", risksFoundJson: ["Needs tests"], followUpQuestionsJson: ["Should docs be updated?"], createdAt: new Date("2026-05-02T00:00:00.000Z") }]) },
    agentQualityReview: { findMany: vi.fn(async () => [{ id: "review-1", reviewType: "agent_run_review", scoreLabel: "usable_with_warnings", recommendation: "needs_human_review", summary: "Review aid only.", findingsJson: [{ type: "test_gap", severity: "high", summary: "Tests not recorded." }], openQuestionsJson: ["Verify tests."], carryForwardNotesJson: ["Do not treat review as truth."], createdAt: new Date("2026-05-03T00:00:00.000Z") }]) },
    dashboardSnapshot: { findFirst: vi.fn(async () => null) }
  };
  const projectService = { ensureProjectAccess: vi.fn(async () => ({ projectRole: "manager", isActive: true })) };
  const auditService = { record: vi.fn(async () => undefined) };
  const service = new AgentFilesService(
    prisma as any,
    { MVP_MODE: true, MVP_ENABLED_COMMUNICATION_PROVIDERS: ["manual_import", "fireflies_ai"] } as any,
    projectService as any,
    auditService as any
  );
  return { service, prisma, auditService, files, versions, syncRuns };
}

describe("Product Brain Agent Files foundation", () => {
  it("defines exactly seven default generated Markdown files", () => {
    expect(DEFAULT_AGENT_MARKDOWN_FILES.map((file) => file.filePath)).toEqual([
      "AGENTS.md",
      "ORCHESTRA_CONTEXT.md",
      "docs/orchestra/PRODUCT_BRAIN.md",
      "docs/orchestra/CODING_REQUIREMENTS.md",
      "docs/orchestra/OPEN_QUESTIONS.md",
      "docs/orchestra/AGENT_MEMORY.md",
      "docs/orchestra/DRIFT_AND_REVIEW.md"
    ]);
  });

  it("previews MVP-safe generated files without persisting versions or leaking disabled providers", async () => {
    const { service, prisma, auditService, versions } = createHarness();
    const fileSet = await service.createDefaultFileSet(projectId, actorUserId, {});
    const preview = await service.previewFileSet(projectId, fileSet.id, actorUserId, { includeContent: true });

    expect(preview.files).toHaveLength(7);
    expect(preview.files.find((file: any) => file.filePath === "AGENTS.md")?.contentMarkdown).toContain("Do not merge main into mvp-v0");
    expect(JSON.stringify(preview)).not.toContain("hidden Slack text");
    expect(JSON.stringify(preview)).not.toContain("sk-testsecret");
    expect(JSON.stringify(preview)).not.toContain("DATABASE_URL=");
    expect(preview.limitations).toEqual(expect.arrayContaining([expect.stringContaining("does not write to GitHub")]));
    expect(versions).toHaveLength(0);
    expect(prisma.agentMarkdownSyncRun.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ mode: "preview" }) }));
    expect(auditService.record).toHaveBeenCalledWith(expect.objectContaining({ eventType: "agent_file.secret_like_content_redacted_or_blocked" }));
    expect(auditService.record).toHaveBeenCalledWith(expect.objectContaining({ eventType: "agent_file.previewed" }));
  });

  it("keeps MVP provider gating even when a request tries to override the branch profile", async () => {
    const { service } = createHarness();
    const fileSet = await service.createDefaultFileSet(projectId, actorUserId, { branchProfile: "main" });
    const preview = await service.previewFileSet(projectId, fileSet.id, actorUserId, { branchProfile: "main", includeContent: true });

    expect(fileSet.branchProfile).toBe("mvp-v0");
    expect(preview.branchProfile).toBe("mvp-v0");
    expect(JSON.stringify(preview)).not.toContain("hidden Slack text");
    expect(preview.warnings).toEqual(expect.arrayContaining([expect.stringContaining("MVP mode excludes hidden advanced providers")]));
  });

  it("generates and persists one version for every default file with content hashes and truth warnings", async () => {
    const { service, versions } = createHarness();
    const fileSet = await service.createDefaultFileSet(projectId, actorUserId, {});
    const generated = await service.generateFileSet(projectId, fileSet.id, actorUserId, { includeContent: true });

    expect(generated.files).toHaveLength(7);
    expect(versions).toHaveLength(7);
    expect(generated.noRepoWrite).toBe(true);
    expect(generated.files.every((file: any) => /^[a-f0-9]{64}$/.test(file.contentHash))).toBe(true);
    expect(generated.files.find((file: any) => file.filePath.endsWith("AGENT_MEMORY.md"))?.contentMarkdown).toContain("implementation evidence, not Product Brain truth");
  });
});
