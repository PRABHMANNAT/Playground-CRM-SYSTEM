import type { TaskActor, WorkspaceRecord } from "./workspace.js";

/** Attribution always comes from the authenticated actor, never editable input. */
export function withTaskAssignment(record: WorkspaceRecord, previous: WorkspaceRecord | undefined, actor: TaskActor, now = new Date().toISOString()): WorkspaceRecord {
  if (previous && previous.owner === record.owner) return { ...record, assignment: previous.assignment };
  const copiedActor = { id: actor.id, name: actor.name };
  return { ...record, assignment: {
    ...(previous?.assignment?.createdBy ? { createdBy: previous.assignment.createdBy } : !previous ? { createdBy: copiedActor } : {}),
    ...(record.owner ? { assignedBy: copiedActor, assignedAt: now } : {}),
    history: [...(previous?.assignment?.history ?? []), { id: crypto.randomUUID(), actor: copiedActor, from: previous?.owner ?? "", to: record.owner, at: now, action: !previous ? "created" as const : record.owner ? "assigned" as const : "unassigned" as const }],
  } };
}
