import { AnimatePresence, motion } from "framer-motion";
import { Check, Info, X } from "lucide-react";
import { useEffect, useState } from "react";
import { TbBrain, TbDownload, TbLock } from "react-icons/tb";

// ─── Types ────────────────────────────────────────────────────────────────────

export type DeepResearchPhase = "configure" | "running" | "results";
type DeepOutputFormat = "Executive Summary" | "Full Report" | "Action Items Only";

// ─── Constants ────────────────────────────────────────────────────────────────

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
  { key: "github",   label: "GitHub",          detail: "orchestra-app/core",                                    enabled: true },
  { key: "slack",    label: "Slack",            detail: "#engineering, #product",                               enabled: true },
  { key: "calendar", label: "Google Calendar",  detail: "3 calendars",                                          enabled: true },
  { key: "docs",     label: "Uploaded docs",    detail: "4 documents",                                          enabled: true },
  { key: "web",      label: "Web search",       detail: "public context, industry benchmarks, competitor signals", enabled: true },
];

const DEEP_FINDINGS = [
  {
    category: "SPEC DRIFT", severity: "HIGH",
    title: "OAuth is shipping despite PRD saying v1 is magic-link only",
    description: "PR #47 introduces full OAuth with Google and GitHub providers. BloomFast PRD v2 §2.1 explicitly defers OAuth to v2 pending design review. Slack #engineering contains three messages treating OAuth as implementation detail rather than a product decision. This is either unauthorized scope expansion or the PRD is outdated, and it should be resolved before merge.",
    sources: "PR #47 · BloomFast PRD v2 · Slack #engineering 3 messages",
    color: "var(--purple)", tint: "var(--tint-purple)",
  },
  {
    category: "STALLED WORK", severity: "MEDIUM",
    title: "Driver assignment feature has been open for 11 days with no reviewer activity",
    description: "PR #43 has not received a requested review or substantive comment since it was opened. Karthik Ramesh is the last committer, but ownership is unclear in the uploaded engineering plan. Calendar shows no sprint review or driver assignment checkpoint scheduled this week. This is likely to slip unless a reviewer is assigned today.",
    sources: "GitHub PR #43 · Google Calendar · Slack #engineering",
    color: "var(--amber)", tint: "var(--tint-amber)",
  },
  {
    category: "COVERAGE GAP", severity: "HIGH",
    title: "Auth module has heavy engineering activity but weak documentation",
    description: "Forty percent of recent commits touch authentication, sessions, or middleware. The uploaded docs still describe the pre-refactor flow and contain no architecture diagram for token rotation. New contributors will not be able to reason about failure modes from Memory alone.",
    sources: "91 commits · Uploaded docs · Socrates Memory index",
    color: "var(--terracotta)", tint: "var(--tint-terracotta)",
  },
  {
    category: "DECISION CONFLICT", severity: "MEDIUM",
    title: "Pro tier code contradicts the May 12 Slack decision",
    description: "The #product thread on May 12 agreed that Pro tier work moves to v2. Commit a3f9c21 still includes Stripe Pro tier logic and annual pricing flags. The mismatch is now in main, which means future billing work may treat an unapproved tier as product truth.",
    sources: "Commit a3f9c21 · Slack #product · BloomFast PRD v2",
    color: "var(--purple)", tint: "var(--tint-purple)",
  },
];

const MARKET_CONTEXT = [
  {
    title: "OAuth vs magic-link adoption in B2B SaaS",
    body: "Magic-link remains a defensible v1 choice for focused beta launches because it reduces account-creation friction and support load. OAuth becomes more important once workspace switching, enterprise SSO expectations, and procurement review enter the funnel.",
  },
  {
    title: "FDE tooling market signal",
    body: "Three adjacent developer productivity tools added AI timeline or change-intelligence features in early 2025. The winning pattern is not a generic assistant; it is a system of record that can prove why a product decision changed.",
  },
  {
    title: "Developer-tool onboarding benchmarks",
    body: "Developer tools in this segment usually lose users when setup requires more than one external integration before value is visible. A guided first-run path that produces one useful Socrates finding from a single source would reduce activation risk.",
  },
];

