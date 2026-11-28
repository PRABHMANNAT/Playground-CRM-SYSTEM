import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUp,
  Copy,
  Download,
  Maximize2,
  Paperclip,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useCompany } from "../features/company/CompanyContext";
import { askSocrates } from "../lib/api";
import { SocratesLogo } from "../components/ui/SocratesLogo";


import { DeepResearchButton, DeepResearchMinimizedPill, DeepResearchModal } from "../components/socrates/DeepResearch";
import {
  useChatStore,
  makeMessageId,
  type Artifact,
  type ArtifactType,
  type Citation,
  type Conversation,
  type Message,
} from "../store/chatStore";

// ─── Types ────────────────────────────────────────────────────────────────────

type SourceScope = "All" | "Slack" | "GitHub" | "Docs";

// ─── Mock response generator ──────────────────────────────────────────────────

const API_MAP_CONTENT = `BloomFast API Surface
──────────────────────────────────────────────

AUTH
  POST  /v1/auth/login              ← magic-link request
  POST  /v1/auth/signup             ← new org registration
  GET   /v1/auth/me                 ← current user
  POST  /v1/auth/logout             ← invalidate tokens

PROJECTS
  GET   /v1/projects                ← list workspaces
  POST  /v1/projects                ← create workspace
  GET   /v1/projects/:id            ← workspace detail

DOCUMENTS
  GET   /v1/projects/:id/documents  ← list docs
  POST  /v1/projects/:id/documents/upload ← upload

SOCRATES (AI)
  POST  /v1/projects/:id/socrates/beta/ask ← query`;

const SUMMARY_CONTENT: { heading: string; body?: string; items?: string[] }[] = [
  { heading: "Key Decisions", items: ["OAuth deferred to v2 — magic-link auth only for beta", "Stripe Connect confirmed as payment provider", "Pro subscription tier moved out of v1 scope"] },
  { heading: "Code Activity", body: "47 commits across 3 active branches. Auth module merged to main (PR #47, 24 files). Connectors module renamed to integrations." },
  { heading: "Pending Review", items: ["Promo code system scope — awaiting estimate", "Client portal MVP spec — not started"] },
];

function generateResponse(input: string): Message {
  const lower = input.toLowerCase();
  const timestamp = new Date().toISOString();
  const id = makeMessageId();

  if (lower.includes("oauth") || lower.includes("auth") || lower.includes("decide")) {
    return {
      id, role: "assistant", timestamp,
      content: "OAuth was deferred from v1 scope in the April 22 RFC. Magic-link is the sole auth mechanism for beta. The decision is logged in the Timeline and referenced in PRD v2, Section 3.",
      citations: [{ label: "OAuth Removal RFC · Apr 22", excerpt: "Magic-link as the sole auth mechanism for beta launch, deferring OAuth to v2." }, { label: "#engineering · Slack", excerpt: "devraj: oauth removal approved by Sarah, merging the RFC" }],
    };
  }
  if (lower.includes("api") || lower.includes("endpoint") || lower.includes("map")) {
    return {
      id, role: "assistant", timestamp,
      content: "Here's the complete API surface for BloomFast, synthesised from PRD v2 and the architecture spec. 34 endpoints across 8 resource groups.",
      artifact: { id: makeMessageId(), type: "api_map", title: "BloomFast API Surface", apiContent: API_MAP_CONTENT },
    };
  }
  if (lower.includes("pr") || lower.includes("week") || lower.includes("summar") || lower.includes("change")) {
    return {
      id, role: "assistant", timestamp,
      content: "Here's a synthesis of this week's project activity, drawn from 47 commits, 12 Slack threads, and 4 manual decisions logged in the timeline.",
      artifact: { id: makeMessageId(), type: "summary", title: "Week 3 Activity Digest", summaryContent: SUMMARY_CONTENT },
    };
  }
  if (lower.includes("block") || lower.includes("v2") || lower.includes("launch")) {
    return {
      id, role: "assistant", timestamp,
      content: "Based on the Timeline and open PRs, the main blockers for v2 launch are: (1) OAuth scope implementation — RFC approved, not started; (2) Pro tier billing integration — Stripe Connect scoped but not built; (3) Client portal MVP — spec incomplete. All three are post-beta scope.",
      citations: [{ label: "PRD v2 · Section 5", excerpt: "Pro tier and OAuth deferred to v2 — focus on core buyer/florist flow." }],
    };
  }
  if (lower.includes("endpoint") || lower.includes("architecture") || lower.includes("system")) {
    return {
      id, role: "assistant", timestamp,
      content: "Based on the uploaded architecture spec, here's the current system topology for BloomFast. The API layer (Fastify) sits at the centre, connecting the browser client, background workers, and the three persistence layers.",
      artifact: { id: makeMessageId(), type: "diagram", title: "System Architecture", diagramId: "system-arch" },
    };
  }
  return {
    id, role: "assistant", timestamp,
    content: "Based on the uploaded project memory — BloomFast PRD v2, the architecture spec, and recent Slack activity — I can see the team is in the final sprint before the June 15 launch, with auth and integrations merged to main. What specific aspect would you like me to dig into?",
    citations: [{ label: "PRD v2 · Section 1", excerpt: "BloomFast is an on-demand flower delivery marketplace." }, { label: "#product · Slack", excerpt: "Pro tier deferred to v2. Focus on core buyer/florist flow." }],
  };
}

