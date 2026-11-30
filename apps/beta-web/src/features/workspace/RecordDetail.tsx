import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { X, Plus, Link2 } from "lucide-react";
import { useCompany } from "../company/CompanyContext";
import { useRecords } from "./RecordsContext";
import { apiJson } from "../../lib/api";
import { fieldValue, optionLabel, parseCell, WORK_TYPE_COLUMN, type Column } from "./columns";
import type { RecordKind, RecordLink, WorkspaceRecord } from "../../../../../shared/workspace";
import { TaskAssignmentHistory, TaskAssignmentInfo } from "./TaskAssignmentInfo";
import { FOUNDERS } from "../company/types";
type History = { id: string; eventType: string; createdAt: string; payloadJson: { note?: string; before?: { status?: string }; after?: { status?: string } } };
export function RecordDetail({ kind, record, columns, onClose }: { kind: RecordKind; record: WorkspaceRecord; columns: Column[]; onClose: () => void }) {
  const { projectId, preview, documents, calendar, proposals, knowledge, timezone } = useCompany(); const records = useRecords();
  const [history, setHistory] = useState<History[]>([]); const [note, setNote] = useState(""); const [error, setError] = useState(""); const [version, setVersion] = useState(0); const [busy, setBusy] = useState(false);
  const [linkValue, setLinkValue] = useState("");
  useEffect(() => {
    const controller = new AbortController(); setHistory([]); setError(""); setNote("");
    if (!preview) apiJson<History[]>(`/v1/projects/${projectId}/workspace/records/${kind}/${record.id}/history`, { signal: controller.signal }).then((h) => { if (!controller.signal.aborted) setHistory(h); }).catch((e) => { if (!controller.signal.aborted) setError(e.message); });
    return () => controller.abort();
  }, [projectId, preview, kind, record.id, record.updatedAt, version]);
  const candidates = [
    ...records.relationships.map((r) => ({ type: "relationship", id: r.id, label: r.name, url: `/pipeline?record=${r.id}` })),
    ...records.tasks.map((r) => ({ type: "task", id: r.id, label: r.name, url: `/tasks?record=${r.id}` })),
    ...documents.map((r) => ({ type: "document", id: r.id, label: r.name, url: `/memory/docs/${r.id}/view` })),
    ...calendar.days.flatMap((d) => d.meetings).map((r) => ({ type: "meeting", id: r.id, label: r.title, url: `/calendar?event=${r.id}&date=${r.startsAt.slice(0, 10)}` })),
    ...proposals.map((r) => ({ type: "decision", id: r.id, label: r.title, url: `/memory?panel=timeline&event=${r.id}` })),
    ...knowledge.map((r) => ({ type: "context", id: r.id, label: r.title, url: "/memory" })),
  ].filter((r, i, all) => !(r.type === kind && r.id === record.id) && all.findIndex((a) => a.type === r.type && a.id === r.id) === i);
  async function update(values: Record<string, unknown>) {
    setBusy(true); setError(""); try { await records.mutate([{ kind, op: "update", id: record.id, version: record.version, values }]); } catch (e) { setError(e instanceof Error ? e.message : "Could not save"); } finally { setBusy(false); }
  }
  async function addNote() {
    if (!note.trim()) return; setBusy(true); setError("");
    try { if (preview) { await update({ notes: [record.notes, `${new Date().toLocaleDateString("en-AU", { timeZone: "Australia/Sydney" })}: ${note}`].filter(Boolean).join("\n") }); }
      else { await apiJson(`/v1/projects/${projectId}/workspace/records/${kind}/${record.id}/interactions`, { method: "POST", body: JSON.stringify({ note }) }); setVersion((v) => v + 1); }
      setNote("");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not add note"); } finally { setBusy(false); }
  }
  return <aside className="workspace-detail" aria-label={`${record.name} details`}>
    <header><span>{kind === "task" ? "Task" : "Relationship"} details</span><button aria-label="Close record details" onClick={onClose}><X size={17} /></button></header>
    <div className="workspace-detail-scroll"><h2>{record.name}</h2><p className="workspace-detail-caption">{kind === "task" ? record.category : record.company || "Company not added"}</p>
      {error && <p role="alert" className="workspace-inline-error">{error}</p>}
      {kind === "task" && <TaskAssignmentInfo record={record} timezone={timezone} />}
      <div className="workspace-properties">{[...columns, ...(kind === "task" ? [WORK_TYPE_COLUMN] : [])].filter((column) => !column.readOnly).map((column) => <label key={`${record.id}-${column.key}-${record.version}`}><span>{column.label}</span>{column.type === "select" ? <select aria-label={column.label} disabled={!records.editable || busy} value={fieldValue(record, column.key)} onChange={(e) => void update({ [column.key]: e.target.value })}>{!column.options?.includes(fieldValue(record, column.key)) && <option value={fieldValue(record, column.key)} disabled>{optionLabel(column, fieldValue(record, column.key))} (archived)</option>}{column.options?.map((o) => <option value={o} key={o}>{column.key === "owner" ? FOUNDERS.find((founder) => founder.id === o)?.name ?? "Unassigned" : optionLabel(column, o) || "Unassigned"}</option>)}</select> : column.key === "notes" ? <textarea aria-label={column.label} rows={3} disabled={!records.editable || busy} defaultValue={fieldValue(record, column.key)} onBlur={(e) => { if (e.target.value !== fieldValue(record, column.key)) void update({ [column.key]: e.target.value }); }} /> : <input aria-label={column.label} type={column.type === "date" ? "date" : "text"} defaultValue={fieldValue(record, column.key)} disabled={!records.editable || busy} onBlur={(e) => { try { const value = parseCell(column, e.target.value); if (value !== fieldValue(record, column.key)) void update({ [column.key]: value }); } catch (err) { setError((err as Error).message); } }} />}</label>)}</div>
      {kind === "task" && <TaskAssignmentHistory record={record} timezone={timezone} />}
      <section className="workspace-detail-section"><h3><Link2 size={14} /> Linked records</h3><p>References to the same company records.</p>
        {record.links.map((link) => { const found = candidates.find((c) => c.type === link.type && c.id === link.id); return <div className="workspace-linked" key={`${link.type}:${link.id}`}>{found ? <Link to={found.url}>{found.label}<small>{found.type}</small></Link> : <span>Unavailable {link.type}<small>The record may be outside the loaded date range.</small></span>}<button disabled={!records.editable || busy} aria-label={`Unlink ${found?.label ?? link.type}`} onClick={() => void update({ links: record.links.filter((l) => l !== link) })}><X size={12} /></button></div>; })}
        {records.editable && <div className="workspace-link-add"><select aria-label="Choose record to link" value={linkValue} onChange={(e) => setLinkValue(e.target.value)}><option value="">Link a record…</option>{candidates.filter((c) => !record.links.some((l) => c.type === l.type && c.id === l.id)).map((c) => <option key={`${c.type}:${c.id}`} value={`${c.type}:${c.id}`}>{c.type} · {c.label}</option>)}</select><button disabled={!linkValue || busy} aria-label="Add linked record" onClick={() => { const [type, id] = linkValue.split(":"); void update({ links: [...record.links, { type, id } as RecordLink] }); setLinkValue(""); }}><Plus size={15} /></button></div>}
      </section>
      <section className="workspace-detail-section"><h3>Activity & interactions</h3>{preview && <p>Preview notes are saved in this browser.</p>}
        {records.editable && <div className="workspace-note"><textarea aria-label="Interaction note" placeholder="Log a conversation, commitment or next step…" value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={10000} /><button className="workspace-button" disabled={!note.trim() || busy} onClick={() => void addNote()}>Add note</button></div>}
        {history.map((h) => <article className="workspace-history" key={h.id}><time>{new Date(h.createdAt).toLocaleString("en-AU", { timeZone: "Australia/Sydney", dateStyle: "medium", timeStyle: "short" })}</time><p>{h.payloadJson.note ?? h.eventType.replace(/_/g, " ")}</p>{h.payloadJson.before?.status && h.payloadJson.before.status !== h.payloadJson.after?.status && <small>{h.payloadJson.before.status} → {h.payloadJson.after?.status}</small>}</article>)}
        {!history.length && !preview && <p>No interactions recorded yet.</p>}
      </section>
    </div>
  </aside>;
}
