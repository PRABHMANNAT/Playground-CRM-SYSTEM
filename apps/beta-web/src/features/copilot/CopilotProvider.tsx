import { socratesChatMetadata, type SocratesChatMetadata } from '../../../../../shared/socrates-session';
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { apiJson, apiStream } from "../../lib/api";
import { useCompany } from "../company/CompanyContext";
import { useChatStore, makeMessageId, type Conversation, type Message } from "../../store/chatStore";
import { useCopilotStore } from "./store";
import { takeSseFrames } from "../../../../../shared/sse";
import { useAuth } from "../../context/AuthContext";
type WireMessage = { id: string; role: "user" | "assistant"; content: string; createdAt: string; responseStatus?: string; answerPayloadJson?: { citations?: Array<{ label: string; refId: string }>; open_targets?: Message["openTargets"]; suggested_actions?: Array<{ actionId: string }>; limitations?: string[] } };
type Value = { savingDraft: boolean; saveDraft: (text: string) => Promise<void>; busy: boolean; loading: boolean; error: string; send: (text: string) => Promise<void>; load: (id: string) => Promise<void>; fresh: () => void; stop: () => void; reloadSessions: () => void };
const Context = createContext<Value | null>(null);
function wireMessage(m: WireMessage): Message { return { id: m.id, role: m.role, content: m.content, timestamp: m.createdAt, responseStatus: m.responseStatus, citations: m.answerPayloadJson?.citations?.map((c) => ({ label: c.label, excerpt: c.refId })), openTargets: m.answerPayloadJson?.open_targets, actionIds: m.answerPayloadJson?.suggested_actions?.map((a) => a.actionId), limitations: m.answerPayloadJson?.limitations }; }
export function CopilotProvider({ children }: { children: ReactNode }) {
  const { projectId, preview } = useCompany(); const { user, ai } = useAuth(); const scope = `${user?.id}:${projectId}`;
  const scopeRef = useRef(scope); scopeRef.current = scope;
  const abort = useRef<AbortController | null>(null); const loadAbort = useRef<AbortController | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const inFlight = useRef(false); const [busy, setBusy] = useState(false); const [loading, setLoading] = useState(false); const [error, setError] = useState(""); const [revision, setRevision] = useState(0);
  useLayoutEffect(() => {
    abort.current?.abort(); loadAbort.current?.abort(); setBusy(false); setSavingDraft(false); setLoading(false); inFlight.current = false; setError(""); useCopilotStore.getState().setDraft("");
    return () => { abort.current?.abort(); loadAbort.current?.abort(); };
  }, [scope, preview]);
  useEffect(() => {
    const controller = new AbortController();
    if (!preview && projectId) {
      setLoading(true);
      apiJson<Array<{ id: string; updatedAt: string; messages: Array<{ content: string }>; viewerStateJson?: unknown }>>(`/v1/projects/${projectId}/socrates/sessions`, { signal: controller.signal }).then((sessions) => {
        if (controller.signal.aborted) return;
        const old = useChatStore.getState().conversations;
        useChatStore.getState().replaceConversations(sessions.map((session) => {
          const chat = socratesChatMetadata(session.viewerStateJson); const existing = old.find((c) => c.id === session.id);
          return { id: session.id, preview: "", messageCount: 0, hasArtifacts: false, messages: [], ...existing, title: chat.title || session.messages[0]?.content.slice(0, 70) || "New conversation", timestamp: session.updatedAt, savedDraft: chat.draft, draftRevision: chat.revision, draftSavedAt: chat.savedAt };
        }));
      }).catch((e) => { if (!controller.signal.aborted) setError(e.message); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }
    return () => controller.abort();
  }, [scope, preview, projectId, revision]);
  const load = useCallback(async (id: string) => {
    if (inFlight.current) return;
    useChatStore.getState().setActiveId(id); if (preview || !/^[0-9a-f-]{36}$/i.test(id)) return;
    loadAbort.current?.abort(); const controller = new AbortController(); loadAbort.current = controller; setLoading(true); setError("");
    try {
      const [rows, chat] = await Promise.all([
        apiJson<WireMessage[]>(`/v1/projects/${projectId}/socrates/sessions/${id}/messages`, { signal: controller.signal }),
        apiJson<SocratesChatMetadata>(`/v1/projects/${projectId}/socrates/sessions/${id}/draft`, { signal: controller.signal }),
      ]);
      if (controller.signal.aborted || scopeRef.current !== scope) return;
      const messages = rows.map(wireMessage); const store = useChatStore.getState();
      useCopilotStore.getState().setDraft(chat.draft);
      if (store.conversations.some((c) => c.id === id)) store.updateConversation(id, (c) => ({ ...c, messages, messageCount: messages.length, title: chat.title || c.title, savedDraft: chat.draft, draftRevision: chat.revision, draftSavedAt: chat.savedAt }));
      else store.addConversation({ id, savedDraft: chat.draft, draftRevision: chat.revision, draftSavedAt: chat.savedAt, title: messages[0]?.content.slice(0, 70) ?? "Conversation", messages, messageCount: messages.length, hasArtifacts: false, preview: "", timestamp: rows[0]?.createdAt ?? new Date().toISOString() });
    } catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Could not load conversation"); }
    finally { if (!controller.signal.aborted) setLoading(false); }
  }, [scope, projectId, preview]);
  const saveDraft = useCallback(async (text: string) => {
    if (!text.trim() || inFlight.current || preview || text.length > 8000) return;
    inFlight.current = true; setSavingDraft(true); setError(""); loadAbort.current?.abort();
    const requestedScope = scope;
    try {
      let id = useChatStore.getState().activeId;
      if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
        const session = await apiJson<{ id: string }>(`/v1/projects/${projectId}/socrates/sessions`, { method: 'POST', body: JSON.stringify({ pageContext: 'dashboard_project', viewerState: { workspace: useCopilotStore.getState().context } }) });
        if (scopeRef.current !== requestedScope) return;
        id = session.id;
        useChatStore.getState().addConversation({ id, title: text.slice(0, 70), timestamp: new Date().toISOString(), preview: '', messages: [], messageCount: 0, hasArtifacts: false, draftRevision: 0 });
        useChatStore.getState().setActiveId(id);
      }
      const existing = useChatStore.getState().conversations.find((c) => c.id === id);
      const saved = await apiJson<SocratesChatMetadata>(`/v1/projects/${projectId}/socrates/sessions/${id}/draft`, { method: 'PUT', body: JSON.stringify({ content: text, revision: existing?.draftRevision ?? 0 }) });
      if (scopeRef.current !== requestedScope) return;
      useChatStore.getState().updateConversation(id, (c) => ({ ...c, title: saved.title, savedDraft: saved.draft, draftRevision: saved.revision, draftSavedAt: saved.savedAt, timestamp: saved.savedAt ?? c.timestamp }));
    } catch (e) { if (scopeRef.current === requestedScope) setError(e instanceof Error ? e.message : 'Could not save draft.'); }
    finally { if (scopeRef.current === requestedScope) { inFlight.current = false; setSavingDraft(false); setLoading(false); } }
  }, [scope, projectId, preview]);
  const send = useCallback(async (text: string) => {
    if (!text.trim() || inFlight.current) return;
    const context = useCopilotStore.getState().context;
    if (preview || (!ai?.available && context.page !== "memory")) { setError(ai?.reason ?? "Socrates is not connected."); return; }
    if (text.length > 8000) { setError("Keep your message under 8,000 characters."); return; }
    inFlight.current = true; setBusy(true); setError(""); const controller = new AbortController(); abort.current = controller;
    let sessionId = useChatStore.getState().activeId; const assistantId = makeMessageId();
    const isCurrent = () => scopeRef.current === scope && !controller.signal.aborted;
    try {
      const pageContext = { pageContext: "dashboard_project", selectedRefType: null, selectedRefId: null, viewerState: { workspace: context } };
      if (!sessionId || !/^[0-9a-f-]{36}$/i.test(sessionId)) {
        const created = await apiJson<{ id: string }>(`/v1/projects/${projectId}/socrates/sessions`, { method: "POST", body: JSON.stringify({ pageContext: pageContext.pageContext, viewerState: pageContext.viewerState }), signal: controller.signal });
        if (!isCurrent()) return; sessionId = created.id;
        const conversation: Conversation = { id: sessionId, title: text.slice(0, 70), preview: "", timestamp: new Date().toISOString(), messageCount: 0, hasArtifacts: false, messages: [] }; useChatStore.getState().addConversation(conversation); useChatStore.getState().setActiveId(sessionId);
      } else await apiJson(`/v1/projects/${projectId}/socrates/sessions/${sessionId}/context`, { method: "PATCH", body: JSON.stringify(pageContext), signal: controller.signal });
      if (!isCurrent()) return;
      const savedConversation = useChatStore.getState().conversations.find((c) => c.id === sessionId);
      const id = sessionId;
      useChatStore.getState().updateConversation(id, (c) => ({ ...c, title: c.messages.length ? c.title : text.slice(0, 70), messageCount: c.messageCount + 2, messages: [...c.messages, { id: makeMessageId(), role: "user", content: text, timestamp: new Date().toISOString() }, { id: assistantId, role: "assistant", content: "", timestamp: new Date().toISOString(), responseStatus: "streaming" }] }));
      useCopilotStore.getState().setDraft("");
      const response = await apiStream(`/v1/projects/${projectId}/socrates/sessions/${id}/messages/stream`, { content: text }, controller.signal);
      const reader = response.body!.getReader(); const decoder = new TextDecoder(); let buffer = ""; let completed = false;
      const update = (patch: Partial<Message>, append = false) => { if (isCurrent()) useChatStore.getState().updateConversation(id, (c) => ({ ...c, timestamp: new Date().toISOString(), messages: c.messages.map((m) => m.id === assistantId ? { ...m, ...patch, content: append ? m.content + (patch.content ?? "") : patch.content ?? m.content } : m) })); };
      while (true) {
        const next = await reader.read(); buffer += decoder.decode(next.value, { stream: !next.done });
        const frames = takeSseFrames(buffer); buffer = frames.rest;
        for (const frame of frames.events) {
          const data = frame.data as Record<string, any>;
          if (frame.event === "delta") update({ content: data.text }, true);
          if (frame.event === "done") { completed = true; update({ content: data.answer_md, responseStatus: "completed", citations: data.citations?.map((c: { label: string; refId: string }) => ({ label: c.label, excerpt: c.refId })), openTargets: data.open_targets, actionIds: data.suggested_actions?.map((a: { actionId: string }) => a.actionId), limitations: data.limitations }); }
          if (frame.event === "error") throw new Error(data.message ?? data.error ?? "Socrates could not complete the response.");
        }
        if (next.done) break;
      }
      if (!completed) throw new Error("The response was interrupted. Reopen the conversation to check saved history.");
      // Retain the saved question until a response completes. A network error must not erase it.
      if (savedConversation?.savedDraft && isCurrent()) {
        try {
          const cleared = await apiJson<SocratesChatMetadata>(`/v1/projects/${projectId}/socrates/sessions/${id}/draft`, { method: 'PUT', body: JSON.stringify({ content: '', revision: savedConversation.draftRevision ?? 0 }), signal: controller.signal });
          if (isCurrent()) useChatStore.getState().updateConversation(id, (c) => ({ ...c, savedDraft: '', draftRevision: cleared.revision, draftSavedAt: cleared.savedAt }));
        } catch { /* Keep a newer draft saved in another window; the answer already succeeded. */ }
      }
    } catch (e) {
      if (scopeRef.current === scope) {
        const message = controller.signal.aborted ? "Response stopped. Reopen history to check the server’s saved response." : e instanceof Error ? e.message : "Socrates is unavailable."; setError(message);
        if (sessionId) useChatStore.getState().updateConversation(sessionId, (c) => ({ ...c, messages: c.messages.map((m) => m.id === assistantId ? { ...m, responseStatus: "failed", content: m.content || message } : m) }));
      }
    } finally { if (scopeRef.current === scope) { inFlight.current = false; setBusy(false); } }
  }, [scope, projectId, preview, ai]);
  const fresh = useCallback(() => {
    if (inFlight.current) return;
    loadAbort.current?.abort();
    setLoading(false);
    useChatStore.getState().setActiveId(null);
    useCopilotStore.getState().setDraft("");
    setError("");
  }, []);
  return <Context.Provider value={{ savingDraft, saveDraft, busy, loading, error, send, load, fresh, stop: () => abort.current?.abort(), reloadSessions: () => setRevision((v) => v + 1) }}>{children}</Context.Provider>;
}
export function useCopilot() { const value = useContext(Context); if (!value) throw new Error("CopilotProvider is required"); return value; }
