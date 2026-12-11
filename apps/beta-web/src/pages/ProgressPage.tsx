import { useEffect, useRef, useState, type FormEvent } from 'react';
import { RefreshCw, TrendingUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCompany } from '../features/company/CompanyContext';
import { FounderAvatar } from '../components/ui/FounderAvatar';
import { apiJson } from '../lib/api';
import { PROGRESS_LABELS, PROGRESS_STATUSES, type ProgressEntry, type ProgressInput, type ProgressPage as ProgressPayload, type ProgressStatus } from '../../../../shared/progress';
import '../styles/progress.css';

const emptyDraft = { status: 'on_track' as ProgressStatus, completed: '', nextSteps: '', blockers: '' };

export function ProgressPage() {
  const { user } = useAuth();
  const { projectId, preview, timezone } = useCompany();
  if (preview) return <section className="pg-progress-page"><h1>Progress updates</h1><p>Sign in to the shared workspace to post and view team progress.</p></section>;
  if (!projectId || !user) return null;
  return <ProgressWorkspace key={`${user.id}:${projectId}`} projectId={projectId} userId={user.id} name={user.displayName} timezone={timezone} />;
}

function ProgressWorkspace({ projectId, userId, name, timezone }: { projectId: string; userId: string; name: string; timezone: string }) {
  const [data, setData] = useState<ProgressPayload>();
  const [person, setPerson] = useState('');
  const [loadedPerson, setLoadedPerson] = useState('');
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [draft, setDraft] = useState(emptyDraft);
  const submission = useRef<{ fingerprint: string; requestId: string }>();
  const mutations = useRef(new AbortController());
  const moreRequest = useRef<AbortController>();
  const path = `/v1/projects/${projectId}/workspace/progress`;
  const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone: timezone });
  const url = (cursor?: string) => {
    const query = new URLSearchParams();
    if (person) query.set('userId', person);
    if (cursor) query.set('cursor', cursor);
    return path + (query.size ? '?' + query.toString() : '');
  };

  useEffect(() => {
    const controller = new AbortController();
    mutations.current = controller;
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    moreRequest.current?.abort();
    setMore(false); setLoading(true); setError('');
    const query = person ? '?' + new URLSearchParams({ userId: person }) : '';
    void apiJson<ProgressPayload>(path + query, { signal: controller.signal })
      .then((result) => { if (!controller.signal.aborted) { setData(result); setLoadedPerson(person); } })
      .catch((failure: Error) => { if (!controller.signal.aborted) setError(failure.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => { controller.abort(); moreRequest.current?.abort(); };
  }, [path, person, revision]);

  async function loadMore() {
    if (!data?.nextCursor || more) return;
    const controller = new AbortController();
    moreRequest.current = controller;
    setMore(true); setError('');
    try {
      const next = await apiJson<ProgressPayload>(url(data.nextCursor), { signal: controller.signal });
      if (!controller.signal.aborted) setData((current) => {
        const ids = new Set(current?.items.map((item) => item.id));
        return { ...next, items: [...(current?.items ?? []), ...next.items.filter((item) => !ids.has(item.id))] };
      });
    } catch (failure) { if (!controller.signal.aborted) setError((failure as Error).message); }
    finally { if (!controller.signal.aborted) setMore(false); }
  }

  async function post(event: FormEvent) {
    event.preventDefault();
    if (saving || loading || more || !data || loadedPerson !== person) return;
    const fingerprint = JSON.stringify(draft);
    if (submission.current?.fingerprint !== fingerprint) submission.current = { fingerprint, requestId: crypto.randomUUID() };
    const input: ProgressInput = { ...draft, requestId: submission.current.requestId };
    setSaving(true); setError(''); setNotice('');
    try {
      const saved = await apiJson<ProgressEntry>(path, { method: 'POST', body: JSON.stringify(input), signal: mutations.current.signal });
      if (mutations.current.signal.aborted) return;
      setData((current) => current && ({
        ...current,
        items: !person || person === userId ? [saved, ...current.items.filter((item) => item.id !== saved.id)] : current.items,
        members: current.members.map((member) => member.userId === userId ? { ...member, latest: saved } : member),
      }));
      setDraft(emptyDraft); submission.current = undefined; setNotice('Your progress update is shared with the team.');
    } catch (failure) { if (!mutations.current.signal.aborted) setError((failure as Error).message); }
    finally { if (!mutations.current.signal.aborted) setSaving(false); }
  }

  const members = data?.members ?? [];
  const totalTasks = members.reduce((sum, member) => sum + member.totalTasks, 0);
  const doneTasks = members.reduce((sum, member) => sum + member.doneTasks, 0);
  const blocked = members.filter((member) => member.latest?.status === 'blocked').length;
  return <section className="pg-progress-page">
    <header className="pg-progress-heading"><div><h1>Progress updates</h1><p>What moved forward, what’s next, and where the team needs help.</p></div>
      <button className="hq-button" onClick={() => { setRevision((value) => value + 1); setNotice(''); }} disabled={loading || saving || more}><RefreshCw size={15} />Refresh</button>
    </header>
    {error && <p className="pg-progress-error" role="alert">{error}</p>}
    {notice && <p className="pg-progress-notice" role="status">{notice}</p>}
    <section aria-labelledby="progress-team-title" className="pg-progress-team">
      <header><h2 id="progress-team-title">Team at a glance</h2>{data && <p>{doneTasks} of {totalTasks} assigned tasks completed{blocked > 0 ? ` · ${blocked} ${blocked === 1 ? 'person needs' : 'people need'} help` : ''}</p>}</header>
      <div className="pg-progress-members">{members.map((member) => {
        const percent = member.totalTasks ? Math.round(member.doneTasks / member.totalTasks * 100) : 0;
        return <button key={member.userId} className={`pg-progress-member${person === member.userId ? ' is-selected' : ''}`} aria-pressed={person === member.userId} disabled={saving}
          onClick={() => setPerson(person === member.userId ? '' : member.userId)}>
          <span className="pg-progress-member-name"><FounderAvatar person={member.founderKey ?? member.userId} size={36} decorative /><strong>{member.name}{member.userId === userId && <small> You</small>}</strong></span>
          {member.latest ? <><span className={`pg-progress-status is-${member.latest.status}`}>{PROGRESS_LABELS[member.latest.status]}</span><p>{member.latest.completed}</p><time dateTime={member.latest.createdAt}>{dateFormat.format(new Date(member.latest.createdAt))}</time></> : <p>No progress update yet.</p>}
          <span className="pg-progress-task-line">{member.totalTasks ? `${member.doneTasks}/${member.totalTasks} tasks completed · ${percent}%` : 'No tasks assigned'}{member.blockedTasks ? ` · ${member.blockedTasks} blocked` : ''}</span>
          <span className="pg-progress-meter" role="progressbar" aria-label={`${member.name} task completion`} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${percent}%` }} /></span>
        </button>;
      })}</div>
      {loading && !data && <p role="status">Loading team progress…</p>}
    </section>
    <div className="pg-progress-columns">
      <section className="pg-progress-history" aria-labelledby="progress-history-title">
        <header><h2 id="progress-history-title">Updates</h2><label>Updates from<select aria-label="Updates from" value={person} disabled={saving} onChange={(event) => setPerson(event.target.value)}><option value="">Everyone</option>{members.map((member) => <option key={member.userId} value={member.userId}>{member.name}</option>)}</select></label></header>
        {!loading && error && (!data || loadedPerson !== person) ? <p>Use Refresh to load these updates again.</p> : loading ? <p role="status">Loading updates…</p> : loadedPerson === person && data?.items.length ? <div className="pg-progress-feed">{data.items.map((item) => <article key={item.id}>
          <header><FounderAvatar person={item.founderKey ?? item.userId} size={32} decorative /><div><strong>{item.name}</strong><time dateTime={item.createdAt}>{dateFormat.format(new Date(item.createdAt))}</time></div><span className={`pg-progress-status is-${item.status}`}>{PROGRESS_LABELS[item.status]}</span></header>
          <h3>Moved forward</h3><p>{item.completed}</p>
          {item.nextSteps && <><h3>Up next</h3><p>{item.nextSteps}</p></>}
          {item.blockers && <div className="pg-progress-blockers"><h3>Blockers & help needed</h3><p>{item.blockers}</p></div>}
        </article>)}</div> : <div className="pg-progress-empty"><TrendingUp size={25} /><h3>{person ? 'No updates from this teammate yet' : 'Share the first update'}</h3><p>Post what you’ve worked on so everyone can follow along.</p></div>}
        {!loading && loadedPerson === person && data?.nextCursor && <button className="hq-button" disabled={more || saving} onClick={() => void loadMore()}>{more ? 'Loading…' : 'Load older updates'}</button>}
      </section>
      <form className="pg-progress-form" onSubmit={post}>
        <h2>Your update</h2><p>Posting as {name}</p>
        <label>Status<select aria-label="Status" value={draft.status} disabled={saving} onChange={(event) => setDraft({ ...draft, status: event.target.value as ProgressStatus })}>{PROGRESS_STATUSES.map((status) => <option key={status} value={status}>{PROGRESS_LABELS[status]}</option>)}</select></label>
        <label>What moved forward?<textarea required maxLength={4000} rows={4} value={draft.completed} disabled={saving} onChange={(event) => setDraft({ ...draft, completed: event.target.value })} placeholder="Work completed, milestones, or a small win" /></label>
        <label>What’s next?<textarea maxLength={4000} rows={3} value={draft.nextSteps} disabled={saving} onChange={(event) => setDraft({ ...draft, nextSteps: event.target.value })} /></label>
        <label>Blockers or help needed<textarea maxLength={2000} rows={3} value={draft.blockers} disabled={saving} onChange={(event) => setDraft({ ...draft, blockers: event.target.value })} /></label>
        <button className="hq-button pg-progress-submit" disabled={saving || loading || more || !data || loadedPerson !== person || !draft.completed.trim()}>{saving ? 'Sharing…' : 'Share update'}</button>
      </form>
    </div>
  </section>;
}
