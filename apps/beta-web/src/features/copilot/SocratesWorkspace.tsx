import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUp, ArrowUpRight, CalendarDays, Check, ChevronLeft, CircleHelp, ClipboardList, Database, Download, FileText, History, LoaderCircle, MessageSquare, PanelRight, Plus, Save, Search, ShieldCheck, Square, TrendingUp, Users, X } from 'lucide-react';
import { SocratesLogo } from '../../components/ui/SocratesLogo';
import { useCompany } from '../company/CompanyContext';
import { useAuth } from '../../context/AuthContext';
import { useChatStore, type Message } from '../../store/chatStore';
import { useCopilotStore } from './store';
import { useCopilot } from './CopilotProvider';
import { apiJson } from '../../lib/api';
import { SocratesWelcomeMark } from './SocratesWelcomeMark';
import './socrates-workspace.css';
import './socrates-polish.css';

type Status = { ai: { available: boolean; state: string }; features: { drafts: boolean; history: boolean; citations: boolean; approvalRequired: boolean; webResearch: boolean }; sources: { documents: number; notes: number; tasks: number; leads: number; meetings: number } };
const prompts = [
  { title: 'Plan my day', description: 'Priorities, deadlines & next steps', text: 'Help me prioritise today’s tasks. Show what is overdue, blocked, and most important.', Icon: ClipboardList, tone: 'lime' },
  { title: 'Prepare a meeting', description: 'An agenda grounded in your work', text: 'Prepare an agenda for our next team meeting using upcoming meetings, open tasks, and company notes.', Icon: CalendarDays, tone: 'sand' },
  { title: 'Explore Memory', description: 'Decisions with their original sources', text: 'Find the key decisions in our company Memory and show the original sources.', Icon: Database, tone: 'sage' },
  { title: 'Review progress', description: 'Blockers, updates & a way forward', text: 'Review our team’s progress, highlight blockers, and suggest next steps for approval.', Icon: TrendingUp, tone: 'blue' },
];
export function SocratesWorkspace({ renderMessage, returnTo, memoryOnly, setMemoryOnly }: {
  renderMessage: (message: Message) => ReactNode;
  returnTo: string | null;
  memoryOnly: boolean;
  setMemoryOnly: (enabled: boolean) => void;
}) {
  const { projectId, preview } = useCompany();
  const { user, ai } = useAuth();
  const { busy, loading, error, send, stop, fresh, load, saveDraft, savingDraft } = useCopilot();
  const { conversations, activeId } = useChatStore();
  const { draft, setDraft, context } = useCopilotStore();
  const navigate = useNavigate();
  const [historyOpen, setHistoryOpen] = useState(() => window.innerWidth >= 1280);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<Status | null>(null);
  const [statusError, setStatusError] = useState('');
  const [statusRevision, setStatusRevision] = useState(0);
  const end = useRef<HTMLDivElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const conversation = conversations.find((c) => c.id === activeId);
  const messages = conversation?.messages ?? [];
  const working = busy || savingDraft;
  const saved = Boolean(conversation?.draftSavedAt && conversation.savedDraft === draft);
  const available = !preview && Boolean(ai?.available && (status?.ai.available ?? true));
  const canSend = !preview && (memoryOnly || available);
  useEffect(() => {
    if (!projectId || preview) return;
    const controller = new AbortController(); setStatus(null); setStatusError('');
    apiJson<Status>(`/v1/projects/${projectId}/socrates/status`, { signal: controller.signal }).then((value) => { if (!controller.signal.aborted) setStatus(value); }).catch((e: Error) => { if (!controller.signal.aborted) setStatusError(e.message); });
    return () => controller.abort();
  }, [projectId, preview, statusRevision]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [messages.length, messages.at(-1)?.content]);
  useLayoutEffect(() => {
    const field = textarea.current;
    if (!field) return;
    field.style.height = '0px';
    field.style.height = `${Math.min(140, Math.max(52, field.scrollHeight))}px`;
  }, [draft]);
  function newChat() { if (working) return; fresh(); navigate(memoryOnly ? '/socrates?scope=memory' : '/socrates'); textarea.current?.focus(); }
  function choosePrompt(text: string) { setDraft(text); textarea.current?.focus(); }
  function exportChat() {
    const text = `# ${conversation?.title ?? 'Socrates draft'}\n\n${messages.length ? messages.map((m) => `## ${m.role === 'assistant' ? 'Socrates' : 'You'}\n\n${m.content}`).join('\n\n') : `## Unsent draft\n\n${draft}`}`;
    const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' })); const link = document.createElement('a'); link.href = url; link.download = 'socrates-conversation.md'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const sourceLinks = [
    { key: 'documents', name: 'Documents', Icon: FileText, url: '/memory?panel=memory' },
    { key: 'notes', name: 'Company notes', Icon: Database, url: '/memory?panel=memory' },
    { key: 'tasks', name: 'Tasks', Icon: ClipboardList, url: '/tasks' },
    { key: 'leads', name: 'Pipeline', Icon: Users, url: '/pipeline' },
    { key: 'meetings', name: 'Meetings', Icon: CalendarDays, url: '/calendar' },
  ] as const;
  return <section className="pg-socrates">
    <header className="pg-socrates-header"><div className="pg-socrates-brand"><span className="pg-socrates-brand-icon"><SocratesLogo size={18} /></span><h1>Socrates<span>.</span></h1></div>
      <div className="pg-socrates-header-actions"><div className="pg-socrates-status-wrap"><button className={`pg-socrates-status ${available ? 'is-connected' : ''}`} type="button" aria-expanded={statusOpen} onClick={() => setStatusOpen((value) => !value)}><span />{preview ? 'Preview' : available ? 'Connected' : 'API pending'}</button>{statusOpen && <div className="pg-socrates-status-detail"><strong>{available ? 'AI connected' : 'Ready for your API'}</strong><p>{available ? 'Answers use authorised workspace sources. Changes need your approval.' : 'Save drafts now. AI replies become available after the API is connected.'}</p><button type="button" onClick={() => { setStatusRevision((n) => n + 1); setStatusOpen(false); }}>Check connection</button></div>}</div>
      <button type="button" className={`pg-socrates-icon ${historyOpen ? 'is-active' : ''}`} aria-label="Conversation history" title="History" aria-expanded={historyOpen} onClick={() => { setHistoryOpen((v) => !v); setSourcesOpen(false); }}><History size={18} /></button><button type="button" className={`pg-socrates-icon ${sourcesOpen ? 'is-active' : ''}`} aria-label="Workspace sources" title="Sources" aria-expanded={sourcesOpen} onClick={() => { setSourcesOpen((v) => !v); setHistoryOpen(false); }}><PanelRight size={18} /></button><button type="button" className="pg-socrates-new" aria-label="New chat" disabled={working} onClick={newChat}><Plus size={17} /><span>New chat</span></button></div>
    </header>
    <div className="pg-socrates-body">
      {historyOpen && <aside className="pg-socrates-history" aria-label="Saved conversations"><header><h2>Your chats</h2><button type="button" className="pg-socrates-icon" aria-label="Close conversation history" onClick={() => setHistoryOpen(false)}><X size={16} /></button></header><label className="pg-socrates-history-search"><Search size={15} /><input type="search" aria-label="Search conversations" placeholder="Find a conversation" value={search} onChange={(event) => setSearch(event.target.value)} /></label><div className="pg-socrates-history-list">{conversations.filter((c) => `${c.title} ${c.savedDraft ?? ''}`.toLowerCase().includes(search.toLowerCase())).sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)).map((c) => <button key={c.id} type="button" disabled={working} aria-current={activeId === c.id ? 'true' : undefined} onClick={() => { if (c.id === activeId) void load(c.id); navigate(`/socrates/${c.id}${memoryOnly ? '?scope=memory' : ''}`); if (window.innerWidth < 900) setHistoryOpen(false); }}><MessageSquare size={16} /><div><strong>{c.title}</strong><small>{c.savedDraft && !c.messages.length ? 'Draft' : 'Conversation'}<span>{Number.isFinite(Date.parse(c.timestamp)) ? new Date(c.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''}</span></small></div></button>)}{!conversations.length && <div className="pg-socrates-history-empty"><MessageSquare size={25} strokeWidth={1.4} /><p>{loading ? 'Loading chats…' : 'No conversations yet'}</p></div>}{conversations.length > 0 && !conversations.some((c) => `${c.title} ${c.savedDraft ?? ''}`.toLowerCase().includes(search.toLowerCase())) && <p className="pg-socrates-history-empty">No matches</p>}</div><footer><ShieldCheck size={14} />Only you can see your chats</footer></aside>}
      <div className={`pg-socrates-chat ${!messages.length ? "has-welcome" : ""}`}>
        <div className={`pg-socrates-scroll ${!messages.length ? 'is-empty' : ''}`} aria-busy={busy || loading}>
          {returnTo && <Link className="pg-socrates-return" to={returnTo}><ChevronLeft size={15} />Back to workspace</Link>}
          {!messages.length ? <div className="pg-socrates-welcome"><SocratesWelcomeMark /><h2>{conversation?.savedDraft ? 'Pick up where you left off.' : memoryOnly ? 'Ask about Memory' : 'What are we working on?'}</h2><p>{conversation?.savedDraft ? 'Your draft is ready below.' : memoryOnly ? 'Search the readable text in your uploaded documents.' : 'Your team, tasks and company Memory.'}</p>{!memoryOnly && <div className="pg-socrates-prompts">{prompts.map(({ title, description, text, Icon, tone }) => <button key={title} type="button" disabled={working} aria-pressed={draft === text} onClick={() => choosePrompt(text)}><span className={`is-${tone}`}><Icon size={19} strokeWidth={1.6} /></span><div className="pg-socrates-prompt-copy"><strong>{title}</strong><small>{description}</small></div>{draft === text ? <Check size={16} aria-hidden="true" /> : <ArrowUpRight size={16} aria-hidden="true" />}</button>)}</div>}</div> : <div className="pg-socrates-thread" aria-live="polite">{messages.map((message) => renderMessage(message))}<div ref={end} /></div>}
        </div>
        <div className="pg-socrates-composer-area">{error && <p className="pg-socrates-error" role="alert">{error}</p>}{context.selection?.ids.length ? <p className="pg-socrates-selection"><ClipboardList size={13} />{context.selection.ids.length} selected {context.selection.kind === 'task' ? 'tasks' : 'leads'}</p> : null}
          <form className="pg-socrates-composer" onSubmit={(event) => { event.preventDefault(); if (canSend && !working) void send(draft); }}>
            <textarea ref={textarea} aria-label="Message Socrates" placeholder={memoryOnly ? "Ask about your Memory documents…" : "Ask Socrates anything about your workspace…"} maxLength={8000} rows={2} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); if (canSend && !working && draft.trim()) void send(draft); } }} />
            <footer>
              <div className="pg-socrates-composer-context">
                <button className="pg-socrates-save pg-socrates-memory-scope" type="button" aria-pressed={memoryOnly} disabled={working} onClick={() => setMemoryOnly(!memoryOnly)}><FileText size={14} />Memory documents</button>
                {draft.length > 7000 && <span>{draft.length}/8000</span>}
              </div>
              <div><button className={`pg-socrates-save ${!canSend ? "is-primary" : ""}`} type="button" disabled={!draft.trim() || working || saved || preview} onClick={() => void saveDraft(draft)}>{savingDraft ? <LoaderCircle className="pg-socrates-spin" size={15} /> : saved ? <Check size={15} /> : <Save size={15} />}{savingDraft ? 'Saving…' : saved ? 'Saved' : 'Save draft'}</button>{busy ? <button type="button" className="pg-socrates-send" aria-label="Stop response" onClick={stop}><Square size={15} /></button> : <button type="submit" className="pg-socrates-send" disabled={!draft.trim() || working || !canSend} aria-label="Send to Socrates"><ArrowUp size={19} /></button>}</div>
            </footer>
          </form><div className="pg-socrates-composer-note"><span>{memoryOnly ? (available ? 'Answers cite matching Memory passages.' : 'Matching passages are available while AI is offline.') : (available ? 'Review AI answers. Workspace edits require approval.' : 'AI replies await your API. Drafts are available now.')}</span>{(messages.length > 0 || draft.trim()) && <button type="button" onClick={exportChat} aria-label="Export conversation"><Download size={13} />Export</button>}</div>
        </div>
      </div>
      {sourcesOpen && <aside className="pg-socrates-sources" aria-label="Workspace sources panel"><header><h2>Workspace sources</h2><button type="button" className="pg-socrates-icon" aria-label="Close workspace sources" onClick={() => setSourcesOpen(false)}><X size={16} /></button></header><div className="pg-socrates-source-list">{sourceLinks.map(({ key, name, Icon, url }) => <Link key={key} to={url}><Icon size={18} /><span>{name}</span><b>{status ? status.sources[key] : '—'}</b><ArrowUpRight size={13} /></Link>)}</div>{statusError && <p className="pg-socrates-error" role="alert">{statusError}<button type="button" onClick={() => setStatusRevision((n) => n + 1)}>Retry</button></p>}<div className="pg-socrates-source-info"><ShieldCheck size={17} /><div><h3>You stay in control</h3><p>Proposed changes need approval before they update your workspace.</p></div></div><div className="pg-socrates-source-info"><CircleHelp size={17} /><div><h3>Company sources only</h3><p>Web research is not connected.</p></div></div><footer>{user?.displayName ?? 'Your'}’s workspace</footer></aside>}
    </div>
  </section>;
}
