import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUp,
  Copy,
  Download,
  Maximize2,
  PanelRightOpen,
  PlusSquare,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SocratesLogo } from "../components/ui/SocratesLogo";

// ─── Types ────────────────────────────────────────────────────────────────────

type ArtifactType = "diagram" | "summary" | "api_map";
type DiagramId = "auth-flow" | "system-arch";

type Artifact = {
  id: string;
  type: ArtifactType;
  title: string;
  diagramId?: DiagramId;
  summaryContent?: { heading: string; body?: string; items?: string[] }[];
  apiContent?: string;
};

type Citation = { label: string; excerpt: string };

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  artifact?: Artifact;
  citations?: Citation[];
};

type Conversation = {
  id: string;
  title: string;
  preview: string;
  timestamp: string;
  messageCount: number;
  hasArtifacts: boolean;
  messages: Message[];
};

// ─── Mock Content (must be declared before MOCK_CONVERSATIONS) ───────────────

const API_MAP_CONTENT = `BloomFast API Surface
──────────────────────────────────────────────

AUTH
  POST  /v1/auth/login              ← magic-link request
  POST  /v1/auth/signup             ← new org registration
  GET   /v1/auth/me                 ← current user
  POST  /v1/auth/logout             ← invalidate tokens
  POST  /v1/auth/refresh            ← rotate access token
  POST  /v1/auth/join-workspace     ← join via invite code

PROJECTS
  GET   /v1/projects                ← list workspaces
  POST  /v1/projects                ← create workspace
  GET   /v1/projects/:id            ← workspace detail
  GET   /v1/projects/:id/join-codes ← list share codes
  POST  /v1/projects/:id/join-codes ← generate code
  POST  /v1/projects/:id/join-codes/:codeId/revoke

DOCUMENTS
  GET   /v1/projects/:id/documents                    ← list docs
  POST  /v1/projects/:id/documents/upload             ← upload
  GET   /v1/projects/:id/documents/:docId             ← detail
  GET   /v1/projects/:id/documents/:docId/view        ← parsed view
  GET   /v1/projects/:id/documents/:docId/file        ← download

SOCRATES (AI)
  POST  /v1/projects/:id/socrates/beta/ask            ← query

CONNECTORS
  POST  /v1/projects/:id/connectors/slack/connect     ← OAuth start
  GET   /v1/projects/:id/connectors                   ← list
  PATCH /v1/projects/:id/connectors/:cid              ← update config
  POST  /v1/projects/:id/connectors/:cid/sync         ← manual sync
  POST  /v1/projects/:id/connectors/:cid/revoke       ← disconnect
  GET   /v1/projects/:id/threads                      ← slack threads

EDITOR CONNECTOR
  POST  /v1/projects/:id/editor-connectors/vscode/pairings  ← pair
  GET   /v1/projects/:id/editor-connectors/vscode/status
  POST  /v1/projects/:id/editor-connectors/vscode/revoke`;

const SUMMARY_CONTENT: { heading: string; body?: string; items?: string[] }[] = [
  { heading: "Key Decisions", items: ["OAuth deferred to v2 — magic-link auth only for beta", "Stripe Connect confirmed as payment provider", "Pro subscription tier moved out of v1 scope", "Launch date revised from Jun 1 → Jun 15"] },
  { heading: "Code Activity", body: "47 commits across 3 active branches. Auth module merged to main (PR #47, 24 files). Connectors module renamed to integrations. Rate limiting added to all auth endpoints." },
  { heading: "Team Activity", items: ["devraj: auth module, rate limiting, seed data", "Maya Chen: design tokens, sprint velocity updated", "Priya S: hosting platform decision logged", "Sarah Chen: 4 decisions approved, PRD v2 uploaded"] },
  { heading: "Pending Review", items: ["Promo code system scope — awaiting estimate", "Client portal MVP spec — not started"] },
];

// ─── Mock Conversations (History) ────────────────────────────────────────────

