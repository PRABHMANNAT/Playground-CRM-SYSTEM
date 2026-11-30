import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronDown, Crown, ExternalLink, FileSpreadsheet, LoaderCircle, Network, Plus, Search, Star, Upload, UsersRound, X } from 'lucide-react';
import { apiJson } from '../lib/api';
import { useCompany } from '../features/company/CompanyContext';
import { useAuth } from '../context/AuthContext';
import { FounderAvatar } from '../components/ui/FounderAvatar';
import { emptyConnectionFields, parseLinkedinCsv, type CompanyConnection, type ConnectionFields, type ConnectionOwner, type ConnectionsPage as ConnectionsPayload } from '../../../../shared/connections';
import '../styles/connections.css';

const people = [{ id: 'prabh', name: 'Prabh' }, { id: 'adhiraj', name: 'Adi' }, { id: 'veer', name: 'Veer' }] as const;
const emptyPage: ConnectionsPayload = { items: [], total: 0, page: 1, pageSize: 50, counts: { all: 0, important: 0, prabh: 0, adhiraj: 0, veer: 0 } };
const fullName = (person: Pick<CompanyConnection, 'firstName' | 'lastName'>) => `${person.firstName} ${person.lastName}`.trim();
type View = 'all' | 'important' | ConnectionOwner;

function connectionsUrl(path: string, view: View, query: string, page: number) {
  const params = new URLSearchParams({ page: String(page), pageSize: String(emptyPage.pageSize) });
  if (view === 'important') params.set('important', 'true');
  else if (view !== 'all') params.set('owner', view);
  if (query) params.set('q', query);
  return `${path}?${params}`;
}

