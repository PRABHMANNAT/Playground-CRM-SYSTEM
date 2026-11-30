import { z } from "zod";
import { OWNERS, PRIORITIES, RELATIONSHIP_CATEGORIES, RELATIONSHIP_STATUSES, TASK_CATEGORIES, TASK_STATUSES, WORK_TYPES } from "../../../shared/workspace.js";
const date = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((v) => { const d = new Date(`${v}T00:00:00Z`); return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v; }, "Invalid date")]);
export const linkSchema = z.object({ type: z.enum(["relationship", "task", "document", "meeting", "decision", "context"]), id: z.string().uuid() }).strict();
const common = { name: z.string().trim().min(1).max(200), owner: z.enum(["", ...OWNERS]), notes: z.string().max(10000), links: z.array(linkSchema).max(100) };
export const relationshipValues = z.object({ ...common, company: z.string().max(200), contact: z.string().max(500), category: z.union([z.enum(RELATIONSHIP_CATEGORIES), z.string().regex(/^custom-[a-f0-9-]{36}$/)]), status: z.enum(RELATIONSHIP_STATUSES), lastContacted: date, nextAction: z.string().max(2000), followUpDate: date }).partial().strict();
export const taskValues = z.object({
  ...common, category: z.enum(TASK_CATEGORIES), status: z.enum(TASK_STATUSES),
  priority: z.enum(PRIORITIES), deadline: date, workType: z.enum(WORK_TYPES),
  plannedDate: date.refine((value) => !value.startsWith("0000"), "Invalid planned date"),
  planLocked: z.boolean()
}).partial().strict();
export const operationSchema = z.object({ kind: z.enum(["relationship", "task"]), op: z.enum(["create", "update", "delete", "restore"]), id: z.string().uuid().optional(), version: z.number().int().positive().optional(), values: z.record(z.unknown()).optional() }).strict().superRefine((op, ctx) => {
  if (op.op !== "create" && (!op.id || !op.version)) ctx.addIssue({ code: "custom", message: "Existing records require an ID and version" });
  if (op.op === "create" && (op.id || op.version)) ctx.addIssue({ code: "custom", message: "New IDs are assigned by the server" });
  const parsed = (op.kind === "task" ? taskValues : relationshipValues).safeParse(op.values ?? {});
  if (!parsed.success) for (const issue of parsed.error.issues) ctx.addIssue({ ...issue, path: ["values", ...issue.path] });
  if (op.op === "create" && !op.values?.name) ctx.addIssue({ code: "custom", message: "A name is required" });
  if (op.op === "update" && !Object.keys(op.values ?? {}).length) ctx.addIssue({ code: "custom", message: "No fields to update" });
  if (["delete", "restore"].includes(op.op) && Object.keys(op.values ?? {}).length) ctx.addIssue({ code: "custom", message: "Delete and restore cannot change fields" });
});
export const batchSchema = z.object({ operations: z.array(operationSchema).min(1).max(200) }).strict().superRefine(({operations}, ctx) => {
  const ids = operations.filter((o) => o.id).map((o) => `${o.kind}:${o.id}`);
  if (new Set(ids).size !== ids.length) ctx.addIssue({ code: "custom", message: "Combine edits to the same record in one operation" });
});
export const workspaceProposalSchema = batchSchema.refine(({operations}) => operations.every((o) => o.op === "create" || o.op === "update"), "AI proposals may only create or update records");
export const workspaceContextSchema = z.object({
  page: z.enum(["dashboard", "pipeline", "tasks", "calendar", "socrates", "memory", "meet", "settings"]),
  founder: z.enum(OWNERS).optional(),
  filters: z.object({ owner: z.enum(["", ...OWNERS]).optional(), category: z.string().max(100).optional(), status: z.string().max(100).optional(), query: z.string().max(200).optional(), deadline: z.enum(["", "overdue", "today", "week"]).optional(), workType: z.enum(["", ...WORK_TYPES]).optional() }).strict().optional(),
  selection: z.object({ kind: z.enum(["relationship", "task"]), ids: z.array(z.string().uuid()).max(200), columns: z.array(z.string().max(40)).max(20) }).strict().optional(),
}).strict();