const MOCK_CONVERSATIONS: Conversation[] = [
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
    preview: "The auth module is primarily owned by devraj based on commit history…",
    timestamp: "2d ago · 10:18 AM",
    messageCount: 6,
    hasArtifacts: false,
    messages: [
      { id: "c2m1", role: "user", content: "Who owns the auth module?", timestamp: new Date(Date.now() - 172800000).toISOString() },
      { id: "c2m2", role: "assistant", content: "Based on commit history and Slack threads, the auth module is primarily owned by devraj. They've authored 18 of 23 commits to src/modules/auth/ over the past 3 weeks, with Sarah Chen reviewing all PRs. The rate-limiting layer was a joint effort between devraj and Maya.", timestamp: new Date(Date.now() - 172800000 + 1200).toISOString(), citations: [{ label: "PR #47 · main", excerpt: "Magic-link authentication with refresh token rotation." }, { label: "#engineering · Slack", excerpt: "devraj: merged the auth branch, deploying now 🚀" }] },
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
  {
    id: "c4",
    title: "System architecture overview",
    preview: "Based on the uploaded architecture spec, here's the current topology…",
    timestamp: "5d ago · 2:30 PM",
    messageCount: 5,
    hasArtifacts: true,
    messages: [
      { id: "c4m1", role: "user", content: "Generate a system diagram", timestamp: new Date(Date.now() - 432000000).toISOString() },
      { id: "c4m2", role: "assistant", content: "Based on the uploaded architecture spec, here's the current system topology for BloomFast.", timestamp: new Date(Date.now() - 432000000 + 1200).toISOString(), artifact: { id: "a-c4", type: "diagram", title: "System Architecture", diagramId: "system-arch" } },
    ],
  },
  {
    id: "c5",
    title: "Database schema review",
    preview: "The schema has 18 models, all with UUID primary keys and audit timestamps…",
    timestamp: "1w ago · 11:00 AM",
    messageCount: 8,
    hasArtifacts: false,
    messages: [
      { id: "c5m1", role: "user", content: "Review the database schema", timestamp: new Date(Date.now() - 604800000).toISOString() },
      { id: "c5m2", role: "assistant", content: "The Prisma schema has 18 models, all with UUID primary keys, soft-delete patterns, and audit timestamps. Key tables: User, Organization, Project, Document, DocumentSection, CommunicationConnector, SocratesSession. The schema was finalized on May 20 by devraj.", timestamp: new Date(Date.now() - 604800000 + 1200).toISOString() },
    ],
  },
];

// ─── Mock Response Generator ──────────────────────────────────────────────────

function makeId() {
  return `msg-${Date.now()}-${Math.floor(Math.random() * 9999)}`;
}

function generateResponse(input: string): Message {
  const lower = input.toLowerCase();
  const timestamp = new Date().toISOString();

  if (lower.includes("api") || lower.includes("endpoint") || lower.includes("map our")) {
    return { id: makeId(), role: "assistant", timestamp, content: "Here's the complete API surface for the BloomFast project, synthesised from PRD v2 and the architecture spec. 34 endpoints across 8 resource groups.", artifact: { id: makeId(), type: "api_map", title: "BloomFast API Surface", apiContent: API_MAP_CONTENT } };
  }
  if (lower.includes("system") || lower.includes("architect") || lower.includes("generate a")) {
    return { id: makeId(), role: "assistant", timestamp, content: "Based on the uploaded architecture spec, here's the current system topology for BloomFast. The API layer (Fastify) sits at the centre, connecting the browser client, background workers, and the three persistence layers.", artifact: { id: makeId(), type: "diagram", title: "System Architecture", diagramId: "system-arch" } };
  }
  if (lower.includes("auth") || lower.includes("login") || lower.includes("who owns")) {
    return { id: makeId(), role: "assistant", timestamp, content: "Based on commit history across the past 3 weeks, the auth module is primarily owned by devraj (18 of 23 commits to src/modules/auth/). Sarah Chen reviews all auth PRs. The magic-link flow uses PKCE and stores refresh tokens in httpOnly cookies — this was finalized in the May 28 merge.", artifact: { id: makeId(), type: "diagram", title: "Auth Flow", diagramId: "auth-flow" }, citations: [{ label: "PR #47 · main", excerpt: "Magic-link authentication with refresh token rotation. 24 files changed." }, { label: "#engineering · Slack", excerpt: "merged the auth branch, deploying now 🚀" }] };
  }
  if (lower.includes("summar") || lower.includes("week") || lower.includes("digest") || lower.includes("change")) {
    return { id: makeId(), role: "assistant", timestamp, content: "Here's a synthesis of this week's project activity, drawn from 47 commits, 12 Slack threads, and 4 manual decisions logged in the timeline.", artifact: { id: makeId(), type: "summary", title: "Week 3 Activity Digest", summaryContent: SUMMARY_CONTENT } };
  }
  return { id: makeId(), role: "assistant", timestamp, content: "Based on the uploaded project memory — BloomFast PRD v2, the architecture spec, and recent Slack activity — I can see this relates to the current development phase. The team is in the final sprint before the June 15 launch, with auth and integrations merged to main. What specific aspect would you like me to dig into?", citations: [{ label: "PRD v2 · Section 1", excerpt: "BloomFast is an on-demand flower delivery marketplace." }, { label: "#product · Slack", excerpt: "Pro tier deferred to v2. Focus on core buyer/florist flow." }] };
}

// ─── SVG Diagrams ─────────────────────────────────────────────────────────────

function SystemArchDiagram() {
  return (
    <svg viewBox="0 0 640 220" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
      <defs>
        <marker id="ah" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L0,7 L7,3.5 z" fill="#C8C0B8" />
        </marker>
      </defs>
      {/* Browser */}
      <rect x="16" y="80" width="118" height="60" rx="8" fill="#FAF7F1" stroke="#E8E0D3" strokeWidth="1.5" />
      <text x="75" y="106" textAnchor="middle" fill="#8A8378" fontFamily="monospace" fontSize="9" letterSpacing="1">CLIENT</text>
      <text x="75" y="124" textAnchor="middle" fill="#1A1714" fontFamily="monospace" fontSize="11">Browser</text>
      {/* → API */}
      <path d="M134 110 L188 100" stroke="#C8C0B8" strokeWidth="1.5" markerEnd="url(#ah)" />
      <text x="160" y="100" textAnchor="middle" fill="#C8C0B8" fontFamily="monospace" fontSize="9">HTTP</text>
      {/* API Server */}
      <rect x="192" y="60" width="148" height="80" rx="8" fill="#FBEEE8" stroke="#C84A1F" strokeWidth="1.5" />
      <text x="266" y="97" textAnchor="middle" fill="#8A8378" fontFamily="monospace" fontSize="9" letterSpacing="1">API SERVER</text>
      <text x="266" y="117" textAnchor="middle" fill="#C84A1F" fontFamily="monospace" fontSize="11">Fastify · Node</text>
      {/* API → services */}
      <path d="M340 80 L418 44" stroke="#C8C0B8" strokeWidth="1.5" markerEnd="url(#ah)" />
      <path d="M340 100 L418 108" stroke="#C8C0B8" strokeWidth="1.5" markerEnd="url(#ah)" />
      <path d="M340 120 L418 172" stroke="#C8C0B8" strokeWidth="1.5" markerEnd="url(#ah)" />
      {/* BullMQ */}
      <rect x="422" y="16" width="120" height="56" rx="8" fill="#EEF7F5" stroke="#2A9D8F" strokeWidth="1.5" />
      <text x="482" y="42" textAnchor="middle" fill="#8A8378" fontFamily="monospace" fontSize="9" letterSpacing="1">WORKERS</text>
      <text x="482" y="60" textAnchor="middle" fill="#2A9D8F" fontFamily="monospace" fontSize="11">BullMQ + Redis</text>
      {/* Supabase */}
      <rect x="422" y="82" width="120" height="56" rx="8" fill="#FAF7F1" stroke="#E8E0D3" strokeWidth="1.5" />
      <text x="482" y="108" textAnchor="middle" fill="#8A8378" fontFamily="monospace" fontSize="9" letterSpacing="1">DATABASE</text>
      <text x="482" y="126" textAnchor="middle" fill="#1A1714" fontFamily="monospace" fontSize="11">Supabase · PG</text>
      {/* S3 */}
      <rect x="422" y="148" width="120" height="56" rx="8" fill="#EEEAFC" stroke="#7C6FD9" strokeWidth="1.5" />
      <text x="482" y="174" textAnchor="middle" fill="#8A8378" fontFamily="monospace" fontSize="9" letterSpacing="1">STORAGE</text>
      <text x="482" y="192" textAnchor="middle" fill="#7C6FD9" fontFamily="monospace" fontSize="11">AWS S3</text>
    </svg>
  );
}

function AuthFlowDiagram() {
  return (
    <svg viewBox="0 0 640 130" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
      <defs>
        <marker id="ah2" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L0,7 L7,3.5 z" fill="#C8C0B8" />
        </marker>
      </defs>
      {/* User */}
      <rect x="8" y="40" width="82" height="50" rx="8" fill="#FAF7F1" stroke="#E8E0D3" strokeWidth="1.5" />
      <text x="49" y="62" textAnchor="middle" fill="#8A8378" fontFamily="monospace" fontSize="9">USER</text>
      <text x="49" y="78" textAnchor="middle" fill="#1A1714" fontFamily="monospace" fontSize="10">Client</text>
      <path d="M90 65 L122 65" stroke="#C8C0B8" strokeWidth="1.5" markerEnd="url(#ah2)" />
      {/* Login request */}
      <rect x="126" y="36" width="108" height="58" rx="8" fill="#FBEEE8" stroke="#C84A1F" strokeWidth="1.5" />
      <text x="180" y="59" textAnchor="middle" fill="#8A8378" fontFamily="monospace" fontSize="9">REQUEST</text>
      <text x="180" y="75" textAnchor="middle" fill="#C84A1F" fontFamily="monospace" fontSize="10">/auth/login</text>
      <path d="M234 65 L262 65" stroke="#C8C0B8" strokeWidth="1.5" markerEnd="url(#ah2)" />
      {/* Magic link email */}
      <rect x="266" y="36" width="108" height="58" rx="8" fill="#EEF7F5" stroke="#2A9D8F" strokeWidth="1.5" />
      <text x="320" y="59" textAnchor="middle" fill="#8A8378" fontFamily="monospace" fontSize="9">EMAIL</text>
      <text x="320" y="75" textAnchor="middle" fill="#2A9D8F" fontFamily="monospace" fontSize="10">Magic Link</text>
      <path d="M374 65 L402 65" stroke="#C8C0B8" strokeWidth="1.5" markerEnd="url(#ah2)" />
      {/* Verify */}
      <rect x="406" y="36" width="108" height="58" rx="8" fill="#EEF7F5" stroke="#2A9D8F" strokeWidth="1.5" />
      <text x="460" y="59" textAnchor="middle" fill="#8A8378" fontFamily="monospace" fontSize="9">VERIFY</text>
      <text x="460" y="75" textAnchor="middle" fill="#2A9D8F" fontFamily="monospace" fontSize="10">Token check</text>
      <path d="M514 65 L542 65" stroke="#C8C0B8" strokeWidth="1.5" markerEnd="url(#ah2)" />
      {/* JWT */}
      <rect x="546" y="36" width="86" height="58" rx="8" fill="#FBEEE8" stroke="#C84A1F" strokeWidth="1.5" />
      <text x="589" y="59" textAnchor="middle" fill="#8A8378" fontFamily="monospace" fontSize="9">ISSUED</text>
      <text x="589" y="75" textAnchor="middle" fill="#C84A1F" fontFamily="monospace" fontSize="10">JWT + RT</text>
    </svg>
  );
}

// ─── Artifact Block ───────────────────────────────────────────────────────────

const ARTIFACT_COLORS: Record<ArtifactType, { bg: string; text: string; border: string }> = {
  diagram: { bg: "rgba(42,157,143,0.08)", text: "#2A9D8F", border: "#2A9D8F" },
  summary: { bg: "rgba(124,111,217,0.08)", text: "#7C6FD9", border: "#7C6FD9" },
  api_map: { bg: "rgba(200,74,31,0.08)", text: "#C84A1F", border: "#C84A1F" },
};

function ArtifactBlock({ artifact }: { artifact: Artifact }) {
  const [expanded, setExpanded] = useState(false);
  const colors = ARTIFACT_COLORS[artifact.type];

  const typeLabel = artifact.type === "api_map" ? "API MAP" : artifact.type.toUpperCase();

  const body = (
    <div className="p-5">
      {artifact.type === "diagram" && artifact.diagramId === "system-arch" && <SystemArchDiagram />}
      {artifact.type === "diagram" && artifact.diagramId === "auth-flow" && <AuthFlowDiagram />}
      {artifact.type === "api_map" && (
        <pre className="overflow-x-auto rounded-md p-4 font-mono text-[12px] leading-[1.8]" style={{ background: "var(--bg-inset)", color: "var(--text-default)" }}>
          {artifact.apiContent}
        </pre>
      )}
      {artifact.type === "summary" && artifact.summaryContent && (
        <div className="flex flex-col gap-5">
          {artifact.summaryContent.map((section, i) => (
            <div key={i}>
              {i > 0 && <div className="mb-4 h-px bg-[#F2EDE6]" />}
              <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#8A8378]">{section.heading}</p>
              {section.body && <p className="font-sans text-[14px] leading-relaxed text-[#1A1714]">{section.body}</p>}
              {section.items && (
                <ul className="flex flex-col gap-1.5">
                  {section.items.map((item, j) => (
                    <li key={j} className="flex items-start gap-2 font-sans text-[14px] text-[#1A1714]">
                      <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full" style={{ background: colors.text }} />
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <>
      <div className="my-4 overflow-hidden rounded-xl border" style={{ borderColor: "var(--border-soft)", background: "var(--bg-card)", borderTop: `2px solid ${colors.border}` }}>
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E8E0D3] px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="rounded-full px-2.5 py-[3px] font-mono text-[10px] uppercase tracking-[0.14em]" style={{ background: colors.bg, color: colors.text }}>
              {typeLabel}
            </span>
            <span className="font-sans text-[14px] font-medium text-[#1A1714]">{artifact.title}</span>
          </div>
          <div className="flex items-center gap-0.5">
            {[
              { Icon: Download, label: "Download", action: () => {} },
              { Icon: Copy, label: "Copy", action: () => navigator.clipboard?.writeText(artifact.apiContent ?? artifact.title) },
              { Icon: Maximize2, label: "Expand", action: () => setExpanded(true) },
            ].map(({ Icon, label, action }) => (
              <button key={label} type="button" title={label} onClick={action} className="flex h-7 w-7 items-center justify-center rounded-md text-[#8A8378] transition-colors hover:bg-[#F0E9DC] hover:text-[#1A1714]">
                <Icon size={13} strokeWidth={1.7} />
              </button>
            ))}
          </div>
        </div>
        {body}
      </div>

      {/* Expand modal */}
      <AnimatePresence>
        {expanded && (
          <div className="fixed inset-0 z-[400] flex items-center justify-center">
            <div className="absolute inset-0 bg-[#1A1714]/40" onClick={() => setExpanded(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className="relative z-10 mx-4 w-full max-w-[900px] overflow-hidden rounded-2xl bg-white shadow-[0_24px_64px_rgba(0,0,0,0.14)]"
              style={{ maxHeight: "88vh" }}
            >
              <div className="flex items-center justify-between border-b border-[#E8E0D3] px-6 py-4">
                <div className="flex items-center gap-3">
                  <span className="rounded-full px-2.5 py-[3px] font-mono text-[10px] uppercase tracking-[0.14em]" style={{ background: colors.bg, color: colors.text }}>{typeLabel}</span>
                  <span className="font-sans text-[15px] font-medium text-[#1A1714]">{artifact.title}</span>
                </div>
                <button type="button" onClick={() => setExpanded(false)} className="text-[#8A8378] hover:text-[#1A1714]"><X size={16} /></button>
              </div>
              <div className="overflow-y-auto" style={{ maxHeight: "calc(88vh - 60px)" }}>{body}</div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

// ─── Typing Indicator ─────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1.5 py-1">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-2 w-2 rounded-full bg-[#C84A1F]"
          animate={{ scale: [0.5, 1, 0.5], opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.3, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}

// ─── Message Components ───────────────────────────────────────────────────────

function formatTime(iso: string) {
  const d = new Date(iso);
  const h = d.getHours() % 12 || 12;
  const m = d.getMinutes().toString().padStart(2, "0");
  return `${h}:${m} ${d.getHours() >= 12 ? "PM" : "AM"}`;
}

function UserMessage({ msg }: { msg: Message }) {
  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex justify-end">
      <div className="max-w-[80%]">
        <div className="rounded-2xl rounded-br-md px-4 py-3" style={{ background: "var(--bg-hover)", border: "1px solid var(--border-soft)" }}>
          <p className="font-sans text-[15px] leading-relaxed" style={{ color: "var(--text-default)" }}>{msg.content}</p>
        </div>
        <p className="mt-1 text-right font-mono text-[11px] text-[#8A8378]">{formatTime(msg.timestamp)}</p>
      </div>
    </motion.div>
  );
}

function AssistantMessage({ msg, isTyping }: { msg: Message; isTyping?: boolean }) {
  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <SocratesLogo size={9} className="text-[#1A1714]" />
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A8378]">Socrates</span>
        <span className="text-[#C8C0B8]">·</span>
        <span className="font-mono text-[11px] text-[#8A8378]">{formatTime(msg.timestamp)}</span>
      </div>
      <div className="pl-0">
        {isTyping ? (
          <TypingIndicator />
        ) : (
          <>
            <p className="font-sans text-[15px] leading-relaxed" style={{ color: "var(--text-default)" }}>{msg.content}</p>
            {msg.artifact && <ArtifactBlock artifact={msg.artifact} />}
            {msg.citations && msg.citations.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {msg.citations.map((c, i) => (
                  <div key={i} className="rounded-lg border border-[#E8E0D3] bg-[#FAF7F1] px-3 py-2 text-left">
                    <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#8A8378]">{c.label}</p>
                    <p className="mt-0.5 font-sans text-[12px] italic text-[#5A5450]">"{c.excerpt}"</p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </motion.div>
  );
}

// ─── History Drawer ───────────────────────────────────────────────────────────

function HistoryDrawer({
  open,
  onClose,
  onLoad,
}: {
  open: boolean;
  onClose: () => void;
  onLoad: (conv: Conversation) => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <div className="fixed inset-0 z-[200]" onClick={onClose} />
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 340, damping: 34 }}
            className="fixed right-0 top-0 z-[201] flex h-full w-80 flex-col shadow-[-4px_0_24px_rgba(0,0,0,0.12)]" style={{ background: "var(--bg-card)" }}
          >
            <div className="flex items-center justify-between border-b border-[#E8E0D3] px-5 py-4">
              <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-[#C84A1F]">History</p>
              <button type="button" onClick={onClose} className="text-[#8A8378] hover:text-[#1A1714]"><X size={15} /></button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {MOCK_CONVERSATIONS.map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => { onLoad(conv); onClose(); }}
                  className="flex w-full flex-col gap-1 border-b border-[#F2EDE6] px-5 py-4 text-left transition-colors hover:bg-[#FAF7F1]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-sans text-[14px] font-medium text-[#1A1714]">{conv.title}</p>
                    {conv.hasArtifacts && (
                      <span className="flex-shrink-0 rounded-full bg-[rgba(42,157,143,0.08)] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-[#2A9D8F]">artifact</span>
                    )}
                  </div>
                  <p className="line-clamp-1 font-sans text-[13px] text-[#8A8378]">{conv.preview}</p>
                  <div className="flex items-center gap-2 pt-0.5">
                    <p className="font-mono text-[11px] text-[#C8C0B8]">{conv.timestamp}</p>
                    <span className="text-[#E8E0D3]">·</span>
                    <p className="font-mono text-[11px] text-[#C8C0B8]">{conv.messageCount} msgs</p>
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Suggestion Cards ─────────────────────────────────────────────────────────

const SUGGESTION_POOL = [
  { display: "MAP OUR API STRUCTURE", prompt: "Map our API structure" },
  { display: "SUMMARIZE THIS WEEK'S CHANGES", prompt: "Summarize this week's changes" },
  { display: "GENERATE A SYSTEM DIAGRAM", prompt: "Generate a system diagram" },
  { display: "WHO OWNS THE AUTH MODULE?", prompt: "Who owns the auth module?" },
  { display: "WHAT DECISIONS ARE PENDING?", prompt: "What decisions are pending?" },
  { display: "SHOW ME THE ONBOARDING FLOW", prompt: "Show me the onboarding flow" },
  { display: "DIAGRAM THE DATA MODEL", prompt: "Diagram the data model" },
  { display: "WHAT CHANGED IN V1 SCOPE?", prompt: "What changed in v1 scope?" },
];

// ─── Artifacts Hero ───────────────────────────────────────────────────────────

const HERO_WORD = "Artifacts";

function ArtifactsHero() {
  const prefersReducedMotion = useReducedMotion();
  const [visibleCount, setVisibleCount] = useState(prefersReducedMotion ? HERO_WORD.length : 0);
  const [underlineWidth, setUnderlineWidth] = useState(prefersReducedMotion ? "220px" : "0px");
  const [eyebrowPulse, setEyebrowPulse] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    if (prefersReducedMotion) return;
    mountedRef.current = true;
    const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

    const run = async () => {
      while (mountedRef.current) {
        // Phase 1 — type in
        for (let i = 1; i <= HERO_WORD.length; i++) {
          if (!mountedRef.current) return;
          setVisibleCount(i);
          await sleep(80);
        }
        await sleep(100);
        if (!mountedRef.current) return;
        setUnderlineWidth("220px");
        await sleep(450);

        // Phase 2 — hold
        if (!mountedRef.current) return;
        setEyebrowPulse(true);
        await sleep(2000);

        // Phase 3 — type out (right-to-left)
        setEyebrowPulse(false);
        setUnderlineWidth("0px");
        for (let i = HERO_WORD.length - 1; i >= 0; i--) {
          if (!mountedRef.current) return;
          setVisibleCount(i);
          await sleep(50);
        }

        // Phase 4 — rest
        await sleep(400);
      }
    };

    void run();
    return () => { mountedRef.current = false; };
  }, []); // eslint-disable-line

  return (
    <div className="flex select-none flex-col items-center">
      <motion.p
        animate={eyebrowPulse ? { opacity: [0.6, 1, 0.6] } : { opacity: 0.6 }}
        transition={eyebrowPulse ? { duration: 1.4, repeat: Infinity } : {}}
        className="mb-5 font-mono text-[12px] uppercase tracking-[0.4em] text-[#8A8378]"
      >
        LOADING
      </motion.p>
      <div className="flex items-baseline">
        {HERO_WORD.split("").map((letter, i) => (
          <motion.span
            key={i}
            animate={{ opacity: i < visibleCount ? 1 : 0, y: i < visibleCount ? 0 : 6 }}
            transition={{ duration: 0.07, ease: "easeOut" }}
            className="font-mono text-[98px] font-medium leading-none tracking-wide text-[#1A1714]"
          >
            {letter}
          </motion.span>
        ))}
      </div>
      <motion.div
        animate={{ width: underlineWidth }}
        transition={{ duration: underlineWidth === "0px" ? 0.22 : 0.35, ease: underlineWidth === "0px" ? "easeIn" : "easeOut" }}
        className="mt-5 h-0.5 rounded-full bg-[#C84A1F]"
      />
    </div>
  );
}

// ─── Rotating Suggestion ──────────────────────────────────────────────────────

function RotatingSuggestion({ paused, onSelect }: { paused: boolean; onSelect: (prompt: string) => void }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % SUGGESTION_POOL.length), 3500);
    return () => clearInterval(t);
  }, [paused]);

  const current = SUGGESTION_POOL[index];

  return (
    <div className="mb-3 flex justify-center">
      <AnimatePresence mode="popLayout">
        <motion.button
          key={index}
          type="button"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.25 }}
          onClick={() => onSelect(current.prompt)}
          className="flex cursor-pointer items-center gap-2 rounded-full border border-[#E8E0D3] bg-white px-4 py-2 transition-all duration-150 hover:-translate-y-px hover:bg-[#F0E9DC]"
        >
          <Sparkles size={13} strokeWidth={1.8} className="text-[#C84A1F]" />
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#1A1714]">{current.display}</span>
        </motion.button>
      </AnimatePresence>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function SocratesPage() {
  const [searchParams] = useSearchParams();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [input, setInput] = useState("");
  const [inputFocused, setInputFocused] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const prefill = searchParams.get("prefill");
    if (prefill) {
      setInput(decodeURIComponent(prefill));
      setTimeout(() => textareaRef.current?.focus(), 100);
    }
  }, []); // eslint-disable-line

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;
    setInput("");

    const userMsg: Message = { id: makeId(), role: "user", content: trimmed, timestamp: new Date().toISOString() };
    const typingPlaceholder: Message = { id: "typing", role: "assistant", content: "", timestamp: new Date().toISOString() };

    setMessages((prev) => [...prev, userMsg, typingPlaceholder]);
    setIsTyping(true);

    await new Promise((r) => setTimeout(r, 1100 + Math.random() * 400));

    const response = generateResponse(trimmed);
    setMessages((prev) => [...prev.slice(0, -1), response]);
    setIsTyping(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const stopGeneration = () => {
    setIsTyping(false);
    setMessages((prev) => prev[prev.length - 1]?.id === "typing" ? prev.slice(0, -1) : prev);
  };

  const loadConversation = (conv: Conversation) => {
    setMessages(conv.messages);
  };

  const newChat = () => {
    setMessages([]);
    setInput("");
    textareaRef.current?.focus();
  };

  const isEmpty = messages.length === 0;

  return (
    <div className="flex h-full flex-col" style={{ background: "var(--bg-page)" }}>
      {/* Compact header bar */}
      <header className="flex flex-shrink-0 items-center justify-between border-b px-6 py-3" style={{ borderColor: "var(--border-soft)", background: "var(--bg-page)" }}>
        <div className="flex items-center gap-2">
          <SocratesLogo size={10} className="text-[#1A1714]" />
          <span className="font-mono text-[12px] uppercase tracking-[0.18em] text-[#8A8378]">Socrates</span>
          <span className="text-[#C8C0B8]">·</span>
          <span className="h-1.5 w-1.5 rounded-full bg-[#C84A1F]" />
          <span className="font-mono text-[12px] text-[#C84A1F]">online</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={newChat}
            className="flex items-center gap-1.5 rounded-full border border-[#E8E0D3] bg-transparent px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#5A5450] transition-colors hover:bg-[#F0E9DC] hover:text-[#1A1714]"
          >
            <PlusSquare size={12} strokeWidth={1.8} />
            New Chat
          </button>
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="flex h-7 w-7 items-center justify-center rounded-md text-[#8A8378] transition-colors hover:bg-[#F0E9DC] hover:text-[#1A1714]"
          >
            <PanelRightOpen size={14} strokeWidth={1.7} />
          </button>
        </div>
      </header>

      {/* Scrollable chat area */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {isEmpty ? (
            /* ── Cinematic empty state ── */
            <motion.div
              key="hero"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              className="flex h-full min-h-[300px] items-center justify-center"
            >
              <ArtifactsHero />
            </motion.div>
          ) : (
            /* ── Message list ── */
            <motion.div
              key="messages"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mx-auto max-w-[760px] px-6 py-8"
            >
              <div className="flex flex-col gap-6">
                <AnimatePresence mode="popLayout">
                  {messages.map((msg) =>
                    msg.id === "typing" ? (
                      <AssistantMessage key="typing" msg={msg} isTyping={isTyping} />
                    ) : msg.role === "user" ? (
                      <UserMessage key={msg.id} msg={msg} />
                    ) : (
                      <AssistantMessage key={msg.id} msg={msg} />
                    )
                  )}
                </AnimatePresence>
                <div ref={bottomRef} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Sticky input footer — always rendered */}
      <div className="flex-shrink-0 pb-6 pt-3" style={{ background: "linear-gradient(to top, var(--bg-page) 60%, transparent)" }}>
        <div className="mx-auto max-w-[720px] px-6">
          {/* Rotating suggestion chip */}
          <RotatingSuggestion
            paused={inputFocused || input.length > 0}
            onSelect={(prompt) => {
              setInput(prompt);
              setTimeout(() => textareaRef.current?.focus(), 50);
            }}
          />

          {/* Input */}
          <div
            className="flex items-end gap-3 rounded-3xl border px-5 py-3.5 transition-all duration-150"
            style={{
              background: "var(--bg-card)",
              borderColor: inputFocused ? "#C84A1F" : "var(--border-soft)",
              boxShadow: inputFocused ? "0 2px 12px rgba(0,0,0,0.06)" : "0 2px 8px rgba(0,0,0,0.04)",
            }}
          >
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => setInputFocused(true)}
              onBlur={() => setInputFocused(false)}
              placeholder="Ask about uploaded project docs, or generate a diagram…"
              rows={1}
              className="flex-1 resize-none bg-transparent font-sans text-[15px] text-[#1A1714] outline-none placeholder:text-[#C8C0B8]"
              style={{ maxHeight: "160px", overflowY: "auto" }}
              onInput={(e) => {
                const el = e.currentTarget;
                el.style.height = "auto";
                el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
              }}
            />
            <motion.button
              type="button"
              whileHover={{ scale: input.trim() || isTyping ? 1.06 : 1 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => isTyping ? stopGeneration() : void sendMessage(input)}
              disabled={!input.trim() && !isTyping}
              className="mb-[1px] flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-white"
              style={{
                background: (input.trim() || isTyping) ? "#C84A1F" : "#1A1714",
                opacity: (!input.trim() && !isTyping) ? 0.25 : 1,
                cursor: (!input.trim() && !isTyping) ? "not-allowed" : "pointer",
              }}
            >
              {isTyping ? (
                <Square size={11} strokeWidth={0} className="fill-white" />
              ) : (
                <ArrowUp size={18} strokeWidth={2.5} />
              )}
            </motion.button>
          </div>

          {/* Helper text — focus only */}
          <p
            className="mt-1.5 text-center font-mono text-[10px] uppercase tracking-[0.12em] text-[#C8C0B8] transition-opacity duration-150"
            style={{ opacity: inputFocused ? 1 : 0, pointerEvents: "none" }}
          >
            Enter to send · Shift+Enter for new line
          </p>
        </div>
      </div>

      {/* History drawer */}
      <HistoryDrawer open={historyOpen} onClose={() => setHistoryOpen(false)} onLoad={loadConversation} />
    </div>
  );
}
