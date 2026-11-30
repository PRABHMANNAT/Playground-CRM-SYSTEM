import { describe, it, expect, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { batchSchema, workspaceContextSchema, workspaceProposalSchema } from "../src/modules/workspace/schemas.js";
import { WorkspaceService } from "../src/modules/workspace/service.js";
import { SocratesActionService } from "../src/modules/socrates/actions.service.js";
import { duplicateGroups, workspaceMetrics, type RecordPatch, type WorkspaceRecord } from "../shared/workspace.js";
import { parseDelimited, encodeDelimited } from "../shared/spreadsheet.js";
import { takeSseFrames } from "../shared/sse.js";
import { jsonStringPrefix } from "../src/lib/ai/json-stream.js";
const projectId = randomUUID(); const otherProject = randomUUID(); const actor = randomUUID();
function dependencies() {
  let rows = new Map<string, any>(); let actions = new Map<string, any>(); let queue = Promise.resolve();
  const events: any[] = [];
  const delegate = {
    create: vi.fn(async ({ data }: any) => { const row = { id: randomUUID(), name: "", company: "", contact: "", category: "Customer", status: "New", ownerKey: "", lastContacted: null, nextAction: "", followUpDate: null, notes: "", linksJson: [], version: 1, deletedAt: null, createdAt: new Date(), updatedAt: new Date(), ...data }; rows.set(row.id, row); return row; }),
    update: vi.fn(async ({ where, data }: any) => { const row = { ...rows.get(where.id), ...data }; rows.set(row.id, row); return row; }),
    findFirst: vi.fn(async ({ where }: any) => { const r = rows.get(where.id); return r && r.projectId === where.projectId ? r : null; }),
    updateMany: vi.fn(async ({ where, data }: any) => { const row = rows.get(where.id); if (!row || row.projectId !== where.projectId || row.version !== where.version) return { count: 0 }; rows.set(row.id, { ...row, ...data, version: row.version + 1, updatedAt: new Date() }); return { count: 1 }; }),
  };
  const prisma: any = { projectRelationship: delegate, projectResponsibility: delegate,
    user: { findUniqueOrThrow: vi.fn(async () => ({ id: actor, displayName: "Test founder" })) },
    project: { findUniqueOrThrow: vi.fn(async () => ({ orgId: "org" })), findUnique: vi.fn(async () => ({ orgId: "org" })) },
    document: { findFirst: vi.fn(async () => null) },
    auditEvent: { create: vi.fn(async ({ data }: any) => { events.push(data); return data; }) },
    socratesSession: { findFirst: vi.fn(async () => ({ id: "session" })) },
    socratesSuggestion: { deleteMany: vi.fn(async () => ({ count: 0 })) },
    socratesAction: {
      create: vi.fn(async ({ data }: any) => { const r = { id: randomUUID(), createdAt: new Date(), updatedAt: new Date(), appliedAt: null, rejectedAt: null, ...data }; actions.set(r.id, r); return r; }),
      findFirst: vi.fn(async ({ where }: any) => { const r = actions.get(where.id); return r?.projectId === where.projectId ? r : null; }),
      update: vi.fn(async ({ where, data }: any) => { const r = { ...actions.get(where.id), ...data }; actions.set(r.id, r); return r; }),
    },
    $queryRaw: vi.fn(async () => []),
    $transaction: vi.fn((callback: (tx: any) => Promise<any>) => {
      const run = queue.then(async () => { const before = structuredClone(rows); const beforeActions = structuredClone(actions); const count = events.length; try { return await callback(prisma); } catch (e) { rows = before; actions = beforeActions; events.splice(count); throw e; } }); queue = run.catch(() => {}); return run;
    }),
  };
  const projects: any = { ensureProjectMemberCanUseSocrates: vi.fn(), ensureProjectMemberCanManageTeamContext: vi.fn(), ensureProjectMemberCanViewProjectAudit: vi.fn() };
  const audit: any = { record: vi.fn(), recordWithClient: vi.fn(async (tx, input) => tx.auditEvent.create({ data: input })) };
  const service = new WorkspaceService(prisma, projects, audit);
  const ai = new SocratesActionService(prisma, projects, audit, {} as any, {} as any, {} as any, {} as any, {} as any, {} as any, {} as any, service);
  return { service, ai, prisma, projects, events };
}
describe("Shared company records", () => {
  it("validates fields, real dates, owner choices and existing versions", () => {
    for (const values of [{ name: "A", category: "Random" }, { name: "A", owner: "admin" }, { name: "A", followUpDate: "2026-02-30" }, { name: "A", injected: true }]) expect(batchSchema.safeParse({ operations: [{ kind: "relationship", op: "create", values }] }).success).toBe(false);
    expect(batchSchema.safeParse({ operations: [{ kind: "task", op: "update", id: randomUUID(), values: { status: "Done" } }] }).success).toBe(false);
    expect(workspaceProposalSchema.safeParse({ operations: [{ kind: "task", op: "delete", id: randomUUID(), version: 1 }] }).success).toBe(false);
  });
  it("saves, audits, undoes and restores records in one scoped transaction", async () => {
    const { service, events } = dependencies();
    const created = await service.batch(projectId, actor, [{ kind: "relationship", op: "create", values: { name: "Example contact", owner: "veer" } }]);
    const record = created.records[0].record;
    const updated = await service.batch(projectId, actor, [{ kind: "relationship", op: "update", id: record.id, version: record.version, values: { status: "Contacted" } }]);
    expect(updated.records[0].record.status).toBe("Contacted"); expect(updated.undo[0].values).toEqual({ status: "New" }); expect(events).toHaveLength(2);
    const undone = await service.batch(projectId, actor, updated.undo); expect(undone.records[0].record.status).toBe("New");
    const removed = await service.batch(projectId, actor, [{ kind: "relationship", op: "delete", id: record.id, version: undone.records[0].record.version }]);
    const restored = await service.batch(projectId, actor, removed.undo); expect(restored.records[0].deleted).toBe(false);
  });
  it("moves tasks independently of due dates and protects locked dates", async () => {
    const { service } = dependencies();
    const created = await service.batch(projectId, actor, [{
      kind: "task", op: "create", values: { name: "Plan a task", deadline: "2026-12-03" },
    }]);
    const task = created.records[0].record;
    expect(task.plannedDate).toBe("");
    const update = (version: number, values: RecordPatch) => service.batch(projectId, actor, [{
      kind: "task", op: "update", id: task.id, version, values,
    }]);
    await expect(update(task.version, { planLocked: true })).rejects.toMatchObject({ code: "task_plan_date_required" });
    const planned = await update(task.version, { plannedDate: "2026-12-01" });
    const locked = await update(planned.records[0].record.version, { planLocked: true });
    const lockedTask = locked.records[0].record;
    expect(lockedTask).toMatchObject({ plannedDate: "2026-12-01", deadline: "2026-12-03", planLocked: true });
    await expect(update(lockedTask.version, { plannedDate: "2026-12-02" })).rejects.toMatchObject({ code: "task_plan_locked" });
    await expect(update(lockedTask.version, { plannedDate: "" })).rejects.toMatchObject({ code: "task_plan_locked" });
    const unlocked = await service.batch(projectId, actor, locked.undo);
    const moved = await update(unlocked.records[0].record.version, { plannedDate: "2026-12-02" });
    expect(moved.records[0].record).toMatchObject({ plannedDate: "2026-12-02", deadline: "2026-12-03" });
  });
  it("rejects stale edits and cross-workspace IDs without writing", async () => {
    const { service, events } = dependencies();
    const result = await service.batch(projectId, actor, [{ kind: "relationship", op: "create", values: { name: "Private" } }]); const record = result.records[0].record;
    await expect(service.batch(otherProject, actor, [{ kind: "relationship", op: "update", id: record.id, version: 1, values: { name: "Leak" } }])).rejects.toMatchObject({ statusCode: 404 });
    await expect(service.batch(projectId, actor, [{ kind: "relationship", op: "update", id: record.id, version: 9, values: { name: "Stale" } }])).rejects.toMatchObject({ statusCode: 409 }); expect(events).toHaveLength(1);
  });
  it("rolls back an entire paste when any row conflicts", async () => {
    const { service, events } = dependencies(); const result = await service.batch(projectId, actor, [{ kind: "relationship", op: "create", values: { name: "Existing" } }]);
    await expect(service.batch(projectId, actor, [{ kind: "relationship", op: "create", values: { name: "Should roll back" } }, { kind: "relationship", op: "update", id: result.records[0].record.id, version: 4, values: { name: "No" } }])).rejects.toThrow(); expect(events).toHaveLength(1);
  });
  it("rechecks permissions and linked record scope on every mutation", async () => {
    const { service, projects, prisma } = dependencies(); projects.ensureProjectMemberCanManageTeamContext.mockRejectedValueOnce(new Error("Denied"));
    await expect(service.batch(projectId, actor, [{ kind: "relationship", op: "create", values: { name: "No access" } }])).rejects.toThrow("Denied"); expect(prisma.$transaction).not.toHaveBeenCalled();
    await expect(service.batch(projectId, actor, [{ kind: "relationship", op: "create", values: { name: "Foreign reference", links: [{ type: "document", id: randomUUID() }] } }])).rejects.toMatchObject({ statusCode: 422 });
    expect(prisma.document.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ projectId }) }));
  });
  it("requires approval, applies once, and supports conflict-safe AI undo", async () => {
    const { service, ai, prisma } = dependencies();
    const created = await service.batch(projectId, actor, [{ kind: "relationship", op: "create", values: { name: "Review me" } }]); const record = created.records[0].record;
    const action = await ai.createAction(projectId, "session", actor, { actionType: "workspace_change", label: "Mark contact as contacted", payload: { operations: [{ kind: "relationship", op: "update", id: record.id, version: 1, values: { status: "Contacted" } }] } });
    expect(prisma.projectRelationship.updateMany).not.toHaveBeenCalled();
    expect((action.result as any).before[0].values).toEqual({ status: "New" });
    await ai.applyAction(projectId, action.id, actor); await ai.applyAction(projectId, action.id, actor); expect(prisma.projectRelationship.updateMany).toHaveBeenCalledTimes(1);
    await ai.undoWorkspaceAction(projectId, action.id, actor); await ai.undoWorkspaceAction(projectId, action.id, actor); expect(prisma.projectRelationship.updateMany).toHaveBeenCalledTimes(2);
  });
  it("cannot apply a rejected proposal or overwrite later human edits on undo", async () => {
    const { service, ai } = dependencies(); const created = await service.batch(projectId, actor, [{ kind: "relationship", op: "create", values: { name: "Record" } }]); const id = created.records[0].record.id;
    const draft = () => ai.createAction(projectId, "session", actor, { actionType: "workspace_change", label: "Update status", payload: { operations: [{ kind: "relationship", op: "update", id, version: 1, values: { status: "Contacted" } }] } });
    const rejected = await draft(); await ai.rejectAction(projectId, rejected.id, actor, {}); await expect(ai.applyAction(projectId, rejected.id, actor)).rejects.toMatchObject({ statusCode: 409 });
    const approved = await draft(); await ai.applyAction(projectId, approved.id, actor);
    await service.batch(projectId, actor, [{ kind: "relationship", op: "update", id, version: 2, values: { notes: "Human update" } }]);
    await expect(ai.undoWorkspaceAction(projectId, approved.id, actor)).rejects.toMatchObject({ statusCode: 409 });
  });
  it("drops generated contact details not present in supplied evidence", async () => {
    const { ai, prisma } = dependencies(); const actions = await ai.createActionsFromSocratesAnswer({ projectId, actorUserId: actor, sessionId: "session", messageId: "message", supportedEvidenceText: "An investor, name unknown", suggestedActions: [{ type: "workspace_change", label: "New investor", requiresConfirmation: true, payload: { operations: [{ kind: "relationship", op: "create", values: { name: "Invented", contact: "invented@example.com" } }] } }] }); expect(actions).toEqual([]); expect(prisma.socratesAction.create).not.toHaveBeenCalled();
  });
});
describe("Spreadsheet and contextual transport", () => {
  it("roundtrips quoted CSV, newlines, BOM and tabs", () => { const rows = [["Name", "Notes"], ['A, "B"', "line 1\nline 2"], ["C", ""]]; expect(parseDelimited(`\uFEFF${encodeDelimited(rows)}`)).toEqual(rows); expect(parseDelimited("A\tB\r\nC\tD", "\t")).toEqual([["A", "B"], ["C", "D"]]); expect(() => parseDelimited('"Unclosed')).toThrow(); });
  it("neutralises spreadsheet formula injection on exports", () => { expect(encodeDelimited([["=HYPERLINK(1)", " +CMD", "Normal"]])).toBe("'=HYPERLINK(1),' +CMD,Normal"); });
  it("detects duplicates without conflating unrelated names", () => { const row = (id: string, name: string, company: string, contact: string) => ({ id, name, company, contact } as WorkspaceRecord); expect(duplicateGroups([row("1", "A", "One", "a@example.com"), row("2", "B", "Two", "A@EXAMPLE.COM"), row("3", "A", "Three", "")])).toEqual([["1", "2"]]); });
  it("calculates metrics from records and owners, including overdue and engineering work", () => { const task = (owner: string, status: string, workType: string, deadline: string) => ({ owner, status, workType, deadline, category: "Engineering" } as WorkspaceRecord); const metrics = workspaceMetrics({ relationships: [], tasks: [task("prabh", "Blocked", "Bug", "2026-11-27"), task("veer", "To do", "Feature", "2026-11-20"), task("prabh", "Done", "Feature", "2026-11-01")], truncated: false }, "prabh", "2026-11-28"); expect(metrics).toMatchObject({ outstanding: 1, overdue: 1, bugs: 1, blocked: 1, features: 0 }); });
  it("bounds and validates selected IDs and rejects untrusted record bodies", () => { expect(workspaceContextSchema.safeParse({ page: "pipeline", selection: { kind: "relationship", ids: ["foreign text"], columns: [] } }).success).toBe(false); expect(workspaceContextSchema.safeParse({ page: "pipeline", records: [{ secret: "x" }] }).success).toBe(false); });
  it("reassembles split SSE events without losing deltas", () => { const first = takeSseFrames('event: delta\ndata: {"text":"A"}\n\nevent: do'); expect(first.events).toEqual([{ event: "delta", data: { text: "A" } }]); const last = takeSseFrames(first.rest + 'ne\ndata: {"answer_md":"A"}\n\n'); expect(last.events[0].event).toBe("done"); });
  it("streams JSON string prefixes without leaking escapes or subsequent fields", () => { expect(jsonStringPrefix('{"answer_md":"Hello\\nworld\\u263', "answer_md")).toBe("Hello\nworld"); expect(jsonStringPrefix('{"answer_md":"Hello\\nworld\\u263A", "citations":[]}', "answer_md")).toBe("Hello\nworld☺"); expect(jsonStringPrefix('{"answer_md":"Hi \\uD83D', "answer_md")).toBe("Hi "); });
});
