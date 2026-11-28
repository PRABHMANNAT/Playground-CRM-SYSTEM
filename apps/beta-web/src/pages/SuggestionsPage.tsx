import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Check, CheckCircle2, Clock, Info, FileSearch, FileWarning,
  GitMerge, MessageSquareWarning, RotateCw, ShieldAlert, UserCheck, UserX, X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { TbBrain, TbDownload, TbLock } from "react-icons/tb";
import { useNavigate, useSearchParams } from "react-router-dom";
import Avatar from "../components/ui/Avatar";
import { getSuggestions } from "../lib/mock/suggestions";
import type { Suggestion, SuggestionCategory } from "../lib/types/suggestions";

// ─── Category config ──────────────────────────────────────────────────────────

const CAT_CONFIG: Record<SuggestionCategory, { label: string; color: string; tint: string; Icon: React.ElementType }> = {
  merge_conflicts:     { label: "Merge Conflicts",      color: "var(--terracotta)", tint: "var(--tint-terracotta)", Icon: GitMerge },
  spec_drift:          { label: "Spec Drift",           color: "var(--purple)",     tint: "var(--tint-purple)",     Icon: FileWarning },
  stalled_work:        { label: "Stalled Work",         color: "var(--amber)",      tint: "var(--tint-amber)",      Icon: Clock },
  reviewer_suggestions:{ label: "Reviewer Suggestions", color: "var(--teal)",       tint: "var(--tint-teal)",       Icon: UserCheck },
  risk_flags:          { label: "Risk Flags",           color: "var(--red)",        tint: "var(--tint-red)",        Icon: ShieldAlert },
  decision_conflicts:  { label: "Decision Conflicts",   color: "var(--purple)",     tint: "var(--tint-purple)",     Icon: MessageSquareWarning },
  ownership_gaps:      { label: "Ownership Gaps",       color: "var(--amber)",      tint: "var(--tint-amber)",      Icon: UserX },
  coverage_gaps:       { label: "Coverage Gaps",        color: "var(--terracotta)", tint: "var(--tint-terracotta)", Icon: FileSearch },
};

// ─── Suggestions Hero ─────────────────────────────────────────────────────────

const HERO_WORD = "Suggestions";
const EYEBROW_PHASES = ["SCANNING", "ANALYZING SOURCES", "READY"];
const SESSION_KEY = "orchestra-suggestions-hero-played";
const DISMISSED_KEY = "orchestra-suggestions-dismissed";

function SuggestionsHero({ onDone }: { onDone: () => void }) {
  const prefersReducedMotion = useReducedMotion();
  const [visibleCount, setVisibleCount] = useState(prefersReducedMotion ? HERO_WORD.length : 0);
  const [underlineWidth, setUnderlineWidth] = useState(prefersReducedMotion ? "360px" : "0px");
  const [eyebrowIdx, setEyebrowIdx] = useState(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    if (prefersReducedMotion) { setTimeout(onDone, 100); return; }
    mountedRef.current = true;
    const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

    const run = async () => {
      for (let i = 1; i <= HERO_WORD.length; i++) {
        if (!mountedRef.current) return;
        setVisibleCount(i);
        await sleep(80);
      }
      await sleep(100);
      if (!mountedRef.current) return;
      setUnderlineWidth("360px");
      await sleep(350);

      // Cycle eyebrow phases during hold
      for (let p = 1; p < EYEBROW_PHASES.length; p++) {
        if (!mountedRef.current) return;
        setEyebrowIdx(p);
        await sleep(450);
      }
      await sleep(200);

      if (!mountedRef.current) return;
      onDone();
    };

    void run();
    return () => { mountedRef.current = false; };
  }, []); // eslint-disable-line

  return (
    <motion.div
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25 }}
      className="flex h-full items-center justify-center"
    >
      <div className="flex select-none flex-col items-center">
        <AnimatePresence mode="wait">
          <motion.p
            key={eyebrowIdx}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="mb-5 font-mono text-[12px] uppercase tracking-[0.4em]"
            style={{ color: eyebrowIdx === EYEBROW_PHASES.length - 1 ? "#C84A1F" : "var(--text-muted)" }}
          >
            {EYEBROW_PHASES[eyebrowIdx]}
          </motion.p>
        </AnimatePresence>
        <div className="flex items-baseline">
          {HERO_WORD.split("").map((letter, i) => (
            <motion.span
              key={i}
              animate={{ opacity: i < visibleCount ? 1 : 0, y: i < visibleCount ? 0 : 6 }}
              transition={{ duration: 0.07, ease: "easeOut" }}
              className="font-mono text-[86px] font-medium leading-none tracking-wide"
              style={{ color: "var(--text-default)" }}
            >
              {letter}
            </motion.span>
          ))}
        </div>
        <motion.div
          animate={{ width: underlineWidth }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="mt-4 h-0.5 rounded-full bg-[#C84A1F]"
        />
      </div>
    </motion.div>
  );
}

function isSuggestionCategory(value: string | null): value is SuggestionCategory {
  return Boolean(value && value in CAT_CONFIG);
}

// ─── Deep Research ────────────────────────────────────────────────────────────

type DeepResearchPhase = "configure" | "running" | "results";
type DeepOutputFormat = "Executive Summary" | "Full Report" | "Action Items Only";

const DEEP_RESEARCH_USAGE = { used: 3, limit: 20, resetLabel: "Jun 1" };
const DEEP_RESEARCH_LIMIT_REACHED = DEEP_RESEARCH_USAGE.used >= DEEP_RESEARCH_USAGE.limit;