const EXPANSION_OPPORTUNITIES = [
  "Your GitHub activity shows 40% of commits are in the auth module, but there is no current architecture diagram in uploaded docs. A Socrates-generated API map would reduce onboarding time.",
  "Slack contains several unresolved product decisions that never became Memory events. A weekly decision reconciliation scan could become a premium workflow for managers.",
  "The conflict watch data is strong enough to support proactive reviewer assignment. Connecting it to code ownership would make Suggestions feel less advisory and more operational.",
  "Calendar data shows sprint rituals, but Suggestions does not yet use meeting gaps as evidence. Missed reviews and missing checkpoints should become first-class risk signals.",
];

const RECOMMENDED_ACTIONS = [
  { priority: "IMMEDIATE",   action: "Resolve whether OAuth is in or out of v1 before PR #47 merges.", source: "PR #47 · PRD §2.1" },
  { priority: "IMMEDIATE",   action: "Assign Sarah Chen or Devraj Patel to review PR #43 today.", source: "GitHub PR #43 · ownership history" },
  { priority: "THIS WEEK",   action: "Generate and save an auth architecture map into Memory.", source: "91 commits · uploaded docs" },
  { priority: "THIS WEEK",   action: "Create a timeline event reconciling the Pro tier code with the May 12 decision.", source: "Slack #product · commit a3f9c21" },
  { priority: "THIS SPRINT", action: "Add a Driver Assignment checkpoint to the sprint calendar.", source: "Google Calendar · PRD §3.2" },
  { priority: "THIS SPRINT", action: "Turn reviewer suggestions into a one-click GitHub assignment action.", source: "GitHub file history · PR #47" },
];

function formatElapsed(totalSeconds: number) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

// ─── Results ──────────────────────────────────────────────────────────────────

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
          <h2 className="font-sans text-[30px] font-medium leading-none text-[var(--text-default)]">Deep Research Complete</h2>
          <p className="mt-2 font-mono text-[12px] text-[var(--text-muted)]">Analyzed 12 sources · 847 Slack messages · 91 commits · 4 docs · 38 web sources</p>
          <p className="mt-1 font-mono text-[12px] text-[var(--text-muted)]">Completed May 30 2026 · 18 min 4 sec</p>
        </div>
        <div className="mr-8 flex flex-shrink-0 items-center gap-2">
          <button type="button" disabled className="inline-flex items-center gap-2 rounded-full border border-[var(--teal)] px-4 py-2 font-sans text-[14px] text-[var(--teal)] transition-opacity hover:opacity-80">
            <TbDownload size={15} /> Report export unavailable
          </button>
          <button type="button" disabled className="inline-flex items-center gap-2 rounded-full bg-[var(--teal)] px-4 py-2 font-sans text-[14px] text-white transition-opacity hover:opacity-90">
            <TbBrain size={15} /> Memory save unavailable
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-7 py-6">
        <section>
          <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-[var(--teal)]">Executive Summary</p>
          <p className="mt-3 max-w-[920px] font-sans text-[15px] leading-7 text-[var(--text-default)]">
            Socrates finds the project healthy but carrying avoidable execution risk in auth, driver assignment, and product scope control. The strongest signal is spec drift: OAuth work is moving faster than the PRD and decision history allow. The second risk is review latency around driver assignment, which is now old enough to threaten sprint confidence. Fix those three items and the project returns to a clean operating rhythm.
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
            <button type="button" className="rounded-full bg-[var(--teal)] px-5 py-2.5 font-sans text-[14px] font-medium text-white transition-opacity hover:opacity-90">Add to Memory</button>
            <button type="button" onClick={onClose} className="font-mono text-[12px] uppercase tracking-[0.14em] text-[var(--text-muted)] hover:text-[var(--text-default)]">Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────

