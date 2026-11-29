import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, Plus, UserRoundCheck, X } from "lucide-react";
import { FounderAvatar } from "../../components/ui/FounderAvatar";
import { FOUNDERS } from "../company/types";
import { PRIORITIES, TASK_CATEGORIES, type Owner, type RecordPatch } from "../../../../../shared/workspace";
import { useLocalProfiles } from "../accounts/localAccounts";
import { useRecords } from "./RecordsContext";
import { useCompany } from "../company/CompanyContext";
import { newRecord } from "./columns";

export function NewTaskDialog({ initialOwner, initialCategory, onClose, onCreate }: {
  initialOwner: Owner; initialCategory: string; onClose: () => void; onCreate: (values: RecordPatch) => Promise<void>;
}) {
  const { taskActor } = useRecords();
  const profiles = useLocalProfiles((state) => state.profiles);
  const { preview } = useCompany();
  const [draft, setDraft] = useState({ name: "", owner: initialOwner, priority: "Medium", category: TASK_CATEGORIES.some((category) => category === initialCategory) ? initialCategory : "Operations", deadline: "", notes: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const submitting = useRef(false);
  useEffect(() => { const dialog = modal.current; if (!dialog?.open) dialog?.showModal(); return () => dialog?.close(); }, []);
  async function submit(event: FormEvent) {
    event.preventDefault(); if (submitting.current) return;
    if (!draft.name.trim()) { setError("Give the task a name."); return; }
    submitting.current = true; setBusy(true); setError("");
    try { await onCreate({ ...newRecord("task"), ...draft, name: draft.name.trim() }); onClose(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Could not create the task."); }
    finally { submitting.current = false; setBusy(false); }
  }
  return <dialog ref={modal} className="hq-dialog pg-new-task-dialog" aria-labelledby="new-task-title" onCancel={(event) => { if (busy) event.preventDefault(); else onClose(); }}>
    <form onSubmit={(event) => void submit(event)}><header><div><span className="pg-task-dialog-kicker">A clear next step for the team</span><h2 id="new-task-title">Create a task</h2></div><button type="button" className="pg-icon-button" disabled={busy} onClick={onClose} aria-label="Close new task"><X size={18} /></button></header>
      <fieldset disabled={busy}>
        <label htmlFor="new-task-name">Task name<input id="new-task-name" required maxLength={200} autoFocus placeholder="What needs to get done?" value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} /></label>
        <fieldset className="pg-task-assignee-field"><legend>Assign to</legend><div className="pg-task-member-options">{FOUNDERS.map((founder) => <label key={founder.id} className={draft.owner === founder.id ? "is-selected" : ""}><input type="radio" name="task-assignee" value={founder.id} checked={draft.owner === founder.id} onChange={() => setDraft((current) => ({ ...current, owner: founder.id }))} /><FounderAvatar person={founder.id} size={30} decorative /><span>{profiles.find((profile) => profile.id === founder.id)?.displayName ?? founder.name}<small>{founder.role}</small></span>{draft.owner === founder.id && <Check size={12} />}</label>)}</div><label className="pg-task-unassigned"><input type="radio" name="task-assignee" value="" checked={!draft.owner} onChange={() => setDraft((current) => ({ ...current, owner: "" }))} />Leave unassigned for now</label></fieldset>
        <div className="hq-form-row"><label>Priority<select value={draft.priority} onChange={(event) => setDraft((current) => ({ ...current, priority: event.target.value }))}>{PRIORITIES.map((priority) => <option key={priority}>{priority}</option>)}</select></label><label>Due date<input type="date" value={draft.deadline} onChange={(event) => setDraft((current) => ({ ...current, deadline: event.target.value }))} /></label></div>
        <label>Category<select value={draft.category} onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value }))}>{TASK_CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label>
        <label>Description<textarea rows={3} maxLength={10000} placeholder="Add context, links, or the expected outcome." value={draft.notes} onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))} /></label>
        <div className="pg-task-creator"><UserRoundCheck size={17} /><div><span>{draft.owner ? "Assigned by" : "Created by"}</span><strong>{taskActor.name}</strong></div><small>{preview ? "Signed-in member · Saved locally" : "Current workspace member"}</small></div>
      </fieldset>{error && <p className="pg-chat-error" role="alert">{error}</p>}
      <footer><button className="workspace-button" type="button" disabled={busy} onClick={onClose}>Cancel</button><button className="workspace-button workspace-primary" type="submit" disabled={busy}><Plus size={15} />{busy ? "Creating…" : draft.owner ? "Create & assign task" : "Create task"}</button></footer>
    </form>
  </dialog>;
}
