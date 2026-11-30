import { useEffect, useState } from 'react';
import { ArrowLeft, Check, CircleCheck, MessageSquare, RefreshCw, Sparkles } from 'lucide-react';
import { FounderAvatar } from '../../components/ui/FounderAvatar';
import { DISCUSSION_COPY, type DiscussionDetail, type DiscussionFeedback } from '../../../../../shared/discussions';
import { DISCUSSION_NOTICES_CHANGED, discussionApi } from './api';

export function discussionStatus(item: Pick<DiscussionDetail, 'kind' | 'resolvedAt'>) {
  if (!item.resolvedAt) return 'Open';
  return item.kind === 'poll' ? 'Closed' : 'Resolved';
}

function ThreadImage({ projectId, id }: { projectId: string; id: string }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState(false);
  useEffect(() => {
    let cancelled = false;
    let objectUrl = '';
    void discussionApi.image(projectId, id).then((file) => {
      if (cancelled) return;
      objectUrl = URL.createObjectURL(file);
      setUrl(objectUrl);
    }).catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [projectId, id]);
  if (error) return <p role="status">The image couldn’t be loaded.</p>;
  if (!url) return <p role="status">Loading attached image…</p>;
  return <a className="pg-discussion-image" href={url} target="_blank" rel="noreferrer" aria-label="Open full-size attachment"><img src={url} alt="Discussion attachment" /></a>;
}

function FeedbackEditor({ own, canResolve, conflict, busy, save }: {
  own: DiscussionFeedback | undefined;
  canResolve: boolean;
  conflict: boolean;
  busy: boolean;
  save: (body: string, resolve: boolean) => void;
}) {
  const [body, setBody] = useState(own?.body ?? '');
  const empty = body.trim().length < 2;
  return <form className="pg-discussion-response" onSubmit={(event) => {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    if (!busy && !empty) save(body, own?.resolved === true || submitter?.getAttribute('value') === 'resolve');
  }}>
    <label htmlFor="discussion-feedback">{own ? 'Update your feedback' : 'Your feedback'}</label>
    <textarea id="discussion-feedback" value={body} onChange={(event) => setBody(event.target.value)} rows={3} required minLength={2} maxLength={3000} placeholder={conflict && canResolve ? 'Explain the decision and next step.' : 'Share your perspective or answer.'} />
    <div className="pg-discussion-actions">
      <button className="hq-button" disabled={busy || empty}>{own ? 'Update feedback' : 'Submit feedback'}</button>
      {canResolve && !own?.resolved && <button className="hq-button hq-primary" value="resolve" disabled={busy || empty}><Check size={16} />{conflict ? 'Record resolution' : 'Mark resolved'}</button>}
    </div>
  </form>;
}

export function DiscussionThread({ item, projectId, actor, memberName, onChanged, onBack, onRefresh }: {
  item: DiscussionDetail;
  projectId: string;
  actor: string;
  memberName: (id: string) => string;
  onChanged: () => Promise<void>;
  onBack: () => void;
  onRefresh: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [adviceBusy, setAdviceBusy] = useState(false);
  const [advice, setAdvice] = useState<{ points: string[]; generated: boolean }>();
  const [error, setError] = useState('');
  const [confirmClose, setConfirmClose] = useState(false);
  const isAuthor = actor === item.createdBy;
  const isReviewer = item.reviewerIds.includes(actor);
  const isPoll = item.kind === 'poll';
  const isConflict = item.kind === 'conflict';
  const open = item.resolvedAt === null;
  const own = item.feedback.find((reply) => reply.userId === actor);
  const lastFeedback = item.feedback.at(-1)?.updatedAt;

  useEffect(() => {
    if (!isAuthor || !lastFeedback) return;
    void discussionApi.markSeen(projectId, item.id, lastFeedback).then(() => {
      window.dispatchEvent(new Event(DISCUSSION_NOTICES_CHANGED));
    }).catch(() => {});
  }, [isAuthor, lastFeedback, projectId, item.id]);

  async function change(action: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    setError('');
    try { await action(); await onChanged(); }
    catch (failure) { setError((failure as Error).message); }
    finally { setBusy(false); }
  }

  async function getAdvice() {
    if (adviceBusy) return;
    setAdviceBusy(true);
    setError('');
    try { setAdvice(await discussionApi.advice(projectId, item.id)); }
    catch (failure) { setError((failure as Error).message); }
    finally { setAdviceBusy(false); }
  }

  return <article className="pg-discussion-thread" aria-labelledby="discussion-title">
    <div className="pg-discussion-thread-top">
      <button className="pg-icon-button pg-discussion-back" aria-label="Back to discussions" onClick={onBack}><ArrowLeft size={18} /></button>
      <span className={`pg-discussion-kind is-${item.kind}`}>{DISCUSSION_COPY[item.kind].label}</span>
      <span className={`pg-discussion-status${open ? '' : ' is-closed'}`}>{!open && <Check size={13} />}{discussionStatus(item)}</span>
      <button className="pg-icon-button pg-discussion-refresh" aria-label="Refresh discussion" onClick={onRefresh} disabled={busy}><RefreshCw size={16} /></button>
    </div>
    <h2 id="discussion-title">{item.title}</h2>
    <div className="pg-discussion-byline"><FounderAvatar person={item.createdBy} decorative /><strong>{memberName(item.createdBy)}</strong><time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</time></div>
    {item.body && <p className="pg-discussion-body">{item.body}</p>}
    {item.hasImage && <ThreadImage projectId={projectId} id={item.id} />}

    {isPoll ? <section className="pg-discussion-poll" aria-label="Poll results">
      <p>{item.voteCount} {item.voteCount === 1 ? 'vote' : 'votes'}{open && ' · One per teammate'}</p>
      {item.options.map((option, index) => {
        const percent = item.voteCount ? Math.round(item.tally[index] / item.voteCount * 100) : 0;
        const selected = item.myVote === index;
        const content = <><span className="pg-discussion-poll-fill" style={{ width: `${percent}%` }} /><span className="pg-discussion-poll-label">{selected && <CircleCheck size={16} />}{option}</span><strong>{item.tally[index]} <small>({percent}%)</small></strong></>;
        return open ? <button className="pg-discussion-poll-option" aria-pressed={selected} key={option} disabled={busy} onClick={() => void change(() => discussionApi.vote(projectId, item.id, index))}>{content}</button>
          : <div className="pg-discussion-poll-option" key={option}>{content}</div>;
      })}
      {open && isAuthor && <div className="pg-discussion-actions">
        {confirmClose && <button className="hq-button" onClick={() => setConfirmClose(false)} disabled={busy}>Keep open</button>}
        <button className="hq-button" onClick={() => confirmClose ? void change(() => discussionApi.close(projectId, item.id)) : setConfirmClose(true)} disabled={busy}>{confirmClose ? 'Confirm close' : 'Close poll'}</button>
      </div>}
    </section> : <>
      <div className="pg-discussion-people">
        {item.otherPartyId && <div><span>Other person</span><strong>{memberName(item.otherPartyId)}</strong></div>}
        {item.reviewerIds.map((id) => <div key={id}>
          <span>{isConflict ? 'Mediator' : 'Reviewer'}</span>
          <strong>{memberName(id)}{item.feedback.some((reply) => reply.userId === id && reply.resolved) && <Check size={15} aria-label="Marked resolved" />}</strong>
        </div>)}
      </div>
      {item.resolution && item.resolvedBy && <section className="pg-discussion-resolution">
        <h3><CircleCheck size={18} /> Resolution by {memberName(item.resolvedBy)}</h3>
        <p>{item.resolution}</p>
      </section>}
      <section className="pg-discussion-feedback">
        <h3><MessageSquare size={17} /> Feedback <span>{item.feedback.length}</span></h3>
        {item.feedback.length === 0 && <p className="pg-discussion-muted">Waiting for feedback.</p>}
        {item.feedback.map((reply) => <div className="pg-discussion-reply" key={reply.userId}>
          <FounderAvatar person={reply.userId} decorative />
          <div><strong>{memberName(reply.userId)}</strong>{reply.resolved && <span>Marked resolved</span>}
            {!(item.resolvedBy === reply.userId && item.resolution === reply.body) && <p>{reply.body}</p>}
          </div>
        </div>)}
        {open && (isReviewer || item.otherPartyId === actor) && <FeedbackEditor key={own?.updatedAt ?? actor} own={own} canResolve={isReviewer} conflict={isConflict} busy={busy} save={(body, resolve) => void change(() => discussionApi.feedback(projectId, item.id, body, resolve))} />}
      </section>
    </>}

    <section className="pg-discussion-assistance" aria-label="Socrates discussion help">
      <button className="hq-button" onClick={() => void getAdvice()} disabled={adviceBusy}><Sparkles size={16} />{adviceBusy ? 'Getting guidance…' : advice ? 'Refresh Socrates guidance' : 'Ask Socrates'}</button>
      {advice && <div aria-live="polite"><h3>{advice.generated ? 'Socrates suggestions' : 'Discussion guide'}</h3>
        {!advice.generated && <p className="pg-discussion-muted">AI is unavailable. Use this checklist to continue.</p>}
        <ul>{advice.points.map((point, index) => <li key={index}>{point}</li>)}</ul>
      </div>}
    </section>
    {error && <p className="hq-error" role="alert">{error}</p>}
  </article>;
}