export function DeepResearchModal({
  demo = true,
  open,
  minimized,
  onClose,
  onMinimize,
  onElapsedChange,
}: {
  demo?: boolean;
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
  }, [open]); // eslint-disable-line

  useEffect(() => {
    if (phase !== "running" || !startedAt) return;
    const interval = window.setInterval(() => {
      onElapsedChange(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase, startedAt, onElapsedChange]);

  useEffect(() => {
    if (phase !== "running") return;
    const lineTimers = RESEARCH_LOG_LINES.map((_, i) =>
      window.setTimeout(() => setVisibleLines(i + 1), 250 + i * 520)
    );
    const progressTimers = [
      window.setTimeout(() => setProgress(9),   300),
      window.setTimeout(() => setProgress(24),  1200),
      window.setTimeout(() => setProgress(43),  2400),
      window.setTimeout(() => setProgress(66),  3700),
      window.setTimeout(() => setProgress(86),  5000),
      window.setTimeout(() => setProgress(100), 6100),
      window.setTimeout(() => setPhase("results"), 6900),
    ];
    return () => [...lineTimers, ...progressTimers].forEach(window.clearTimeout);
  }, [phase]);

  const runResearch = () => {
    setStartedAt(Date.now() - 252000);
    onElapsedChange(252);
    if (!demo) return;
    setPhase("running");
  };

  if (!open || minimized) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[500] flex items-center justify-center bg-black/55 px-6 py-6 backdrop-blur-[2px]"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      >
        <motion.section
          layout
          initial={{ opacity: 0, scale: 0.97, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 18 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="relative overflow-hidden rounded-2xl border bg-[var(--bg-elevated)] shadow-[var(--shadow-elevated)]"
          style={{
            borderColor: "var(--border-soft)",
            width:     phase === "results" ? "80vw"              : "min(720px, 92vw)",
            height:    phase === "results" ? "85vh"              : "auto",
            maxHeight: "85vh",
          }}
        >
          <button type="button" onClick={onClose} aria-label="Close" className="absolute right-5 top-5 z-10 text-[var(--text-muted)] hover:text-[var(--text-default)]">
            <X size={16} />
          </button>

          {/* ── Configure ── */}
          {phase === "configure" && (
            <div className="p-7">
              <p className="font-sans text-[19px] font-medium text-[var(--text-default)]">Configure your Deep Research</p>
              <p className="mt-1 font-sans text-[14px] text-[var(--text-muted)]">{demo ? "Demo only · Progress, sources and reports are simulated." : "Deep Research is not connected on this branch. Configure its backend before running company research."}</p>

              <div className="mt-6 space-y-5">
                <label className="block">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">Research focus</span>
                  <input
                    value={focus}
                    onChange={(e) => setFocus(e.target.value)}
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
                        onClick={() => setSources((cur) => cur.map((s) => s.key === source.key ? { ...s, enabled: !s.enabled } : s))}
                        className="flex w-full items-center gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-card)] px-3 py-2.5 text-left transition-colors hover:bg-[var(--bg-hover)]"
                      >
                        <span
                          className="flex h-5 w-5 items-center justify-center rounded-full border text-[var(--teal)]"
                          style={{ borderColor: source.enabled ? "var(--teal)" : "var(--border-stronger)", background: source.enabled ? "var(--tint-teal)" : "transparent" }}
                        >
                          {source.enabled && <Check size={12} strokeWidth={2.4} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-sans text-[14px] font-medium text-[var(--text-default)]">
                            {source.label} <span className="font-normal text-[var(--text-muted)]">— {source.detail}</span>
                          </span>
                        </span>
                        {source.key === "web" && (
                          <span className="relative" onMouseEnter={() => setShowWebTip(true)} onMouseLeave={() => setShowWebTip(false)}>
                            <Info size={14} className="text-[var(--text-muted)]" />
                            {showWebTip && (
                              <span className="absolute bottom-6 right-0 z-20 w-[300px] rounded-lg border border-[var(--border-soft)] bg-[var(--bg-elevated)] p-3 font-sans text-[12px] leading-relaxed text-[var(--text-muted)] shadow-[var(--shadow-elevated)]">
                                Socrates uses web search to contextualize your internal state against the current landscape. No internal data is sent externally.
                              </span>
                            )}
                          </span>
                        )}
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
                  {DEEP_RESEARCH_LIMIT_REACHED ? (
                    <span className="flex items-center gap-1.5 font-mono text-[12px] text-[var(--text-muted)]">
                      <TbLock size={13} /> Limit reached · resets {DEEP_RESEARCH_USAGE.resetLabel}
                    </span>
                  ) : (
                    <span className="font-mono text-[12px] text-[var(--text-muted)]">~15-20 min</span>
                  )}
                  <button
                    type="button"
                    onClick={runResearch}
                    disabled={!demo || DEEP_RESEARCH_LIMIT_REACHED}
                    className="rounded-full px-5 py-2.5 font-sans text-[15px] font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-55"
                    style={{ background: "var(--teal)" }}
                  >
                    Run Research
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── Running ── */}
          {phase === "running" && (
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
                        transition={{ duration: 0.18 }}
                        className="flex items-center gap-3 font-mono text-[14px]"
                        style={{ color: active ? "var(--text-default)" : "var(--text-muted)" }}
                      >
                        {active ? (
                          <motion.span
                            animate={{ rotate: 360 }}
                            transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }}
                            className="h-3.5 w-3.5 rounded-full border-2 border-[var(--teal)] border-t-transparent"
                          />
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
          )}

          {/* ── Results ── */}
          {phase === "results" && (
            <DeepResearchResults doneActions={doneActions} setDoneActions={setDoneActions} onClose={onClose} />
          )}
        </motion.section>
      </motion.div>
    </AnimatePresence>
  );
}

// ─── Minimized pill ───────────────────────────────────────────────────────────

export function DeepResearchMinimizedPill({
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
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 18 }}
          className="fixed bottom-6 right-6 z-[520] flex items-center gap-3 rounded-full bg-[#0a0a0a] px-4 py-3 shadow-[0_16px_48px_rgba(0,0,0,0.35)]"
        >
          <motion.span
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 0.85, ease: "linear" }}
            className="h-3.5 w-3.5 rounded-full border-2 border-[var(--teal)] border-t-transparent"
          />
          <span className="font-mono text-[13px] text-white">Deep Research running · {formatElapsed(elapsedSeconds)}</span>
          <button type="button" onClick={onView} className="font-mono text-[13px] text-[var(--teal)] hover:underline">View</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─── Trigger button (used in ChatInput) ──────────────────────────────────────

export function DeepResearchButton({ onClick }: { onClick: () => void }) {
  const percent = Math.min(100, (DEEP_RESEARCH_USAGE.used / DEEP_RESEARCH_USAGE.limit) * 100);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={DEEP_RESEARCH_LIMIT_REACHED}
      title={DEEP_RESEARCH_LIMIT_REACHED ? `Limit reached · resets ${DEEP_RESEARCH_USAGE.resetLabel}` : "Run Deep Research (~15-20 min)"}
      className="group flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 transition-all disabled:cursor-not-allowed disabled:opacity-50"
      style={{
        borderColor: "var(--border-soft)",
        background: "var(--bg-card)",
      }}
      onMouseEnter={(e) => { if (!DEEP_RESEARCH_LIMIT_REACHED) { e.currentTarget.style.borderColor = "var(--teal)"; } }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--border-soft)"; }}
    >
      <TbBrain size={14} style={{ color: "var(--teal)" }} />
      <span className="font-mono text-[11px] uppercase tracking-[0.12em]" style={{ color: "var(--text-muted)" }}>
        Deep Research
      </span>
      {/* usage pip */}
      <span className="ml-0.5 h-1 w-8 overflow-hidden rounded-full bg-[var(--bg-hover)]">
        <span className="block h-full rounded-full bg-[var(--teal)]" style={{ width: `${percent}%` }} />
      </span>
    </button>
  );
}