const RESEARCH_LOG_LINES = [
  { text: "Loaded 4 uploaded documents", time: "0:04" },
  { text: "Fetched last 30 days of GitHub activity", time: "0:11" },
  { text: "Scanned 847 Slack messages across 2 channels", time: "0:28" },
  { text: "Cross-referenced PRD v2 against open PRs", time: "0:45" },
  { text: "Searching public context: OAuth trends 2025...", time: "1:12" },
  { text: "Analyzing competitor onboarding patterns...", time: "1:38" },
  { text: "Mapping evidence into critical findings", time: "3:46" },
  { text: "Prioritizing recommended actions by blast radius", time: "7:20" },
  { text: "Composing diagnostic report", time: "18:04" },
];

const RESEARCH_SOURCES = [
  { key: "github", label: "GitHub", detail: "orchestra-app/core", enabled: true },
  { key: "slack", label: "Slack", detail: "#engineering, #product", enabled: true },
  { key: "calendar", label: "Google Calendar", detail: "3 calendars", enabled: true },
  { key: "docs", label: "Uploaded docs", detail: "4 documents", enabled: true },
  { key: "web", label: "Web search", detail: "public context, industry benchmarks, competitor signals", enabled: true },
];

const DEEP_FINDINGS = [
  {
    category: "SPEC DRIFT",
    severity: "HIGH",
    title: "OAuth is shipping despite PRD saying v1 is magic-link only",
    description:
      "PR #47 introduces full OAuth with Google and GitHub providers. BloomFast PRD v2 §2.1 explicitly defers OAuth to v2 pending design review. Slack #engineering contains three messages treating OAuth as implementation detail rather than a product decision. This is either unauthorized scope expansion or the PRD is outdated, and it should be resolved before merge.",
    sources: "PR #47 · BloomFast PRD v2 · Slack #engineering 3 messages",
    color: "var(--purple)",
    tint: "var(--tint-purple)",
  },
  {
    category: "STALLED WORK",
    severity: "MEDIUM",
    title: "Driver assignment feature has been open for 11 days with no reviewer activity",
    description:
      "PR #43 has not received a requested review or substantive comment since it was opened. Karthik Ramesh is the last committer, but ownership is unclear in the uploaded engineering plan. Calendar shows no sprint review or driver assignment checkpoint scheduled this week. This is likely to slip unless a reviewer is assigned today.",
    sources: "GitHub PR #43 · Google Calendar · Slack #engineering",
    color: "var(--amber)",
    tint: "var(--tint-amber)",
  },
  {
    category: "COVERAGE GAP",
    severity: "HIGH",
    title: "Auth module has heavy engineering activity but weak documentation",
    description:
      "Forty percent of recent commits touch authentication, sessions, or middleware. The uploaded docs still describe the pre-refactor flow and contain no architecture diagram for token rotation. New contributors will not be able to reason about failure modes from Memory alone. Socrates should generate and save an auth API map before the next onboarding session.",
    sources: "91 commits · Uploaded docs · Socrates Memory index",
    color: "var(--terracotta)",
    tint: "var(--tint-terracotta)",
  },
  {
    category: "DECISION CONFLICT",
    severity: "MEDIUM",
    title: "Pro tier code contradicts the May 12 Slack decision",
    description:
      "The #product thread on May 12 agreed that Pro tier work moves to v2. Commit a3f9c21 still includes Stripe Pro tier logic and annual pricing flags. The mismatch is now in main, which means future billing work may treat an unapproved tier as product truth. Either remove the code path or update Memory with an explicit reversal.",
    sources: "Commit a3f9c21 · Slack #product · BloomFast PRD v2",
    color: "var(--purple)",
    tint: "var(--tint-purple)",
  },
];

const MARKET_CONTEXT = [
  {
    title: "OAuth vs magic-link adoption in B2B SaaS",
    body:
      "Magic-link remains a defensible v1 choice for focused beta launches because it reduces account-creation friction and support load. OAuth becomes more important once workspace switching, enterprise SSO expectations, and procurement review enter the funnel. Shipping both in v1 increases QA and threat-model surface before the product has validated activation.",
  },
  {
    title: "FDE tooling market signal",
    body:
      "Three adjacent developer productivity tools added AI timeline or change-intelligence features in early 2025. The winning pattern is not a generic assistant; it is a system of record that can prove why a product decision changed. Playground HQ's Memory and Suggestions surfaces are aligned with that direction, but the GitHub conflict prevention story needs sharper packaging.",
  },
  {
    title: "Developer-tool onboarding benchmarks",
    body:
      "Developer tools in this segment usually lose users when setup requires more than one external integration before value is visible. Your current flow depends on docs, GitHub, and Slack to create the best experience. A guided first-run path that produces one useful Socrates finding from a single source would reduce activation risk.",
  },
];

const EXPANSION_OPPORTUNITIES = [
  "Your GitHub activity shows 40% of commits are in the auth module, but there is no current architecture diagram in uploaded docs. A Socrates-generated API map would reduce onboarding time.",
  "Slack contains several unresolved product decisions that never became Memory events. A weekly decision reconciliation scan could become a premium workflow for managers.",
  "The conflict watch data is strong enough to support proactive reviewer assignment. Connecting it to code ownership would make Suggestions feel less advisory and more operational.",
  "Calendar data shows sprint rituals, but Suggestions does not yet use meeting gaps as evidence. Missed reviews and missing checkpoints should become first-class risk signals.",
];

const RECOMMENDED_ACTIONS = [
  { priority: "IMMEDIATE", action: "Resolve whether OAuth is in or out of v1 before PR #47 merges.", source: "PR #47 · PRD §2.1" },
  { priority: "IMMEDIATE", action: "Assign Sarah Chen or Devraj Patel to review PR #43 today.", source: "GitHub PR #43 · ownership history" },
  { priority: "THIS WEEK", action: "Generate and save an auth architecture map into Memory.", source: "91 commits · uploaded docs" },
  { priority: "THIS WEEK", action: "Create a timeline event reconciling the Pro tier code with the May 12 decision.", source: "Slack #product · commit a3f9c21" },
  { priority: "THIS SPRINT", action: "Add a Driver Assignment checkpoint to the sprint calendar.", source: "Google Calendar · PRD §3.2" },
  { priority: "THIS SPRINT", action: "Turn reviewer suggestions into a one-click GitHub assignment action.", source: "GitHub file history · PR #47" },
];

