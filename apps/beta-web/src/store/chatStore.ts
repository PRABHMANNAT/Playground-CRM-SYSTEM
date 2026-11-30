import { create } from "zustand";

export type ArtifactType = "diagram" | "summary" | "api_map";
export type DiagramId = "auth-flow" | "system-arch";

export interface Artifact {
  id: string;
  type: ArtifactType;
  title: string;
  diagramId?: DiagramId;
  summaryContent?: { heading: string; body?: string; items?: string[] }[];
  apiContent?: string;
}

export interface Citation {
  label: string;
  excerpt: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  artifact?: Artifact;
  citations?: Citation[];
  actionIds?: string[];
  responseStatus?: string;
  limitations?: string[];
  openTargets?: Array<{ targetType: string; targetRef: Record<string, unknown> }>;
}

export interface Conversation {
  savedDraft?: string;
  draftRevision?: number;
  draftSavedAt?: string | null;
  id: string;
  title: string;
  preview: string;
  timestamp: string;
  messageCount: number;
  hasArtifacts: boolean;
  messages: Message[];
}

const API_MAP_CONTENT = `BloomFast API Surface
──────────────────────────────────────────────

AUTH
  POST  /v1/auth/login              ← magic-link request
  POST  /v1/auth/signup             ← new org registration
  GET   /v1/auth/me                 ← current user
  POST  /v1/auth/logout             ← invalidate tokens
  POST  /v1/auth/refresh            ← rotate access token

PROJECTS
  GET   /v1/projects                ← list workspaces
  POST  /v1/projects                ← create workspace
  GET   /v1/projects/:id            ← workspace detail

DOCUMENTS
  GET   /v1/projects/:id/documents                    ← list docs
  POST  /v1/projects/:id/documents/upload             ← upload
  GET   /v1/projects/:id/documents/:docId             ← detail

SOCRATES (AI)
  POST  /v1/projects/:id/socrates/beta/ask            ← query

CONNECTORS
  POST  /v1/projects/:id/connectors/slack/connect     ← OAuth start
  GET   /v1/projects/:id/connectors                   ← list`;

const SUMMARY_CONTENT: { heading: string; body?: string; items?: string[] }[] = [
  { heading: "Key Decisions", items: ["OAuth deferred to v2 — magic-link auth only for beta", "Stripe Connect confirmed as payment provider", "Pro subscription tier moved out of v1 scope", "Launch date revised from Jun 1 → Jun 15"] },
  { heading: "Code Activity", body: "47 commits across 3 active branches. Auth module merged to main (PR #47, 24 files). Connectors module renamed to integrations." },
  { heading: "Team Activity", items: ["devraj: auth module, rate limiting, seed data", "Maya Chen: design tokens, sprint velocity updated", "Priya S: hosting platform decision logged"] },
];

export const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: "c1",
    title: "API structure mapping",
    preview: "Here's the complete API surface for BloomFast…",
    timestamp: "Yesterday · 3:42 PM",
    messageCount: 4,
    hasArtifacts: true,
    messages: [
      { id: "c1m1", role: "user", content: "Map our API structure", timestamp: new Date(Date.now() - 86400000).toISOString() },
      { id: "c1m2", role: "assistant", content: "Here's the complete API surface for the BloomFast project, synthesised from PRD v2 and the architecture spec. 34 endpoints across 8 resource groups.", timestamp: new Date(Date.now() - 86400000 + 1200).toISOString(), artifact: { id: "a-c1", type: "api_map", title: "BloomFast API Surface", apiContent: API_MAP_CONTENT } },
    ],
  },
  {
    id: "c2",
    title: "Auth module ownership",
    preview: "The auth module is primarily owned by devraj…",
    timestamp: "2d ago · 10:18 AM",
    messageCount: 6,
    hasArtifacts: false,
    messages: [
      { id: "c2m1", role: "user", content: "Who owns the auth module?", timestamp: new Date(Date.now() - 172800000).toISOString() },
      { id: "c2m2", role: "assistant", content: "Based on commit history and Slack threads, the auth module is primarily owned by devraj. They've authored 18 of 23 commits to src/modules/auth/ over the past 3 weeks, with Sarah Chen reviewing all PRs.", timestamp: new Date(Date.now() - 172800000 + 1200).toISOString(), citations: [{ label: "PR #47 · main", excerpt: "Magic-link authentication with refresh token rotation." }, { label: "#engineering · Slack", excerpt: "devraj: merged the auth branch, deploying now 🚀" }] },
    ],
  },
  {
    id: "c3",
    title: "Week 3 activity digest",
    preview: "Here's a synthesis of this week's project activity…",
    timestamp: "3d ago · 9:05 AM",
    messageCount: 3,
    hasArtifacts: true,
    messages: [
      { id: "c3m1", role: "user", content: "Summarize this week's changes", timestamp: new Date(Date.now() - 259200000).toISOString() },
      { id: "c3m2", role: "assistant", content: "Here's a synthesis of this week's project activity across commits, decisions, and Slack threads.", timestamp: new Date(Date.now() - 259200000 + 1200).toISOString(), artifact: { id: "a-c3", type: "summary", title: "Week 3 Activity Digest", summaryContent: SUMMARY_CONTENT } },
    ],
  },
];

let conversationCounter = 0;
function makeConvId() {
  return `conv-${Date.now()}-${++conversationCounter}`;
}

interface ChatState {
  workspaceKey: string;
  resetWorkspace: (key: string, preview: boolean) => void;
  conversations: Conversation[];
  activeId: string | null;
  replaceConversations: (conversations: Conversation[]) => void;
  setActiveId: (id: string | null) => void;
  addConversation: (conv: Conversation) => void;
  updateConversation: (id: string, updater: (c: Conversation) => Conversation) => void;
  newChat: () => string;
}

export const useChatStore = create<ChatState>((set, get) => ({
  workspaceKey: "",
  resetWorkspace: (key, preview) => { if (get().workspaceKey !== key) set({ workspaceKey: key, conversations: preview ? INITIAL_CONVERSATIONS : [], activeId: null }); },
  conversations: [],
  activeId: null,
  replaceConversations: (conversations) => set({ conversations }),

  setActiveId: (id) => set({ activeId: id }),

  addConversation: (conv) =>
    set((s) => ({ conversations: [conv, ...s.conversations] })),

  updateConversation: (id, updater) =>
    set((s) => ({
      conversations: s.conversations.map((c) => (c.id === id ? updater(c) : c)),
    })),

  newChat: () => {
    const id = makeConvId();
    const conv: Conversation = {
      id,
      title: "New conversation",
      preview: "",
      timestamp: "just now",
      messageCount: 0,
      hasArtifacts: false,
      messages: [],
    };
    set((s) => ({ conversations: [conv, ...s.conversations], activeId: id }));
    return id;
  },
}));

let _msgCounter = 0;
export function makeMessageId() {
  _msgCounter += 1;
  return `msg-${_msgCounter}-${Date.now()}`;
}
