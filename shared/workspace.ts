/** The company tables, dashboards and Socrates use these same record contracts. */
export const OWNERS = ["adhiraj", "veer", "prabh"] as const;
export const RELATIONSHIP_CATEGORIES = ["Customer", "Investor", "Partner", "Expert", "Tester"] as const;
export const RELATIONSHIP_STATUSES = ["New", "Contacted", "In discussion", "Converted", "Archived / lost"] as const;
export const TASK_STATUSES = ["To do", "In progress", "Blocked", "Done"] as const;
export const TASK_CATEGORIES = ["Strategy", "Growth", "Engineering", "Product", "Operations"] as const;
export const PRIORITIES = ["Low", "Medium", "High", "Urgent"] as const;
export const WORK_TYPES = ["General", "Feature", "Bug", "Release", "Infrastructure"] as const;
export type Owner = typeof OWNERS[number] | "";
export type RecordKind = "relationship" | "task";
export type RecordLink = { type: "relationship" | "task" | "document" | "meeting" | "decision" | "context"; id: string };
export type TaskActor = { id: string; name: string };
export type TaskAssignmentEvent = { id: string; actor: TaskActor; from: Owner; to: Owner; at: string; action: "created" | "assigned" | "unassigned" };
export type TaskAssignment = { createdBy?: TaskActor; assignedBy?: TaskActor; assignedAt?: string; history: TaskAssignmentEvent[] };
export type WorkspaceRecord = {
  id: string; version: number; createdAt: string; updatedAt: string; links: RecordLink[];
  name: string; owner: Owner; status: string; category: string; notes: string;
  company?: string; contact?: string; lastContacted?: string; nextAction?: string; followUpDate?: string;
  priority?: string; deadline?: string; workType?: string;
  plannedDate?: string; planLocked?: boolean;
  /** Read-only attribution. Local preview records it without changing API write payloads. */
  assignment?: TaskAssignment;
};
export type RecordPatch = Partial<Omit<WorkspaceRecord, "id" | "version" | "createdAt" | "updatedAt" | "assignment">>;
export type RecordOperation = { kind: RecordKind; op: "create" | "update" | "delete" | "restore"; id?: string; version?: number; values?: RecordPatch };
export type WorkspaceSnapshot = { relationships: WorkspaceRecord[]; tasks: WorkspaceRecord[]; truncated: boolean; expenses?: Array<{ currency: string; amount: string }>; revenue?: null };
export type WorkspaceBatchResult = { records: Array<{ kind: RecordKind; record: WorkspaceRecord; deleted: boolean }>; undo: RecordOperation[] };
export function taskPlanError(values: RecordPatch, before?: WorkspaceRecord | null) {
  const plannedDate = values.plannedDate ?? before?.plannedDate ?? "";
  const locked = values.planLocked ?? before?.planLocked ?? false;
  if (before?.planLocked && locked && plannedDate !== before.plannedDate) {
    return { status: 409, message: "Unlock the planned date before moving this task.", code: "task_plan_locked" };
  }
  if (locked && !plannedDate) {
    return { status: 422, message: "Plan this task for a date before locking it.", code: "task_plan_date_required" };
  }
  return null;
}
export type WorkspaceContext = {
  page: "dashboard" | "pipeline" | "tasks" | "calendar" | "socrates" | "memory" | "meet" | "settings";
  founder?: string; filters?: { owner?: string; category?: string; status?: string; query?: string; deadline?: string; workType?: string };
  selection?: { kind: RecordKind; ids: string[]; columns: string[] };
};
export function duplicateGroups(rows: WorkspaceRecord[]): string[][] {
  const keys = new Map<string, Set<string>>();
  for (const row of rows) {
    const contact = row.contact?.trim().toLowerCase();
    const name = row.name.trim().toLowerCase();
    const company = row.company?.trim().toLowerCase();
    for (const key of [contact ? `contact:${contact}` : "", name && company ? `name:${name}:${company}` : ""].filter(Boolean)) {
      const group = keys.get(key) ?? new Set<string>(); group.add(row.id); keys.set(key, group);
    }
  }
  return [...keys.values()].filter((g) => g.size > 1).map((g) => [...g]);
}
export function workspaceMetrics(data: WorkspaceSnapshot, owner: Owner, today: string) {
  const tasks = data.tasks.filter((r) => r.owner === owner);
  const relationships = data.relationships.filter((r) => r.owner === owner);
  const active = relationships.filter((r) => r.status !== "Archived / lost");
  const open = tasks.filter((r) => r.status !== "Done");
  return {
    outstanding: open.length, blocked: tasks.filter((r) => r.status === "Blocked").length,
    overdue: open.filter((r) => r.deadline && r.deadline < today).length,
    investors: active.filter((r) => r.category === "Investor").length,
    partners: active.filter((r) => r.category === "Partner").length,
    customers: active.filter((r) => r.category === "Customer").length,
    converted: active.filter((r) => r.status === "Converted").length,
    outreach: active.filter((r) => ["Contacted", "In discussion"].includes(r.status)).length,
    recruitment: active.filter((r) => ["Expert", "Tester"].includes(r.category)).length,
    followUps: active.filter((r) => r.followUpDate && r.followUpDate <= today && r.status !== "Converted").length,
    product: open.filter((r) => r.category === "Product").length,
    marketing: open.filter((r) => r.category === "Growth").length,
    features: open.filter((r) => r.workType === "Feature").length,
    bugs: open.filter((r) => r.workType === "Bug").length,
    releases: open.filter((r) => r.workType === "Release").length,
    infrastructure: open.filter((r) => r.workType === "Infrastructure").length,
  };
}