function formatElapsed(totalSeconds: number) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function DeepResearchBanner({ onRun }: { onRun: () => void }) {
  const percent = Math.min(100, (DEEP_RESEARCH_USAGE.used / DEEP_RESEARCH_USAGE.limit) * 100);

  return (
    <section
      className="relative mb-6 overflow-hidden rounded-xl border bg-[var(--bg-card)] px-5 py-4"
      style={{ borderColor: "var(--border-soft)", boxShadow: "var(--shadow-card-hover)" }}
    >
      <div className="absolute inset-y-4 left-0 w-1 rounded-r-full bg-[var(--teal)]" />
      <div className="flex items-center justify-between gap-6 pl-2">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--teal)]">Deep Research</p>
          <h2 className="mt-1 font-sans text-[16px] font-medium text-[var(--text-default)]">Full business analysis by Socrates</h2>
          <p className="mt-1 max-w-[760px] font-sans text-[13px] leading-relaxed text-[var(--text-muted)]">
            Socrates cross-references all connected sources, scans relevant public context, and produces a diagnostic report on your product, team, and domain. Takes 15-20 minutes.
          </p>
          <div className="mt-3 flex items-center gap-3">
            <div className="h-1.5 w-36 overflow-hidden rounded-full bg-[var(--bg-hover)]">
              <div className="h-full rounded-full bg-[var(--teal)]" style={{ width: `${percent}%` }} />
            </div>
            <span className="font-mono text-[12px] text-[var(--text-muted)]">
              {DEEP_RESEARCH_USAGE.used} of {DEEP_RESEARCH_USAGE.limit} used this month
            </span>
          </div>
        </div>
        <div className="flex flex-shrink-0 flex-col items-end gap-1.5">
          <button
            type="button"
            onClick={onRun}
            disabled={DEEP_RESEARCH_LIMIT_REACHED}
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-sans text-[15px] font-medium transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-55"
            style={{ background: DEEP_RESEARCH_LIMIT_REACHED ? "var(--bg-hover)" : "var(--teal)", color: DEEP_RESEARCH_LIMIT_REACHED ? "var(--text-muted)" : "white" }}
          >
            {DEEP_RESEARCH_LIMIT_REACHED ? <TbLock size={16} /> : null}
            {DEEP_RESEARCH_LIMIT_REACHED ? "Run Deep Research" : "Run Deep Research"}
          </button>
          <p className="font-mono text-[12px] text-[var(--text-muted)]">
            {DEEP_RESEARCH_LIMIT_REACHED ? `Limit reached · resets ${DEEP_RESEARCH_USAGE.resetLabel}` : "~15-20 min · scans all connected sources + web"}
          </p>
        </div>
      </div>
    </section>
  );
}