export function ConnectionsPage() {
  const { projectId, preview } = useCompany();
  const { user } = useAuth();
  const actor = people.find((person) => person.id === user?.founderId)?.id;
  const [view, setView] = useState<View>('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [directory, setDirectory] = useState<{ key: string; data: ConnectionsPayload }>();
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  const [busyId, setBusyId] = useState('');
  const [selected, setSelected] = useState<CompanyConnection | null>(null);
  const [fields, setFields] = useState<ConnectionFields>(emptyConnectionFields);
  const [owner, setOwner] = useState<ConnectionOwner>('prabh');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [csv, setCsv] = useState('');
  const [filename, setFilename] = useState('');
  const [csvCount, setCsvCount] = useState(0);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState('');
  const [reading, setReading] = useState(false);
  const editDialog = useRef<HTMLDialogElement>(null);
  const importDialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const moreRequest = useRef<AbortController | null>(null);
  const scope = useRef(projectId); scope.current = projectId;
  const path = `/v1/projects/${projectId}/connections`;
  const firstPageUrl = connectionsUrl(path, view, query, 1);
  const directoryKey = `${firstPageUrl}:${revision}`;
  const data = directory?.key === directoryKey ? directory.data : emptyPage;
  const hasMore = data.page * data.pageSize < data.total;

  useEffect(() => { const timer = setTimeout(() => setQuery(search.trim()), 250); return () => clearTimeout(timer); }, [search]);
  useEffect(() => { setView('all'); setSearch(''); setQuery(''); setNotice(''); editDialog.current?.close(); importDialog.current?.close(); }, [projectId]);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(''); setLoadingMore(false); setMoreError('');
    if (!projectId || preview) { setDirectory(undefined); setLoading(false); return; }
    void apiJson<ConnectionsPayload>(firstPageUrl, { signal: controller.signal }).then((result) => {
      if (!controller.signal.aborted) setDirectory({ key: directoryKey, data: result });
    }).catch((e: Error) => { if (!controller.signal.aborted) setError(e.message); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => {
      controller.abort();
      moreRequest.current?.abort();
      moreRequest.current = null;
    };
  }, [projectId, preview, directoryKey, firstPageUrl]);

  async function showMore() {
    if (!hasMore || moreRequest.current) return;
    const controller = new AbortController();
    moreRequest.current = controller;
    setLoadingMore(true);
    setMoreError('');
    try {
      const next = await apiJson<ConnectionsPayload>(connectionsUrl(path, view, query, data.page + 1), { signal: controller.signal });
      if (controller.signal.aborted) return;
      setDirectory((current) => {
        if (current?.key !== directoryKey) return current;
        const loadedIds = new Set(current.data.items.map((person) => person.id));
        return { key: directoryKey, data: { ...next, items: [...current.data.items, ...next.items.filter((person) => !loadedIds.has(person.id))] } };
      });
    } catch (failure) {
      if (!controller.signal.aborted) setMoreError((failure as Error).message);
    } finally {
      if (moreRequest.current === controller) {
        moreRequest.current = null;
        setLoadingMore(false);
      }
    }
  }

  function choose(next: View) { setView(next); setError(''); }
  function openPerson(person?: CompanyConnection) {
    setSelected(person ?? null); setFields(person ? { ...person } : emptyConnectionFields());
    setOwner(person?.ownerKey ?? (people.some((owner) => owner.id === view) ? view as ConnectionOwner : actor ?? 'prabh')); setFormError(''); editDialog.current?.showModal();
  }
  async function savePerson(event: FormEvent) {
    event.preventDefault(); if (saving || preview) return;
    if (!fields.firstName.trim() && !fields.lastName.trim()) { setFormError('Add a first or last name.'); return; }
    setSaving(true); setFormError(''); const currentProject = projectId;
    // Send editable fields only; imported metadata and ownership are never overwritten by this form.
    const body = Object.fromEntries(Object.keys(emptyConnectionFields()).map((key) => [key, fields[key as keyof ConnectionFields]]));
    try {
      await apiJson(`${path}${selected ? `/${selected.id}` : ''}`, { method: selected ? 'PATCH' : 'POST', body: JSON.stringify({ ...body, ...(selected ? { version: selected.version } : { ownerKey: owner }) }) });
      if (scope.current !== currentProject) return;
      editDialog.current?.close(); setNotice(selected ? 'Contact updated.' : 'Person added.'); if (!selected) { setSearch(''); setQuery(''); choose(fields.isImportant ? 'important' : owner); } setRevision((n) => n + 1);
    } catch (e) { if (scope.current === currentProject) setFormError((e as Error).message); } finally { setSaving(false); }
  }
  async function toggleImportant(person: CompanyConnection) {
    if (busyId || preview) return;
    setBusyId(person.id); setError(''); const currentProject = projectId;
    try {
      const updated = await apiJson<CompanyConnection>(`${path}/${person.id}`, { method: 'PATCH', body: JSON.stringify({ version: person.version, isImportant: !person.isImportant }) });
      if (scope.current !== currentProject) return;
      if (view === 'important') { setRevision((n) => n + 1); return; }
      setDirectory((current) => {
        if (current?.key !== directoryKey) return current;
        const important = current.data.counts.important + Number(updated.isImportant) - Number(person.isImportant);
        return { ...current, data: { ...current.data, counts: { ...current.data.counts, important }, items: current.data.items.map((item) => item.id === updated.id ? updated : item) } };
      });
    }
    catch (e) { if (scope.current === currentProject) setError((e as Error).message); } finally { setBusyId(''); }
  }
  async function readCsv(file?: File) {
    if (!file || importing) return;
    setImportError(''); setCsv(''); setCsvCount(0); setFilename('');
    if (!file.name.toLowerCase().endsWith('.csv') || file.size > 5 * 1024 * 1024) { setImportError('Choose a LinkedIn Connections.csv file smaller than 5 MB.'); return; }
    setReading(true); const currentProject = projectId;
    try { const text = await file.text(); const parsed = parseLinkedinCsv(text); if (scope.current !== currentProject) return; setCsv(text); setCsvCount(parsed.records.length); setFilename(file.name); }
    catch (e) { setImportError((e as Error).message); } finally { setReading(false); }
  }
  async function importCsv(event: FormEvent) {
    event.preventDefault(); if (importing || !csv || !actor || preview) return;
    setImporting(true); setImportError(''); const currentProject = projectId;
    try {
      const result = await apiJson<{ created: number; updated: number; skipped: number }>(`${path}/import`, { method: 'POST', body: JSON.stringify({ csv }) });
      if (scope.current !== currentProject) return;
      setNotice(`${result.created.toLocaleString()} added · ${result.updated.toLocaleString()} updated${result.skipped ? ` · ${result.skipped.toLocaleString()} skipped` : ''}`);
      setCsv(''); setCsvCount(0); setFilename(''); setSearch(''); setQuery(''); importDialog.current?.close(); choose(actor); setRevision((n) => n + 1);
    } catch (e) { if (scope.current === currentProject) setImportError((e as Error).message); } finally { setImporting(false); }
  }
  return <section className="pg-connections-page">
    <header className="pg-connections-header"><div><span className="pg-connections-eyebrow"><UsersRound size={15} />Shared network</span><h1>Connections<span>.</span></h1></div><div className="pg-connections-actions"><button className="hq-button" disabled={!actor || preview} onClick={() => { setImportError(''); importDialog.current?.showModal(); }}><Upload size={16} />Import CSV</button><button className="hq-button hq-primary" disabled={preview} onClick={() => openPerson()}><Plus size={17} />Add person</button></div></header>
    <nav className="pg-connections-views" aria-label="Connection networks">
      <button className={view === 'all' ? 'is-active' : ''} aria-pressed={view === 'all'} onClick={() => choose('all')}><span className="pg-network-icon"><Network size={21} strokeWidth={1.8} aria-hidden="true" /></span><span>All connections<small>{data.counts.all.toLocaleString()}</small></span></button>
      {people.map((person) => <button key={person.id} className={view === person.id ? 'is-active' : ''} aria-pressed={view === person.id} onClick={() => choose(person.id)}><FounderAvatar person={person.id} size={34} decorative /><span>{person.name}<small>{data.counts[person.id].toLocaleString()}</small></span></button>)}
      <button className={`is-important ${view === 'important' ? 'is-active' : ''}`} aria-pressed={view === 'important'} onClick={() => choose('important')}><span className="pg-network-icon"><Crown size={21} strokeWidth={1.8} fill="currentColor" fillOpacity={0.14} aria-hidden="true" /></span><span>Important people<small>{data.counts.important.toLocaleString()}</small></span></button>
    </nav>
    <div className="pg-connections-toolbar"><h2>{view === 'important' ? 'Important people' : view === 'all' ? 'Everyone’s connections' : `${people.find((person) => person.id === view)?.name}’s connections`}</h2><label className="pg-connections-search"><Search size={17} /><input type="search" aria-label="Search connections" placeholder="Search people, roles or companies" value={search} onChange={(event) => setSearch(event.target.value)} /></label></div>
    {notice && <div className="pg-connections-notice" role="status">{notice}<button aria-label="Dismiss notification" onClick={() => setNotice('')}><X size={14} /></button></div>}
    {error && <div className="pg-connections-error" role="alert">{error}<button className="hq-button" onClick={() => setRevision((n) => n + 1)}>Retry</button></div>}
    <div className="pg-connections-directory" aria-busy={loading}>
      <div className="pg-connections-columns" aria-hidden="true"><span>Person</span><span>Company & role</span><span>Network</span><span>Important</span></div>
      {loading ? <div className="pg-connections-empty" role="status"><LoaderCircle size={24} className="pg-connections-spin" /><p>Loading connections…</p></div> : data.items.length ? data.items.map((person) => <article key={person.id} className="pg-connection-row">
        <button className="pg-connection-person" onClick={() => openPerson(person)}><span className="pg-contact-initials" aria-hidden="true">{`${person.firstName[0] ?? ''}${person.lastName[0] ?? ''}`.toUpperCase()}</span><span><strong>{fullName(person)}</strong><small>{person.email || person.location || (person.source === 'linkedin' ? 'LinkedIn connection' : person.relationship || 'Contact')}</small></span></button>
        <div className="pg-connection-work"><strong>{person.company || '—'}</strong><small>{person.position || person.relationship || '—'}</small></div>
        <div className="pg-connection-owner"><FounderAvatar person={person.ownerKey} size={25} decorative /><span>{people.find((owner) => owner.id === person.ownerKey)?.name}</span>{person.linkedinUrl && <a href={person.linkedinUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open ${fullName(person)} on LinkedIn`} title="LinkedIn profile"><ExternalLink size={14} /></a>}</div>
        <button className={`pg-important-toggle ${person.isImportant ? 'is-active' : ''}`} disabled={Boolean(busyId) || loadingMore || preview} aria-pressed={person.isImportant} aria-label={`${person.isImportant ? 'Remove' : 'Mark'} ${fullName(person)} ${person.isImportant ? 'from' : 'as'} important`} onClick={() => void toggleImportant(person)}>{busyId === person.id ? <LoaderCircle size={17} className="pg-connections-spin" /> : <Star size={18} fill={person.isImportant ? 'currentColor' : 'none'} />}</button>
      </article>) : <div className="pg-connections-empty"><UsersRound size={32} strokeWidth={1.3} /><p>{query ? 'No matching connections' : view === 'important' ? 'Star a connection or add someone important.' : view === 'all' ? 'Import your LinkedIn connections to get started.' : 'No connections uploaded yet.'}</p>{!query && <button className="hq-button" disabled={preview} onClick={() => openPerson()}><Plus size={15} />Add person</button>}</div>}
    </div>
    {!loading && data.total > 0 && <footer className="pg-connections-pagination">
      <span role="status">Showing {data.items.length.toLocaleString()} of {data.total.toLocaleString()} {data.total === 1 ? 'person' : 'people'}</span>
      {hasMore && <button className="hq-button" disabled={loadingMore || Boolean(busyId)} onClick={() => void showMore()}>
        {loadingMore ? <LoaderCircle size={16} className="pg-connections-spin" aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
        {loadingMore ? 'Loading more…' : moreError ? 'Retry' : 'Show more'}
      </button>}
      {moreError && <span className="hq-error" role="alert">{moreError}</span>}
    </footer>}
    <dialog className="hq-dialog pg-connection-dialog" aria-labelledby="connection-contact-title" ref={editDialog} onCancel={(event) => { if (saving) event.preventDefault(); }}><form onSubmit={savePerson}><header><div><span className="pg-connections-eyebrow">{selected ? 'Contact details' : 'Shared contact'}</span><h2 id="connection-contact-title">{selected ? fullName(selected) : 'Add a person'}</h2></div><button type="button" className="pg-connection-close" disabled={saving} aria-label="Close contact" onClick={() => editDialog.current?.close()}><X size={19} /></button></header>
      <fieldset disabled={saving} className="pg-contact-fields"><div className="pg-contact-two"><label>First name<input autoComplete="off" maxLength={120} value={fields.firstName} onChange={(e) => setFields({ ...fields, firstName: e.target.value })} /></label><label>Last name<input maxLength={120} value={fields.lastName} onChange={(e) => setFields({ ...fields, lastName: e.target.value })} /></label></div><div className="pg-contact-two"><label>Company<input maxLength={300} value={fields.company} onChange={(e) => setFields({ ...fields, company: e.target.value })} /></label><label>Role<input maxLength={300} value={fields.position} onChange={(e) => setFields({ ...fields, position: e.target.value })} /></label></div>
      <label>LinkedIn profile<input type="url" placeholder="https://www.linkedin.com/in/…" maxLength={1000} value={fields.linkedinUrl} onChange={(e) => setFields({ ...fields, linkedinUrl: e.target.value })} /></label><div className="pg-contact-two"><label>Email<input type="email" maxLength={254} value={fields.email} onChange={(e) => setFields({ ...fields, email: e.target.value })} /></label><label>Phone<input type="tel" maxLength={80} value={fields.phone} onChange={(e) => setFields({ ...fields, phone: e.target.value })} /></label></div><div className="pg-contact-two"><label>Location<input maxLength={200} value={fields.location} onChange={(e) => setFields({ ...fields, location: e.target.value })} /></label><label>Relationship<input placeholder="Investor, mentor, partner…" maxLength={100} value={fields.relationship} onChange={(e) => setFields({ ...fields, relationship: e.target.value })} /></label></div>
      {!selected && <label>Network<select value={owner} onChange={(e) => setOwner(e.target.value as ConnectionOwner)}>{people.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>}<label>Notes<textarea rows={3} maxLength={8000} value={fields.notes} onChange={(e) => setFields({ ...fields, notes: e.target.value })} /></label><label className="pg-contact-important"><input type="checkbox" checked={fields.isImportant} onChange={(e) => setFields({ ...fields, isImportant: e.target.checked })} /><Star size={16} />Important person</label></fieldset>
      {formError && <p role="alert" className="hq-error">{formError}</p>}<footer><button type="button" className="hq-button" disabled={saving} onClick={() => editDialog.current?.close()}>Cancel</button><button className="hq-button hq-primary" disabled={saving}>{saving ? 'Saving…' : selected ? 'Save changes' : 'Add person'}</button></footer>
    </form></dialog>
    <dialog className="hq-dialog pg-connections-import" aria-labelledby="connection-import-title" ref={importDialog} onCancel={(event) => { if (importing) event.preventDefault(); }}><form onSubmit={importCsv}><header><div><span className="pg-connections-eyebrow">LinkedIn export</span><h2 id="connection-import-title">Import connections</h2></div><button type="button" className="pg-connection-close" disabled={importing} aria-label="Close import" onClick={() => importDialog.current?.close()}><X size={19} /></button></header><div className="pg-import-owner"><FounderAvatar person={actor ?? 'prabh'} size={36} decorative /><div><strong>{people.find((person) => person.id === actor)?.name}’s network</strong><small>Visible to Prabh, Adi and Veer</small></div></div>
      <div className="pg-connections-dropzone" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); void readCsv(event.dataTransfer.files[0]); }}><FileSpreadsheet size={30} strokeWidth={1.4} /><strong>{filename || 'Drop Connections.csv here'}</strong><span>{reading ? 'Reading CSV…' : csvCount ? `${csvCount.toLocaleString()} connections ready` : 'LinkedIn CSV · up to 5 MB'}</span><button className="hq-button" type="button" disabled={importing || reading} onClick={() => fileInput.current?.click()}>Choose CSV</button><input hidden ref={fileInput} type="file" accept=".csv,text/csv" onChange={(e) => { void readCsv(e.target.files?.[0]); e.target.value = ''; }} /></div>
      <p className="pg-import-hint">Existing connections are updated. Notes and important flags are kept.</p>{importError && <p className="hq-error" role="alert">{importError}</p>}<footer><button className="hq-button" type="button" disabled={importing} onClick={() => importDialog.current?.close()}>Cancel</button><button className="hq-button hq-primary" disabled={importing || reading || !csv}>{importing ? 'Importing…' : csvCount ? `Import ${csvCount.toLocaleString()} connections` : 'Import connections'}</button></footer>
    </form></dialog>
  </section>;
}
