/** Opt-in real Postgres check. Creates and drops only a randomly named test schema. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { WorkspaceService } from "../src/modules/workspace/service.js";
import { AuditService } from "../src/modules/audit/service.js";
import Fastify, { type FastifyInstance } from "fastify";
import jwtPlugin from "@fastify/jwt";
import { ProjectService } from "../src/modules/projects/service.js";
import { registerWorkspaceRoutes } from "../src/modules/workspace/routes.js";
import { registerSocratesActionRoutes } from "../src/modules/socrates/actions.routes.js";
import { SocratesActionService } from "../src/modules/socrates/actions.service.js";
import { workspaceEvidence } from "../src/modules/workspace/evidence.js";
import { registerWorkspaceAccess, provisionWorkspace } from "../src/modules/workspace/access.js";
const enabled = process.env.PLAYGROUND_PG_TESTS === "1";
const suite = enabled ? describe : describe.skip;
suite("Playground migration and persistence on Postgres", () => {
  const schema = `playground_verify_${randomUUID().replaceAll("-", "")}`;
  const directory = enabled ? mkdtempSync(join(tmpdir(), "playground-pg-")) : "";
  const projectId = randomUUID(), foreignProjectId = randomUUID(), actor = randomUUID(), orgId = randomUUID(), sessionId = randomUUID();
  let app: FastifyInstance; let devId: string; let clientId: string;
  let db: PrismaClient; let admin: PrismaClient; let service: WorkspaceService; let ai: SocratesActionService;
  beforeAll(async () => {
    const base = process.env.PLAYGROUND_TEST_DATABASE_URL ?? `postgresql://${process.env.USER}@localhost:5432/postgres`;
    const url = new URL(base); url.searchParams.set("schema", schema);
    admin = new PrismaClient({ datasources: { db: { url: base } } });
    await admin.$executeRawUnsafe(`CREATE SCHEMA "${schema}"`);
    const source = readFileSync("prisma/schema.prisma", "utf8");
    const allModels = [...source.matchAll(/^model (\w+) \{/gm)].map((m) => m[1]);
    const keep = ["Organization", "User", "Project", "ProjectMember", "ProjectResponsibility", "AuditEvent", "SocratesAction", "SocratesSession", "SocratesMessage", "SocratesSuggestion", "Document", "ProjectCostEntry", "DashboardSnapshot", "ProjectEvent"];
    const blocks = [...source.matchAll(/^(model|enum) (\w+) \{[\s\S]*?^\}/gm)].filter((m) => m[1] === "enum" || keep.includes(m[2])).map((m) => {
      let block = m[0];
      if (m[1] === "model") block = block.split("\n").filter((line) => { const type = line.trim().split(/\s+/)[1]?.replace(/[?\[\]]/g, ""); return line.startsWith("model ") || line === "}" || !line.includes("@relation(") && !allModels.includes(type); }).join("\n");
      if (m[2] === "ProjectResponsibility") block = block.split("\n").filter((line) => !/^\s+(ownerKey|priority|deadline|category|workType|linksJson|version|deletedAt)\s/.test(line) && !line.includes("@@index([projectId, ownerKey") && !line.includes("@@index([projectId, deadline")).join("\n");
      if (["SocratesActionType", "SocratesCitationType", "SocratesOpenTargetType"].includes(m[2])) block = block.split("\n").filter((line) => !/^\s+(workspace_change|project_relationship)$/.test(line) && !(m[2] === "SocratesCitationType" && /^\s+project_event$/.test(line))).join("\n");
      if (m[2] === "DashboardSnapshotScope") block = block.replace("  workspace\n", "");
      return block;
    });
    const modelPath = join(directory, "base.prisma"); writeFileSync(modelPath, `datasource db {\n provider = "postgresql"\n url = env("DATABASE_URL")\n}\n${blocks.join("\n\n")}`);
    const sql = execFileSync("./node_modules/.bin/prisma", ["migrate", "diff", "--from-empty", "--to-schema-datamodel", modelPath, "--script"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: url.toString() } });
    const sqlPath = join(directory, "migration.sql"); writeFileSync(sqlPath, `SET search_path TO "${schema}";\n${sql}\n${readFileSync("prisma/migrations/0042_playground_pipeline_tasks/migration.sql", "utf8")}`);
    const pgUrl = new URL(base); pgUrl.searchParams.delete("schema");
    execFileSync("psql", [pgUrl.toString(), "-v", "ON_ERROR_STOP=1", "-f", sqlPath], { stdio: "pipe" });
    db = new PrismaClient({ datasources: { db: { url: url.toString() } } });
    // Fixture anchors use only test IDs and contain no user data.
    await db.$executeRawUnsafe(`INSERT INTO "${schema}".organizations (id,name,slug,created_at,updated_at) VALUES ($1::uuid,'Test company','test-company',now(),now())`, orgId);
    await db.$executeRawUnsafe(`INSERT INTO "${schema}".users (id,org_id,email,display_name,password_hash,global_role,workspace_role_default,is_active,created_at,updated_at) VALUES ($1::uuid,$2::uuid,'test@example.invalid','Test manager','unused','owner','manager',true,now(),now())`, actor, orgId);
    await db.$executeRawUnsafe(`INSERT INTO "${schema}".projects (id,org_id,name,slug,status,created_by,created_at,updated_at) VALUES ($1::uuid,$2::uuid,'Test project','test-project','active',$3::uuid,now(),now()),($4::uuid,$2::uuid,'Foreign project','foreign-project','active',$3::uuid,now(),now())`, projectId, orgId, actor, foreignProjectId);
    await db.socratesSession.create({ data: { id: sessionId, projectId, userId: actor, pageContext: "dashboard_project" } });
    const audit = new AuditService(db);
    const projects = new ProjectService(db, audit, { enqueue: async () => undefined } as any);
    await db.projectMember.create({ data: { projectId, userId: actor, projectRole: "manager" } });
    for (const role of ["dev", "client"] as const) { const u = await db.user.create({ data: { orgId, email: `${role}@example.invalid`, displayName: role, globalRole: "member", workspaceRoleDefault: role } }); if (role === "dev") devId = u.id; else clientId = u.id; await db.projectMember.create({ data: { projectId, userId: u.id, projectRole: role } }); }
    service = new WorkspaceService(db, projects, audit);
    ai = new SocratesActionService(db, projects, audit, {} as any, {} as any, {} as any, {} as any, {} as any, {} as any, {} as any, service);
    app = Fastify(); await app.register(jwtPlugin, { secret: "local-verification-secret" });
    app.addHook("onRequest", async (request) => { request.appContext = { prisma: db, services: { workspaceService: service, socratesActionService: ai } } as any; });
    await app.register(registerWorkspaceRoutes, { prefix: "/v1" }); await app.register(registerSocratesActionRoutes, { prefix: "/v1" }); await app.ready();
  }, 30000);
  afterAll(async () => { await app?.close(); await db?.$disconnect(); if (admin) { await admin.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`); await admin.$disconnect(); } rmSync(directory, { recursive: true, force: true }); });
  it("persists records, validates database constraints and reads them after a separate query", async () => {
    const saved = await service.batch(projectId, actor, [{ kind: "relationship", op: "create", values: { name: "Example investor", category: "Investor", owner: "adhiraj", followUpDate: "2026-11-30" } }, { kind: "task", op: "create", values: { name: "Ship shared pipeline", owner: "prabh", category: "Engineering", workType: "Feature", priority: "High" } }]);
    const snapshot = await service.list(projectId, actor); expect(snapshot.relationships[0].id).toBe(saved.records[0].record.id); expect(snapshot.tasks[0]).toMatchObject({ owner: "prabh", priority: "High", workType: "Feature" });
    await expect(db.projectRelationship.update({ where: { id: saved.records[0].record.id }, data: { ownerKey: "foreign-owner" } })).rejects.toThrow();
    await expect(service.list(foreignProjectId, actor)).rejects.toMatchObject({ statusCode: 403 });
  });
  it("rolls back atomic batches and rejects stale concurrent writes", async () => {
    const row = (await service.list(projectId, actor)).relationships[0];
    const updates = await Promise.allSettled(["Contacted", "Converted"].map((status) => service.batch(projectId, actor, [{ kind: "relationship", op: "update", id: row.id, version: row.version, values: { status } }])));
    expect(updates.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const before = await db.projectRelationship.count();
    await expect(service.batch(projectId, actor, [{ kind: "relationship", op: "create", values: { name: "Must roll back" } }, { kind: "relationship", op: "update", id: row.id, version: row.version, values: { notes: "stale" } }])).rejects.toMatchObject({ statusCode: 409 });
    expect(await db.projectRelationship.count()).toBe(before);
  });
  it("authenticates HTTP writes and enforces membership and manager permissions", async () => {
    const url = `/v1/projects/${projectId}/workspace/records/batch`;
    const payload = { operations: [{ kind: "relationship", op: "create", values: { name: "HTTP persisted contact" } }] };
    const token = (id: string) => ({ authorization: `Bearer ${app.jwt.sign({ userId: id, orgId, typ: "access" })}` });
    expect((await app.inject({ method: "POST", url, payload })).statusCode).toBe(401);
    expect((await app.inject({ method: "POST", url, payload, headers: token(devId) })).statusCode).toBe(403);
    expect((await app.inject({ method: "GET", url: `/v1/projects/${projectId}/workspace/records`, headers: token(clientId) })).statusCode).toBe(403);
    expect((await app.inject({ method: "GET", url: `/v1/projects/${foreignProjectId}/workspace/records`, headers: token(actor) })).statusCode).toBe(403);
    const saved = await app.inject({ method: "POST", url, payload, headers: token(actor) }); expect(saved.statusCode).toBe(200);
    const listed = await app.inject({ method: "GET", url: `/v1/projects/${projectId}/workspace/records`, headers: token(devId) }); expect(listed.statusCode).toBe(200); expect(listed.json().data.relationships.some((r: any) => r.name === "HTTP persisted contact")).toBe(true);
  });
  it("persists approved proposals and undo with row locks and audit", async () => {
    const row = (await service.list(projectId, actor)).tasks[0];
    const proposal = await ai.createAction(projectId, sessionId, actor, { actionType: "workspace_change", label: "Complete task", payload: { operations: [{ kind: "task", op: "update", id: row.id, version: row.version, values: { status: "Done" } }] } });
    await Promise.all([ai.applyAction(projectId, proposal.id, actor), ai.applyAction(projectId, proposal.id, actor)]);
    expect((await service.list(projectId, actor)).tasks[0].status).toBe("Done");
    await ai.undoWorkspaceAction(projectId, proposal.id, actor); expect((await service.list(projectId, actor)).tasks[0].status).toBe("To do");
    expect(await db.auditEvent.count({ where: { projectId, eventType: "socrates_action_applied" } })).toBe(1);
  });
  it("retrieves authorised records and isolates exact metric evidence from dashboard caches", async () => {
    const task = (await service.list(projectId, actor)).tasks[0];
    const evidence = await workspaceEvidence(db, projectId, { page: "dashboard", founder: "adhiraj" }, "What should Prabh prioritise?");
    expect(evidence.some((e) => e.id === task.id)).toBe(true);
    const stats = evidence.find((e) => e.sourceType === "dashboard_snapshot")!;
    expect(JSON.parse(stats.content).counts.prabh.task_open).toBe(1);
    expect(await db.dashboardSnapshot.findUnique({ where: { id: stats.id } })).toMatchObject({ projectId, scope: "workspace" });
    expect(await db.dashboardSnapshot.count({ where: { scope: "project" } })).toBe(0);
    await expect(workspaceEvidence(db, foreignProjectId, { page: "tasks", selection: { kind: "task", ids: [task.id], columns: ["status"] } }, "Analyse this task")).rejects.toMatchObject({ statusCode: 422 });
    const deleted = await service.batch(projectId, actor, [{ kind: "task", op: "delete", id: task.id, version: task.version }]);
    await expect(workspaceEvidence(db, projectId, { page: "tasks", selection: { kind: "task", ids: [task.id], columns: [] } }, "Analyse deleted task")).rejects.toMatchObject({ statusCode: 422 });
    await service.batch(projectId, actor, deleted.undo);
  });

  it("provisions one persistent shared workspace under concurrent startup", async () => {
    const env = { WORKSPACE_SLUG: "login-free-test", WORKSPACE_NAME: "Test workspace" };
    const [first, second] = await Promise.all([provisionWorkspace(db, env), provisionWorkspace(db, env)]);
    expect(first.project.id).toBe(second.project.id);
    expect(first.user.id).toBe(second.user.id);
    expect(await db.user.count({ where: { orgId: first.user.orgId } })).toBe(1);
    expect(await db.projectRelationship.count({ where: { projectId: first.project.id } })).toBe(0);
    expect(await db.projectResponsibility.count({ where: { projectId: first.project.id } })).toBe(0);
  });

  it("opens and saves without tokens while enforcing workspace, host and origin boundaries", async () => {
    const localApp = Fastify();
    const context = { prisma: db, env: { AUTH_MODE: "workspace", WORKSPACE_SLUG: "login-free-test", WORKSPACE_NAME: "Test workspace", APP_BASE_URL: "http://127.0.0.1:3000", CORS_ALLOWED_ORIGINS: "http://127.0.0.1:5173", STORAGE_DRIVER: "local" }, services: { workspaceService: service } } as any;
    localApp.decorate("appContext", context);
    localApp.addHook("onRequest", async (request) => { request.appContext = context; });
    await localApp.register(jwtPlugin, { secret: "local-verification-secret" });
    await localApp.register(registerWorkspaceAccess);
    await localApp.register(registerWorkspaceRoutes, { prefix: "/v1" });
    const headers = { host: "127.0.0.1:3000" };
    try {
      const first = await localApp.inject({ method: "GET", url: "/v1/workspace/bootstrap", headers });
      expect(first.statusCode).toBe(200);
      expect(first.json().data.capabilities.ai.available).toBe(false);
      const project = first.json().data.project.id;
      const url = `/v1/projects/${project}/workspace/records/batch`;
      const payload = { operations: [{ kind: "task", op: "create", values: { name: "Persistent without login", owner: "prabh" } }] };
      const saved = await localApp.inject({ method: "POST", url, payload, headers });
      expect(saved.statusCode).toBe(200);
      const again = await provisionWorkspace(db, context.env);
      expect((await service.list(again.project.id, again.user.id)).tasks[0].name).toBe("Persistent without login");
      expect((await localApp.inject({ method: "POST", url, payload, headers: { ...headers, origin: "https://untrusted.example" } })).statusCode).toBe(403);
      expect((await localApp.inject({ method: "GET", url: "/v1/workspace/bootstrap", headers: { host: "untrusted.example" } })).statusCode).toBe(403);
      expect((await localApp.inject({ method: "GET", url: `/v1/projects/${projectId}/workspace/records`, headers })).statusCode).toBe(403);
      expect((await localApp.inject({ method: "POST", url: "/v1/auth/signup", payload: {}, headers })).statusCode).toBe(404);
      expect((await localApp.inject({ method: "POST", url: `/v1/projects/${project}/members`, payload: {}, headers })).statusCode).toBe(403);
    } finally { await localApp.close(); }
  });
});
