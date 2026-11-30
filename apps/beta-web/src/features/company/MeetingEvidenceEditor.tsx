import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AudioLines, Upload, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiJson } from '../../lib/api';
import { MEETING_AUDIO_LIMIT, MEETING_AUDIO_TYPES } from '../../../../../shared/meeting-audio';
import { useCompany } from './CompanyContext';
import { EVIDENCE_KINDS, EVIDENCE_LABELS, saveMeetingEvidence, type EvidenceKind } from './meetingEvidence';
import type { CompanyEvent } from './types';

export function MeetingEvidenceEditor({ meetings, meetingId = '', initialKind = 'note', onClose, onSaved }: { meetings: CompanyEvent[]; meetingId?: string; initialKind?: EvidenceKind; onClose: () => void; onSaved: (kind: EvidenceKind) => void }) {
  const { projectId, canEdit } = useCompany();
  const { ai } = useAuth();
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(meetingId);
  const [kind, setKind] = useState(initialKind);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [reviewTranscript, setReviewTranscript] = useState(false);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { dialog.current?.showModal(); }, []);
  async function transcribe(file: File) {
    setTranscribing(true);
    setError('');
    try {
      if (file.size > MEETING_AUDIO_LIMIT) throw new Error('Choose an audio clip up to 4 MB.');
      const form = new FormData();
      form.append('audio', file);
      const { text } = await apiJson<{ text: string }>(`/v1/projects/${projectId}/context/transcribe`, { method: 'POST', body: form });
      setBody(text);
      if (!title.trim()) setTitle(file.name.replace(/\.[^.]+$/, '').slice(0, 200));
      setReviewTranscript(true);
    } catch (caught) { setError((caught as Error).message); }
    finally { setTranscribing(false); }
  }
  async function save(event: FormEvent) {
    event.preventDefault(); if (!canEdit || busy || reading || transcribing) return;
    setBusy(true); setError('');
    try { await saveMeetingEvidence(projectId, { kind, title, body, meetingId: selected, startsAt: meetings.find((meeting) => meeting.id === selected)?.startsAt }); onSaved(kind); }
    catch (caught) { setError(caught instanceof Error ? caught.message : 'Could not save this meeting record.'); }
    finally { setBusy(false); }
  }
  return <dialog ref={dialog} className="hq-dialog pg-meet-evidence-dialog" aria-labelledby="meeting-evidence-title" onCancel={(event) => { event.preventDefault(); if (!busy && !transcribing) onClose(); }}>
    <form onSubmit={save}><header><h2 id="meeting-evidence-title">Add a meeting record</h2><button className="hq-icon-button" type="button" aria-label="Close meeting record" onClick={onClose} disabled={busy || transcribing}><X size={18} /></button></header>
      <fieldset disabled={busy || transcribing || !canEdit}>
        <div className="hq-form-row"><label>Record type<select value={kind} onChange={(event) => setKind(event.target.value as EvidenceKind)}>{EVIDENCE_KINDS.map((value) => <option key={value} value={value}>{EVIDENCE_LABELS[value]}</option>)}</select></label><label>Meeting<select value={selected} onChange={(event) => setSelected(event.target.value)}><option value="">General meeting record</option>{meetings.map((meeting) => <option value={meeting.id} key={meeting.id}>{meeting.title}</option>)}</select></label></div>
        <label>Title<input required minLength={2} maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Founder meeting — discussion notes" /></label>
        {kind !== 'recording' && <label className="pg-meet-file-input"><Upload size={16} /><span>{reading ? 'Reading file…' : fileName || 'Import a text or transcript file'}<small>TXT, MD, SRT or VTT · up to 200 KB</small></span><input aria-label="Import transcript file" type="file" accept=".txt,.md,.srt,.vtt" disabled={reading} onChange={async (event) => {
          const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
          setReading(true); setError('');
          try { if (!/\.(txt|md|srt|vtt)$/i.test(file.name) || file.size > 200000) throw new Error('Choose a TXT, MD, SRT or VTT file smaller than 200 KB.'); const text = await file.text(); if (text.length > 60000 || text.includes('\0')) throw new Error('Choose a text file under 60,000 characters.'); setBody(text); setFileName(file.name); if (!title.trim()) setTitle(file.name.replace(/\.[^.]+$/, '')); }
          catch (caught) { setError((caught as Error).message); } finally { setReading(false); }
        }} /></label>}
        {kind === 'transcript' && ai?.available && <label className="pg-meet-file-input">
          <AudioLines size={16} /><span>{transcribing ? 'Transcribing…' : 'Transcribe an audio clip'}<small>Up to 4 MB · sent to your connected AI provider</small></span>
          <input aria-label="Transcribe an audio clip" type="file" accept={Object.keys(MEETING_AUDIO_TYPES).map((type) => `.${type}`).join(',')} disabled={reading} onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void transcribe(file);
          }} />
        </label>}
        {kind === 'transcript' && reviewTranscript && <p role="status" className="pg-meet-form-hint">Review the generated transcript before saving.</p>}
        <label>{kind === 'recording' ? 'Recording URL' : kind === 'transcript' ? 'Transcript text' : kind === 'summary' ? 'Summary text' : 'Notes'}{kind === 'recording' ? <input required type="url" value={body} maxLength={2000} onChange={(event) => setBody(event.target.value)} placeholder="https://…" /> : <textarea required rows={9} maxLength={60000} value={body} onChange={(event) => setBody(event.target.value)} placeholder="Paste your meeting content here…" />}</label>
      </fieldset>
      <p className="pg-meet-form-hint">Saved to shared company Memory. Choose a meeting to keep them linked.</p>
      {error && <p role="alert" className="hq-error">{error}</p>}
      <footer><button className="hq-button" type="button" disabled={busy || transcribing} onClick={onClose}>Cancel</button><button className="hq-button hq-primary" type="submit" disabled={!canEdit || busy || reading || transcribing}>{busy ? 'Saving…' : 'Save meeting record'}</button></footer>
    </form>
  </dialog>;
}
