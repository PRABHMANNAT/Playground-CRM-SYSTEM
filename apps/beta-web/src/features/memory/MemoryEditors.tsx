import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link2, StickyNote, X } from 'lucide-react';
import { parseChatGptLink, type MemoryLink, type MemorySection } from '../../../../../shared/memory-library';
import { knowledgeApi, type KnowledgeEntry } from '../company/knowledge';
import { memoryLibraryApi } from './library';

export function QuickMemoryNote({ open, onOpen, onClose, projectId, sectionId, onSaved }: {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  projectId: string;
  sectionId: string;
  onSaved: (note: KnowledgeEntry, placementError?: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const textarea = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (open) textarea.current?.focus(); }, [open]);

  async function save(event: FormEvent) {
    event.preventDefault();
    const text = body.trim();
    if (!text || busy) return;
    const firstLine = text.split(/\r?\n/, 1)[0].trim().slice(0, 72);
    const name = title.trim() || (firstLine.length >= 2 ? firstLine : 'Untitled note');
    setBusy(true);
    setError('');
    try {
      const note = await knowledgeApi.create(projectId, { title: name, body: text, collection: 'Company' });
      let placementError: string | undefined;
      if (sectionId) {
        try { await memoryLibraryApi.organize(projectId, { sourceKind: 'note', sourceId: note.id }, sectionId); }
        catch (failure) { placementError = `Note saved to Everything. It couldn’t be added to this section: ${(failure as Error).message}`; }
      }
      setTitle('');
      setBody('');
      onSaved(note, placementError);
      onClose();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!open) return <button className="pg-memory-note-trigger" type="button" onClick={onOpen}><StickyNote size={17} />Take a note…</button>;
  return <form className="pg-memory-quick-note" aria-label="Quick note" onSubmit={save} onKeyDown={(event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      event.currentTarget.requestSubmit();
    }
  }}>
    <input aria-label="Note title (optional)" placeholder="Title (optional)" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} disabled={busy} />
    <textarea ref={textarea} aria-label="Note text" placeholder="Take a note…" value={body} onChange={(event) => setBody(event.target.value)} rows={3} maxLength={60000} required disabled={busy} />
    {error && <p role="alert" className="hq-error">{error}</p>}
    <footer>
      <kbd>Ctrl / ⌘ + Enter</kbd>
      <button type="button" className="hq-button" disabled={busy} onClick={onClose}>Close</button>
      <button type="submit" className="hq-button hq-primary" disabled={busy || !body.trim()}>{busy ? 'Saving…' : 'Save note'}</button>
    </footer>
  </form>;
}

export function ChatGptLinkDialog({ projectId, section, onClose, onSaved }: {
  projectId: string;
  section?: MemorySection;
  onClose: () => void;
  onSaved: (link: MemoryLink) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    dialog.current?.showModal();
    input.current?.focus();
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const link = parseChatGptLink(url);
    if (!link) { setError('Paste an HTTPS link from ChatGPT.'); return; }
    setBusy(true);
    setError('');
    try { onSaved(await memoryLibraryApi.saveLink(projectId, link.href, title.trim(), section?.id)); }
    catch (failure) { setError((failure as Error).message); }
    finally { setBusy(false); }
  }

  return <dialog ref={dialog} className="hq-dialog pg-memory-create-dialog" aria-labelledby="memory-link-title" onCancel={(event) => {
    event.preventDefault();
    if (!busy) onClose();
  }}>
    <form onSubmit={save}>
      <header>
        <h2 id="memory-link-title"><Link2 size={19} /> Add ChatGPT link</h2>
        <button className="pg-memory-icon-button" aria-label="Close link editor" type="button" disabled={busy} onClick={onClose}><X size={18} /></button>
      </header>
      <fieldset disabled={busy}>
        <label>ChatGPT URL<input ref={input} type="url" value={url} onChange={(event) => { setUrl(event.target.value); setError(''); }} placeholder="https://chatgpt.com/share/…" maxLength={2048} required /></label>
        <label>Title (optional)<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Something your team will recognize" maxLength={160} /></label>
      </fieldset>
      {section && <p className="pg-memory-link-destination">Save to <strong>{section.name}</strong></p>}
      {error && <p className="hq-error" role="alert">{error}</p>}
      <footer>
        <button className="hq-button" type="button" disabled={busy} onClick={onClose}>Cancel</button>
        <button className="hq-button hq-primary" disabled={busy}>{busy ? 'Saving…' : 'Save link'}</button>
      </footer>
    </form>
  </dialog>;
}
