import { useEffect, useRef, useState, type DragEvent } from "react";
import { ArrowDownToLine, ArrowUpRight, Check, FileText, Files, LoaderCircle, MessageSquare, Presentation, Search, Sheet, UploadCloud, X } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useCompany } from "../features/company/CompanyContext";
import { CompanyKnowledge } from "../features/company/CompanyKnowledge";
import { CommunicationMemory } from "../features/company/CommunicationMemory";
import { useAuth } from "../context/AuthContext";
import { getDocs, getDocFileBlob, uploadDoc } from "../lib/api";
import type { Doc } from "../lib/types";
import { MEMORY_FILE_ACCEPT, memoryFileMetadata } from "../../../../shared/document-files";

type Filter = "all" | "documents" | "communications";
function documentFormat(doc: Doc) {
  const ext = doc.fileName?.split(".").pop()?.toLowerCase();
  return ext && ext.length <= 8 ? ext.toUpperCase() : "DOC";
}
function DocumentIcon({ format }: { format: string }) {
  const Icon = ["PPT", "PPTX", "ODP"].includes(format) ? Presentation : ["XLSX", "CSV", "ODS"].includes(format) ? Sheet : FileText;
  return <span className={`pg-memory-file-icon ${Icon === Presentation ? "is-presentation" : Icon === Sheet ? "is-sheet" : ""}`}><Icon size={23} strokeWidth={1.6} /></span>;
}
function UploadDocuments({ onUploaded }: { onUploaded: (doc: Doc) => void }) {
  const { projectId, canEdit, preview } = useCompany();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [fileName, setFileName] = useState("");
  const lock = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  async function receive(files: FileList | null) {
    if (!files?.length || lock.current || !canEdit || preview) return;
    if (files.length > 1) { setError("Choose one document at a time."); return; }
    const file = files[0]; setError(""); setMessage("");
    try { memoryFileMetadata(file.name, file.size, file.type); } catch (e) { setError((e as Error).message); return; }
    lock.current = true; setBusy(true); setProgress(0); setFileName(file.name);
    try { const doc = await uploadDoc(projectId, file, setProgress); if (mounted.current) { onUploaded(doc); setMessage(`${file.name} uploaded`); } }
    catch (e) { setError(e instanceof Error ? e.message : "Upload failed. Try again."); }
    finally { lock.current = false; setBusy(false); if (input.current) input.current.value = ""; }
  }
  function drop(event: DragEvent) { event.preventDefault(); setDragging(false); void receive(event.dataTransfer.files); }
  return <section className={`pg-memory-upload ${dragging ? "is-dragging" : ""} ${busy ? "is-uploading" : ""}`} onDragOver={(event) => { event.preventDefault(); if (!busy && canEdit) setDragging(true); }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false); }} onDrop={drop} aria-label="Upload documents">
    <span className="pg-memory-upload-icon">{busy ? <LoaderCircle className="pg-memory-spin" size={25} /> : <UploadCloud size={25} strokeWidth={1.7} />}</span>
    <div className="pg-memory-upload-copy"><h2>{busy ? fileName : "Drop a document here"}</h2><p>{busy ? (progress >= 90 ? "Saving document…" : progress ? `Uploading ${progress}%` : "Uploading…") : "PDF, Word, PowerPoint, Excel, OpenDocument & text · 25 MB"}</p>
      {busy && <progress max={100} value={progress || undefined} aria-label="Upload progress" />}
    </div>
    <input ref={input} type="file" accept={MEMORY_FILE_ACCEPT} className="sr-only" tabIndex={-1} aria-label="Choose document" onChange={(event) => void receive(event.target.files)} disabled={busy || !canEdit || preview} />
    <button className="hq-button pg-memory-upload-button" type="button" disabled={busy || !canEdit || preview} title={preview ? "Uploads are available in your connected workspace" : undefined} onClick={() => input.current?.click()}><UploadCloud size={16} />Upload file</button>
    {error && <p className="pg-memory-upload-feedback hq-error" role="alert">{error}</p>}
    {message && <p className="pg-memory-upload-feedback" role="status"><Check size={15} />{message}<button type="button" aria-label="Dismiss upload notification" onClick={() => setMessage("")}><X size={14} /></button></p>}
  </section>;
}
export function MemoryPage() {
  const navigate = useNavigate();
  const { projectId, preview, documents, refresh, loading } = useCompany();
  const { projects, activeProject, selectProject } = useAuth();
  const [docs, setDocs] = useState<Doc[]>(documents);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [communicationCount, setCommunicationCount] = useState(0);
  const [downloading, setDownloading] = useState("");
  useEffect(() => { setDocs(documents); setError(""); }, [documents, projectId]);
  const processing = docs.some((doc) => doc.status === "processing");
  useEffect(() => {
    if (preview || !processing) return;
    let alive = true;
    const timer = setInterval(() => {
      if (document.visibilityState === "hidden") return;
      void getDocs(projectId).then((rows) => { if (alive) setDocs(rows); }).catch((e: Error) => { if (alive) setError(e.message); });
    }, 6000);
    return () => { alive = false; clearInterval(timer); };
  }, [projectId, preview, processing]);
  async function download(doc: Doc) {
    if (downloading || preview) return;
    setDownloading(doc.id); setError("");
    try { const blob = await getDocFileBlob(projectId, doc.id); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = doc.fileName ?? doc.name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
    catch (e) { setError((e as Error).message); } finally { setDownloading(""); }
  }
  const filtered = docs.filter((doc) => `${doc.name} ${doc.fileName ?? ""}`.toLowerCase().includes(query.toLowerCase()));
  return <section className="pg-memory-page">
    <header className="pg-memory-heading"><h1>Memory<span>.</span></h1>{projects.length > 1 && <label className="pg-memory-project"><span className="sr-only">Workspace</span><select value={activeProject?.id ?? ""} onChange={(event) => void selectProject(event.target.value)}>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>}</header>
    <UploadDocuments key={projectId} onUploaded={(doc) => { setDocs((rows) => [doc, ...rows.filter((row) => row.id !== doc.id)]); refresh(); }} />
    <div className="pg-memory-library-toolbar"><div className="pg-memory-filters" aria-label="Library filters">{([{ id: "all", label: "All", Icon: Files }, { id: "documents", label: "Documents", Icon: FileText }, { id: "communications", label: "Communications", Icon: MessageSquare }] as const).map(({ id, label, Icon }) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}><Icon size={15} />{label}{id === "documents" && docs.length > 0 && <span>{docs.length}</span>}{id === "communications" && communicationCount > 0 && <span>{communicationCount}</span>}</button>)}</div>
      <label className="pg-memory-search"><Search size={17} /><input type="search" aria-label="Search Memory" placeholder="Search Memory" value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && query.trim()) navigate(`/socrates?prefill=${encodeURIComponent(query.trim())}`); }} /></label>
    </div>
    {error && <p className="hq-error" role="alert">{error}</p>}
    {filter !== "communications" && <div className="pg-memory-documents" aria-label="Documents" aria-busy={loading}>
      {filtered.map((doc) => { const format = documentFormat(doc); return <article className="pg-memory-document" key={doc.id}>
        <Link className="pg-memory-document-link" to={`/memory/docs/${doc.id}/view`}><DocumentIcon format={format} /><div><h2>{doc.name}</h2><p><span>{format}</span>{doc.size !== "Uploaded" && <span>{doc.size}</span>}<span>{doc.uploadedAt}</span></p></div><ArrowUpRight size={18} className="pg-memory-open-icon" /></Link>
        {doc.status !== "ready" && <span className={`pg-memory-doc-status ${doc.status === "failed" ? "is-failed" : ""}`}>{doc.status === "failed" ? "Indexing failed" : <><LoaderCircle size={12} className="pg-memory-spin" />Processing</>}</span>}
        <button type="button" className="pg-memory-icon-button" aria-label={`Download ${doc.name}`} title="Download original" disabled={Boolean(downloading) || preview} onClick={() => void download(doc)}>{downloading === doc.id ? <LoaderCircle size={18} className="pg-memory-spin" /> : <ArrowDownToLine size={18} />}</button>
      </article>; })}
      {!filtered.length && <div className="pg-memory-empty"><Files size={30} strokeWidth={1.3} /><p>{loading ? "Loading documents…" : query ? "No matching documents" : "Your documents will appear here"}</p></div>}
    </div>}
    {filter === "all" && <CompanyKnowledge query={query} />}
    {filter !== "documents" && <section className="pg-memory-communications">{filter === "all" && <h2>Communications</h2>}{preview ? <p className="hq-muted">Demo workspace</p> : <CommunicationMemory onCount={setCommunicationCount} />}</section>}
  </section>;
}
