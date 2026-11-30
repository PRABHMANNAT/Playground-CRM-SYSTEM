import { useEffect, useRef, useState, type FormEvent } from 'react';
import { BarChart3, CircleHelp, ImagePlus, Plus, Scale, X } from 'lucide-react';
import { DISCUSSION_COPY, DISCUSSION_IMAGE_LIMIT, DISCUSSION_IMAGE_MIMES, DISCUSSION_KINDS, type DiscussionKind, type DiscussionMember } from '../../../../../shared/discussions';
import { discussionApi } from './api';

export const discussionIcons = { doubt: CircleHelp, conflict: Scale, poll: BarChart3 };

export function DiscussionEditor({ projectId, members, onClose, onCreated }: {
  projectId: string;
  members: DiscussionMember[];
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [kind, setKind] = useState<DiscussionKind>('doubt');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [otherPartyId, setOtherPartyId] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [image, setImage] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    dialog.current?.showModal();
    dialog.current?.querySelector('input')?.focus();
  }, []);
  useEffect(() => {
    if (!image) { setImageUrl(''); return; }
    const url = URL.createObjectURL(image);
    setImageUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await discussionApi.create(projectId, {
        kind, title, body,
        ...(kind === 'conflict' ? { otherPartyId } : {}),
        ...(kind === 'poll' ? { options } : {}),
      }, image);
      onCreated(result.id);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} className="hq-dialog pg-discussion-editor" aria-labelledby="discussion-editor-title" onCancel={(event) => {
      event.preventDefault();
      if (!busy) onClose();
    }}>
      <form onSubmit={submit}>
        <header className="pg-discussion-dialog-header">
          <h2 id="discussion-editor-title">New discussion</h2>
          <button className="pg-icon-button" type="button" onClick={onClose} disabled={busy} aria-label="Close editor"><X size={19} /></button>
        </header>
        <fieldset disabled={busy} className="pg-discussion-fields">
          <div className="pg-discussion-kind-picker" role="group" aria-label="Discussion type">
            {DISCUSSION_KINDS.map((value) => {
              const Icon = discussionIcons[value];
              return <button key={value} type="button" aria-pressed={kind === value} onClick={() => setKind(value)}>
                <Icon size={19} /><strong>{DISCUSSION_COPY[value].label}</strong><small>{DISCUSSION_COPY[value].description}</small>
              </button>;
            })}
          </div>
          <label>Title<input value={title} onChange={(event) => setTitle(event.target.value)} required autoFocus minLength={3} maxLength={160} placeholder="What should the team discuss?" /></label>
          <label>Details <span>Optional</span><textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={6000} rows={4} placeholder="Add context or explain what you need." /></label>
          {kind === 'conflict' && <label>Other person<select required value={otherPartyId} onChange={(event) => setOtherPartyId(event.target.value)}>
            <option value="">Choose a teammate</option>
            {members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
          </select></label>}
          {kind === 'poll' && <div className="pg-discussion-options">
            <strong>Poll options</strong>
            {options.map((option, index) => <div key={index}>
              <input aria-label={`Option ${index + 1}`} placeholder={`Option ${index + 1}`} value={option} onChange={(event) => setOptions((current) => current.map((value, i) => i === index ? event.target.value : value))} required maxLength={100} />
              {options.length > 2 && <button type="button" className="pg-icon-button" aria-label={`Remove option ${index + 1}`} onClick={() => setOptions((current) => current.filter((_, i) => i !== index))}><X size={16} /></button>}
            </div>)}
            {options.length < 5 && <button className="hq-button" type="button" onClick={() => setOptions((current) => [...current, ''])}><Plus size={15} /> Add option</button>}
          </div>}
          <div className="pg-discussion-attach">
            {image && imageUrl ? <div className="pg-discussion-file">
              <img src={imageUrl} alt="Attachment preview" /><span>{image.name}</span>
              <button type="button" className="pg-icon-button" aria-label="Remove attachment" onClick={() => setImage(null)}><X size={17} /></button>
            </div> : <label className="hq-button pg-discussion-upload">
              <ImagePlus size={17} /> Attach image
              <input type="file" aria-label="Attach image" accept={DISCUSSION_IMAGE_MIMES.join(',')} onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                if (!DISCUSSION_IMAGE_MIMES.some((mime) => mime === file.type) || file.size > DISCUSSION_IMAGE_LIMIT) {
                  setError('Choose a PNG, JPG, WebP, or GIF up to 3 MB.');
                  event.target.value = '';
                  return;
                }
                setError('');
                setImage(file);
              }} />
            </label>}
          </div>
        </fieldset>
        <p className="pg-discussion-dialog-rule">{DISCUSSION_COPY[kind].rule}</p>
        {error && <p className="hq-error" role="alert">{error}</p>}
        <footer className="pg-discussion-dialog-footer">
          <button className="hq-button" type="button" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="hq-button hq-primary" disabled={busy}>{busy ? 'Posting…' : `Post ${kind}`}</button>
        </footer>
      </form>
    </dialog>
  );
}
