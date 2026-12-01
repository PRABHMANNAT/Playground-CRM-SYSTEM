import { useEffect, useRef, useState, type DragEvent, type RefObject } from "react";
import { Check, FileText, Files, Folder, FolderPlus, ImageIcon, LayoutGrid, Link2, LoaderCircle, MessageSquare, Pencil, Plus, Search, Sparkles, StickyNote, UploadCloud, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useCompany } from "../features/company/CompanyContext";
import { CommunicationMemory } from "../features/company/CommunicationMemory";
import { useAuth } from "../context/AuthContext";
import { getDocs, uploadDoc } from "../lib/api";
import type { Doc } from "../lib/types";
import type { KnowledgeEntry } from "../features/company/knowledge";
import { MEMORY_FILE_ACCEPT, memoryFileMetadata } from "../../../../shared/document-files";
import { MEMORY_VIEW_MODES, memorySourceKey, type MemoryLibrary, type MemorySection, type MemorySource, type MemoryView } from "../../../../shared/memory-library";
import { emptyMemoryLibrary, memoryLibraryApi, previewMemoryLibrary } from "../features/memory/library";
import { MemoryCollection, MemorySectionDialog, memoryItems, matchesMemoryFilter, type MemoryFilter } from "../features/memory/MemoryCollection";
import { ChatGptLinkDialog, QuickMemoryNote } from "../features/memory/MemoryEditors";

const VIEW_KEY = 'playground:memory-view';
function savedView(): MemoryView {
  try {
    const value = localStorage.getItem(VIEW_KEY);
    return MEMORY_VIEW_MODES.find((mode) => mode === value) ?? 'tiles';
  } catch { return 'tiles'; }
}