function DeepResearchModal({
  open,
  minimized,
  onClose,
  onMinimize,
  onElapsedChange,
}: {
  open: boolean;
  minimized: boolean;
  onClose: () => void;
  onMinimize: () => void;
  onElapsedChange: (seconds: number) => void;
}) {
  const [phase, setPhase] = useState<DeepResearchPhase>("configure");
  const [focus, setFocus] = useState("");
  const [sources, setSources] = useState(() => RESEARCH_SOURCES);
  const [format, setFormat] = useState<DeepOutputFormat>("Full Report");
  const [visibleLines, setVisibleLines] = useState(0);
  const [progress, setProgress] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [doneActions, setDoneActions] = useState<Set<number>>(new Set());
  const [showWebTip, setShowWebTip] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPhase("configure");
    setVisibleLines(0);
    setProgress(0);
    setStartedAt(null);
    onElapsedChange(0);
  }, [open]);

  useEffect(() => {
    if (phase !== "running" || !startedAt) return;
    const interval = window.setInterval(() => {
      const next = Math.floor((Date.now() - startedAt) / 1000);
      onElapsedChange(next);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase, startedAt, onElapsedChange]);

  useEffect(() => {
    if (phase !== "running") return;
    const lineTimers = RESEARCH_LOG_LINES.map((_, index) => window.setTimeout(() => setVisibleLines(index + 1), 250 + index * 520));
    const progressTimers = [
      window.setTimeout(() => setProgress(9), 300),
      window.setTimeout(() => setProgress(24), 1200),
      window.setTimeout(() => setProgress(43), 2400),
      window.setTimeout(() => setProgress(66), 3700),
      window.setTimeout(() => setProgress(86), 5000),
      window.setTimeout(() => setProgress(100), 6100),
      window.setTimeout(() => setPhase("results"), 6900),
    ];
    return () => [...lineTimers, ...progressTimers].forEach((timer) => window.clearTimeout(timer));
  }, [phase]);

  const runResearch = () => {
    setStartedAt(Date.now() - 252000);
    onElapsedChange(252);
    setPhase("running");
  };

  if (!open || minimized) return null;

  return (
    <AnimatePresence>
      <motion.div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/55 px-6 py-6 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        <motion.section
          layout
          initial={{ opacity: 0, scale: 0.97, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 18 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="relative overflow-hidden rounded-2xl border bg-[var(--bg-elevated)] shadow-[var(--shadow-elevated)]"
          style={{
            borderColor: "var(--border-soft)",
            width: phase === "results" ? "80vw" : "min(720px, 92vw)",
            height: phase === "results" ? "85vh" : "auto",
            maxHeight: "85vh",
          }}
        >
          <button type="button" onClick={onClose} className="absolute right-5 top-5 z-10 text-[var(--text-muted)] hover:text-[var(--text-default)]" aria-label="Close Deep Research">
            <X size={16} />
          </button>

          {phase === "configure" ? (
            <div className="p-7">
              <p className="font-sans text-[19px] font-medium text-[var(--text-default)]">Configure your Deep Research</p>
              <p className="mt-1 font-sans text-[14px] text-[var(--text-muted)]">Socrates will cross-reference all connected sources and relevant public context.</p>

              <div className="mt-6 space-y-5">
                <label className="block">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">Research focus</span>
                  <input
                    value={focus}
                    onChange={(event) => setFocus(event.target.value)}
                    placeholder="e.g. auth flow reliability, onboarding drop-off, API latency issues"
                    className="mt-2 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-inset)] px-3 py-3 font-sans text-[14px] text-[var(--text-default)] outline-none placeholder:text-[var(--text-faint)] focus:border-[var(--teal)]"
                  />
                </label>

                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">Sources to include</p>
                  <div className="mt-2 space-y-2">
                    {sources.map((source) => (
                      <button
                        type="button"
                        key={source.key}
                        onClick={() => setSources((current) => current.map((item) => item.key === source.key ? { ...item, enabled: !item.enabled } : item))}
                        className="flex w-full items-center gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-card)] px-3 py-2.5 text-left transition-colors hover:bg-[var(--bg-hover)]"
                      >
                        <span className="flex h-5 w-5 items-center justify-center rounded-full border text-[var(--teal)]" style={{ borderColor: source.enabled ? "var(--teal)" : "var(--border-stronger)", background: source.enabled ? "var(--tint-teal)" : "transparent" }}>
                          {source.enabled ? <Check size={12} strokeWidth={2.4} /> : null}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-sans text-[14px] font-medium text-[var(--text-default)]">{source.label} <span className="font-normal text-[var(--text-muted)]">— {source.detail}</span></span>
                        </span>
                        {source.key === "web" ? (
                          <span className="relative" onMouseEnter={() => setShowWebTip(true)} onMouseLeave={() => setShowWebTip(false)}>
                            <Info size={14} className="text-[var(--text-muted)]" />
                            {showWebTip ? (
                              <span className="absolute bottom-6 right-0 z-20 w-[300px] rounded-lg border border-[var(--border-soft)] bg-[var(--bg-elevated)] p-3 font-sans text-[12px] leading-relaxed text-[var(--text-muted)] shadow-[var(--shadow-elevated)]">
                                Socrates uses web search to contextualize your internal state against the current landscape. No internal data is sent externally.
                              </span>
                            ) : null}
                          </span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">Output format</p>
                  <div className="mt-2 grid grid-cols-3 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-inset)] p-1">
                    {(["Executive Summary", "Full Report", "Action Items Only"] as DeepOutputFormat[]).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setFormat(option)}
                        className="rounded-lg px-3 py-2 font-sans text-[13px] transition-colors"
                        style={{ background: format === option ? "var(--bg-card)" : "transparent", color: format === option ? "var(--teal)" : "var(--text-muted)" }}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-7 flex items-center justify-between">
                <button type="button" onClick={onClose} className="font-mono text-[12px] uppercase tracking-[0.14em] text-[var(--text-muted)] hover:text-[var(--text-default)]">Cancel</button>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[12px] text-[var(--text-muted)]">~15-20 min</span>
                  <button type="button" onClick={runResearch} className="rounded-full bg-[var(--teal)] px-5 py-2.5 font-sans text-[15px] font-medium text-white transition-opacity hover:opacity-90">Run Research</button>
                </div>
              </div>
            </div>
          ) : null}

          {phase === "running" ? (
            <div className="p-7">
              <p className="font-sans text-[19px] font-medium text-[var(--text-default)]">Socrates is running Deep Research</p>
              <p className="mt-1 font-sans text-[14px] text-[var(--text-muted)]">Analyzing all connected sources and public context. Do not close this tab.</p>

              <div className="mt-6 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-inset)] p-4">
                <div className="space-y-2">
                  {RESEARCH_LOG_LINES.slice(0, visibleLines).map((line, index) => {
                    const active = index === visibleLines - 1 && visibleLines < RESEARCH_LOG_LINES.length;
                    return (
                      <motion.div
                        key={line.text}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.18, delay: index * 0.02 }}
                        className="flex items-center gap-3 font-mono text-[14px]"
                        style={{ color: active ? "var(--text-default)" : "var(--text-muted)" }}
                      >
                        {active ? (
                          <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }} className="h-3.5 w-3.5 rounded-full border-2 border-[var(--teal)] border-t-transparent" />
                        ) : (
                          <span className="text-[var(--teal)]">✓</span>
                        )}
                        <span className="min-w-0 flex-1 truncate">{line.text}</span>
                        <span className="font-mono text-[12px] text-[var(--text-faint)]">{line.time}</span>
                      </motion.div>
                    );
                  })}
                </div>
                <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-[var(--bg-hover)]">
                  <div className="h-full rounded-full bg-[var(--teal)] transition-[width] duration-700 ease-out" style={{ width: `${progress}%` }} />
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-4">
                <p className="font-sans text-[13px] text-[var(--text-muted)]">This will take approximately 15-20 minutes. You can minimize this and continue using Playground HQ.</p>
                <button type="button" onClick={onMinimize} className="font-mono text-[12px] uppercase tracking-[0.14em] text-[var(--text-muted)] hover:text-[var(--text-default)]">Minimize</button>
              </div>
            </div>
          ) : null}

          {phase === "results" ? (
            <DeepResearchResults doneActions={doneActions} setDoneActions={setDoneActions} onClose={onClose} />
          ) : null}
        </motion.section>
      </motion.div>
    </AnimatePresence>
  );
}

function DeepResearchMinimizedPill({
  visible,
  elapsedSeconds,
  onView,
}: {
  visible: boolean;
  elapsedSeconds: number;
  onView: () => void;
}) {
  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 18 }}
          className="fixed bottom-6 right-6 z-[520] flex items-center gap-3 rounded-full bg-[#0a0a0a] px-4 py-3 shadow-[0_16px_48px_rgba(0,0,0,0.35)]"
        >
          <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.85, ease: "linear" }} className="h-3.5 w-3.5 rounded-full border-2 border-[var(--teal)] border-t-transparent" />
          <span className="font-mono text-[13px] text-white">Deep Research running · {formatElapsed(elapsedSeconds)}</span>
          <button type="button" onClick={onView} className="font-mono text-[13px] text-[var(--teal)] hover:underline">View</button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

function DeepResearchResults({
  doneActions,
  setDoneActions,
  onClose,
}: {
  doneActions: Set<number>;
  setDoneActions: React.Dispatch<React.SetStateAction<Set<number>>>;
  onClose: () => void;
}) {
  const toggleDone = (index: number) => {
    setDoneActions((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  return (
    <div className="flex h-full flex-col">
      <header className="flex flex-shrink-0 items-start justify-between gap-5 border-b border-[var(--border-soft)] px-7 py-5">
        <div>
          <h2 className="font-sans text-[34px] font-medium leading-none text-[var(--text-default)]">Deep Research Complete</h2>
          <p className="mt-2 font-mono text-[12px] text-[var(--text-muted)]">Analyzed 12 sources · 847 Slack messages · 91 commits · 4 docs · 38 web sources</p>
          <p className="mt-1 font-mono text-[12px] text-[var(--text-muted)]">Completed May 30 2026 · 18 min 4 sec</p>
        </div>
        <div className="mr-8 flex flex-shrink-0 items-center gap-2">
          <button type="button" className="inline-flex items-center gap-2 rounded-full border border-[var(--teal)] px-4 py-2 font-sans text-[14px] text-[var(--teal)]">
            <TbDownload size={15} /> Download Report
          </button>
          <button type="button" className="inline-flex items-center gap-2 rounded-full bg-[var(--teal)] px-4 py-2 font-sans text-[14px] text-white">
            <TbBrain size={15} /> Add to Memory
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-7 py-6">
        <section>
          <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-[var(--teal)]">Executive Summary</p>
          <p className="mt-3 max-w-[920px] font-sans text-[15px] leading-7 text-[var(--text-default)]">
            Socrates finds the project healthy but carrying avoidable execution risk in auth, driver assignment, and product scope control. The strongest signal is spec drift: OAuth work is moving faster than the PRD and decision history allow. The second risk is review latency around driver assignment, which is now old enough to threaten sprint confidence. The third issue is documentation lag around the auth module, where engineering activity has outpaced Memory. Fix those three items and the project returns to a clean operating rhythm.
          </p>
        </section>

        <section className="mt-7">
          <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-[var(--teal)]">Critical Findings</p>
          <div className="mt-3 space-y-3">
            {DEEP_FINDINGS.map((finding) => (
              <article key={finding.title} className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-4">
                <div className="flex items-center gap-2">
                  <span className="rounded-full px-2 py-0.5 font-mono text-[11px] uppercase tracking-[0.12em]" style={{ background: finding.tint, color: finding.color }}>{finding.category}</span>
                  <span className="rounded-full bg-[var(--tint-red)] px-2 py-0.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--red)]">{finding.severity}</span>
                </div>
                <h3 className="mt-2 font-sans text-[16px] font-medium text-[var(--text-default)]">{finding.title}</h3>
                <p className="mt-1 font-sans text-[14px] leading-6 text-[var(--text-muted)]">{finding.description}</p>
                <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--text-faint)]">Sources: {finding.sources}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-7">
          <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-[var(--teal)]">Domain & Market Context</p>
          <div className="mt-3 grid gap-3">
            {MARKET_CONTEXT.map((item) => (
              <div key={item.title} className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-inset)] p-4">
                <div className="flex items-center gap-2">
                  <span className="font-sans text-[15px] font-medium text-[var(--text-default)]">{item.title}</span>
                  <span className="rounded-full border border-[var(--border-stronger)] px-2 py-0.5 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--text-muted)]">Web Source</span>
                </div>
                <p className="mt-2 font-sans text-[14px] leading-6 text-[var(--text-muted)]">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-7">
          <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-[var(--teal)]">Expansion Opportunities</p>
          <div className="mt-3 space-y-2">
            {EXPANSION_OPPORTUNITIES.map((item) => (
              <div key={item} className="flex gap-3 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-card)] p-3">
                <span className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[var(--teal)]" />
                <p className="font-sans text-[14px] leading-6 text-[var(--text-muted)]">{item}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-7">
          <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-[var(--teal)]">Recommended Actions</p>
          <div className="mt-3 space-y-2">
            {RECOMMENDED_ACTIONS.map((item, index) => {
              const done = doneActions.has(index);
              return (
                <button key={item.action} type="button" onClick={() => toggleDone(index)} className="flex w-full items-start gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-3 text-left">
                  <motion.span
                    animate={{ scale: done ? [1, 1.16, 1] : 1 }}
                    className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border"
                    style={{ borderColor: done ? "var(--teal)" : "var(--border-stronger)", background: done ? "var(--teal)" : "transparent", color: "white" }}
                  >
                    {done ? <Check size={12} strokeWidth={2.4} /> : null}
                  </motion.span>
                  <span className="min-w-0 flex-1">
                    <span className="mr-2 rounded-full bg-[var(--bg-inset)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--teal)]">{item.priority}</span>
                    <span className={["font-sans text-[14px] text-[var(--text-default)]", done ? "line-through opacity-60" : ""].join(" ")}>{item.action}</span>
                    <span className="mt-1 block font-mono text-[11px] text-[var(--text-muted)]">Triggered by {item.source}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <div className="mt-8 flex items-center justify-between rounded-xl border border-[var(--border-soft)] bg-[var(--bg-inset)] p-4">
          <p className="font-sans text-[14px] text-[var(--text-muted)]">Save this report to Memory so Socrates can reference it in future conversations.</p>
          <div className="flex items-center gap-3">
            <button type="button" className="rounded-full bg-[var(--teal)] px-5 py-2.5 font-sans text-[14px] font-medium text-white">Add to Memory</button>
            <button type="button" onClick={onClose} className="font-mono text-[12px] uppercase tracking-[0.14em] text-[var(--text-muted)] hover:text-[var(--text-default)]">Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Evidence Blocks ──────────────────────────────────────────────────────────

function EvidenceBlock({ evidence }: { evidence: Suggestion["evidence"] }) {
  if (evidence.type === "merge_conflict") return (
    <div className="mt-3 rounded-md p-3 space-y-2" style={{ background: "var(--bg-inset)" }}>
      {evidence.prs.map((pr) => (
        <div key={pr.number} className="flex items-center gap-2 text-sm">
          <GitMerge size={13} style={{ color: "var(--text-muted)", flexShrink: 0 }} />
          <span className="font-mono text-xs" style={{ color: "#C84A1F" }}>#{pr.number}</span>
          <span className="flex-1 truncate text-[14px]" style={{ color: "var(--text-default)" }}>{pr.title}</span>
          <span className="font-mono text-xs flex-shrink-0" style={{ color: "var(--text-muted)" }}>{pr.author}</span>
        </div>
      ))}
      <div className="flex flex-wrap gap-1 pt-2" style={{ borderTop: "1px solid var(--border-divider)" }}>
        <span className="text-xs flex-shrink-0" style={{ color: "var(--text-muted)" }}>Both touch:</span>
        {evidence.overlappingFiles.map((f) => (
          <span key={f} className="font-mono text-[12px] px-1.5 py-0.5 rounded" style={{ background: "var(--bg-hover)", color: "var(--text-default)" }}>{f}</span>
        ))}
      </div>
    </div>
  );

  if (evidence.type === "spec_drift") return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      {[{ label: "PRD says", quote: evidence.docQuote, source: evidence.docSource, col: "#2A9D8F" },
        { label: "Reality is", quote: evidence.realityQuote, source: evidence.realitySource, col: "#C84A4A" }].map(({ label, quote, source, col }) => (
        <div key={label} className="rounded-md p-3" style={{ background: "var(--bg-inset)" }}>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] mb-1" style={{ color: col }}>{label}</p>
          <p className="text-[12px] italic leading-relaxed" style={{ color: "var(--text-default)" }}>{quote}</p>
          <p className="font-mono text-[11px] mt-1.5" style={{ color: "var(--text-muted)" }}>{source}</p>
        </div>
      ))}
    </div>
  );

  if (evidence.type === "stalled") return (
    <div className="mt-3 flex items-center gap-3 rounded-md p-3" style={{ background: "var(--bg-inset)" }}>
      <div className="flex-1 min-w-0">
        <p className="font-mono text-xs" style={{ color: "#C84A1F" }}>PR #{evidence.pr.number}</p>
        <p className="text-[14px] truncate" style={{ color: "var(--text-default)" }}>{evidence.pr.title}</p>
      </div>
      <div className="flex-shrink-0 text-right">
        <p className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>No activity</p>
        <p className="font-mono text-xs" style={{ color: "#C84A4A" }}>{evidence.lastActivityDays}d ago</p>
        <p className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>blocked: {evidence.blockedOn}</p>
      </div>
    </div>
  );

  if (evidence.type === "reviewer") return (
    <div className="mt-3 rounded-md p-3 space-y-2" style={{ background: "var(--bg-inset)" }}>
      <p className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>PR #{evidence.pr.number} — suggested reviewers:</p>
      {evidence.suggestions.map((s) => (
        <div key={s.name} className="flex items-center gap-2">
          <Avatar seed={s.name} size={20} name={s.name} />
          <div className="min-w-0 flex-1">
            <span className="text-[13px] font-medium" style={{ color: "var(--text-default)" }}>{s.name}</span>
            <span className="ml-2 text-[12px]" style={{ color: "var(--text-muted)" }}>{s.reason}</span>
          </div>
        </div>
      ))}
    </div>
  );

  if (evidence.type === "decision_conflict") return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      {[{ label: evidence.slackSource, quote: evidence.slackQuote, col: "#7C6FD9" },
        { label: evidence.codeSource, quote: evidence.codeQuote, col: "#C84A4A" }].map(({ label, quote, col }) => (
        <div key={label} className="rounded-md p-3" style={{ background: "var(--bg-inset)" }}>
          <p className="font-mono text-[10px] uppercase tracking-[0.1em] mb-1" style={{ color: col }}>{label}</p>
          <p className="text-[12px] italic leading-relaxed" style={{ color: "var(--text-default)" }}>{quote}</p>
        </div>
      ))}
    </div>
  );

  if (evidence.type === "coverage_gap") return (
    <div className="mt-3 rounded-md p-3" style={{ background: "var(--bg-inset)" }}>
      <p className="font-mono text-[11px] mb-1" style={{ color: "var(--text-muted)" }}>{evidence.docSection}</p>
      <div className="flex items-center gap-4">
        <div><p className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>INACTIVE</p><p className="font-mono text-xs" style={{ color: "#C84A4A" }}>{evidence.inactivityDays} days</p></div>
        {evidence.scopedSprint && <div><p className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>SCOPED SPRINT</p><p className="font-mono text-xs" style={{ color: "var(--text-default)" }}>Sprint {evidence.scopedSprint} (now: {evidence.currentSprint})</p></div>}
      </div>
    </div>
  );

  return null;
}

// ─── Suggestion Card ──────────────────────────────────────────────────────────

function SuggestionCard({
  suggestion,
  onDismiss,
  pulseVersion,
  pulseIndex
}: {
  suggestion: Suggestion;
  onDismiss: (id: string) => void;
  pulseVersion: number;
  pulseIndex: number;
}) {
  const navigate = useNavigate();
  const [showConfirm, setShowConfirm] = useState(false);
  const cfg = CAT_CONFIG[suggestion.category];
  const Icon = cfg.Icon;

  const handlePrimary = () => {
    if (!suggestion.primaryAction.target) return;
    if (suggestion.primaryAction.label === "PROMOTE TO TIMELINE") {
      navigate(`/timeline?addEvent=1&title=${encodeURIComponent(suggestion.title)}&description=${encodeURIComponent(suggestion.description)}&source=socrates`);
      return;
    }
    navigate(suggestion.primaryAction.target);
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{
        opacity: 1,
        y: 0,
        boxShadow: pulseVersion > 0
          ? ["0 0 0 0 rgba(200,74,31,0)", "0 0 0 3px rgba(200,74,31,0.35)", "0 0 0 0 rgba(200,74,31,0)"]
          : "0 0 0 0 rgba(200,74,31,0)"
      }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.25, delay: pulseVersion > 0 ? pulseIndex * 0.08 : 0 }}
      className="card-hover relative rounded-xl pl-4 pr-5 py-4"
      style={{ background: "var(--bg-card)", border: "1px solid var(--border-soft)" }}
    >
      {/* Left accent bar */}
      <div className="absolute left-0 top-3 bottom-3 w-[3px] rounded-r" style={{ background: cfg.color }} />

      {/* Top row */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <Icon size={13} style={{ color: cfg.color }} />
          <span className="font-mono text-[10px] uppercase tracking-[0.14em]" style={{ color: cfg.color }}>{cfg.label}</span>
        </div>
        <div className="flex items-center gap-2">
          {suggestion.severity === "high" && (
            <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded-full" style={{ background: "var(--tint-red)", color: "var(--red)" }}>HIGH</span>
          )}
          <span className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>Detected {suggestion.detectedAt}</span>
        </div>
      </div>

      <h3 className="text-[15px] font-medium" style={{ color: "var(--text-default)" }}>{suggestion.title}</h3>
      <p className="text-[13px] mt-1 line-clamp-3 leading-relaxed" style={{ color: "var(--text-muted)" }}>{suggestion.description}</p>

      <EvidenceBlock evidence={suggestion.evidence} />

      {/* Action row */}
      <div className="flex items-center justify-between mt-3.5 pt-3" style={{ borderTop: "1px solid var(--border-divider)" }}>
        <div className="flex items-center gap-3">
          {suggestion.primaryAction.target ? (
            <button type="button" onClick={handlePrimary}
              className="rounded-full px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-opacity hover:opacity-80"
              style={suggestion.primaryAction.variant === "terracotta-filled" ? { background: "var(--terracotta)", color: "var(--text-inverse)" } : { border: "1px solid var(--border-stronger)", color: "var(--text-default)", background: "transparent" }}>
              {suggestion.primaryAction.label}
            </button>
          ) : (
            <button type="button"
              className="rounded-full px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em]"
              style={{ border: "1px solid var(--border-stronger)", color: "var(--text-default)", background: "transparent" }}>
              {suggestion.primaryAction.label}
            </button>
          )}
          <button type="button" onClick={() => navigate(`/socrates?prefill=${encodeURIComponent(suggestion.title)}`)}
            className="font-mono text-[10px] uppercase tracking-[0.12em] transition-colors"
            style={{ color: "var(--text-muted)" }}>
            ASK SOCRATES
          </button>
        </div>

        {showConfirm ? (
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px]" style={{ color: "var(--text-muted)" }}>Dismiss?</span>
            <button type="button" onClick={() => setShowConfirm(false)} className="font-mono text-[10px] uppercase tracking-[0.1em]" style={{ color: "var(--text-muted)" }}>Cancel</button>
            <button type="button" onClick={() => onDismiss(suggestion.id)}
              className="font-mono text-[10px] uppercase tracking-[0.1em] rounded-full px-2.5 py-1"
              style={{ background: "var(--tint-red)", color: "var(--red)" }}>Confirm</button>
          </div>
        ) : (
          <button type="button" onClick={() => setShowConfirm(true)}
            className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors hover:opacity-80"
            style={{ color: "var(--text-faint)" }}>
            <X size={11} /> DISMISS
          </button>
        )}
      </div>
    </motion.article>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function SuggestionsPage() {
  const [searchParams] = useSearchParams();
  const prefersReducedMotion = useReducedMotion();
  const [heroVisible, setHeroVisible] = useState(() => {
    if (typeof window === "undefined") return false;
    return !prefersReducedMotion && sessionStorage.getItem(SESSION_KEY) !== "true";
  });
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => {
    if (typeof window === "undefined") return new Set();
    try {
      return new Set(JSON.parse(sessionStorage.getItem(DISMISSED_KEY) ?? "[]") as string[]);
    } catch {
      return new Set();
    }
  });
  const [activeFilter, setActiveFilter] = useState<SuggestionCategory | "all">(() => {
    const cat = searchParams.get("category");
    return isSuggestionCategory(cat) ? cat : "all";
  });
  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshLabel, setRefreshLabel] = useState("ANALYZED 4 MIN AGO");
  const [deepResearchOpen, setDeepResearchOpen] = useState(false);
  const [deepResearchMinimized, setDeepResearchMinimized] = useState(false);
  const [deepResearchElapsed, setDeepResearchElapsed] = useState(252);

  useEffect(() => { setSuggestions(getSuggestions()); }, []);

  useEffect(() => {
    if (!prefersReducedMotion) return;
    sessionStorage.setItem(SESSION_KEY, "true");
    setHeroVisible(false);
  }, [prefersReducedMotion]);

  useEffect(() => {
    const cat = searchParams.get("category");
    if (isSuggestionCategory(cat)) setActiveFilter(cat);
  }, [searchParams]);

  useEffect(() => {
    sessionStorage.setItem(DISMISSED_KEY, JSON.stringify(Array.from(dismissedIds)));
  }, [dismissedIds]);

  const handleHeroDone = () => {
    sessionStorage.setItem(SESSION_KEY, "true");
    setHeroVisible(false);
  };

  const handleDismiss = (id: string) => {
    setDismissedIds((prev) => new Set([...prev, id]));
  };

  const handleRefresh = () => {
    setRefreshKey((k) => k + 1);
    setRefreshLabel("ANALYZED JUST NOW");
  };

  const activeSuggestions = suggestions.filter((s) => !dismissedIds.has(s.id));

  const categoriesWithSuggestions = useMemo(() => {
    const counts = new Map<SuggestionCategory, number>();
    activeSuggestions.forEach((s) => counts.set(s.category, (counts.get(s.category) ?? 0) + 1));
    return Array.from(counts.entries()).map(([key, count]) => ({ key, count, ...CAT_CONFIG[key] }));
  }, [activeSuggestions]);

  const filtered = activeFilter === "all" ? activeSuggestions : activeSuggestions.filter((s) => s.category === activeFilter);

  if (heroVisible) {
    return (
      <main className="h-full" style={{ background: "var(--bg-page)" }}>
        <AnimatePresence>
          <SuggestionsHero onDone={handleHeroDone} />
        </AnimatePresence>
      </main>
    );
  }

  return (
    <motion.main
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="h-full overflow-y-auto px-8 py-7"
      style={{ background: "var(--bg-page)" }}
    >
      {/* Header */}
      <header className="mb-6 flex items-start justify-between">
        <div>
          <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-[#C84A1F]">Suggestions</p>
          <h1 className="mt-1.5 font-sans text-[38px] font-medium leading-none tracking-tight" style={{ color: "var(--text-default)" }}>
            What Socrates noticed
          </h1>
          <div className="mt-2 flex flex-col gap-1">
            <div className="h-[3px] w-16 rounded-full bg-[#C84A1F]" />
            <div className="h-[3px] w-8 rounded-full" style={{ background: "var(--border-soft)" }} />
          </div>
          <p className="mt-2 font-sans text-[14px]" style={{ color: "var(--text-muted)" }}>
            Eight categories scanned. Only what needs attention now is shown.
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em]" style={{ color: "var(--text-muted)" }}>
          <span>12 SOURCES · {refreshLabel}</span>
          <motion.button
            type="button"
            onClick={handleRefresh}
            whileTap={{ rotate: 360 }}
            transition={{ duration: 0.4 }}
            className="transition-colors hover:text-[#C84A1F]"
          >
            <RotateCw size={13} strokeWidth={1.8} />
          </motion.button>
        </div>
      </header>

      <DeepResearchBanner
        onRun={() => {
          setDeepResearchOpen(true);
          setDeepResearchMinimized(false);
        }}
      />

      {/* Filter bar */}
      <div className="mb-5 flex gap-1.5 overflow-x-auto pb-1">
        <button type="button" onClick={() => setActiveFilter("all")}
          className="flex-shrink-0 rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors"
          style={activeFilter === "all" ? { background: "var(--tint-terracotta)", color: "#C84A1F", border: "1px solid transparent" } : { background: "var(--bg-card)", color: "var(--text-muted)", border: "1px solid var(--border-soft)" }}>
          ALL · {activeSuggestions.length}
        </button>
        {categoriesWithSuggestions.map(({ key, count, label, color, tint }) => (
          <button key={key} type="button" onClick={() => setActiveFilter(key)}
            className="flex-shrink-0 rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors"
            style={activeFilter === key ? { background: tint, color, border: "1px solid transparent" } : { background: "var(--bg-card)", color: "var(--text-muted)", border: "1px solid var(--border-soft)" }}>
            {label.toUpperCase()} · {count}
          </button>
        ))}
      </div>

      {/* Cards */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-24">
          <CheckCircle2 size={48} strokeWidth={1.4} style={{ color: "#2A9D8F" }} />
          <p className="font-sans text-xl font-medium" style={{ color: "var(--text-default)" }}>All clear</p>
          <p className="font-sans text-[14px]" style={{ color: "var(--text-muted)" }}>Socrates has nothing to flag right now. Project is in good shape.</p>
          <button type="button" onClick={() => { setDismissedIds(new Set()); setActiveFilter("all"); }}
            className="rounded-full border px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors hover:text-[#C84A1F]"
            style={{ borderColor: "#C84A1F", color: "#C84A1F", background: "transparent" }}>
            Run Another Scan
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <AnimatePresence mode="popLayout">
            {filtered.map((s) => (
              <SuggestionCard key={s.id} suggestion={s} onDismiss={handleDismiss} pulseVersion={refreshKey} pulseIndex={filtered.indexOf(s)} />
            ))}
          </AnimatePresence>
        </div>
      )}

      <DeepResearchModal
        open={deepResearchOpen}
        minimized={deepResearchMinimized}
        onClose={() => {
          setDeepResearchOpen(false);
          setDeepResearchMinimized(false);
        }}
        onMinimize={() => setDeepResearchMinimized(true)}
        onElapsedChange={setDeepResearchElapsed}
      />
      <DeepResearchMinimizedPill
        visible={deepResearchOpen && deepResearchMinimized}
        elapsedSeconds={deepResearchElapsed}
        onView={() => setDeepResearchMinimized(false)}
      />
    </motion.main>
  );
}
