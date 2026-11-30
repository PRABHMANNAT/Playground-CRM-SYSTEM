import { SocratesWorkspace } from './SocratesWorkspace';
import type { Message } from '../../store/chatStore';
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowUp, X, Maximize2, Plus, History, Square, Undo2, Check, PanelRightClose, Copy, CheckCheck } from "lucide-react";
import { SocratesLogo } from "../../components/ui/SocratesLogo";
import { useCopilotStore } from "./store";
import { useCopilot } from "./CopilotProvider";
import { useChatStore } from "../../store/chatStore";
import { useCompany } from "../company/CompanyContext";
import { useRecords } from "../workspace/RecordsContext";
import { apiJson } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import type { RecordOperation, RecordPatch } from "../../../../../shared/workspace";
type Action = { id: string; actionType: string; label: string; status: string; payload: { operations?: RecordOperation[] }; result?: { before?: Array<{ id: string; name: string; values: RecordPatch }>; undoneAt?: string; undo?: unknown[] }; failureReason?: string };
function ActionPreview({ id }: { id: string }) {
  const { projectId, canEdit, refresh } = useCompany(); const { reload } = useRecords();
  const [action, setAction] = useState<Action | null>(null); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  useEffect(() => { const abort = new AbortController(); apiJson<Action>(`/v1/projects/${projectId}/socrates/actions/${id}`, { signal: abort.signal }).then((a) => { if (!abort.signal.aborted) setAction(a); }).catch((e) => { if (!abort.signal.aborted) setError(e.message); }); return () => abort.abort(); }, [projectId, id]);
  async function decide(mode: "apply" | "reject" | "undo") { setBusy(true); setError(""); try { const a = await apiJson<Action>(`/v1/projects/${projectId}/socrates/actions/${id}/${mode}`, { method: "POST", body: "{}" }); setAction(a); if (a.status === "failed") setError(a.failureReason ?? "The action failed."); reload(); refresh(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } }
  return <div className="copilot-proposal">{action ? <><div className="copilot-proposal-label">PROPOSED CHANGE <span>{action.result?.undoneAt ? "Undone" : action.status}</span></div><h4>{action.label}</h4>{action.payload.operations ? action.payload.operations.map((op, i) => { const before = action.result?.before?.find((b) => b.id === op.id); return <section key={i}><strong>{op.op === "create" ? "New" : "Update"} {op.kind} · {before?.name ?? op.values?.name ?? op.id}</strong><table><thead><tr><th>Field</th><th>Current</th><th>Proposed</th></tr></thead><tbody>{Object.entries(op.values ?? {}).map(([key, value]) => <tr key={key}><th>{key}</th><td>{formatValue(before?.values[key as keyof RecordPatch])}</td><td>{formatValue(value)}</td></tr>)}</tbody></table></section>; }) : <pre>{JSON.stringify(action.payload, null, 2)}</pre>}
    {action.status === "proposed" && <footer><button disabled={busy || !canEdit} onClick={() => void decide("reject")}>Reject</button><button className="workspace-button workspace-primary" disabled={busy || !canEdit} onClick={() => void decide("apply")}><Check size={13} />Approve & apply</button></footer>}
    {action.status === "applied" && action.result?.undo && !action.result.undoneAt && <button className="workspace-button" disabled={busy || !canEdit} onClick={() => void decide("undo")}><Undo2 size={13} />Undo applied changes</button>}
    {!canEdit && action.status === "proposed" && <p>A workspace manager must approve this change.</p>}</> : <p>Loading proposal…</p>}{error && <p role="alert" className="copilot-error">{error}</p>}</div>;
}
function formatValue(value: unknown): string { if (value === undefined || value === null || value === "") return "—"; return typeof value === "object" ? JSON.stringify(value) : String(value); }
function targetUrl(target: { targetType: string; targetRef: Record<string, unknown> }): string | null {
  const ref = target.targetRef;
  if (target.targetType === "project_relationship" && typeof ref.relationshipId === "string") return `/pipeline?record=${encodeURIComponent(ref.relationshipId)}`;
  if (target.targetType === "project_responsibility" && typeof ref.responsibilityId === "string") return `/tasks?record=${encodeURIComponent(ref.responsibilityId)}`;
  if (target.targetType === "project_event" && typeof ref.eventId === "string") return `/calendar?event=${encodeURIComponent(ref.eventId)}`;
  if (target.targetType === "document_section" && typeof ref.documentId === "string") {
    const anchor = typeof ref.anchorId === "string" ? `#${encodeURIComponent(ref.anchorId)}` : "";
    return `/memory/docs/${encodeURIComponent(ref.documentId)}/view${anchor}`;
  }
  if (["change_proposal", "decision_record"].includes(target.targetType)) return "/memory?panel=timeline";
  if (target.targetType === "project_context") return "/memory";
  if (target.targetType === "dashboard_filter") return "/dashboard";
  if (typeof ref.providerPermalink === "string" && /^https?:\/\//.test(ref.providerPermalink)) return ref.providerPermalink;
  return null;
}
function AnswerText({ text }: { text: string }) {
  const inline = (line: string) => line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) => part.startsWith('**') && part.endsWith('**') ? <strong key={index}>{part.slice(2, -2)}</strong> : part.startsWith('`') && part.endsWith('`') ? <code key={index}>{part.slice(1, -1)}</code> : part);
  return <div className="pg-socrates-answer">{text.split(/```/).map((block, index) => index % 2 ? <pre key={index}><code>{block.replace(/^[a-z0-9_-]*\n/i, '')}</code></pre> : block.split(/\n\s*\n/).filter(Boolean).map((paragraph, part) => {
    const lines = paragraph.split('\n');
    if (lines.every((line) => /^\s*[-*] /.test(line))) return <ul key={`${index}:${part}`}>{lines.map((line, i) => <li key={i}>{inline(line.replace(/^\s*[-*] /, ''))}</li>)}</ul>;
    if (/^#{1,4} /.test(paragraph)) return <h3 key={`${index}:${part}`}>{inline(paragraph.replace(/^#{1,4} /, ''))}</h3>;
    return <p key={`${index}:${part}`}>{inline(paragraph)}</p>;
  }))}</div>;
}
function CopilotMessage({ message: m }: { message: Message }) {
  const [copied, setCopied] = useState(false); const [copyError, setCopyError] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy() { try { await navigator.clipboard.writeText(m.content); setCopied(true); setCopyError(''); clearTimeout(timer.current); timer.current = setTimeout(() => setCopied(false), 1800); } catch { setCopyError('Could not copy. Select the text to copy it.'); } }
  return <article className={`copilot-message is-${m.role}`}>
    <div className="copilot-message-role">{m.role === 'assistant' ? <><SocratesLogo size={13} />Socrates</> : 'You'}{m.responseStatus === 'streaming' && <span>Generating…</span>}{m.responseStatus === 'failed' && <span>Interrupted</span>}</div>
    <div className="copilot-message-text">{m.role === 'assistant' ? <AnswerText text={m.content || 'Retrieving company context…'} /> : m.content}</div>
    {m.artifact && <details><summary>{m.artifact.title}</summary><pre>{m.artifact.apiContent ?? JSON.stringify(m.artifact.summaryContent, null, 2)}</pre></details>}
    {m.citations?.length ? <div className="copilot-citations">{m.citations.map((c, i) => <span title={c.excerpt} key={i}>{i + 1}. {c.label}</span>)}</div> : null}
    <div className="copilot-source-links">{m.openTargets?.map((t, i) => { const url = targetUrl(t); return url ? <a key={i} href={url} target={url.startsWith('http') ? '_blank' : undefined} rel="noreferrer">Open {t.targetType.replace(/_/g, ' ')}</a> : null; })}</div>
    {m.limitations?.length ? <details className="copilot-limitations"><summary>Sources & limitations</summary>{m.limitations.map((l, i) => <p key={i}>{l}</p>)}</details> : null}
    {m.actionIds?.map((id) => <ActionPreview key={id} id={id} />)}
    {m.content && m.responseStatus !== 'streaming' && <button className="pg-socrates-copy" type="button" onClick={() => void copy()} aria-label={copied ? 'Copied message' : 'Copy message'}>{copied ? <CheckCheck size={14} /> : <Copy size={14} />}{copied ? 'Copied' : 'Copy'}</button>}{copyError && <p role="status" className="copilot-error">{copyError}</p>}
  </article>;
}
export function CopilotConversation({ full = false }: { full?: boolean }) {
  const navigate = useNavigate();
  const { ai } = useAuth();
  const { preview } = useCompany(); const { busy, loading, error, send, stop, fresh, load } = useCopilot();
  const { conversations, activeId } = useChatStore(); const { draft, setDraft, context } = useCopilotStore();
  const aiAvailable = ai?.available || context.page === "memory";
  const [showHistory, setShowHistory] = useState(false); const end = useRef<HTMLDivElement>(null);
  const conversation = conversations.find((c) => c.id === activeId); const messages = conversation?.messages ?? [];
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [messages.length, messages.at(-1)?.content]);
  const suggestions = context.page === "pipeline" ? ["Who should I contact today?", "Draft follow-ups for these selected leads.", "Find duplicate or incomplete records."] : context.page === "tasks" ? ["What should I prioritise today?", "What’s blocking Prabh?", "Turn yesterday’s meeting into proposed tasks."] : ["Prepare our Saturday performance review.", "What needs our attention today?", "Summarise our company’s progress."];
  return <div className={`copilot-conversation ${full ? "is-full" : ""}`}>
    <div className="copilot-context"><span>{context.page[0].toUpperCase() + context.page.slice(1)}{context.founder ? ` · ${context.founder}` : ""}{context.selection?.ids.length ? ` · ${context.selection.ids.length} selected` : ""}</span><div><button title="Conversation history" aria-label="Conversation history" onClick={() => setShowHistory((s) => !s)}><History size={15} /></button><button title="New conversation" aria-label="New Socrates conversation" disabled={busy} onClick={() => { fresh(); if (full) navigate("/socrates"); }}><Plus size={16} /></button></div></div>
    {(context.selection?.ids.length ?? 0) > 30 && <p className="copilot-error">Large selection: each answer can use up to 30 records per table. Narrow your selection for a complete review.</p>}
    {showHistory && <div className="copilot-history"><header><strong>Conversations</strong><button aria-label="Close history" onClick={() => setShowHistory(false)}><X size={14} /></button></header>{conversations.length ? conversations.map((c) => <button key={c.id} disabled={busy} aria-current={c.id === activeId ? "true" : undefined} onClick={() => { void load(c.id); if (full) navigate(`/socrates/${c.id}`); setShowHistory(false); }}>{c.title}<small>{c.id.startsWith("c") && preview ? "Illustrative history" : "Saved conversation"}</small></button>) : <p>{loading ? "Loading conversations…" : "Your conversations will appear here."}</p>}</div>}
    <div className="copilot-messages" aria-live="polite" aria-busy={busy}>
      {!messages.length && <div className="copilot-welcome"><h2>Ask Socrates</h2><div className="copilot-suggestions">{suggestions.map((s) => <button key={s} onClick={() => setDraft(s)}>{s}</button>)}</div><small>{preview ? "AI is unavailable in preview." : "Uses company sources. Edits require approval. Web research unavailable."}</small></div>}
      {messages.map((message) => <CopilotMessage key={message.id} message={message} />)}<div ref={end} />
    </div>
    {!preview && !aiAvailable && <div role="status" className="copilot-error">{ai?.reason ?? "Checking the Socrates connection…"}</div>}
    {error && <div role="alert" className="copilot-error">{error}</div>}
    <form className="copilot-composer" onSubmit={(e) => { e.preventDefault(); void send(draft); }}><textarea aria-label="Message Socrates" placeholder={context.selection?.ids.length ? "Ask about your selection…" : "Ask Socrates…"} value={draft} maxLength={8000} rows={3} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (!busy) void send(draft); } }} /><footer><span>{preview ? "Preview" : "Company context · Approval required"}</span>{busy ? <button type="button" onClick={stop} aria-label="Stop response"><Square size={13} /></button> : <button type="submit" disabled={!draft.trim() || preview || !aiAvailable} aria-label="Send to Socrates"><ArrowUp size={16} /></button>}</footer></form>
  </div>;
}
export function CopilotPanel() {
  const { open, width, setWidth, setOpen, toggle, setContext } = useCopilotStore(); const location = useLocation(); const navigate = useNavigate(); const panel = useRef<HTMLElement>(null);
  const isFull = /^\/(socrates|chat)(\/|$)/.test(location.pathname);
  const memoryScope = location.pathname.startsWith("/memory") ? "?scope=memory" : "";
  useEffect(() => { const listener = (e: globalThis.KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") { e.preventDefault(); toggle(); } else if (e.key === "Escape" && panel.current?.contains(document.activeElement)) setOpen(false); }; window.addEventListener("keydown", listener); return () => window.removeEventListener("keydown", listener); }, [toggle, setOpen]);
  useEffect(() => { const page = location.pathname.split("/")[1]; if (["dashboard", "calendar", "memory", "meet", "settings"].includes(page)) setContext({ page: page as "dashboard", ...(page === "dashboard" ? { founder: location.pathname.split("/")[2] || "adhiraj" } : {}) }); }, [location.pathname, setContext]);
  if (isFull) return null;
  return <>{!open && <button className="copilot-launcher" aria-label="Open Socrates copilot" title="Socrates · ⌘/Ctrl J" onClick={() => setOpen(true)}><SocratesLogo size={19} /><span>Socrates</span><kbd>⌘ J</kbd></button>}{open && <aside ref={panel} className="copilot-panel" style={{ width }} aria-label="Socrates copilot"><div className="copilot-resize" role="separator" aria-label="Resize copilot" aria-orientation="vertical" tabIndex={0} onKeyDown={(e) => { if (["ArrowLeft", "ArrowRight"].includes(e.key)) { e.preventDefault(); setWidth(width + (e.key === "ArrowLeft" ? 20 : -20)); } }} onPointerDown={(e) => { const start = e.clientX; const initial = width; e.currentTarget.setPointerCapture(e.pointerId); const el = e.currentTarget; const move = (event: PointerEvent) => setWidth(initial + start - event.clientX); const up = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); }; el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); }} /><header className="copilot-panel-header"><div><SocratesLogo size={17} /><strong>Socrates</strong><span>Copilot</span></div><div><button aria-label="Expand Socrates" onClick={() => navigate(`/socrates${useChatStore.getState().activeId ? `/${useChatStore.getState().activeId}` : ""}${memoryScope}`, { state: { returnTo: location.pathname + location.search } })}><Maximize2 size={15} /></button><button aria-label="Close Socrates copilot" onClick={() => setOpen(false)}><PanelRightClose size={17} /></button></div></header><CopilotConversation /></aside>}</>;
}
export function SocratesPage() {
  const activeId = useChatStore((s) => s.activeId);
  const { conversationId } = useParams(); const [params, setParams] = useSearchParams(); const { load, fresh } = useCopilot(); const location = useLocation(); const navigate = useNavigate();
  const memoryOnly = params.get("scope") === "memory";
  const startNew = params.has("prefill") || params.has("new");
  useEffect(() => { if (!startNew && activeId && /^[0-9a-f-]{36}$/i.test(activeId) && (!conversationId || conversationId.startsWith("conv-"))) navigate(`/socrates/${activeId}${memoryOnly ? "?scope=memory" : ""}`, { replace: true, state: location.state }); }, [activeId, conversationId, navigate, startNew, memoryOnly, location.state]);
  useEffect(() => { if (conversationId) void load(conversationId); }, [conversationId, load]);
  useEffect(() => {
    if (!startNew) return;
    fresh();
    useCopilotStore.getState().setDraft((params.get("prefill") ?? "").slice(0, 8000));
    const next = new URLSearchParams(params);
    next.delete("prefill");
    next.delete("new");
    setParams(next, { replace: true, state: location.state });
  }, [startNew, params, setParams, fresh, location.state]);
  const returnTo = typeof location.state?.returnTo === "string" && location.state.returnTo.startsWith("/") ? location.state.returnTo : null;
  useLayoutEffect(() => {
    if (memoryOnly || !returnTo || returnTo.startsWith("/memory")) useCopilotStore.getState().setContext({ page: memoryOnly ? "memory" : "socrates" });
  }, [returnTo, memoryOnly]);
  return <SocratesWorkspace returnTo={returnTo} memoryOnly={memoryOnly} setMemoryOnly={(enabled) => {
    const next = new URLSearchParams(params);
    if (enabled) next.set("scope", "memory");
    else next.delete("scope");
    setParams(next, { replace: true, state: location.state });
  }} renderMessage={(message) => <CopilotMessage key={message.id} message={message} />} />;
}
