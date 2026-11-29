import { useEffect, useMemo, useState } from "react";
import { create } from "zustand";
import { useAuth } from "../../context/AuthContext";
import { FOUNDERS } from "../company/types";
import { apiJson, canUseMockFallback } from "../../lib/api";
import { useLocalProfiles } from "../accounts/localAccounts";

export type ChatAttachment = { name: string; size: number; dataUrl: string };
export type TeamMessage = { id: string; sender: string; text: string; createdAt: string; pinned: boolean; reactions: Record<string, string[]>; attachment?: ChatAttachment };
export type TeamConversation = { id: string; name: string; description: string; kind: "channel" | "direct"; members: string[]; messages: TeamMessage[] };
type WorkspaceChat = { conversations: TeamConversation[] };
type SavedChats = Record<string, WorkspaceChat>;
const STORAGE_KEY = "playground-team-chat-v1";

function readChats(): SavedChats {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw).filter((entry): entry is [string, WorkspaceChat] => {
      const value = entry[1] as WorkspaceChat | null;
      return Array.isArray(value?.conversations) && value.conversations.every((conversation) => typeof conversation.id === "string" && typeof conversation.name === "string" && Array.isArray(conversation.messages) && Array.isArray(conversation.members) && conversation.messages.every((message) => typeof message.text === "string" && typeof message.sender === "string" && typeof message.createdAt === "string" && message.reactions && typeof message.reactions === "object"));
    }));
  } catch { return {}; }
}
function initialWorkspace(preview: boolean): WorkspaceChat {
  const example = (sender: string, text: string, minutes: number, pinned = false): TeamMessage => ({ id: crypto.randomUUID(), sender, text, createdAt: new Date(Date.now() - minutes * 60_000).toISOString(), pinned, reactions: {} });
  return { conversations: [
    { id: "general", name: "general", kind: "channel", description: "Company updates, quick questions, and the things everyone should know.", members: ["adhiraj", "veer", "prabh", "you"], messages: preview ? [
      example("adhiraj", "A place for all of us to stay in the loop. Keep project conversations here and the decisions in Memory.", 46, true),
      example("veer", "I’m pulling together the next outreach priorities. Let’s keep follow-ups in Pipeline so nothing gets lost.", 31),
      example("prabh", "Sounds good. Engineering tasks are on the board, and I’ll keep the technical notes linked in Memory.", 24),
      example("adhiraj", "Perfect. What’s the one thing each of us wants to move forward today?", 12),
    ] : [] },
    { id: "product", name: "product", kind: "channel", description: "Product direction, design feedback, and decisions to review.", members: ["adhiraj", "veer", "prabh", "you"], messages: preview ? [example("adhiraj", "Let’s use this channel for product feedback and link the related tasks when we have something ready to build.", 38)] : [] },
    { id: "engineering", name: "engineering", kind: "channel", description: "Builds, technical questions, and engineering coordination.", members: ["prabh", "adhiraj", "you"], messages: preview ? [example("prabh", "Engineering context lives here. Add implementation notes to Memory and track the work in Tasks.", 35)] : [] },
    ...FOUNDERS.map((founder): TeamConversation => ({ id: `dm-${founder.id}`, name: founder.name, kind: "direct", description: `A direct conversation with ${founder.name}.`, members: [founder.id, "you"], messages: [] })),
  ] };
}
type ChatStore = {
  workspaces: SavedChats;
  liveScopes: Record<string, boolean>;
  connectLive: (scope: string) => void;
  refreshLive: (scope: string, signal?: AbortSignal) => Promise<void>;
  ensure: (scope: string, preview: boolean) => void;
  createChannel: (scope: string, name: string, description: string) => string | Promise<string>;
  send: (scope: string, conversationId: string, text: string, attachment?: ChatAttachment, actor?: string) => void | Promise<void>;
  togglePin: (scope: string, conversationId: string, messageId: string) => void | Promise<void>;
  toggleReaction: (scope: string, conversationId: string, messageId: string, emoji: string, actor?: string) => void | Promise<void>;
  sync: () => void;
};
export const useTeamChatStore = create<ChatStore>((set, get) => {
  const endpoint = (scope: string) => `/v1/projects/${encodeURIComponent(scope.split(":")[1])}/team-chat`;
  const liveMutation = async (scope: string, suffix: string, body: unknown) => {
    await apiJson(endpoint(scope) + suffix, { method: "POST", body: JSON.stringify(body) });
    await get().refreshLive(scope);
  };
  const save = (workspaces: SavedChats) => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(workspaces)); }
    catch { throw new Error("This browser could not save the message. Free some browser storage or try a smaller attachment."); }
    set({ workspaces });
  };
  const update = (scope: string, conversationId: string, transform: (conversation: TeamConversation) => TeamConversation) => {
    const workspace = get().workspaces[scope];
    if (!workspace?.conversations.some((conversation) => conversation.id === conversationId)) throw new Error("Choose a conversation first.");
    save({ ...get().workspaces, [scope]: { conversations: workspace.conversations.map((conversation) => conversation.id === conversationId ? transform(conversation) : conversation) } });
  };
  return {
    workspaces: readChats(),
    liveScopes: {},
    connectLive: (scope) => set((state) => ({ liveScopes: { ...state.liveScopes, [scope]: true } })),
    refreshLive: async (scope, signal) => {
      const workspace = await apiJson<WorkspaceChat>(endpoint(scope), { signal });
      if (!signal?.aborted) set((state) => ({ workspaces: { ...state.workspaces, [scope]: workspace } }));
    },
    ensure: (scope, preview) => {
      const previous = get().workspaces[scope];
      const workspace = previous ?? initialWorkspace(preview);
      const pairs = FOUNDERS.flatMap((first, index) => FOUNDERS.slice(index + 1).map((second): TeamConversation => ({ id: `dm:${[first.id, second.id].sort().join(":")}`, name: `${first.name} & ${second.name}`, kind: "direct", description: "A direct conversation between teammates.", members: [first.id, second.id], messages: [] })));
      const missing = pairs.filter((pair) => !workspace.conversations.some((conversation) => conversation.id === pair.id));
      const channelsNeedUpdate = workspace.conversations.some((conversation) => conversation.kind === "channel" && (conversation.members.includes("you") || FOUNDERS.some((founder) => !conversation.members.includes(founder.id))));
      if (!previous || missing.length || channelsNeedUpdate) save({ ...get().workspaces, [scope]: { conversations: [...workspace.conversations.map((conversation) => conversation.kind === "channel" ? { ...conversation, members: FOUNDERS.map((f) => f.id) } : conversation), ...missing] } });
    },
    createChannel: (scope, name, description) => {
      if (get().liveScopes[scope]) return (async () => {
        const created = await apiJson<{ id: string }>(endpoint(scope) + "/channels", { method: "POST", body: JSON.stringify({ name, description }) });
        await get().refreshLive(scope); return created.id;
      })();
      const workspace = get().workspaces[scope];
      if (!workspace) throw new Error("The workspace is still loading.");
      const normalized = name.trim().toLowerCase().replace(/\s+/g, "-");
      if (!/^[a-z0-9][a-z0-9-]{1,31}$/.test(normalized)) throw new Error("Use 2–32 letters, numbers, or hyphens for the channel name.");
      if (workspace.conversations.some((conversation) => conversation.kind === "channel" && conversation.name === normalized)) throw new Error("A channel with this name already exists.");
      const id = crypto.randomUUID();
      save({ ...get().workspaces, [scope]: { conversations: [...workspace.conversations, { id, name: normalized, description: description.trim() || "A place for the team to talk.", kind: "channel", members: FOUNDERS.map((founder) => founder.id), messages: [] }] } });
      return id;
    },
    send: (scope, id, text, attachment, actor = "you") => {
      if (get().liveScopes[scope]) return liveMutation(scope, `/${encodeURIComponent(id)}/messages`, { text, attachment });
      const trimmed = text.trim();
      if (!trimmed && !attachment) return;
      if (trimmed.length > 4000) throw new Error("Keep each message under 4,000 characters.");
      update(scope, id, (conversation) => {
        if (actor !== "you" && !conversation.members.includes(actor)) throw new Error("You are not a member of this conversation.");
        return { ...conversation, messages: [...conversation.messages, { id: crypto.randomUUID(), sender: actor, text: trimmed, createdAt: new Date().toISOString(), reactions: {}, pinned: false, ...(attachment ? { attachment } : {}) }] };
      });
    },
    togglePin: (scope, id, messageId) => get().liveScopes[scope] ? liveMutation(scope, `/${encodeURIComponent(id)}/messages/${messageId}/pin`, {}) : update(scope, id, (conversation) => ({ ...conversation, messages: conversation.messages.map((message) => message.id === messageId ? { ...message, pinned: !message.pinned } : message) })),
    toggleReaction: (scope, id, messageId, emoji, actor = "you") => get().liveScopes[scope] ? liveMutation(scope, `/${encodeURIComponent(id)}/messages/${messageId}/reaction`, { emoji }) : update(scope, id, (conversation) => ({ ...conversation, messages: conversation.messages.map((message) => {
      if (message.id !== messageId) return message;
      const participants = message.reactions[emoji] ?? [];
      return { ...message, reactions: { ...message.reactions, [emoji]: participants.includes(actor) ? participants.filter((person) => person !== actor) : [...participants, actor] } };
    }) })),
    sync: () => set({ workspaces: readChats() }),
  };
});
const EMPTY_CONVERSATIONS: TeamConversation[] = [];
export function useTeamChat() {
  const { user, activeProject } = useAuth();
  const preview = canUseMockFallback();
  const scope = `${preview ? "local" : user?.id ?? "anonymous"}:${activeProject?.id ?? "none"}`;
  const profiles = useLocalProfiles((state) => state.profiles);
  const memberKey = user?.founderId ?? user?.id ?? "";
  const [error, setError] = useState("");
  const ensure = useTeamChatStore((state) => state.ensure);
  const saved = useTeamChatStore((state) => state.workspaces[scope]?.conversations ?? EMPTY_CONVERSATIONS);
  const conversations = useMemo(() => saved.filter((conversation) => conversation.kind === "channel" || !conversation.members.includes("you") && conversation.members.includes(memberKey)).map((conversation) => {
    if (conversation.kind === "channel") return { ...conversation, members: conversation.members.filter((id) => id !== "you") };
    const other = conversation.members.find((id) => id !== memberKey) ?? "";
    const name = profiles.find((p) => p.id === other)?.displayName ?? FOUNDERS.find((f) => f.id === other)?.name ?? other;
    return { ...conversation, name, description: `A direct conversation with ${name}.`, members: [other, memberKey] };
  }), [saved, memberKey, profiles]);
  useEffect(() => {
    setError("");
    if (preview) { ensure(scope, true); return; }
    if (!user?.id || !activeProject?.id) return;
    const abort = new AbortController(); const store = useTeamChatStore.getState(); store.connectLive(scope);
    let fetching = false;
    const refresh = async () => { if (fetching || abort.signal.aborted) return; fetching = true; try { await store.refreshLive(scope, abort.signal); setError(""); } catch (caught) { if (!abort.signal.aborted) setError(caught instanceof Error ? caught.message : "Chat connection unavailable."); } finally { fetching = false; } };
    void refresh(); const timer = window.setInterval(() => { if (document.visibilityState === "visible") void refresh(); }, 4000);
    return () => { abort.abort(); window.clearInterval(timer); };
  }, [scope, preview, ensure, user?.id, activeProject?.id]);
  useEffect(() => { const sync = (event: StorageEvent) => { if (event.key === STORAGE_KEY) useTeamChatStore.getState().sync(); }; window.addEventListener("storage", sync); return () => window.removeEventListener("storage", sync); }, []);
  return { scope, conversations, preview, error };
}