function UploadDocuments({ onUploaded, triggerRef }: { onUploaded: (doc: Doc) => Promise<void>; triggerRef: RefObject<HTMLButtonElement> }) {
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
    try { const doc = await uploadDoc(projectId, file, setProgress); if (mounted.current) { await onUploaded(doc); setMessage(`${file.name} uploaded`); } }
    catch (e) { setError(e instanceof Error ? e.message : "Upload failed. Try again."); }
    finally { lock.current = false; setBusy(false); if (input.current) input.current.value = ""; }
  }
  function drop(event: DragEvent) { event.preventDefault(); setDragging(false); void receive(event.dataTransfer.files); }
  return <section className={`pg-memory-upload ${dragging ? "is-dragging" : ""} ${busy ? "is-uploading" : ""}`} onDragOver={(event) => { event.preventDefault(); if (!busy && canEdit) setDragging(true); }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false); }} onDrop={drop} aria-label="Upload documents">
    <span className="pg-memory-upload-icon">{busy ? <LoaderCircle className="pg-memory-spin" size={25} /> : <UploadCloud size={25} strokeWidth={1.7} />}</span>
    <div className="pg-memory-upload-copy"><h2>{busy ? fileName : "Drop a document here"}</h2><p>{busy ? (progress >= 90 ? "Saving document…" : progress ? `Uploading ${progress}%` : "Uploading…") : "Images, PDF, Word, PowerPoint, Excel & text · 25 MB"}</p>
      {busy && <progress max={100} value={progress || undefined} aria-label="Upload progress" />}
    </div>
    <input ref={input} type="file" accept={MEMORY_FILE_ACCEPT} className="sr-only" tabIndex={-1} aria-label="Choose document" onChange={(event) => void receive(event.target.files)} disabled={busy || !canEdit || preview} />
    <button ref={triggerRef} className="hq-button pg-memory-upload-button" type="button" disabled={busy || !canEdit || preview} title={preview ? "Uploads are available in your connected workspace" : undefined} onClick={() => input.current?.click()}><UploadCloud size={16} />Upload file</button>
    {error && <p className="pg-memory-upload-feedback hq-error" role="alert">{error}</p>}
    {message && <p className="pg-memory-upload-feedback" role="status"><Check size={15} />{message}<button type="button" aria-label="Dismiss upload notification" onClick={() => setMessage("")}><X size={14} /></button></p>}
  </section>;
}
export function MemoryPage() {
  const navigate = useNavigate();
  const { projectId, preview, documents, knowledge, refresh, loading, canEdit } = useCompany();
  const { projects, activeProject, selectProject } = useAuth();
  const [docs, setDocs] = useState<Doc[]>(documents);
  const [notes, setNotes] = useState<KnowledgeEntry[]>(knowledge);
  const [library, setLibrary] = useState<MemoryLibrary>(emptyMemoryLibrary);
  const [libraryLoading, setLibraryLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState<MemoryFilter>("all");
  const [sectionId, setSectionId] = useState("");
  const [query, setQuery] = useState("");
  const [newMenu, setNewMenu] = useState(false);
  const [editor, setEditor] = useState<{ kind: 'section' | 'link'; section?: MemorySection } | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [view, setView] = useState<MemoryView>(savedView);
  const [communicationCount, setCommunicationCount] = useState(0);
  const uploadTrigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const currentProject = useRef(projectId); currentProject.current = projectId;
  useEffect(() => { setDocs([]); setNotes([]); setSectionId(""); setEditor(null); setNoteOpen(false); setError(""); setNotice(""); }, [projectId]);
  useEffect(() => { if (!loading) { setDocs(documents); setNotes(knowledge); } }, [documents, knowledge, loading, projectId]);
  useEffect(() => {
    if (!projectId) return;
    const controller = new AbortController(); setLibraryLoading(true); setLibrary(emptyMemoryLibrary());
    (preview ? Promise.resolve(previewMemoryLibrary()) : memoryLibraryApi.list(projectId, controller.signal)).then((value) => { if (!controller.signal.aborted) setLibrary(value); }).catch((failure: Error) => { if (!controller.signal.aborted) setError(failure.message); }).finally(() => { if (!controller.signal.aborted) setLibraryLoading(false); });
    return () => controller.abort();
  }, [projectId, preview]);
  useEffect(() => {
    if (!newMenu) return;
    function close(event: MouseEvent) { if (!menu.current?.contains(event.target as Node)) setNewMenu(false); }
    function escape(event: KeyboardEvent) { if (event.key === 'Escape') setNewMenu(false); }
    document.addEventListener('mousedown', close); document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', escape); };
  }, [newMenu]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(''), 5000); return () => clearTimeout(timer); }, [notice]);
  const processing = docs.some((doc) => doc.status === "processing");
  useEffect(() => {
    if (preview || !processing) return;
    let alive = true;
    const timer = setInterval(() => { if (document.visibilityState !== "hidden") void getDocs(projectId).then((rows) => { if (alive) setDocs(rows); }).catch((failure: Error) => { if (alive) setError(failure.message); }); }, 6000);
    return () => { alive = false; clearInterval(timer); };
  }, [projectId, preview, processing]);
  async function refreshLibrary() { const next = preview ? previewMemoryLibrary() : await memoryLibraryApi.list(projectId); if (currentProject.current === projectId) setLibrary(next); }
  const items = memoryItems(docs, notes, library);
  const activeSection = library.sections.find((section) => section.id === sectionId);
  const canCreate = canEdit && !preview && !libraryLoading;
  function renameMemoryItem({ sourceKind, sourceId }: MemorySource, title: string) {
    if (sourceKind === 'asset') setLibrary((current) => ({ ...current, assets: current.assets.map((asset) => asset.id === sourceId ? { ...asset, name: title } : asset) }));
    if (sourceKind === 'document') setDocs((current) => current.map((doc) => doc.id === sourceId ? { ...doc, name: title } : doc));
    if (sourceKind === 'note') setNotes((current) => current.map((note) => note.id === sourceId ? { ...note, title } : note));
    if (sourceKind !== 'asset') refresh();
  }
  function askSocrates() {
    const params = new URLSearchParams({ scope: "memory", new: "1" });
    if (query.trim()) params.set("prefill", query.trim());
    navigate(`/socrates?${params}`, { state: { returnTo: "/memory" } });
  }
  function selectSection(id: string) { setSectionId(id); if (filter === 'communications') setFilter('all'); }
  function startNote() { setFilter('notes'); setNoteOpen(true); setNewMenu(false); }
  function startLink() { setEditor({ kind: 'link', section: activeSection }); setNewMenu(false); }
  function changeView(value: MemoryView) {
    setView(value);
    try { localStorage.setItem(VIEW_KEY, value); } catch { /* The view still works for this tab. */ }
  }
  return <section className="pg-memory-page">
    <header className="pg-memory-heading"><h1>Memory<span>.</span></h1><div className="pg-memory-heading-actions">{projects.length > 1 && <label className="pg-memory-project"><span className="sr-only">Workspace</span><select value={activeProject?.id ?? ""} onChange={(event) => void selectProject(event.target.value)}>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>}
      <button type="button" className="hq-button" disabled={preview || !projectId} onClick={askSocrates}><Sparkles size={16} />Ask Socrates</button>
      <div className="pg-memory-new" ref={menu}><button type="button" className="hq-button hq-primary" disabled={!canCreate} aria-expanded={newMenu} aria-haspopup="menu" onClick={() => setNewMenu((open) => !open)}><Plus size={16} />New</button>{newMenu && <div className="pg-memory-new-menu" role="menu" aria-label="Create in Memory"><button type="button" role="menuitem" onClick={startNote}><StickyNote size={16} />New note</button><button type="button" role="menuitem" onClick={startLink}><Link2 size={16} />Add ChatGPT link</button><button type="button" role="menuitem" onClick={() => { setEditor({ kind: 'section' }); setNewMenu(false); }}><FolderPlus size={16} />New section</button><button type="button" role="menuitem" onClick={() => { setNewMenu(false); uploadTrigger.current?.click(); }}><UploadCloud size={16} />Upload file</button></div>}</div>
    </div></header>
    <UploadDocuments key={projectId} triggerRef={uploadTrigger} onUploaded={async (doc) => {
      setDocs((rows) => [doc, ...rows.filter((row) => row.id !== doc.id)]); setFilter('all');
      if (sectionId) { try { await memoryLibraryApi.organize(projectId, { sourceKind: 'document', sourceId: doc.id }, sectionId); await refreshLibrary(); } catch (failure) { setError(`File uploaded, but could not add it to the section: ${(failure as Error).message}`); } }
      refresh();
    }} />
    <div className="pg-memory-library-toolbar"><div className="pg-memory-filters" aria-label="Library filters" role="group">{([{ id: 'all', label: 'All', Icon: Files }, { id: 'documents', label: 'Documents', Icon: FileText }, { id: 'notes', label: 'Notes', Icon: StickyNote }, { id: 'images', label: 'Images', Icon: ImageIcon }, { id: 'links', label: 'Links', Icon: Link2 }, { id: 'communications', label: 'Communications', Icon: MessageSquare }] as const).map(({ id, label, Icon }) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}><Icon size={15} />{label}</button>)}</div>
      <div className="pg-memory-toolbar-tools">
        <label className="pg-memory-search"><Search size={17} /><input type="search" aria-label="Search Memory" placeholder="Search Memory" value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && query.trim() && !preview) askSocrates(); }} /></label>
        {filter !== 'communications' && <label className="pg-memory-view-control"><LayoutGrid size={15} aria-hidden="true" /><select value={view} aria-label="Library view" onChange={(event) => changeView(event.target.value as MemoryView)}><option value="tiles">Tiles</option><option value="large">Large icons</option><option value="details">Details</option></select></label>}
      </div>
    </div>
    {filter !== 'communications' && <nav className="pg-memory-sections" aria-label="Memory sections"><button type="button" aria-pressed={!sectionId} onClick={() => selectSection('')}><Files size={14} />Everything</button>{library.sections.map((section) => <button type="button" key={section.id} aria-pressed={sectionId === section.id} onClick={() => selectSection(section.id)}>{section.systemKey === 'images' ? <ImageIcon size={14} /> : <Folder size={14} />}{section.name}<span>{items.filter((item) => matchesMemoryFilter(item, filter) && library.placements.some((placement) => placement.sectionId === section.id && memorySourceKey(placement) === memorySourceKey(item))).length}</span></button>)}<button type="button" className="pg-memory-section-add" disabled={!canCreate} aria-label="New section" title="New section" onClick={() => setEditor({ kind: 'section' })}><Plus size={15} /></button>{activeSection && !activeSection.systemKey && <button type="button" disabled={!canCreate} aria-label="Rename current section" title="Rename section" onClick={() => setEditor({ kind: 'section', section: activeSection })}><Pencil size={14} /></button>}<button type="button" className="pg-memory-section-link" disabled={!canCreate} onClick={startLink}><Link2 size={15} />Add ChatGPT link</button></nav>}
    {error && <p className="hq-error pg-memory-page-error" role="alert">{error}<button className="pg-memory-icon-button" type="button" aria-label="Dismiss error" onClick={() => setError('')}><X size={14} /></button></p>}
    {notice && <p className="pg-memory-page-notice" role="status"><Check size={15} />{notice}</p>}
    {canCreate && <div hidden={filter !== 'notes'} className="pg-memory-note-area"><QuickMemoryNote key={projectId} open={noteOpen} onOpen={startNote} onClose={() => setNoteOpen(false)} projectId={projectId} sectionId={sectionId} onSaved={(note, placementError) => {
      setNotes((current) => [note, ...current.filter((item) => item.id !== note.id)]);
      setQuery(''); setFilter('notes'); setNotice('Note saved'); refresh();
      if (placementError) { setError(placementError); setSectionId(''); }
      else if (sectionId) void refreshLibrary().catch((failure: Error) => setError(failure.message));
    }} /></div>}
    {filter !== 'communications' && <MemoryCollection key={projectId} items={items} library={library} sectionId={sectionId} query={query} filter={filter} view={view} onChanged={refreshLibrary} onRenamed={renameMemoryItem} onError={setError} onNotice={setNotice} />}
    {(filter === 'all' && !sectionId || filter === 'communications') && <section className="pg-memory-communications" hidden={filter === 'all' && communicationCount === 0}>{filter === 'all' && <h2>Communications</h2>}{preview ? <p className="hq-muted">Demo workspace</p> : <CommunicationMemory onCount={setCommunicationCount} />}</section>}
    {editor?.kind === 'section' && <MemorySectionDialog key={`${projectId}:${editor.section?.id ?? ''}`} section={editor.section} onClose={() => setEditor(null)} onSaved={(result) => {
      setLibrary((current) => ({ ...current, sections: [...current.sections.filter((section) => section.id !== result.id), result] }));
      setSectionId(result.id); setFilter('all'); setNotice(editor.section ? 'Section renamed' : 'Section created');
      void refreshLibrary().catch((failure: Error) => setError(failure.message));
    }} />}
    {editor?.kind === 'link' && <ChatGptLinkDialog key={projectId} projectId={projectId} section={editor.section} onClose={() => setEditor(null)} onSaved={(link) => {
      setLibrary((current) => ({ ...current, links: [link, ...(current.links ?? [])] }));
      setSectionId(editor.section?.id ?? ''); setEditor(null); setFilter('links'); setQuery(''); setNotice('ChatGPT link saved');
      void refreshLibrary().catch((failure: Error) => setError(failure.message));
    }} />}
  </section>;
}
