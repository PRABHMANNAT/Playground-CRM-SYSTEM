import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowDownToLine, ArrowUpRight, Copy, FileText, FolderInput, ImageIcon, LoaderCircle, MoreHorizontal, Presentation, Sheet, StickyNote, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCompany } from '../company/CompanyContext';
import { knowledgeApi, type KnowledgeEntry } from '../company/knowledge';
import type { Doc } from '../../lib/types';
import { getDocFileBlob } from '../../lib/api';
import { memoryLibraryApi } from './library';
import { memorySourceKey, type MemoryAsset, type MemoryLibrary, type MemorySection, type MemorySource } from '../../../../../shared/memory-library';

export type MemoryFilter = 'all' | 'documents' | 'notes' | 'images' | 'communications';
export type MemoryItem = MemorySource & { name: string; image: boolean; doc?: Doc; note?: KnowledgeEntry; asset?: MemoryAsset };
export function memoryItems(docs: Doc[], notes: KnowledgeEntry[], library: MemoryLibrary): MemoryItem[] {
  return [
    ...docs.map((doc): MemoryItem => ({ sourceKind: 'document', sourceId: doc.id, name: doc.name, image: Boolean(doc.mimeType?.startsWith('image/')), doc })),
    ...notes.map((note): MemoryItem => ({ sourceKind: 'note', sourceId: note.id, name: note.title, image: false, note })),
    ...library.assets.map((asset): MemoryItem => ({ sourceKind: 'asset', sourceId: asset.id, name: asset.name, image: asset.kind !== 'context', asset })),
  ];
}
export function matchesMemoryFilter(item: MemoryItem, filter: MemoryFilter) {
  return filter === 'all' || filter === 'images' && item.image || filter === 'notes' && Boolean(item.note || item.asset?.kind === 'context') || filter === 'documents' && Boolean(item.doc && !item.image);
}
function downloadText(body: string, name: string) {
  const url = URL.createObjectURL(new Blob([body], { type: 'text/plain;charset=utf-8' })); const link = document.createElement('a'); link.href = url; link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function MemoryItemMenu({ name, disabled, onAction }: { name: string; disabled: boolean; onAction: (mode: 'move' | 'copy') => void }) {
  const trigger = useRef<HTMLButtonElement>(null); const panel = useRef<HTMLDivElement>(null); const [open, setOpen] = useState(false);
  useEffect(() => {
    const element = panel.current;
    const toggled = () => setOpen(Boolean(element?.matches(':popover-open')));
    element?.addEventListener('toggle', toggled);
    return () => element?.removeEventListener('toggle', toggled);
  }, []);
  useEffect(() => {
    if (!open) return;
    const element = panel.current;
    const hide = (event: Event) => { if (!(event.target instanceof Node) || !element?.contains(event.target)) element?.hidePopover(); };
    window.addEventListener('resize', hide); document.addEventListener('scroll', hide, true);
    return () => { window.removeEventListener('resize', hide); document.removeEventListener('scroll', hide, true); };
  }, [open]);
  function show() {
    if (!panel.current || !trigger.current) return;
    if (open) { panel.current.hidePopover(); return; }
    const rect = trigger.current.getBoundingClientRect();
    Object.assign(panel.current.style, { left: `${Math.max(12, Math.min(rect.right - 190, innerWidth - 202))}px`, top: `${rect.top > 115 ? rect.top - 104 : rect.bottom + 7}px` });
    panel.current.showPopover(); panel.current.querySelector<HTMLButtonElement>('button')?.focus();
  }
  return <span className="pg-memory-item-menu"><button ref={trigger} type="button" className="pg-memory-icon-button" aria-label={`Actions for ${name}`} aria-expanded={open} aria-haspopup="menu" onClick={show}><MoreHorizontal size={18} /></button><div ref={panel} {...{ popover: 'auto' }} className="pg-memory-file-menu" role="menu" aria-label={`Organize ${name}`} onKeyDown={(event) => { if (['ArrowUp', 'ArrowDown'].includes(event.key)) { event.preventDefault(); const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button')); const index = buttons.indexOf(document.activeElement as HTMLButtonElement); buttons[(index + (event.key === 'ArrowDown' ? 1 : buttons.length - 1)) % buttons.length]?.focus(); } }}>{(['move', 'copy'] as const).map((mode) => <button key={mode} role="menuitem" type="button" disabled={disabled} onClick={() => { panel.current?.hidePopover(); onAction(mode); }}>{mode === 'move' ? <FolderInput size={15} /> : <Copy size={15} />}{mode === 'move' ? 'Move to section' : 'Copy to section'}</button>)}</div></span>;
}
export function MemoryCollection({ items, library, sectionId, query, filter, onChanged, onError, onNotice }: { items: MemoryItem[]; library: MemoryLibrary; sectionId: string; query: string; filter: MemoryFilter; onChanged: () => Promise<void>; onError: (text: string) => void; onNotice: (text: string) => void }) {
  const { projectId, canEdit, preview, loading } = useCompany();
  const [opened, setOpened] = useState<MemoryItem | null>(null);
  const [action, setAction] = useState<{ item: MemoryItem; mode: 'move' | 'copy' } | null>(null);
  const [downloading, setDownloading] = useState('');
  const [targetId, setTargetId] = useState('');
  const [fromId, setFromId] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const previewDialog = useRef<HTMLDialogElement>(null);
  const actionDialog = useRef<HTMLDialogElement>(null);
  const locations = (item: MemoryItem) => library.placements.filter((placement) => memorySourceKey(placement) === memorySourceKey(item)).map((placement) => placement.sectionId);
  const currentLocations = action ? locations(action.item) : [];
  useEffect(() => { if (opened) previewDialog.current?.showModal(); else previewDialog.current?.close(); }, [opened]);
  useEffect(() => { if (action) actionDialog.current?.showModal(); else actionDialog.current?.close(); }, [action]);
  const visible = items.filter((item) => matchesMemoryFilter(item, filter) && (!sectionId || locations(item).includes(sectionId)) && `${item.name} ${item.note?.body ?? ''} ${item.asset?.body ?? ''}`.toLowerCase().includes(query.toLowerCase()));
  async function copy(item: MemoryItem) {
    try { const text = item.note?.body ?? item.asset?.body; if (!text) throw new Error('No text to copy'); await navigator.clipboard.writeText(text); onNotice('Context copied'); }
    catch { onError('Could not copy. Open the note to select its text.'); }
  }
  async function download(item: MemoryItem) {
    if (downloading) return;
    try {
      if (item.doc) { setDownloading(item.sourceId); const blob = await getDocFileBlob(projectId, item.doc.id); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = item.doc.fileName ?? item.name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
      else if (item.asset?.url) { const link = document.createElement('a'); link.href = item.asset.url; link.download = item.asset.fileName; link.click(); }
      else downloadText(item.note?.body ?? item.asset?.body ?? '', item.asset?.fileName ?? `${item.name}.txt`);
    } catch (error) { onError((error as Error).message); } finally { setDownloading(''); }
  }
  function organize(item: MemoryItem, mode: 'move' | 'copy') {
    const origin = sectionId || locations(item)[0] || '';
    setFromId(origin); setTargetId(library.sections.find((section) => section.id !== origin)?.id ?? ''); setActionError(''); setAction({ item, mode });
  }
  async function saveOrganization(event: FormEvent) {
    event.preventDefault(); if (!action || !targetId || busy) return;
    setBusy(true); setActionError('');
    try { await memoryLibraryApi.organize(projectId, { sourceKind: action.item.sourceKind, sourceId: action.item.sourceId }, targetId, action.mode, action.mode === 'move' ? fromId || null : null); await onChanged(); onNotice(action.mode === 'copy' ? 'Copied to section' : 'Moved to section'); setAction(null); }
    catch (error) { setActionError((error as Error).message); } finally { setBusy(false); }
  }
  function menu(item: MemoryItem) {
    return <MemoryItemMenu name={item.name} disabled={!canEdit || preview || library.sections.length === 0} onAction={(mode) => organize(item, mode)} />;
  }
  function controls(item: MemoryItem) {
    return <div className="pg-memory-item-controls">{(item.note || item.asset?.body) && <button type="button" className="pg-memory-icon-button" aria-label={`Copy ${item.name}`} title="Copy text" onClick={() => void copy(item)}><Copy size={16} /></button>}<button type="button" className="pg-memory-icon-button" aria-label={`Download ${item.name}`} title="Download original" disabled={Boolean(downloading) || preview && Boolean(item.doc)} onClick={() => void download(item)}>{downloading === item.sourceId ? <LoaderCircle size={17} className="pg-memory-spin" /> : <ArrowDownToLine size={17} />}</button>{menu(item)}</div>;
  }
  return <>
    <div className="pg-memory-asset-grid">{visible.filter((item) => item.asset?.url).map((item) => <article className="pg-memory-asset-card" key={memorySourceKey(item)}>
      <button type="button" className={`pg-memory-asset-image ${item.asset?.darkPreview ? 'is-dark' : ''} ${item.asset?.kind === 'logo' ? 'is-logo' : ''}`} aria-label={`Preview ${item.name}`} onClick={() => setOpened(item)}><img src={item.asset!.url} loading="lazy" alt={item.name} /></button>
      <div className="pg-memory-asset-caption"><h2>{item.name}</h2>{controls(item)}</div>
    </article>)}</div>
    <div className="pg-memory-documents" aria-label={filter === 'notes' ? 'Notes' : 'Memory files'} aria-busy={loading}>
      {visible.filter((item) => !item.asset?.url).map((item) => {
        const format = item.doc?.fileName?.split('.').pop()?.toUpperCase() ?? (item.note || item.asset?.body ? 'NOTE' : 'DOC');
        const Icon = item.image ? ImageIcon : ['PPT', 'PPTX', 'ODP'].includes(format) ? Presentation : ['XLSX', 'CSV', 'ODS'].includes(format) ? Sheet : item.note || item.asset?.body ? StickyNote : FileText;
        const content = <><span className={`pg-memory-file-icon ${item.image ? 'is-image' : ''}`}><Icon size={22} strokeWidth={1.6} /></span><div><h2>{item.name}</h2><p><span>{format}</span>{item.doc?.size && item.doc.size !== 'Uploaded' && <span>{item.doc.size}</span>}{item.doc?.uploadedAt && <span>{item.doc.uploadedAt}</span>}{item.note && <span>{item.note.source === 'socrates' ? 'AI interpretation' : 'Source note'}</span>}</p></div><ArrowUpRight size={17} className="pg-memory-open-icon" /></>;
        return <article className="pg-memory-document" key={memorySourceKey(item)}>{item.doc ? <Link className="pg-memory-document-link" to={`/memory/docs/${item.doc.id}/view`}>{content}</Link> : <button className="pg-memory-document-link" type="button" onClick={() => setOpened(item)}>{content}</button>}{item.doc?.status && item.doc.status !== 'ready' && <span className="pg-memory-doc-status">{item.doc.status === 'failed' ? 'Indexing failed' : 'Processing'}</span>}{controls(item)}</article>;
      })}
      {!visible.length && <div className="pg-memory-empty"><FileText size={28} strokeWidth={1.3} /><p>{loading ? 'Loading Memory…' : query ? 'No matching items' : sectionId ? 'This section is empty' : 'No items yet'}</p></div>}
    </div>
    <dialog className="hq-dialog pg-memory-asset-dialog" ref={previewDialog} onCancel={() => setOpened(null)} aria-label={opened?.name ?? 'Memory preview'}><header><h2>{opened?.name}</h2><button type="button" className="pg-memory-icon-button" aria-label="Close preview" onClick={() => setOpened(null)}><X size={19} /></button></header>{opened?.asset?.url ? <div className={`pg-memory-full-image ${opened.asset.darkPreview ? 'is-dark' : ''}`}><img src={opened.asset.url} alt={opened.name} /></div> : <div className="pg-memory-note-body">{opened?.note?.body ?? opened?.asset?.body}</div>}<footer>{opened && <>{(opened.note || opened.asset?.body) && <button type="button" className="hq-button" onClick={() => void copy(opened)}><Copy size={15} />Copy text</button>}<button type="button" className="hq-button hq-primary" onClick={() => void download(opened)}><ArrowDownToLine size={15} />Download</button></>}</footer></dialog>
    <dialog className="hq-dialog pg-memory-organize-dialog" ref={actionDialog} onCancel={(event) => { if (busy) event.preventDefault(); else setAction(null); }} aria-label={action?.mode === 'move' ? 'Move to section' : 'Copy to section'}><form onSubmit={saveOrganization}><header><h2>{action?.mode === 'move' ? 'Move' : 'Copy'} to section</h2><button className="pg-memory-icon-button" type="button" disabled={busy} aria-label="Close section action" onClick={() => setAction(null)}><X size={18} /></button></header><p className="pg-memory-dialog-item">{action?.item.name}</p><fieldset disabled={busy}>{action?.mode === 'move' && currentLocations.length > 1 && <label>From<select value={fromId} onChange={(event) => setFromId(event.target.value)}>{library.sections.filter((section) => currentLocations.includes(section.id)).map((section) => <option key={section.id} value={section.id}>{section.name}</option>)}</select></label>}<label>To<select value={targetId} onChange={(event) => setTargetId(event.target.value)} required><option value="" disabled>Choose a section</option>{library.sections.filter((section) => action?.mode === 'copy' || section.id !== fromId).map((section) => <option key={section.id} value={section.id}>{section.name}</option>)}</select></label></fieldset>{actionError && <p className="hq-error" role="alert">{actionError}</p>}<footer><button className="hq-button" type="button" disabled={busy} onClick={() => setAction(null)}>Cancel</button><button className="hq-button hq-primary" disabled={busy || !targetId || action?.mode === 'move' && targetId === fromId}>{busy ? 'Saving…' : action?.mode === 'move' ? 'Move here' : 'Copy here'}</button></footer></form></dialog>
  </>;
}

export function MemoryCreateDialog({ kind, section, targetId, onClose, onSaved, onError }: { kind: 'note' | 'section'; section?: MemorySection; targetId: string; onClose: () => void; onSaved: (result: MemorySection | KnowledgeEntry, kind: 'note' | 'section') => void; onError: (message: string) => void }) {
  const { projectId, canEdit, preview } = useCompany();
  const [title, setTitle] = useState(section?.name ?? ''); const [body, setBody] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); dialog.current?.querySelector('input')?.focus(); }, []);
  async function save(event: FormEvent) {
    event.preventDefault(); if (busy || !canEdit || preview) return; setBusy(true); setError('');
    try {
      const result = kind === 'section' ? await memoryLibraryApi.section(projectId, title, section?.id) : await knowledgeApi.create(projectId, { title, body, collection: 'Company' });
      if (kind === 'note' && targetId) { try { await memoryLibraryApi.organize(projectId, { sourceKind: 'note', sourceId: result.id }, targetId); } catch (failure) { onError(`Note saved, but could not add it to the section: ${(failure as Error).message}`); } }
      onSaved(result, kind); onClose();
    } catch (failure) { setError((failure as Error).message); } finally { setBusy(false); }
  }
  return <dialog className="hq-dialog pg-memory-create-dialog" ref={dialog} onCancel={(event) => { if (busy) event.preventDefault(); else onClose(); }} aria-label={kind === 'note' ? 'New note' : section ? 'Rename section' : 'New section'}><form onSubmit={save}><header><h2>{kind === 'note' ? 'New note' : section ? 'Rename section' : 'New section'}</h2><button type="button" className="pg-memory-icon-button" aria-label="Close editor" disabled={busy} onClick={onClose}><X size={18} /></button></header><fieldset disabled={busy}><label>{kind === 'note' ? 'Title' : 'Section name'}<input autoFocus required minLength={kind === 'note' ? 2 : 1} maxLength={kind === 'note' ? 200 : 80} value={title} onChange={(event) => setTitle(event.target.value)} placeholder={kind === 'note' ? 'Untitled note' : 'e.g. Research'} /></label>{kind === 'note' && <label>Note<textarea required rows={8} maxLength={60000} value={body} onChange={(event) => setBody(event.target.value)} placeholder="Write your note…" /></label>}</fieldset>{error && <p className="hq-error" role="alert">{error}</p>}<footer><button type="button" className="hq-button" disabled={busy} onClick={onClose}>Cancel</button><button className="hq-button hq-primary" disabled={busy || !canEdit || preview}>{busy ? 'Saving…' : kind === 'note' ? 'Save note' : section ? 'Save name' : 'Create section'}</button></footer></form></dialog>;
}
