import { useEffect, useRef, useState, type FormEvent } from "react";
import { useCompany } from "./CompanyContext";
import { KNOWLEDGE_COLLECTIONS, knowledgeApi, type KnowledgeEntry } from "./knowledge";

export function CompanyKnowledge({ query }: { query: string }) {
  const { projectId, preview, canEdit, knowledge: sharedKnowledge, refresh } = useCompany();
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [collection, setCollection] = useState("Company");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    setEntries([]); setError("");
    if (preview) setEntries(sharedKnowledge);
    if (!preview) knowledgeApi.list(projectId, controller.signal).then((data) => { if (!controller.signal.aborted) setEntries(data); }).catch((e: Error) => { if (!controller.signal.aborted) setError(e.message); });
    return () => controller.abort();
  }, [projectId, preview, version, sharedKnowledge]);
  const save = async (event: FormEvent) => {
    event.preventDefault(); if (!canEdit || busy) return;
    setBusy(true); setError("");
    try { await knowledgeApi.create(projectId, { title, body, collection }); setVersion((v) => v + 1); refresh(); setTitle(""); setBody(""); dialog.current?.close(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not save company context."); }
    finally { setBusy(false); }
  };
  const filtered = entries.filter((entry) => `${entry.title} ${entry.body} ${entry.tags.join(" ")}`.toLowerCase().includes(query.toLowerCase()));
  return <section className="hq-knowledge-scope">
    <div className="hq-section-heading"><h3>Company knowledge</h3><button className="hq-button" disabled={!canEdit} title={preview ? "Connect a workspace to save context" : undefined} onClick={() => dialog.current?.showModal()}>Add company context</button></div>
    <p>{KNOWLEDGE_COLLECTIONS.join(" · ")}</p>
    <div className="hq-evidence-labels"><span>Original evidence</span><span>AI interpretations · require review</span><span>Approved decisions · Timeline</span></div>
    <p className="hq-metadata">Add notes, decisions or meeting transcripts as source material.</p>
    {error && <p className="hq-error" role="alert">{error}</p>}
    {filtered.length > 0 && <div className="mt-4">{filtered.map((entry) => <details key={entry.id} className="border-t border-[var(--border-soft)] py-3"><summary className="cursor-pointer text-[var(--text-default)]">{entry.title} <span className="hq-metadata">· {entry.tags.join(", ") || entry.type} · {entry.source === "socrates" ? "AI interpretation" : "Source evidence"}</span></summary><p className="mt-3 whitespace-pre-wrap">{entry.body}</p><p className="hq-metadata mt-2">Source record {entry.id}</p></details>)}</div>}
    <dialog className="hq-dialog" ref={dialog} aria-label="Add company context"><form onSubmit={save}><header><h2>Add company context</h2></header><label>Collection<select value={collection} onChange={(e) => setCollection(e.target.value)}>{KNOWLEDGE_COLLECTIONS.map((name) => <option key={name}>{name}</option>)}</select></label><label>Title<input required minLength={2} maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} /></label><label>Source text<textarea required rows={7} maxLength={60000} value={body} onChange={(e) => setBody(e.target.value)} /></label><p className="hq-metadata">Saved as source evidence in this company workspace. This does not approve a decision.</p>{error && <p role="alert" className="hq-error">{error}</p>}<footer><div className="flex-1" /><button className="hq-button" type="button" disabled={busy} onClick={() => dialog.current?.close()}>Cancel</button><button className="hq-button hq-primary" disabled={!canEdit || busy}>{busy ? "Saving…" : "Save context"}</button></footer></form></dialog>
  </section>;
}
