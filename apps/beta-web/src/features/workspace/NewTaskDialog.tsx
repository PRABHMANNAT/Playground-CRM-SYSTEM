import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, Check, ListTodo, LoaderCircle, Plus, X } from "lucide-react";
import { FounderAvatar } from "../../components/ui/FounderAvatar";
import { FOUNDERS } from "../company/types";
import { PRIORITIES, TASK_CATEGORIES, type Owner, type RecordPatch } from "../../../../../shared/workspace";
import { useLocalProfiles } from "../accounts/localAccounts";
import { useRecords } from "./RecordsContext";
import { useCompany } from "../company/CompanyContext";
import { newRecord } from "./columns";
import { TaskDatePicker, TaskSelect } from "./TaskFormControls";
import { dateParts } from "../../../../../shared/calendar";
import "./task-ui.css";

export function NewTaskDialog({ initialOwner, initialCategory, plannedDate, onClose, onCreate }: {
  initialOwner: Owner; initialCategory: string; plannedDate?: string; onClose: () => void; onCreate: (values: RecordPatch) => Promise<void>;
}) {
  const { taskActor } = useRecords();
  const profiles = useLocalProfiles((state) => state.profiles);
  const { preview, timezone } = useCompany();
  const [draft, setDraft] = useState({ name: "", owner: initialOwner, priority: "Medium", category: TASK_CATEGORIES.some((category) => category === initialCategory) ? initialCategory : "Operations", deadline: "", notes: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const submitting = useRef(false);
  useEffect(() => { const dialog = modal.current; if (!dialog?.open) dialog?.showModal(); dialog?.querySelector<HTMLInputElement>("#new-task-name")?.focus(); return () => dialog?.close(); }, []);
  async function submit(event: FormEvent) {
    event.preventDefault(); if (submitting.current) return;
    if (!draft.name.trim()) { setError("Give the task a name."); return; }
    submitting.current = true; setBusy(true); setError("");
    try { await onCreate({ ...newRecord("task"), ...draft, name: draft.name.trim() }); onClose(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Could not create the task."); }
    finally { submitting.current = false; setBusy(false); }
  }
  return <dialog ref={modal} className="hq-dialog pg-new-task-dialog" aria-labelledby="new-task-title" onCancel={(event) => { if (busy) event.preventDefault(); else onClose(); }}>
    <form onSubmit={(event) => void submit(event)}><header><span className="pg-task-form-mark"><ListTodo size={22} strokeWidth={1.7} /></span><h2 id="new-task-title">Create a task</h2><button type="button" className="pg-icon-button" disabled={busy} onClick={onClose} aria-label="Close new task"><X size={18} /></button></header>
      <div className="pg-task-dialog-body">{plannedDate && <p className="pg-planner-create-date">Planned for <time dateTime={plannedDate}>{plannedDate === dateParts(new Date(), timezone).date ? "today" : new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${plannedDate}T12:00:00Z`))}</time></p>}<fieldset disabled={busy}>
        <label htmlFor="new-task-name">Task name<input id="new-task-name" required maxLength={200} autoFocus placeholder="What needs to get done?" value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} /></label>
        <fieldset className="pg-task-assignee-field"><legend>Assign to</legend><div className="pg-task-member-options">{FOUNDERS.map((founder) => <label key={founder.id} className={draft.owner === founder.id ? "is-selected" : ""}><input type="radio" name="task-assignee" value={founder.id} checked={draft.owner === founder.id} onChange={() => setDraft((current) => ({ ...current, owner: founder.id }))} /><FounderAvatar person={founder.id} size={36} decorative /><span>{profiles.find((profile) => profile.id === founder.id)?.displayName ?? founder.name}<small>{founder.role}</small></span><i className="pg-task-member-check" aria-hidden="true">{draft.owner === founder.id && <Check size={11} strokeWidth={2.5} />}</i></label>)}</div><label className="pg-task-unassigned"><input type="radio" name="task-assignee" value="" checked={!draft.owner} onChange={() => setDraft((current) => ({ ...current, owner: "" }))} />Unassigned</label></fieldset>
        <div className="pg-task-fields-grid"><TaskSelect label="Priority" variant="priority" value={draft.priority} options={PRIORITIES} onChange={(priority) => setDraft((current) => ({ ...current, priority }))} /><TaskDatePicker value={draft.deadline} timezone={timezone} onChange={(deadline) => setDraft((current) => ({ ...current, deadline }))} /><TaskSelect label="Category" variant="category" value={draft.category} options={TASK_CATEGORIES} onChange={(category) => setDraft((current) => ({ ...current, category }))} /></div>
        <label>Description <textarea rows={2} maxLength={10000} placeholder="Add a few details or a link…" value={draft.notes} onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))} /></label>
      </fieldset>{error && <p className="pg-chat-error" role="alert">{error}</p>}</div>
      <footer><div className="pg-task-creator"><span className="pg-task-creator-photo"><FounderAvatar person={taskActor.id} size={30} decorative /><i><ArrowUpRight size={10} /></i></span><div><span>{draft.owner ? "Assigned by" : "Created by"}</span><strong>{taskActor.name}</strong></div>{preview && <small>Local preview</small>}</div><button className="workspace-button" type="button" disabled={busy} onClick={onClose}>Cancel</button><button className="workspace-button workspace-primary" type="submit" disabled={busy}>{busy ? <LoaderCircle size={16} className="animate-spin" /> : <Plus size={16} />}{busy ? "Creating…" : "Create task"}</button></footer>
    </form>
  </dialog>;
}
