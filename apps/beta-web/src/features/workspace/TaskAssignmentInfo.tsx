import { ArrowRight, UserRoundCheck } from "lucide-react";
import { FounderAvatar } from "../../components/ui/FounderAvatar";
import { FOUNDERS } from "../company/types";
import type { WorkspaceRecord } from "../../../../../shared/workspace";

export function TaskAssignmentInfo({ record, timezone }: { record: WorkspaceRecord; timezone: string }) {
  const assignedBy = record.assignment?.assignedBy;
  const owner = FOUNDERS.find((founder) => founder.id === record.owner);
  return <div className="pg-task-assignment-info">
    <div className="pg-task-assignment-people"><div><small>Assigned by</small><span>{assignedBy ? <><FounderAvatar person={assignedBy.id} size={27} decorative /><strong>{assignedBy.name}</strong></> : <span className="workspace-muted">Not recorded</span>}</span></div><ArrowRight size={16} /><div><small>Assigned to</small><span>{owner ? <><FounderAvatar person={owner.id} size={27} decorative /><strong>{owner.name}</strong></> : <span className="workspace-muted">Unassigned</span>}</span></div></div>
    {record.assignment?.createdBy && <p><UserRoundCheck size={12} />Created by <strong>{record.assignment.createdBy.name}</strong></p>}
    {record.assignment?.assignedAt && <time dateTime={record.assignment.assignedAt}>Assigned {new Intl.DateTimeFormat(undefined, { timeZone: timezone, dateStyle: "medium", timeStyle: "short" }).format(new Date(record.assignment.assignedAt))}</time>}
    {!record.assignment && <p>Earlier tasks have no recorded assignment history.</p>}
  </div>;
}

export function TaskAssignmentHistory({ record, timezone }: { record: WorkspaceRecord; timezone: string }) {
  if (!record.assignment?.history.length) return null;
  return <section className="workspace-detail-section pg-task-assignment-history"><h3>Assignment history</h3>{[...record.assignment.history].reverse().map((event) => {
    const owner = FOUNDERS.find((founder) => founder.id === event.to);
    return <article className="workspace-history" key={event.id}><time dateTime={event.at}>{new Intl.DateTimeFormat(undefined, { timeZone: timezone, dateStyle: "medium", timeStyle: "short" }).format(new Date(event.at))}</time><p><strong>{event.actor.name}</strong> {event.action === "created" ? owner ? "created and assigned this task to" : "created this task without an assignee" : owner ? "assigned this task to" : "removed the assignee"}{owner && <> <strong>{owner.name}</strong></>}.</p></article>;
  })}</section>;
}
