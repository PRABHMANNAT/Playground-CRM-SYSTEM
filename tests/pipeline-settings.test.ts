import Fastify from "fastify";
import jwt from "@fastify/jwt";
import { afterEach, describe, expect, it, vi } from "vitest";
import { registerPipelineRoutes } from "../src/modules/workspace/pipeline.js";
import { applyPipelineChange, emptyPipelineSettings, type PipelineApplicationDraft } from "../shared/pipeline.js";
import { relationshipValues } from "../src/modules/workspace/schemas.js";

const projectId = "c73d4275-cbd0-45da-8c64-1bd1b82e3ebc";
const id = "26ea5943-6216-4839-9b1e-67524720f700";
const draft: PipelineApplicationDraft = {
  name: "Pilot accelerator", region: "Australia", url: "https://example.test/apply", deadline: "2027-02-02",
  owner: "prabh", stage: "Preparing", notes: "Draft answers", checklist: ["eligibility"],
};

describe("Pipeline category identity and tracking", () => {
  it("keeps the same record key through rename, archive, and restore", () => {
    const created = applyPipelineChange(emptyPipelineSettings(), { action: "addCategory", label: "Pilots" }, id);
    const key = created.categories.at(-1)!.key;
    expect(relationshipValues.parse({ category: key }).category).toBe(key);
    const renamed = applyPipelineChange(created, { action: "renameCategory", key, label: "Design partners" }, id);
    const archived = applyPipelineChange(renamed, { action: "archiveCategory", key }, id);
    expect(archived.categories.at(-1)).toEqual({ key, label: "Design partners", archived: true });
    const restored = applyPipelineChange(archived, { action: "restoreCategory", key }, id);
    expect(restored.categories.at(-1)).toEqual({ key, label: "Design partners", archived: false });
  });

  it("rejects tab conflicts and prevents duplicate saved applications", () => {
    const fresh = emptyPipelineSettings();
    for (const label of [" accelerators ", "customers", "customer"]) {
      expect(() => applyPipelineChange(fresh, { action: "addCategory", label }, id)).toThrow(/already in use/);
    }
    const application = { ...draft, programId: "pilot-accelerator" };
    const added = applyPipelineChange(fresh, { action: "saveApplication", application }, id);
    expect(() => applyPipelineChange(added, { action: "saveApplication", application }, projectId)).toThrow(/already tracked/);
    const updated = applyPipelineChange(added, { action: "saveApplication", id, application: { ...application, stage: "Submitted" } }, projectId);
    expect(updated.applications).toEqual([{ ...application, stage: "Submitted", id }]);
  });
});

describe("Pipeline settings API", () => {
  const app = Fastify();
  afterEach(async () => app.close());

  it("protects writes and detects stale edits while returning shared state", async () => {
    const orgId = projectId;
    let row: { revision: number; data: unknown } | null = null;
    const model = {
      findUnique: vi.fn(async () => row),
      create: vi.fn(async ({ data }) => { row = data; }),
      updateMany: vi.fn(async ({ data, where }) => {
        if (row?.revision !== where.revision) return { count: 0 };
        row = data;
        return { count: 1 };
      }),
    };
    const editPermission = vi.fn(async (_project: string, _actor: string) => {});
    await app.register(jwt, { secret: "pipeline-tests-only" });
    const context = {
      env: { AUTH_MODE: "jwt" },
      prisma: {
        user: { findFirst: vi.fn(async ({ where }) => ({ id: where.id, orgId, workspaceRoleDefault: "manager", globalRole: "org_admin", sessionVersion: 0 })) },
        projectPipelineSettings: model,
      },
      services: { projectService: { ensureProjectMemberCanUseSocrates: vi.fn(), ensureProjectMemberCanManageTeamContext: editPermission } },
    };
    app.decorate("appContext", context as never);
    app.addHook("onRequest", async (request) => { request.appContext = context as never; });
    app.setErrorHandler((error, _request, reply) => reply.code(error instanceof Error && 'statusCode' in error ? Number(error.statusCode) : 400).send({ message: error instanceof Error ? error.message : String(error) }));
    await registerPipelineRoutes(app);
    const url = `/projects/${projectId}/workspace/pipeline`;
    const headersFor = (userId: string) => ({ authorization: `Bearer ${app.jwt.sign({ userId, orgId, typ: "access" })}` });
    const headers = headersFor(id);
    expect((await app.inject({ url })).statusCode).toBe(401);
    const write = (revision: number, change: unknown) => app.inject({ method: "PATCH", url, headers, payload: { revision, change } });
    expect((await write(0, { action: "saveApplication", application: { ...draft, url: "javascript:alert(1)" } })).statusCode).toBe(400);
    const added = await write(0, { action: "addCategory", label: "Pilots" });
    expect(added.statusCode).toBe(200);
    expect(editPermission).toHaveBeenCalledWith(projectId, id);
    expect((await write(0, { action: "addCategory", label: "Stale" })).statusCode).toBe(409);
    const saved = await write(1, { action: "saveApplication", application: draft });
    expect(saved.statusCode).toBe(200);
    const shared = await app.inject({ url, headers: headersFor(projectId) });
    expect(shared.json().data).toMatchObject({ revision: 2, applications: [draft] });
  });
});