// ─── SVG Diagrams ─────────────────────────────────────────────────────────────

function SystemArchDiagram() {
  return (
    <svg viewBox="0 0 640 220" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
      <defs>
        <marker id="ah-sa" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L0,7 L7,3.5 z" fill="#C8C0B8" />
        </marker>
      </defs>
      <rect x="16" y="80" width="118" height="60" rx="8" fill="var(--bg-page)" stroke="var(--border-soft)" strokeWidth="1.5" />
      <text x="75" y="106" textAnchor="middle" fill="var(--text-muted)" fontFamily="monospace" fontSize="9" letterSpacing="1">CLIENT</text>
      <text x="75" y="124" textAnchor="middle" fill="var(--text-default)" fontFamily="monospace" fontSize="11">Browser</text>
      <path d="M134 110 L188 100" stroke="var(--border-stronger)" strokeWidth="1.5" markerEnd="url(#ah-sa)" />
      <text x="160" y="100" textAnchor="middle" fill="var(--text-faint)" fontFamily="monospace" fontSize="9">HTTP</text>
      <rect x="192" y="60" width="148" height="80" rx="8" fill="var(--tint-terracotta)" stroke="var(--terracotta)" strokeWidth="1.5" />
      <text x="266" y="97" textAnchor="middle" fill="var(--text-muted)" fontFamily="monospace" fontSize="9" letterSpacing="1">API SERVER</text>
      <text x="266" y="117" textAnchor="middle" fill="var(--terracotta)" fontFamily="monospace" fontSize="11">Fastify · Node</text>
      <path d="M340 80 L418 44" stroke="var(--border-stronger)" strokeWidth="1.5" markerEnd="url(#ah-sa)" />
      <path d="M340 100 L418 108" stroke="var(--border-stronger)" strokeWidth="1.5" markerEnd="url(#ah-sa)" />
      <path d="M340 120 L418 172" stroke="var(--border-stronger)" strokeWidth="1.5" markerEnd="url(#ah-sa)" />
      <rect x="422" y="16" width="120" height="56" rx="8" fill="var(--tint-teal)" stroke="var(--teal)" strokeWidth="1.5" />
      <text x="482" y="42" textAnchor="middle" fill="var(--text-muted)" fontFamily="monospace" fontSize="9" letterSpacing="1">WORKERS</text>
      <text x="482" y="60" textAnchor="middle" fill="var(--teal)" fontFamily="monospace" fontSize="11">BullMQ + Redis</text>
      <rect x="422" y="82" width="120" height="56" rx="8" fill="var(--bg-page)" stroke="var(--border-soft)" strokeWidth="1.5" />
      <text x="482" y="108" textAnchor="middle" fill="var(--text-muted)" fontFamily="monospace" fontSize="9" letterSpacing="1">DATABASE</text>
      <text x="482" y="126" textAnchor="middle" fill="var(--text-default)" fontFamily="monospace" fontSize="11">Supabase · PG</text>
      <rect x="422" y="148" width="120" height="56" rx="8" fill="var(--tint-purple)" stroke="var(--purple)" strokeWidth="1.5" />
      <text x="482" y="174" textAnchor="middle" fill="var(--text-muted)" fontFamily="monospace" fontSize="9" letterSpacing="1">STORAGE</text>
      <text x="482" y="192" textAnchor="middle" fill="var(--purple)" fontFamily="monospace" fontSize="11">AWS S3</text>
    </svg>
  );
}

