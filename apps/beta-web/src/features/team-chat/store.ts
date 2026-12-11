import { useEffect, useMemo } from "react";
import { create } from "zustand";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { FOUNDERS } from "../company/types";
import { apiJson, ApiError, canUseMockFallback, hasAccessToken, isWorkspaceMode } from "../../lib/api";
import { useLocalProfiles } from "../accounts/localAccounts";
import type { PlaygroundChatAnswer } from '../../../../../shared/playground-chat-answers';
import { chatPersonHandle, type ChatMentionNotice, type ChatMentionPerson } from '../../../../../shared/chat-mentions';

export type ChatAttachment = { stickerId?: string; id?: string; name: string; size: number; mime?: string; dataUrl?: string };
export type TeamMessage = { id: string; sender: string; text: string; createdAt: string; scheduledFor?: string; pinned: boolean; reactions: Record<string, string[]>; attachment?: ChatAttachment; socratesReply?: PlaygroundChatAnswer; socratesAnswer?: string; socratesFailed?: boolean };
export type TeamConversation = { id: string; name: string; description: string; kind: "channel" | "direct" | "group"; members: string[]; messages: TeamMessage[]; olderPinnedMessages?: TeamMessage[]; scheduledMessages?: TeamMessage[]; unreadCount?: number };
type WorkspaceChat = { conversations: TeamConversation[]; people?: ChatMentionPerson[]; mentions?: ChatMentionNotice[] };
const previewMentionPeople = FOUNDERS.map((founder) => ({ key: founder.id, handle: chatPersonHandle(founder.id)!, name: founder.name }));
const noMentions: ChatMentionNotice[] = [];
const noPeople: ChatMentionPerson[] = [];
type SavedChats = Record<string, WorkspaceChat>;
const STORAGE_KEY = "playground-team-chat-v1";
const refreshSequence = new Map<string, number>();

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
  errors: Record<string, string>;
  connectLive: (scope: string) => void;
  refreshLive: (scope: string, signal?: AbortSignal) => Promise<void>;
  ensure: (scope: string, preview: boolean) => void;
  createChannel: (scope: string, name: string, description: string) => string | Promise<string>;
  send: (scope: string, conversationId: string, text: string, attachment?: ChatAttachment, actor?: string, scheduledFor?: string) => void | Promise<void>;
  markRead: (scope: string, conversationId: string, messageId: string) => Promise<void>;
  cancelScheduled: (scope: string, conversationId: string, messageId: string) => Promise<void>;
  setPin: (scope: string, conversationId: string, messageId: string, pinned: boolean) => void | Promise<void>;
  toggleReaction: (scope: string, conversationId: string, messageId: string, emoji: string, actor?: string) => void | Promise<void>;
  sync: () => void;
};
export const useTeamChatStore = create<ChatStore>((set, get) => {
  const endpoint = (scope: string) => `/v1/projects/${encodeURIComponent(scope.split(":")[1])}/team-chat`;
  const liveMutation = async (scope: string, suffix: string, body: unknown) => {
    await apiJson(endpoint(scope) + suffix, { method: "POST", body: JSON.stringify(body) });
    await get().refreshLive(scope).catch(() => set((state) => ({ errors: { ...state.errors, [scope]: "Message saved. Reconnecting to chat…" } })));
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
    errors: {},
    connectLive: (scope) => set((state) => ({ liveScopes: { ...state.liveScopes, [scope]: true } })),
    refreshLive: async (scope, signal) => {
      const sequence = (refreshSequence.get(scope) ?? 0) + 1; refreshSequence.set(scope, sequence);
      const workspace = await apiJson<WorkspaceChat>(endpoint(scope), { signal });
      if (!signal?.aborted && refreshSequence.get(scope) === sequence) set((state) => {
        // Preserve references so an unchanged poll does not rerender every chat consumer.
        const unchanged = JSON.stringify(state.workspaces[scope]) === JSON.stringify(workspace);
        if (unchanged && !state.errors[scope]) return state;
        return {
          workspaces: unchanged ? state.workspaces : { ...state.workspaces, [scope]: workspace },
          errors: { ...state.errors, [scope]: '' },
        };
      });
    },
    ensure: (scope, preview) => {
      const previous = get().workspaces[scope];
      const workspace = previous ?? initialWorkspace(preview);
      const pairs = FOUNDERS.flatMap((first, index) => FOUNDERS.slice(index + 1).map((second): TeamConversation => ({ id: `dm:${[first.id, second.id].sort().join(":")}`, name: `${first.name} & ${second.name}`, kind: "direct", description: "A direct conversation between teammates.", members: [first.id, second.id], messages: [] })));
      pairs.push({ id: 'group:founders', name: 'Both', kind: 'group', description: '', members: FOUNDERS.map((person) => person.id), messages: [] });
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
    send: (scope, id, text, attachment, actor = "you", scheduledFor) => {
      if (get().liveScopes[scope]) return liveMutation(scope, `/${encodeURIComponent(id)}/messages`, { text, attachment: attachment?.stickerId ? { stickerId: attachment.stickerId } : attachment?.id ? { id: attachment.id } : attachment, scheduledFor });
      if (scheduledFor) throw new Error('Scheduled messages require the shared workspace.');
      const trimmed = text.trim();
      if (!trimmed && !attachment) return;
      if (trimmed.length > 4000) throw new Error("Keep each message under 4,000 characters.");
      update(scope, id, (conversation) => {
        if (actor !== "you" && !conversation.members.includes(actor)) throw new Error("You are not a member of this conversation.");
        return { ...conversation, messages: [...conversation.messages, { id: crypto.randomUUID(), sender: actor, text: trimmed, createdAt: new Date().toISOString(), reactions: {}, pinned: false, ...(attachment ? { attachment } : {}) }] };
      });
    },
    markRead: async (scope, id, messageId) => {
      if (!get().liveScopes[scope]) return;
      await apiJson(endpoint(scope) + `/${encodeURIComponent(id)}/read`, { method: 'POST', body: JSON.stringify({ messageId }) });
      await get().refreshLive(scope);
    },
    cancelScheduled: async (scope, id, messageId) => { await liveMutation(scope, `/${encodeURIComponent(id)}/scheduled/${messageId}/cancel`, {}); },
    setPin: (scope, id, messageId, pinned) => {
      const applyPin = (conversation: TeamConversation, value: boolean): TeamConversation => ({
        ...conversation,
        messages: conversation.messages.map((message) => message.id === messageId ? { ...message, pinned: value } : message),
        olderPinnedMessages: value ? conversation.olderPinnedMessages : conversation.olderPinnedMessages?.filter((message) => message.id !== messageId),
      });
      if (!get().liveScopes[scope]) return update(scope, id, (conversation) => applyPin(conversation, pinned));
      return (async () => {
        const result = await apiJson<{ pinned?: boolean }>(`${endpoint(scope)}/${encodeURIComponent(id)}/messages/${messageId}/pin`, {
          method: "POST",
          body: JSON.stringify({ pinned }),
        });
        // Ignore polls started before the server confirmed this pin state.
        refreshSequence.set(scope, (refreshSequence.get(scope) ?? 0) + 1);
        set((state) => {
          const workspace = state.workspaces[scope];
          if (!workspace) return state;
          const conversations = workspace.conversations.map((conversation) => conversation.id === id ? applyPin(conversation, result.pinned ?? pinned) : conversation);
          return { workspaces: { ...state.workspaces, [scope]: { conversations } } };
        });
      })();
    },
    toggleReaction: (scope, id, messageId, emoji, actor = "you") => get().liveScopes[scope] ? liveMutation(scope, `/${encodeURIComponent(id)}/messages/${messageId}/reaction`, { emoji }) : update(scope, id, (conversation) => ({ ...conversation, messages: conversation.messages.map((message) => {
      if (message.id !== messageId) return message;
      const participants = message.reactions[emoji] ?? [];
      return { ...message, reactions: { ...message.reactions, [emoji]: participants.includes(actor) ? participants.filter((person) => person !== actor) : [...participants, actor] } };
    }) })),
    sync: () => set({ workspaces: readChats() }),
  };
});
const EMPTY_CONVERSATIONS: TeamConversation[] = [];
export function chatPersonName(id: string, displayName?: string) { return id === 'adhiraj' && (!displayName || displayName === 'Adhiraj') ? 'Adi' : displayName ?? FOUNDERS.find((person) => person.id === id)?.name ?? id; }
export function useTeamChat() {
  const { user, activeProject } = useAuth();
  const preview = canUseMockFallback();
  const scope = `${preview ? 'local' : user?.id ?? 'anonymous'}:${activeProject?.id ?? 'none'}`;
  const profiles = useLocalProfiles((state) => state.profiles);
  const memberKey = user?.founderId ?? user?.id ?? '';
  const saved = useTeamChatStore((state) => state.workspaces[scope]?.conversations ?? EMPTY_CONVERSATIONS);
  const people = useTeamChatStore((state) => state.workspaces[scope]?.people ?? (preview ? previewMentionPeople : noPeople));
  const mentions = useTeamChatStore((state) => state.workspaces[scope]?.mentions ?? noMentions);
  const error = useTeamChatStore((state) => state.errors[scope] ?? '');
  const conversations = useMemo(() => saved.filter((conversation) => conversation.kind === 'channel' || !conversation.members.includes('you') && conversation.members.includes(memberKey)).map((conversation) => {
    if (conversation.kind === 'channel') return { ...conversation, name: ({ general: 'Leads', product: 'Product', engineering: 'Events' } as Record<string,string>)[conversation.id] ?? conversation.name, members: conversation.members.filter((id) => id !== 'you') };
    if (conversation.kind === 'group') return { ...conversation, name: 'Both' };
    const other = conversation.members.find((id) => id !== memberKey) ?? '';
    const name = chatPersonName(other, profiles.find((profile) => profile.id === other)?.displayName ?? people.find((person) => person.key === other)?.name);
    return { ...conversation, name, description: '', members: [other, memberKey] };
  }).sort((a,b) => {
    const order = { direct: 0, group: 1, channel: 2 };
    if (order[a.kind] !== order[b.kind]) return order[a.kind] - order[b.kind];
    if (a.kind === 'direct') return FOUNDERS.findIndex((person) => person.id === a.members[0]) - FOUNDERS.findIndex((person) => person.id === b.members[0]);
    return 0;
  }), [saved, memberKey, profiles, people]);
  return { scope, conversations, preview, error, people, mentions, unreadCount: conversations.reduce((sum, conversation) => sum + (conversation.unreadCount ?? 0), 0) };
}

/** One polling owner for the entire application, including Overview and navigation. */
export function TeamChatSync() {
  const { pathname } = useLocation();
  const pollInterval = pathname.startsWith("/team-chat") ? 4000 : 30000;
  const { user, activeProject, status } = useAuth();
  const { scope, preview } = useTeamChat();
  useEffect(() => {
    const store = useTeamChatStore.getState();
    if (preview) { store.ensure(scope, true); return; }
    if (status !== 'authenticated' || !user?.id || !activeProject?.id) return;
    const abort = new AbortController(); store.connectLive(scope);
    let timer: ReturnType<typeof setTimeout> | undefined; let fetching = false; let failures = 0; let nextAttempt = 0;
    const refresh = async () => {
      if (fetching || abort.signal.aborted || !isWorkspaceMode() && !hasAccessToken()) return;
      clearTimeout(timer);
      if (Date.now() < nextAttempt) { timer = setTimeout(refresh, nextAttempt - Date.now()); return; }
      if (document.visibilityState !== 'visible' || !navigator.onLine) return;
      fetching = true;
      try { await store.refreshLive(scope, abort.signal); failures = 0; nextAttempt = 0; }
      catch (caught) {
        if (abort.signal.aborted) return;
        failures++;
        useTeamChatStore.setState((state) => ({ errors: { ...state.errors, [scope]: caught instanceof ApiError && caught.status === 429 ? 'Chat is reconnecting. Please wait a moment.' : caught instanceof Error ? caught.message : 'Chat connection unavailable.' } }));
        nextAttempt = Date.now() + (caught instanceof ApiError && caught.status === 429 ? Math.max(60000, caught.retryAfter * 1000) : Math.min(60000, 4000 * 2 ** Math.min(failures, 4)));
      } finally { fetching = false; if (!abort.signal.aborted && (isWorkspaceMode() || hasAccessToken())) timer = setTimeout(refresh, failures ? Math.max(4000, nextAttempt - Date.now()) : pollInterval); }
    };
    void refresh(); document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', refresh);
    return () => { abort.abort(); clearTimeout(timer); document.removeEventListener('visibilitychange', refresh); window.removeEventListener('online', refresh); };
  }, [scope, preview, status, user?.id, activeProject?.id, pollInterval]);
  useEffect(() => { const sync = (event: StorageEvent) => { if (preview && event.key === STORAGE_KEY) useTeamChatStore.getState().sync(); }; window.addEventListener('storage', sync); return () => window.removeEventListener('storage', sync); }, [preview]);
  return null;
}
