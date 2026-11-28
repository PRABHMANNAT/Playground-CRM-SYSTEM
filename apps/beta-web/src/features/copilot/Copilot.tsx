import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowUp, X, Maximize2, Plus, History, Square, Undo2, Check, PanelRightClose, ChevronLeft } from "lucide-react";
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
  if (target.targetType === "document_section" && typeof ref.documentId === "string") return `/memory/docs/${encodeURIComponent(ref.documentId)}/view`;
  if (["change_proposal", "decision_record"].includes(target.targetType)) return "/memory?panel=timeline";
  if (target.targetType === "project_context") return "/memory";
  if (target.targetType === "dashboard_filter") return "/dashboard";
  if (typeof ref.providerPermalink === "string" && /^https?:\/\//.test(ref.providerPermalink)) return ref.providerPermalink;
  return null;
}
export function CopilotConversation({ full = false }: { full?: boolean }) {
  const navigate = useNavigate();
  const { capabilities } = useAuth();
  const aiAvailable = capabilities?.ai.available ?? false;
  const { preview } = useCompany(); const { busy, loading, error, send, stop, fresh, load } = useCopilot();
  const { conversations, activeId } = useChatStore(); const { draft, setDraft, context } = useCopilotStore();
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
      {messages.map((m) => <article key={m.id} className={`copilot-message is-${m.role}`}><div className="copilot-message-role">{m.role === "assistant" ? <><SocratesLogo size={13} />Socrates</> : "You"}{m.responseStatus === "streaming" && <span>Draft · generating…</span>}{m.responseStatus === "failed" && <span>Interrupted</span>}</div><div className="copilot-message-text">{m.content || "Retrieving company context…"}</div>{m.artifact && <details><summary>{m.artifact.title}</summary><pre>{m.artifact.apiContent ?? JSON.stringify(m.artifact.summaryContent, null, 2)}</pre></details>}{m.citations?.length ? <div className="copilot-citations">{m.citations.map((c, i) => <span title={c.excerpt} key={i}>{i + 1}. {c.label}</span>)}</div> : null}<div className="copilot-source-links">{m.openTargets?.map((t, i) => { const url = targetUrl(t); return url ? <a key={i} href={url} target={url.startsWith("http") ? "_blank" : undefined} rel="noreferrer">Open {t.targetType.replace(/_/g, " ")}</a> : null; })}</div>{m.limitations?.length ? <details className="copilot-limitations"><summary>Sources & limitations</summary>{m.limitations.map((l, i) => <p key={i}>{l}</p>)}</details> : null}{m.actionIds?.map((id) => <ActionPreview key={id} id={id} />)}</article>)}<div ref={end} />
    </div>
    {!preview && !aiAvailable && <div role="status" className="copilot-error">{capabilities?.ai.reason ?? "Socrates is not connected."}</div>}
    {error && <div role="alert" className="copilot-error">{error}</div>}
    <form className="copilot-composer" onSubmit={(e) => { e.preventDefault(); void send(draft); }}><textarea aria-label="Message Socrates" placeholder={context.selection?.ids.length ? "Ask about your selection…" : "Ask Socrates…"} value={draft} maxLength={8000} rows={3} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (!busy) void send(draft); } }} /><footer><span>{preview ? "Preview" : "Company context · Approval required"}</span>{busy ? <button type="button" onClick={stop} aria-label="Stop response"><Square size={13} /></button> : <button type="submit" disabled={!draft.trim() || preview || !aiAvailable} aria-label="Send to Socrates"><ArrowUp size={16} /></button>}</footer></form>
  </div>;
}
export function CopilotPanel() {
  const { open, width, setWidth, setOpen, toggle, setContext } = useCopilotStore(); const location = useLocation(); const navigate = useNavigate(); const panel = useRef<HTMLElement>(null);
  const isFull = /^\/(socrates|chat)(\/|$)/.test(location.pathname);
  useEffect(() => { const listener = (e: globalThis.KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") { e.preventDefault(); toggle(); } else if (e.key === "Escape" && panel.current?.contains(document.activeElement)) setOpen(false); }; window.addEventListener("keydown", listener); return () => window.removeEventListener("keydown", listener); }, [toggle, setOpen]);
  useEffect(() => { const page = location.pathname.split("/")[1]; if (["dashboard", "calendar", "memory", "meet", "settings"].includes(page)) setContext({ page: page as "dashboard", ...(page === "dashboard" ? { founder: location.pathname.split("/")[2] || "adhiraj" } : {}) }); }, [location.pathname, setContext]);
  if (isFull) return null;
  return <>{!open && <button className="copilot-launcher" aria-label="Open Socrates copilot" title="Socrates · ⌘/Ctrl J" onClick={() => setOpen(true)}><SocratesLogo size={19} /><span>Socrates</span><kbd>⌘ J</kbd></button>}{open && <aside ref={panel} className="copilot-panel" style={{ width }} aria-label="Socrates copilot"><div className="copilot-resize" role="separator" aria-label="Resize copilot" aria-orientation="vertical" tabIndex={0} onKeyDown={(e) => { if (["ArrowLeft", "ArrowRight"].includes(e.key)) { e.preventDefault(); setWidth(width + (e.key === "ArrowLeft" ? 20 : -20)); } }} onPointerDown={(e) => { const start = e.clientX; const initial = width; e.currentTarget.setPointerCapture(e.pointerId); const el = e.currentTarget; const move = (event: PointerEvent) => setWidth(initial + start - event.clientX); const up = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); }; el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); }} /><header className="copilot-panel-header"><div><SocratesLogo size={17} /><strong>Socrates</strong><span>Copilot</span></div><div><button aria-label="Expand Socrates" onClick={() => navigate(`/socrates${useChatStore.getState().activeId ? `/${useChatStore.getState().activeId}` : ""}`, { state: { returnTo: location.pathname + location.search } })}><Maximize2 size={15} /></button><button aria-label="Close Socrates copilot" onClick={() => setOpen(false)}><PanelRightClose size={17} /></button></div></header><CopilotConversation /></aside>}</>;
}
export function SocratesPage() {
  const activeId = useChatStore((s) => s.activeId);
  const { conversationId } = useParams(); const [params] = useSearchParams(); const { load } = useCopilot(); const location = useLocation(); const navigate = useNavigate();
  useEffect(() => { if (activeId && /^[0-9a-f-]{36}$/i.test(activeId) && (!conversationId || conversationId.startsWith("conv-"))) navigate(`/socrates/${activeId}`, { replace: true, state: location.state }); }, [activeId, conversationId, navigate]);
  useEffect(() => { if (conversationId) void load(conversationId); }, [conversationId, load]);
  useEffect(() => { const prefill = params.get("prefill"); if (prefill) useCopilotStore.getState().setDraft(prefill); }, [params]);
  const returnTo = typeof location.state?.returnTo === "string" && location.state.returnTo.startsWith("/") ? location.state.returnTo : null;
  return <section className="socrates-full-page"><header><div><SocratesLogo size={22} /><h1>Socrates</h1></div>{returnTo && <button className="workspace-button" onClick={() => navigate(returnTo)}><ChevronLeft size={14} />Return to workspace</button>}</header>{params.has("research") && <p className="workspace-inline-error">Deep Research is not connected. Socrates can analyse your authorised company sources.</p>}<CopilotConversation full /></section>;
}