// ─── Artifact block ───────────────────────────────────────────────────────────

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
      {artifact.type === "api_map" && (
        <pre className="overflow-x-auto rounded-md p-4 font-mono text-[12px] leading-[1.8]" style={{ background: "var(--bg-inset)", color: "var(--text-default)" }}>
          {artifact.apiContent}
        </pre>
      )}
      {artifact.type === "summary" && artifact.summaryContent && (
        <div className="flex flex-col gap-5">
          {artifact.summaryContent.map((section, i) => (
            <div key={i}>
              {i > 0 && <div className="mb-4 h-px" style={{ background: "var(--border-divider)" }} />}
              <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">{section.heading}</p>
              {section.body && <p className="font-sans text-[14px] leading-relaxed text-[var(--text-default)]">{section.body}</p>}
              {section.items && (
                <ul className="flex flex-col gap-1.5">
                  {section.items.map((item, j) => (
                    <li key={j} className="flex items-start gap-2 font-sans text-[14px] text-[var(--text-default)]">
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
        <div className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: "var(--border-soft)" }}>
          <div className="flex items-center gap-3">
            <span className="rounded-full px-2.5 py-[3px] font-mono text-[10px] uppercase tracking-[0.14em]" style={{ background: colors.bg, color: colors.text }}>
              {typeLabel}
            </span>
            <span className="font-sans text-[14px] font-medium text-[var(--text-default)]">{artifact.title}</span>
          </div>
          <div className="flex items-center gap-0.5">
            {([
              { Icon: Download, label: "Download" },
              { Icon: Copy, label: "Copy" },
              { Icon: Maximize2, label: "Expand" },
            ] as const).map(({ Icon, label }) => (
              <button
                key={label}
                type="button"
                title={label}
                onClick={label === "Expand" ? () => setExpanded(true) : () => navigator.clipboard?.writeText(artifact.apiContent ?? artifact.title)}
                className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-default)]"
              >
                <Icon size={13} strokeWidth={1.7} />
              </button>
            ))}
          </div>
        </div>
        {body}
      </div>
      <AnimatePresence>
        {expanded && (
          <div className="fixed inset-0 z-[400] flex items-center justify-center">
            <div className="absolute inset-0 bg-[var(--text-default)]/40" onClick={() => setExpanded(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className="relative z-10 mx-4 w-full max-w-[900px] overflow-hidden rounded-2xl shadow-[0_24px_64px_rgba(0,0,0,0.14)]"
              style={{ background: "var(--bg-card)", maxHeight: "88vh" }}
            >
              <div className="flex items-center justify-between border-b px-6 py-4" style={{ borderColor: "var(--border-soft)" }}>
                <div className="flex items-center gap-3">
                  <span className="rounded-full px-2.5 py-[3px] font-mono text-[10px] uppercase tracking-[0.14em]" style={{ background: colors.bg, color: colors.text }}>{typeLabel}</span>
                  <span className="font-sans text-[15px] font-medium text-[var(--text-default)]">{artifact.title}</span>
                </div>
                <button type="button" onClick={() => setExpanded(false)} className="text-[var(--text-muted)] hover:text-[var(--text-default)]"><X size={16} /></button>
              </div>
              <div className="overflow-y-auto" style={{ maxHeight: "calc(88vh - 60px)" }}>{body}</div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

// ─── Typing indicator ─────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1.5 py-1">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-2 w-2 rounded-full"
          style={{ background: "var(--teal)" }}
          animate={{ scale: [0.5, 1, 0.5], opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.3, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}

// ─── Message components ───────────────────────────────────────────────────────

function formatTime(iso: string) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const h = d.getHours() % 12 || 12;
  const m = d.getMinutes().toString().padStart(2, "0");
  return `${h}:${m} ${d.getHours() >= 12 ? "PM" : "AM"}`;
}

function UserMessage({ msg }: { msg: Message }) {
  const prefersReducedMotion = useReducedMotion();
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2, ease: "easeOut" }}
      className="flex justify-end"
    >
      <div className="max-w-[65%]">
        <div className="rounded-2xl rounded-br-md px-4 py-3" style={{ background: "var(--bg-hover)", border: "1px solid var(--border-soft)" }}>
          <p className="font-sans text-[15px] leading-relaxed text-[var(--text-default)]">{msg.content}</p>
        </div>
        <p className="mt-1 text-right font-mono text-[11px] text-[var(--text-muted)]">{formatTime(msg.timestamp)}</p>
      </div>
    </motion.div>
  );
}

function AssistantMessage({ msg, isTyping }: { msg: Message; isTyping?: boolean }) {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const [citationOpen, setCitationOpen] = useState<number | null>(null);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2, ease: "easeOut" }}
      className="flex flex-col gap-2"
    >
      <div className="flex items-center gap-2">
        <SocratesLogo size={9} className="text-[var(--text-default)]" />
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">Socrates</span>
        <span style={{ color: "var(--text-faint)" }}>·</span>
        <span className="font-mono text-[11px] text-[var(--text-muted)]">{formatTime(msg.timestamp)}</span>
      </div>
      <div className="max-w-[75%]">
        {isTyping ? (
          <TypingIndicator />
        ) : (
          <>
            <p className="font-sans text-[15px] leading-relaxed text-[var(--text-default)]">{msg.content}</p>
            {msg.artifact && <ArtifactBlock artifact={msg.artifact} />}
            {msg.openTargets && <div className="mt-3 flex flex-wrap gap-2">{msg.openTargets.map((target, i) => {
              const ref = target.targetRef;
              if (typeof ref.documentId === "string") {
                const href = `/memory/docs/${encodeURIComponent(ref.documentId)}/view${typeof ref.anchorId === "string" ? `#${encodeURIComponent(ref.anchorId)}` : ""}`;
                return <button type="button" className="hq-button" key={i} onClick={() => navigate(href)}>Open document source {i + 1}</button>;
              }
              const url = typeof ref.providerPermalink === "string" && /^https?:\/\//i.test(ref.providerPermalink) ? ref.providerPermalink : null;
              return url ? <a key={i} className="hq-button" href={url} target="_blank" rel="noopener noreferrer">Open original source {i + 1}</a> : null;
            })}</div>}

            {msg.citations && msg.citations.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {msg.citations.map((c: Citation, i: number) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setCitationOpen(citationOpen === i ? null : i)}
                    className="rounded-lg border px-3 py-2 text-left transition-colors hover:border-[var(--teal)]"
                    style={{ borderColor: "var(--border-soft)", background: "var(--bg-page)" }}
                  >
                    <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--text-muted)]">{c.label}</p>
                    {citationOpen === i && (
                      <p className="mt-0.5 font-sans text-[12px] italic text-[var(--text-muted)]">"{c.excerpt}"</p>
                    )}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </motion.div>
  );
}

// ─── Chat input ───────────────────────────────────────────────────────────────

const SOURCE_SCOPES: SourceScope[] = ["All", "Slack", "GitHub", "Docs"];

interface ChatInputProps {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  onStop: () => void;
  isGenerating: boolean;
  onDeepResearch: () => void;
}

function ChatInput({ value, onChange, onSend, onStop, isGenerating, onDeepResearch }: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [focused, setFocused] = useState(false);
  const [activeScope, setActiveScope] = useState<SourceScope>("All");

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (isGenerating) onStop();
      else onSend();
    }
  };

  return (
    <div
      className="flex-shrink-0 pb-6 pt-3"
      style={{ background: "linear-gradient(to top, var(--bg-page) 60%, transparent)" }}
    >
      <div className="mx-auto max-w-[720px] px-6">
        <div
          className="rounded-2xl border transition-all duration-150"
          style={{
            background: "var(--bg-card)",
            borderColor: focused ? "var(--terracotta)" : "var(--border-soft)",
            boxShadow: focused
              ? "0 2px 12px rgba(0,0,0,0.06)"
              : "0 2px 8px rgba(0,0,0,0.04)",
            padding: "12px 16px",
          }}
        >
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
            }}
            onKeyDown={handleKeyDown}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="Ask Socrates anything about your project…"
            rows={1}
            className="w-full resize-none bg-transparent font-sans text-[15px] outline-none"
            style={{
              color: "var(--text-default)",
              maxHeight: 144,
              overflowY: "auto",
            }}
          />
          <div className="mt-2 flex items-center justify-between">
            {/* Source scope toggles + Deep Research */}
            <div className="flex items-center gap-1.5">
              {SOURCE_SCOPES.map((scope) => (
                <button
                  key={scope}
                  type="button"
                  onClick={() => setActiveScope(scope)}
                  className="h-6 rounded px-2 font-mono text-[11px] transition-colors"
                  style={{
                    background: activeScope === scope ? "var(--teal)" : "var(--bg-inset)",
                    color: activeScope === scope ? "#fff" : "var(--text-muted)",
                  }}
                >
                  {scope}
                </button>
              ))}
              <span className="mx-0.5 h-3 w-px" style={{ background: "var(--border-soft)" }} />
              <DeepResearchButton onClick={onDeepResearch} />
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                title="Attach file"
                className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-default)]"
              >
                <Paperclip size={14} strokeWidth={1.7} />
              </button>
              <motion.button
                type="button"
                whileHover={{ scale: value.trim() || isGenerating ? 1.06 : 1 }}
                whileTap={{ scale: 0.94 }}
                onClick={isGenerating ? onStop : onSend}
                disabled={!value.trim() && !isGenerating}
                className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-white transition-all"
                style={{
                  background: value.trim() || isGenerating ? "var(--terracotta)" : "var(--text-default)",
                  opacity: !value.trim() && !isGenerating ? 0.25 : 1,
                  cursor: !value.trim() && !isGenerating ? "not-allowed" : "pointer",
                }}
              >
                {isGenerating ? (
                  <Square size={11} strokeWidth={0} className="fill-white" />
                ) : (
                  <ArrowUp size={16} strokeWidth={2.5} />
                )}
              </motion.button>
            </div>
          </div>
        </div>
        <p className="mt-1.5 text-center font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-faint)]">
          Socrates cites sources. Double-check important decisions.
        </p>
      </div>
    </div>
  );
}

