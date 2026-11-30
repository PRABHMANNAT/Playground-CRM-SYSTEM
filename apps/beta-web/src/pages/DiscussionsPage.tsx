import { useEffect, useRef, useState } from 'react';
import { ChevronRight, MessagesSquare, Plus, RefreshCw } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCompany } from '../features/company/CompanyContext';
import { discussionApi } from '../features/discussions/api';
import { DiscussionEditor, discussionIcons } from '../features/discussions/DiscussionEditor';
import { DiscussionThread, discussionStatus } from '../features/discussions/DiscussionThread';
import { DISCUSSION_COPY, DISCUSSION_KINDS, type DiscussionDetail, type DiscussionFeed, type DiscussionKind } from '../../../../shared/discussions';
import '../styles/discussions.css';

export function DiscussionsPage() {
  const { activeProject, user } = useAuth();
  const { preview } = useCompany();
  const projectId = activeProject?.id ?? '';
  const actor = user?.id ?? '';
  if (preview) return <section className="pg-discussions"><h1>Conflicts &amp; Doubts</h1><p className="pg-discussion-muted">Connect to the shared workspace to post discussions.</p></section>;
  return <DiscussionsBoard key={`${projectId}:${actor}`} projectId={projectId} actor={actor} />;
}

function DiscussionsBoard({ projectId, actor }: { projectId: string; actor: string }) {
  const board = useRef<HTMLElement>(null);
  const [params, setParams] = useSearchParams();
  const selected = params.get('discussion') ?? '';
  const [kind, setKind] = useState<DiscussionKind | 'all'>('all');
  const [status, setStatus] = useState('all');
  const [feed, setFeed] = useState<DiscussionFeed>();
  const [detail, setDetail] = useState<DiscussionDetail>();
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [moreLoading, setMoreLoading] = useState(false);
  const [error, setError] = useState('');
  const [detailError, setDetailError] = useState('');
  const [showEditor, setShowEditor] = useState(false);
  const filters = new URLSearchParams();
  if (kind !== 'all') filters.set('kind', kind);
  if (status !== 'all') filters.set('status', status);
  const query = filters.toString();

  useEffect(() => { board.current?.scrollTo({ top: 0 }); }, [selected]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    void discussionApi.list(projectId, new URLSearchParams(query), controller.signal).then((result) => {
      if (!controller.signal.aborted) setFeed(result);
    }).catch((failure: Error) => {
      if (!controller.signal.aborted) setError(failure.message);
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [projectId, query, version]);

  useEffect(() => {
    setDetailError('');
    if (!selected) return;
    const controller = new AbortController();
    void discussionApi.detail(projectId, selected, controller.signal).then((item) => {
      if (!controller.signal.aborted) setDetail(item);
    }).catch((failure: Error) => {
      if (!controller.signal.aborted) setDetailError(failure.message);
    });
    return () => controller.abort();
  }, [projectId, selected, version]);

  function select(id: string) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (id) next.set('discussion', id);
      else next.delete('discussion');
      return next;
    });
  }

  async function loadMore() {
    if (!feed?.nextCursor || moreLoading) return;
    setMoreLoading(true);
    setError('');
    try {
      const next = new URLSearchParams(query);
      next.set('cursor', feed.nextCursor);
      const result = await discussionApi.list(projectId, next);
      setFeed((current) => current === feed ? { ...result, items: [...current.items, ...result.items] } : current);
    } catch (failure) { setError((failure as Error).message); }
    finally { setMoreLoading(false); }
  }

  async function afterChange() {
    const item = await discussionApi.detail(projectId, selected);
    setDetail((current) => current?.id === item.id ? item : current);
    setVersion((value) => value + 1);
  }

  const refresh = () => setVersion((value) => value + 1);
  const memberName = (id: string) => id === actor ? 'You' : feed?.members.find((member) => member.id === id)?.name ?? 'Teammate';
  const item = detail?.id === selected ? detail : undefined;

  return <section className="pg-discussions" ref={board}>
    <header className="pg-discussions-header">
      <h1>Conflicts &amp; Doubts<span>.</span></h1>
      <button className="hq-button hq-primary" onClick={() => setShowEditor(true)} disabled={!feed}><Plus size={17} />New discussion</button>
    </header>

    <div className={`pg-discussion-board${selected ? ' has-thread' : ''}`}>
      <section className="pg-discussion-list" aria-label="Discussions">
        <div className="pg-discussion-filters" aria-label="Filter by discussion type">
          <button aria-pressed={kind === 'all'} onClick={() => setKind('all')}>All</button>
          {DISCUSSION_KINDS.map((value) => <button key={value} aria-pressed={kind === value} onClick={() => setKind(value)}>{DISCUSSION_COPY[value].label}s</button>)}
        </div>
        <div className="pg-discussion-list-tools">
          <label className="sr-only" htmlFor="discussion-status">Discussion status</label>
          <select id="discussion-status" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">Any status</option><option value="open">Open</option><option value="closed">Resolved or closed</option>
          </select>
          <button className="pg-icon-button" aria-label="Refresh discussions" onClick={refresh} disabled={loading}><RefreshCw size={16} /></button>
        </div>
        {error && <p className="hq-error" role="alert">{error}</p>}
        {loading && !feed && <p className="pg-discussion-muted" role="status">Loading discussions…</p>}
        {!loading && !error && !feed?.items.length && <p className="pg-discussion-muted">No discussions in this view.</p>}
        {feed?.items.map((entry) => {
          const Icon = discussionIcons[entry.kind];
          const count = entry.kind === 'poll' ? entry.voteCount : entry.feedbackCount;
          const countLabel = entry.kind === 'poll' ? 'vote' : 'reply';
          return <button key={entry.id} className="pg-discussion-row" aria-current={selected === entry.id ? 'true' : undefined} onClick={() => select(entry.id)}>
            <span className={`pg-discussion-row-icon is-${entry.kind}`}><Icon size={19} /></span>
            <span className="pg-discussion-row-main"><strong>{entry.title}</strong><small>{memberName(entry.createdBy)} · {count} {count === 1 ? countLabel : countLabel === 'reply' ? 'replies' : 'votes'}</small>
              <small className={entry.needsReview ? 'pg-discussion-review-label' : ''}>{entry.needsReview ? 'Needs your review' : discussionStatus(entry)}</small>
            </span>
            <ChevronRight size={15} />
          </button>;
        })}
        {feed?.nextCursor && <button className="hq-button pg-discussion-more" onClick={() => void loadMore()} disabled={moreLoading || loading}>{moreLoading ? 'Loading…' : 'Load more'}</button>}
      </section>

      <section className="pg-discussion-content" aria-label="Selected discussion">
        {item && <DiscussionThread key={item.id} item={item} projectId={projectId} actor={actor} memberName={memberName} onChanged={afterChange} onBack={() => select('')} onRefresh={refresh} />}
        {detailError && <div className="pg-discussion-placeholder"><p className="hq-error" role="alert">{detailError}</p><button className="hq-button" onClick={() => select('')}>Back to discussions</button></div>}
        {selected && !item && !detailError && <div className="pg-discussion-placeholder" role="status">Opening discussion…</div>}
        {!selected && <div className="pg-discussion-placeholder"><MessagesSquare size={28} /><h2>{feed?.items.length ? 'Select a discussion' : 'Start a discussion'}</h2><p>Ask a question, settle a disagreement, or run a poll.</p></div>}
      </section>
    </div>
    {showEditor && <DiscussionEditor projectId={projectId} members={(feed?.members ?? []).filter((member) => member.id !== actor)} onClose={() => setShowEditor(false)} onCreated={(id) => {
      setShowEditor(false);
      setKind('all');
      setStatus('all');
      select(id);
      refresh();
    }} />}
  </section>;
}
