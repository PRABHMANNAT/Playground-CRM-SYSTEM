import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowDown, ArrowDownToLine, ArrowUp, ArrowUpRight, Copy, FileText, FolderInput, ImageIcon, Link2, LoaderCircle, MoreHorizontal, Pencil, Presentation, Sheet, StickyNote, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCompany } from '../company/CompanyContext';
import type { KnowledgeEntry } from '../company/knowledge';
import type { Doc } from '../../lib/types';
import { getDocFileBlob } from '../../lib/api';
import { memoryLibraryApi } from './library';
import { memorySourceKey, parseChatGptLink, type MemoryAsset, type MemoryLibrary, type MemoryLink, type MemorySection, type MemorySource, type MemoryView } from '../../../../../shared/memory-library';

export type MemoryFilter = 'all' | 'documents' | 'notes' | 'images' | 'links' | 'communications';
export type MemoryItem = MemorySource & { name: string; image: boolean; doc?: Doc; note?: KnowledgeEntry; asset?: MemoryAsset; link?: MemoryLink };
export function memoryItems(docs: Doc[], notes: KnowledgeEntry[], library: MemoryLibrary): MemoryItem[] {
  return [
    ...docs.map((doc): MemoryItem => ({ sourceKind: 'document', sourceId: doc.id, name: doc.name, image: Boolean(doc.mimeType?.startsWith('image/')), doc })),
    ...notes.map((note): MemoryItem => ({ sourceKind: 'note', sourceId: note.id, name: note.title, image: false, note })),
    ...(library.links ?? []).map((link): MemoryItem => ({ sourceKind: 'link', sourceId: link.id, name: link.title, image: false, link })),
    ...library.assets.map((asset): MemoryItem => ({ sourceKind: 'asset', sourceId: asset.id, name: asset.name, image: asset.kind !== 'context', asset })),
  ];
}
export function matchesMemoryFilter(item: MemoryItem, filter: MemoryFilter) {
  return filter === 'all' || filter === 'images' && item.image || filter === 'notes' && Boolean(item.note || item.asset?.kind === 'context') || filter === 'documents' && Boolean(item.doc && !item.image) || filter === 'links' && Boolean(item.link);
}
function itemFormat(item: MemoryItem) {
  if (item.link) return 'ChatGPT link';
  if (item.note || item.asset?.kind === 'context') return 'Note';
  return (item.doc?.fileName ?? item.asset?.fileName)?.split('.').at(-1)?.toUpperCase() || 'Document';
}
function itemDate(item: MemoryItem) {
  return item.doc?.createdAt ?? item.note?.createdAt ?? item.link?.createdAt;
}
function displayDate(item: MemoryItem) {
  const date = itemDate(item);
  return date ? new Date(date).toLocaleDateString() : item.doc?.uploadedAt ?? '—';
}
function displaySize(item: MemoryItem) {
  const size = item.asset?.sizeBytes;
  if (size) return size >= 1024 * 1024 ? `${(size / 1024 / 1024).toFixed(1)} MB` : `${Math.round(size / 1024)} KB`;
  return item.doc?.size && item.doc.size !== 'Uploaded' ? item.doc.size : '—';
}
function itemStatus(item: MemoryItem) {
  if (item.note?.source === 'socrates') return 'AI interpretation';
  if (item.doc?.status === 'processing') return 'Processing';
  if (item.doc?.status === 'failed') return 'Indexing failed';
  return '';
}
function FileIcon({ item, size = 22 }: { item: MemoryItem; size?: number }) {
  const format = itemFormat(item);
  const Icon = item.link ? Link2 : item.image ? ImageIcon : ['PPT', 'PPTX', 'ODP'].includes(format) ? Presentation : ['XLSX', 'CSV', 'ODS'].includes(format) ? Sheet : format === 'Note' ? StickyNote : FileText;
  return <Icon size={size} strokeWidth={1.6} aria-hidden="true" />;
}
const detailColumns = [{ id: 'name', label: 'Name' }, { id: 'type', label: 'Type' }, { id: 'size', label: 'Size' }, { id: 'date', label: 'Added' }] as const;
type SortColumn = typeof detailColumns[number]['id'];
function compareItems(left: MemoryItem, right: MemoryItem, column: SortColumn) {
  if (column === 'size') return (left.doc?.sizeBytes ?? left.asset?.sizeBytes ?? 0) - (right.doc?.sizeBytes ?? right.asset?.sizeBytes ?? 0);
  if (column === 'date') return (itemDate(left) ?? '').localeCompare(itemDate(right) ?? '');
  if (column === 'type') return itemFormat(left).localeCompare(itemFormat(right));
  return left.name.localeCompare(right.name, undefined, { numeric: true, sensitivity: 'base' });
}
function downloadText(body: string, name: string) {
  const url = URL.createObjectURL(new Blob([body], { type: 'text/plain;charset=utf-8' })); const link = document.createElement('a'); link.href = url; link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function RenameMemoryDialog({ item, projectId, onClose, onSaved }: { item: MemoryItem; projectId: string; onClose: () => void; onSaved: (title: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState(item.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { dialog.current?.showModal(); dialog.current?.querySelector('input')?.select(); }, []);
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || title.trim() === item.name || busy) return;
    setBusy(true); setError('');
    try {
      const result = await memoryLibraryApi.rename(projectId, { sourceId: item.sourceId, sourceKind: item.sourceKind }, title.trim());
      onSaved(result.title);
    } catch (failure) { setError((failure as Error).message); } finally { setBusy(false); }
  }
  return <dialog ref={dialog} className="hq-dialog pg-memory-create-dialog" aria-labelledby="memory-rename-title" onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
    <form onSubmit={save}>
      <header><h2 id="memory-rename-title">Rename {item.note || item.asset?.kind === 'context' ? 'note' : 'file'}</h2><button type="button" className="pg-memory-icon-button" disabled={busy} aria-label="Close rename" onClick={onClose}><X size={18} /></button></header>
      <label>Name<input required maxLength={160} value={title} disabled={busy} onChange={(event) => setTitle(event.target.value)} /></label>
      {error && <p className="hq-error" role="alert">{error}</p>}
      <footer><button type="button" className="hq-button" disabled={busy} onClick={onClose}>Cancel</button><button className="hq-button hq-primary" disabled={busy || !title.trim() || title.trim() === item.name}>{busy ? 'Saving…' : 'Rename'}</button></footer>
    </form>
  </dialog>;
}

function MemoryItemMenu({ name, disabled, onAction, onRename }: { name: string; disabled: boolean; onAction: (mode: 'move' | 'copy') => void; onRename?: () => void }) {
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
    panel.current.showPopover();
    const height = panel.current.offsetHeight;
    Object.assign(panel.current.style, { left: `${Math.max(12, Math.min(rect.right - 190, innerWidth - 202))}px`, top: `${Math.max(8, Math.min(rect.bottom + height + 15 < innerHeight ? rect.bottom + 7 : rect.top - height - 7, innerHeight - height - 8))}px` });
    panel.current.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
  }
  return <span className="pg-memory-item-menu"><button ref={trigger} type="button" className="pg-memory-icon-button" aria-label={`Actions for ${name}`} aria-expanded={open} aria-haspopup="menu" onClick={show}><MoreHorizontal size={18} /></button><div ref={panel} {...{ popover: 'auto' }} className="pg-memory-file-menu" role="menu" aria-label={`Actions for ${name}`} onKeyDown={(event) => { if (['ArrowUp', 'ArrowDown'].includes(event.key)) { event.preventDefault(); const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')); const index = buttons.indexOf(document.activeElement as HTMLButtonElement); buttons[(index + (event.key === 'ArrowDown' ? 1 : buttons.length - 1)) % buttons.length]?.focus(); } }}>{onRename && <button role="menuitem" type="button" onClick={() => { panel.current?.hidePopover(); onRename(); }}><Pencil size={15} />Rename</button>}{(['move', 'copy'] as const).map((mode) => <button key={mode} role="menuitem" type="button" disabled={disabled} onClick={() => { panel.current?.hidePopover(); onAction(mode); }}>{mode === 'move' ? <FolderInput size={15} /> : <Copy size={15} />}{mode === 'move' ? 'Move to section' : 'Copy to section'}</button>)}</div></span>;
}
export function MemoryCollection({ items, library, sectionId, query, filter, view, onChanged, onRenamed, onError, onNotice }: { items: MemoryItem[]; library: MemoryLibrary; sectionId: string; query: string; filter: MemoryFilter; view: MemoryView; onChanged: () => Promise<void>; onRenamed: (item: MemorySource, title: string) => void; onError: (text: string) => void; onNotice: (text: string) => void }) {
  const { projectId, canEdit, preview, loading } = useCompany();
  const [opened, setOpened] = useState<MemoryItem | null>(null);
  const [action, setAction] = useState<{ item: MemoryItem; mode: 'move' | 'copy' } | null>(null);
  const [renameItem, setRenameItem] = useState<MemoryItem | null>(null);
  const [downloading, setDownloading] = useState('');
  const [targetId, setTargetId] = useState('');
  const [fromId, setFromId] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [sort, setSort] = useState<{ column: SortColumn; descending: boolean }>({ column: 'name', descending: false });
  const previewDialog = useRef<HTMLDialogElement>(null);
  const actionDialog = useRef<HTMLDialogElement>(null);
  const locations = (item: MemoryItem) => library.placements.filter((placement) => memorySourceKey(placement) === memorySourceKey(item)).map((placement) => placement.sectionId);
  const currentLocations = action ? locations(action.item) : [];
  useEffect(() => { if (opened) previewDialog.current?.showModal(); else previewDialog.current?.close(); }, [opened]);
  useEffect(() => { if (action) actionDialog.current?.showModal(); else actionDialog.current?.close(); }, [action]);
  const visible = items.filter((item) => matchesMemoryFilter(item, filter) && (!sectionId || locations(item).includes(sectionId)) && `${item.name} ${item.note?.body ?? ''} ${item.asset?.body ?? ''} ${item.link?.url ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()));
  async function copy(item: MemoryItem) {
    try {
      const text = item.link?.url ?? item.note?.body ?? item.asset?.body;
      if (!text) throw new Error('No text to copy');
      await navigator.clipboard.writeText(text);
      onNotice(item.link ? 'Link copied' : item.note ? 'Note copied' : 'Context copied');
    } catch { onError('Could not copy to the clipboard.'); }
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
    return <MemoryItemMenu name={item.name} disabled={!canEdit || preview || library.sections.length === 0} onAction={(mode) => organize(item, mode)} onRename={canEdit && !preview && !item.link ? () => setRenameItem(item) : undefined} />;
  }
  function controls(item: MemoryItem) {
    return <div className="pg-memory-item-controls">
      {(item.link || item.note || item.asset?.body) && <button type="button" className="pg-memory-icon-button" aria-label={`Copy ${item.name}`} title={item.link ? 'Copy link' : 'Copy text'} onClick={() => void copy(item)}><Copy size={16} /></button>}
      {!item.link && <button type="button" className="pg-memory-icon-button" aria-label={`Download ${item.name}`} title="Download original" disabled={Boolean(downloading) || preview && Boolean(item.doc)} onClick={() => void download(item)}>{downloading === item.sourceId ? <LoaderCircle size={17} className="pg-memory-spin" /> : <ArrowDownToLine size={17} />}</button>}
      {menu(item)}
    </div>;
  }
  function openItem(item: MemoryItem, content: ReactNode, className: string, label?: string) {
    if (item.doc) return <Link className={className} aria-label={label} to={`/memory/docs/${item.doc.id}/view`}>{content}</Link>;
    if (item.link) {
      const destination = parseChatGptLink(item.link.url);
      return destination ? <a className={className} aria-label={label} href={destination.href} target="_blank" rel="noopener noreferrer">{content}</a> : <span className={className}>{content}</span>;
    }
    return <button className={className} aria-label={label} type="button" onClick={() => setOpened(item)}>{content}</button>;
  }

  function renderCard(item: MemoryItem) {
    const media = item.asset?.url;
    const icon = media ? <img src={media} loading="lazy" alt={item.name} /> : <span className="pg-memory-large-icon"><FileIcon item={item} size={46} /></span>;
    const imageClass = `pg-memory-asset-image ${item.asset?.darkPreview ? 'is-dark' : ''} ${item.asset?.kind === 'logo' ? 'is-logo' : ''}`;
    return <article className="pg-memory-asset-card" key={memorySourceKey(item)}>
      {openItem(item, icon, imageClass, `${item.link ? 'Open' : 'Preview'} ${item.name}`)}
      <div className="pg-memory-asset-caption"><div className="pg-memory-asset-name"><h2>{item.name}</h2>{itemStatus(item) && <small>{itemStatus(item)}</small>}</div>{controls(item)}</div>
    </article>;
  }

  function renderRow(item: MemoryItem) {
    const content = <><span className={`pg-memory-file-icon ${item.image ? 'is-image' : ''}`}><FileIcon item={item} /></span>
      <div><h2>{item.name}</h2><p><span>{itemFormat(item)}</span>{displaySize(item) !== '—' && <span>{displaySize(item)}</span>}{item.doc?.uploadedAt && <span>{item.doc.uploadedAt}</span>}{item.note && <span>{item.note.source === 'socrates' ? 'AI interpretation' : 'Source note'}</span>}{item.link && <span>{parseChatGptLink(item.link.url)?.hostname}</span>}</p></div>
      <ArrowUpRight size={17} className="pg-memory-open-icon" aria-hidden="true" /></>;
    return <article className="pg-memory-document" key={memorySourceKey(item)}>
      {openItem(item, content, 'pg-memory-document-link')}
      {item.doc?.status && item.doc.status !== 'ready' && <span className="pg-memory-doc-status">{item.doc.status === 'failed' ? 'Indexing failed' : 'Processing'}</span>}
      {controls(item)}
    </article>;
  }

  const details = view === 'details' && visible.length > 0;
  const detailItems = details ? [...visible].sort((a, b) => (sort.descending ? -1 : 1) * compareItems(a, b, sort.column) || compareItems(a, b, 'name')) : [];
  return <>
    {view !== 'details' && <div className={`pg-memory-asset-grid${view === 'large' ? ' is-large' : ''}`}>{visible.filter((item) => view === 'large' || item.asset?.url).map(renderCard)}</div>}
    {details && <div className="pg-memory-details">
      <table aria-label="Memory details">
        <thead><tr>{detailColumns.map(({ id, label }) => <th key={id} scope="col" className={`pg-memory-detail-${id}`} aria-sort={sort.column === id ? sort.descending ? 'descending' : 'ascending' : undefined}>
          <button type="button" onClick={() => setSort((current) => ({ column: id, descending: current.column === id && !current.descending }))}>{label}{sort.column === id && (sort.descending ? <ArrowDown size={13} /> : <ArrowUp size={13} />)}</button>
        </th>)}<th scope="col" className="pg-memory-detail-actions"><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{detailItems.map((item) => <tr key={memorySourceKey(item)}>
          <td>{openItem(item, <><span className="pg-memory-file-icon"><FileIcon item={item} size={17} /></span><span><strong>{item.name}</strong>{itemStatus(item) && <small className="pg-memory-detail-status">{itemStatus(item)}</small>}<small className="pg-memory-detail-mobile">{itemFormat(item)} · {displayDate(item)}{displaySize(item) !== '—' && ` · ${displaySize(item)}`}</small></span></>, 'pg-memory-detail-open')}</td>
          <td className="pg-memory-detail-type">{itemFormat(item)}</td><td className="pg-memory-detail-size">{displaySize(item)}</td><td className="pg-memory-detail-date">{displayDate(item)}</td><td className="pg-memory-detail-actions">{controls(item)}</td>
        </tr>)}</tbody>
      </table>
    </div>}
    <div className="pg-memory-documents" aria-label={filter === 'notes' ? 'Notes' : 'Memory files'} aria-busy={loading}>
      {view === 'tiles' && visible.filter((item) => !item.asset?.url).map(renderRow)}
      {!visible.length && <div className="pg-memory-empty"><FileText size={28} strokeWidth={1.3} /><p>{loading ? 'Loading Memory…' : query ? 'No matching items' : sectionId ? 'This section is empty' : 'No items yet'}</p></div>}
    </div>
    {renameItem && <RenameMemoryDialog item={renameItem} projectId={projectId} onClose={() => setRenameItem(null)} onSaved={(title) => {
      onRenamed(renameItem, title); onNotice('Renamed'); setRenameItem(null);
    }} />}
    <dialog className="hq-dialog pg-memory-asset-dialog" ref={previewDialog} onCancel={() => setOpened(null)} aria-label={opened?.name ?? 'Memory preview'}><header><h2>{opened?.name}</h2><button type="button" className="pg-memory-icon-button" aria-label="Close preview" onClick={() => setOpened(null)}><X size={19} /></button></header>{opened?.asset?.url ? <div className={`pg-memory-full-image ${opened.asset.darkPreview ? 'is-dark' : ''}`}><img src={opened.asset.url} alt={opened.name} /></div> : <div className="pg-memory-note-body">{opened?.note?.body ?? opened?.asset?.body}</div>}<footer>{opened && <>{(opened.note || opened.asset?.body) && <button type="button" className="hq-button" onClick={() => void copy(opened)}><Copy size={15} />Copy text</button>}<button type="button" className="hq-button hq-primary" onClick={() => void download(opened)}><ArrowDownToLine size={15} />Download</button></>}</footer></dialog>
    <dialog className="hq-dialog pg-memory-organize-dialog" ref={actionDialog} onCancel={(event) => { if (busy) event.preventDefault(); else setAction(null); }} aria-label={action?.mode === 'move' ? 'Move to section' : 'Copy to section'}><form onSubmit={saveOrganization}><header><h2>{action?.mode === 'move' ? 'Move' : 'Copy'} to section</h2><button className="pg-memory-icon-button" type="button" disabled={busy} aria-label="Close section action" onClick={() => setAction(null)}><X size={18} /></button></header><p className="pg-memory-dialog-item">{action?.item.name}</p><fieldset disabled={busy}>{action?.mode === 'move' && currentLocations.length > 1 && <label>From<select value={fromId} onChange={(event) => setFromId(event.target.value)}>{library.sections.filter((section) => currentLocations.includes(section.id)).map((section) => <option key={section.id} value={section.id}>{section.name}</option>)}</select></label>}<label>To<select value={targetId} onChange={(event) => setTargetId(event.target.value)} required><option value="" disabled>Choose a section</option>{library.sections.filter((section) => action?.mode === 'copy' || section.id !== fromId).map((section) => <option key={section.id} value={section.id}>{section.name}</option>)}</select></label></fieldset>{actionError && <p className="hq-error" role="alert">{actionError}</p>}<footer><button className="hq-button" type="button" disabled={busy} onClick={() => setAction(null)}>Cancel</button><button className="hq-button hq-primary" disabled={busy || !targetId || action?.mode === 'move' && targetId === fromId}>{busy ? 'Saving…' : action?.mode === 'move' ? 'Move here' : 'Copy here'}</button></footer></form></dialog>
  </>;
}

export function MemorySectionDialog({ section, onClose, onSaved }: { section?: MemorySection; onClose: () => void; onSaved: (result: MemorySection) => void }) {
  const { projectId, canEdit, preview } = useCompany();
  const [title, setTitle] = useState(section?.name ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); dialog.current?.querySelector('input')?.focus(); }, []);
  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy || !canEdit || preview) return;
    setBusy(true);
    setError('');
    try {
      onSaved(await memoryLibraryApi.section(projectId, title, section?.id));
      onClose();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return <dialog className="hq-dialog pg-memory-create-dialog" ref={dialog} aria-labelledby="memory-section-title" onCancel={(event) => {
    event.preventDefault();
    if (!busy) onClose();
  }}>
    <form onSubmit={save}>
      <header>
        <h2 id="memory-section-title">{section ? 'Rename section' : 'New section'}</h2>
        <button type="button" className="pg-memory-icon-button" aria-label="Close editor" disabled={busy} onClick={onClose}><X size={18} /></button>
      </header>
      <fieldset disabled={busy}><label>Section name<input required maxLength={80} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Research" /></label></fieldset>
      {error && <p className="hq-error" role="alert">{error}</p>}
      <footer>
        <button type="button" className="hq-button" disabled={busy} onClick={onClose}>Cancel</button>
        <button className="hq-button hq-primary" disabled={busy || !canEdit || preview}>{busy ? 'Saving…' : section ? 'Save name' : 'Create section'}</button>
      </footer>
    </form>
  </dialog>;
}