// ─── Artifacts hero animation ────────────────────────────────────────────────

const HERO_WORD = "Socrates";

function ArtifactsHero() {
  const prefersReducedMotion = useReducedMotion();
  const [visibleCount, setVisibleCount] = useState(prefersReducedMotion ? HERO_WORD.length : 0);
  const [underlineWidth, setUnderlineWidth] = useState(prefersReducedMotion ? "200px" : "0px");
  const [eyebrowPulse, setEyebrowPulse] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    if (prefersReducedMotion) return;
    mountedRef.current = true;
    const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

    const run = async () => {
      while (mountedRef.current) {
        for (let i = 1; i <= HERO_WORD.length; i++) {
          if (!mountedRef.current) return;
          setVisibleCount(i);
          await sleep(80);
        }
        await sleep(100);
        if (!mountedRef.current) return;
        setUnderlineWidth("200px");
        await sleep(450);
        if (!mountedRef.current) return;
        setEyebrowPulse(true);
        await sleep(2000);
        setEyebrowPulse(false);
        setUnderlineWidth("0px");
        for (let i = HERO_WORD.length - 1; i >= 0; i--) {
          if (!mountedRef.current) return;
          setVisibleCount(i);
          await sleep(50);
        }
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
        className="mb-5 font-mono text-[12px] uppercase tracking-[0.4em]"
        style={{ color: "var(--text-muted)" }}
      >
        LOADING
      </motion.p>
      <div className="flex items-baseline">
        {HERO_WORD.split("").map((letter, i) => (
          <motion.span
            key={i}
            animate={{ opacity: i < visibleCount ? 1 : 0, y: i < visibleCount ? 0 : 6 }}
            transition={{ duration: 0.07, ease: "easeOut" }}
            className="font-mono text-[98px] font-medium leading-none tracking-wide"
            style={{ color: "var(--text-default)" }}
          >
            {letter}
          </motion.span>
        ))}
      </div>
      <motion.div
        animate={{ width: underlineWidth }}
        transition={{ duration: underlineWidth === "0px" ? 0.22 : 0.35, ease: underlineWidth === "0px" ? "easeIn" : "easeOut" }}
        className="mt-5 h-0.5 rounded-full"
        style={{ background: "var(--terracotta)" }}
      />
    </div>
  );
}

// ─── Rotating suggestion ──────────────────────────────────────────────────────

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

function RotatingSuggestion({ paused, onSelect }: { paused: boolean; onSelect: (p: string) => void }) {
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
          className="flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 transition-all duration-150 hover:-translate-y-px"
          style={{ borderColor: "var(--border-soft)", background: "var(--bg-card)" }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "var(--bg-hover)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "var(--bg-card)"; }}
        >
          <Sparkles size={13} strokeWidth={1.8} style={{ color: "var(--terracotta)" }} />
          <span className="font-mono text-[11px] uppercase tracking-[0.14em]" style={{ color: "var(--text-default)" }}>
            {current.display}
          </span>
        </motion.button>
      </AnimatePresence>
    </div>
  );
}

// ─── Chat page ────────────────────────────────────────────────────────────────

export function ChatPage() {
  const { projectId, preview } = useCompany();
  const requestRef = useRef(0);
  const [answerError, setAnswerError] = useState("");
  const { conversationId } = useParams<{ conversationId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { conversations, updateConversation, newChat, setActiveId } = useChatStore();
  const prefersReducedMotion = useReducedMotion();

  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [input, setInput] = useState("");
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [deepResearchOpen, setDeepResearchOpen] = useState(false);
  const [deepResearchMinimized, setDeepResearchMinimized] = useState(false);
  const [deepResearchElapsed, setDeepResearchElapsed] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const hasMessages = messages.length > 0;

  useEffect(() => () => { requestRef.current++; }, [projectId]);
  // Load conversation from URL param
  useEffect(() => {
    requestRef.current++;
    setIsTyping(false);
    setAnswerError("");
    if (conversationId) {
      const conv = conversations.find((c) => c.id === conversationId);
      if (conv) {
        setMessages(conv.messages);
        setActiveConvId(conv.id);
        setActiveId(conv.id);
      } else {
        // Unknown ID → new chat
        setMessages([]);
        setActiveConvId(conversationId);
      }
    } else {
      setMessages([]);
      setActiveConvId(null);
    }
  }, [conversationId, projectId]); // eslint-disable-line

  // Handle prefill from dashboard links
  useEffect(() => {
    const prefill = searchParams.get("prefill");
    if (prefill) setInput(prefill);
    if (searchParams.get("research") === "1") setDeepResearchOpen(true);
  }, [searchParams]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;
    setInput("");

    let convId = activeConvId;

    // Create a new conversation if this is the first message
    if (!convId) {
      convId = newChat();
      setActiveConvId(convId);
    }

    const userMsg: Message = {
      id: makeMessageId(),
      role: "user",
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    const typingPlaceholder: Message = {
      id: "typing",
      role: "assistant",
      content: "",
      timestamp: new Date().toISOString(),
    };

    const nextMessages = [...messages, userMsg, typingPlaceholder];
    setMessages(nextMessages);
    setIsTyping(true);

    const request = ++requestRef.current;
    setAnswerError("");
    updateConversation(convId, (c) => ({ ...c, messages: [...messages, userMsg], title: c.messageCount === 0 ? trimmed.slice(0, 40) : c.title }));
    try {
      let response: Message;
      if (preview) {
        await new Promise<void>((resolve) => setTimeout(resolve, 1100));
        response = generateResponse(trimmed);
      } else {
        const answer = await askSocrates(projectId, trimmed);
        response = { id: makeMessageId(), role: "assistant", timestamp: new Date().toISOString(), content: answer.answer_md, openTargets: answer.open_targets,
          citations: answer.citations.map((c) => ({ label: c.label, excerpt: `Evidence reference: ${c.refId}` })) };
      }
      if (requestRef.current !== request) return;
      const finalMessages = [...nextMessages.slice(0, -1), response];
      setMessages(finalMessages);
      updateConversation(convId, (c: Conversation) => ({ ...c,
        title: c.messageCount === 0 ? trimmed.slice(0, 40) : c.title,
        messages: finalMessages, messageCount: finalMessages.length,
        hasArtifacts: finalMessages.some((m) => m.artifact != null), preview: response.content.slice(0, 80),
      }));
      if (!conversationId) navigate(`/socrates/${convId}`, { replace: true });
    } catch (e) {
      if (requestRef.current === request) { setMessages([...messages, userMsg]); setAnswerError(e instanceof Error ? e.message : "Socrates is unavailable."); }
    } finally { if (requestRef.current === request) setIsTyping(false); }
  };

  const stopGeneration = () => {
    requestRef.current++;
    setIsTyping(false);
    setMessages((prev) =>
      prev[prev.length - 1]?.id === "typing" ? prev.slice(0, -1) : prev
    );
  };

  return (
    <div className="flex h-full flex-col" style={{ background: "var(--bg-page)" }}>
      <div className="hq-status">{preview ? "Demo Socrates · Sample answers, citations and conversation history. No live sources are queried." : "Socrates · Connected company memory. Answers use the existing workspace API."}</div>
      {answerError && <p className="hq-status hq-error" role="alert">{answerError}</p>}
      {/* Scrollable chat area */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {!hasMessages ? (
            <motion.div
              key="hero"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -12 }}
              transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2 }}
              className="flex h-full min-h-[300px] items-center justify-center"
            >
              <ArtifactsHero />
            </motion.div>
          ) : (
            <motion.div
              key="messages"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.15 }}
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

      {/* Rotating suggestion — shown when no messages yet */}
      {!hasMessages && (
        <RotatingSuggestion
          paused={input.length > 0}
          onSelect={(prompt) => setInput(prompt)}
        />
      )}

      {/* Input bar */}
      <ChatInput
        value={input}
        onChange={setInput}
        onSend={() => void sendMessage(input)}
        onStop={stopGeneration}
        isGenerating={isTyping}
        onDeepResearch={() => { setDeepResearchOpen(true); setDeepResearchMinimized(false); }}
      />

      <DeepResearchModal
        demo={preview}
        open={deepResearchOpen}
        minimized={deepResearchMinimized}
        onClose={() => { setDeepResearchOpen(false); setDeepResearchMinimized(false); }}
        onMinimize={() => setDeepResearchMinimized(true)}
        onElapsedChange={setDeepResearchElapsed}
      />
      <DeepResearchMinimizedPill
        visible={deepResearchOpen && deepResearchMinimized}
        elapsedSeconds={deepResearchElapsed}
        onView={() => setDeepResearchMinimized(false)}
      />
    </div>
  );
}
