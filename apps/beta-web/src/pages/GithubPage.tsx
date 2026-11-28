import { motion } from "framer-motion";
import {
  CheckCircle2, Circle, CircleX, ExternalLink, GitBranch, GitMerge,
  GitPullRequest,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Avatar from "../components/ui/Avatar";
import type { GithubBranch, GithubCommit, GithubConflict, InFlightLane } from "../lib/mock/github";
import { getGithubData } from "../lib/mock/github";

const data = getGithubData();

// ─── Build Status Strip ───────────────────────────────────────────────────────

function BuildStatusStrip() {
  const b = data.buildStatus;
  return (
    <div className="rounded-xl mb-5 grid grid-cols-4 gap-px overflow-hidden" style={{ border: "1px solid var(--border-soft)" }}>
      {[
        { label: "MAIN BRANCH", icon: <CheckCircle2 size={14} className="text-[#2A9D8F] flex-shrink-0" />, value: "Passing", sub: `${b.mainBranch.lastCommitHash} · ${b.mainBranch.lastCommitAt}` },
        { label: "OPEN PRS", icon: <GitPullRequest size={14} style={{ color: "var(--text-muted)", flexShrink: 0 }} />, value: `${b.openPRs.total} open`, sub: `${b.openPRs.readyToMerge} ready to merge`, subColor: "#2A9D8F" },
        { label: "FAILING CHECKS", icon: b.failingChecks > 0 ? <CircleX size={14} className="text-[#C84A4A] flex-shrink-0" /> : <CheckCircle2 size={14} className="text-[#2A9D8F] flex-shrink-0" />, value: b.failingChecks > 0 ? `${b.failingChecks} failing` : "All passing", sub: "", valueColor: b.failingChecks > 0 ? "#C84A4A" : "#2A9D8F" },
        { label: "TEST COVERAGE", icon: <Circle size={14} style={{ color: "#2A9D8F", flexShrink: 0 }} />, value: `${b.testCoverage.current}%`, sub: `↑ ${b.testCoverage.delta}% this week`, subColor: "#2A9D8F" },
      ].map(({ label, icon, value, sub, subColor, valueColor }, i) => (
        <div key={i} className="flex items-center gap-2.5 px-5 py-3.5" style={{ background: "var(--bg-card)" }}>
          {icon}
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] mb-0.5" style={{ color: "var(--text-muted)" }}>{label}</p>
            <p className="font-sans text-[15px] font-medium" style={{ color: valueColor ?? "var(--text-default)" }}>{value}</p>
            {sub && <p className="font-mono text-[11px]" style={{ color: subColor ?? "var(--text-muted)" }}>{sub}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Conflict Watch Panel ─────────────────────────────────────────────────────

function ConflictWatchPanel({ conflictWatchRef, pulsing }: { conflictWatchRef: React.RefObject<HTMLDivElement>; pulsing: boolean }) {
  const navigate = useNavigate();
  if (!data.conflicts.length) return null;
  return (
    <motion.div
      ref={conflictWatchRef}
      animate={{ boxShadow: pulsing ? ["0 0 0 0 rgba(200,74,31,0)", "0 0 0 3px rgba(200,74,31,0.35)", "0 0 0 0 rgba(200,74,31,0)"] : "0 0 0 0 rgba(200,74,31,0)" }}
      transition={{ duration: 1.5 }}
      className="mb-5 rounded-xl p-5"
      style={{ background: "var(--tint-terracotta)", border: "1px solid rgba(200,74,31,0.25)" }}
    >
      <div className="flex items-center gap-2 mb-3">
        <GitMerge size={14} className="text-[#C84A1F]" />
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#C84A1F]">Conflict Watch</p>
      </div>
      <p className="font-sans text-[18px] font-medium mb-4" style={{ color: "var(--text-default)" }}>{data.conflicts.length} active conflict risks</p>
      <div className="flex flex-col gap-3">
        {data.conflicts.map((c: GithubConflict) => (
          <div key={c.id} className="card-hover rounded-lg p-4" style={{ background: "var(--bg-card)", border: "1px solid var(--border-soft)" }}>
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#C84A1F]">Merge Conflict Risk</span>
                <span className="w-2 h-2 rounded-full" style={{ background: c.severity === "high" ? "#C84A4A" : "#E5A663" }} />
              </div>
              <button type="button" onClick={() => navigate("/suggestions?category=merge_conflicts")}
                className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#C84A1F] hover:underline">
                VIEW ON SUGGESTIONS →
              </button>
            </div>
            <div className="flex flex-col gap-1.5 mb-3">
              {c.prs.map((pr) => (
                <div key={pr.number} className="flex items-center gap-2 text-[13px]">
                  <span className="font-mono text-[12px] text-[#C84A1F] flex-shrink-0">PR #{pr.number}</span>
                  <span className="font-mono text-[11px] flex-shrink-0" style={{ color: "var(--text-muted)" }}>{pr.author}</span>
                  <span className="truncate" style={{ color: "var(--text-default)" }}>{pr.title}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-1 pt-2.5" style={{ borderTop: "1px solid var(--border-divider)" }}>
              <span className="font-mono text-[11px] flex-shrink-0" style={{ color: "var(--text-muted)" }}>Both touch:</span>
              {c.overlappingFiles.map((f) => (
                <span key={f} className="font-mono text-[11px] px-1.5 py-0.5 rounded" style={{ background: "var(--bg-inset)", color: "var(--text-default)" }}>{f}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

// ─── PR Mini Card ─────────────────────────────────────────────────────────────

function PRMiniCard({ pr }: { pr: InFlightLane["prs"][0] }) {
  const statusColor = pr.status === "ready" ? "#2A9D8F" : pr.status === "draft" ? "var(--text-muted)" : pr.status === "stalled" ? "#E5A663" : "var(--text-default)";
  return (
    <div className="card-hover flex-shrink-0 rounded-md p-3 min-w-[220px] relative"
      style={{ background: "var(--bg-inset)", border: pr.hasConflict ? "1px solid rgba(200,74,31,0.3)" : "1px solid var(--border-soft)", borderLeft: pr.hasConflict ? "2px solid #C84A1F" : undefined }}>
      <div className="flex items-center justify-between mb-1">
        <span className="font-mono text-[11px] text-[#C84A1F]">PR #{pr.number}</span>
        <div className="flex items-center gap-1.5">
          {pr.hasConflict && <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 rounded-full" style={{ background: "var(--tint-terracotta)", color: "#C84A1F" }}>CONFLICT</span>}
          <span className="font-mono text-[10px] uppercase" style={{ color: statusColor }}>{pr.status}</span>
        </div>
      </div>
      <p className="text-[13px] font-medium line-clamp-1 mb-1.5" style={{ color: "var(--text-default)" }}>{pr.title}</p>
      <div className="flex items-center gap-2 font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
        {pr.additions > 0 && <span className="text-[#2A9D8F]">+{pr.additions}</span>}
        {pr.deletions > 0 && <span className="text-[#C84A4A]">-{pr.deletions}</span>}
        <span className="ml-auto">{pr.age}</span>
      </div>
    </div>
  );
}

// ─── In-Flight Swimlanes ──────────────────────────────────────────────────────

function InFlightPanel({ prRefMap }: { prRefMap: React.MutableRefObject<Map<number, HTMLDivElement>> }) {
  const totalPRs = data.inFlight.reduce((a, l) => a + l.prs.length, 0);
  return (
    <div className="rounded-xl mb-5 p-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border-soft)" }}>
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#C84A1F] mb-0.5">In Flight</p>
          <p className="font-sans text-[18px] font-medium" style={{ color: "var(--text-default)" }}>Active work by person</p>
        </div>
        <span className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>{data.inFlight.length} people · {totalPRs} PRs</span>
      </div>
      <div className="flex flex-col">
        {data.inFlight.map((lane: InFlightLane, i) => (
          <div key={lane.person.name} className="py-3" style={{ borderTop: i === 0 ? "none" : "1px solid var(--border-divider)" }}>
            <div className="flex items-center gap-3 mb-2">
              <Avatar seed={lane.person.name} size={28} name={lane.person.name} />
              <div className="flex-1 min-w-0">
                <p className="font-sans text-[14px] font-medium" style={{ color: "var(--text-default)" }}>{lane.person.name}</p>
                <p className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>{lane.prCount} PRs · last commit {lane.lastCommit}</p>
              </div>
              <div className="flex gap-1">
                {lane.prs.some((p) => p.hasConflict) && <div className="w-2 h-2 rounded-full bg-[#C84A4A]" title="Has conflict" />}
                {lane.prs.some((p) => p.status === "ready") && <div className="w-2 h-2 rounded-full bg-[#2A9D8F]" title="Ready" />}
              </div>
            </div>
            <div className="flex gap-2 overflow-x-auto pl-10 pb-1">
              {lane.prs.map((pr) => {
                return (
                  <div key={pr.number} ref={(el) => { if (el) prRefMap.current.set(pr.number, el); }}>
                    <PRMiniCard pr={pr} />
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Recent Activity Grid ─────────────────────────────────────────────────────

function OpenPRsCard() {
  const allPRs = data.inFlight.flatMap((l) => l.prs.map((pr) => ({ ...pr, author: l.person.name })));
  return (
    <div className="card-hover rounded-xl p-5 flex flex-col gap-0" style={{ background: "var(--bg-card)", border: "1px solid var(--border-soft)" }}>
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#C84A1F] mb-0.5">Open PRs</p>
      <p className="font-sans text-[16px] font-medium mb-3" style={{ color: "var(--text-default)" }}>{allPRs.length} pull requests</p>
      <div className="flex flex-col gap-0">
        {allPRs.slice(0, 5).map((pr, i) => (
          <div key={pr.number} className="flex items-start gap-2 py-2.5" style={{ borderTop: i === 0 ? "none" : "1px solid var(--border-divider)" }}>
            {pr.status === "ready" ? <CheckCircle2 size={13} className="text-[#2A9D8F] flex-shrink-0 mt-0.5" /> :
             pr.hasConflict ? <GitMerge size={13} className="text-[#C84A4A] flex-shrink-0 mt-0.5" /> :
             <Circle size={13} style={{ color: "var(--text-muted)", flexShrink: 0 }} className="mt-0.5" />}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[11px] text-[#C84A1F] flex-shrink-0">#{pr.number}</span>
                <p className="text-[13px] font-medium line-clamp-1" style={{ color: "var(--text-default)" }}>{pr.title}</p>
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                <span>{pr.author}</span>
                {pr.additions > 0 && <span className="text-[#2A9D8F]">+{pr.additions}</span>}
                {pr.deletions > 0 && <span className="text-[#C84A4A]">-{pr.deletions}</span>}
                <span className="ml-auto">{pr.age}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RecentCommitsCard() {
  return (
    <div className="card-hover rounded-xl p-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border-soft)" }}>
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#C84A1F] mb-0.5">Recent Commits</p>
      <div className="flex items-center gap-2 mb-3">
        <p className="font-sans text-[16px] font-medium" style={{ color: "var(--text-default)" }}>main</p>
        <span className="font-mono text-[10px] px-2 py-0.5 rounded-full" style={{ background: "var(--tint-terracotta)", color: "#C84A1F" }}>main</span>
      </div>
      <div className="flex flex-col gap-0">
        {data.recentCommits.map((c: GithubCommit, i) => (
          <div key={c.hash} className="flex items-start gap-2 py-2.5" style={{ borderTop: i === 0 ? "none" : "1px solid var(--border-divider)" }}>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-[#C84A1F] flex-shrink-0">{c.hash}</span>
                <p className="text-[13px] line-clamp-1" style={{ color: "var(--text-default)" }}>{c.message}</p>
              </div>
              <p className="font-mono text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>{c.author} · {c.age}</p>
            </div>
            {c.ci === "passing" ? <CheckCircle2 size={13} className="text-[#2A9D8F] flex-shrink-0 mt-0.5" /> : <CircleX size={13} className="text-[#C84A4A] flex-shrink-0 mt-0.5" />}
          </div>
        ))}
      </div>
    </div>
  );
}

function BranchesCard() {
  return (
    <div className="card-hover rounded-xl p-5" style={{ background: "var(--bg-card)", border: "1px solid var(--border-soft)" }}>
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#C84A1F] mb-0.5">Branches</p>
      <p className="font-sans text-[16px] font-medium mb-3" style={{ color: "var(--text-default)" }}>{data.branches.length} branches</p>
      <div className="flex flex-col gap-0">
        {data.branches.map((b: GithubBranch, i) => (
          <div key={b.name} className="flex items-center gap-2 py-2.5" style={{ borderTop: i === 0 ? "none" : "1px solid var(--border-divider)" }}>
            <GitBranch size={13} style={{ color: "var(--text-muted)", flexShrink: 0 }} />
            <div className="flex-1 min-w-0">
              <p className="font-mono text-[12px] truncate" style={{ color: "var(--text-default)" }}>{b.name}</p>
              {b.name !== "main" && (
                <p className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>{b.commitsAhead} ahead · {b.commitsBehind} behind · {b.author}</p>
              )}
            </div>
            <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: b.status === "active" ? "#2A9D8F" : "#E5A663" }} title={b.status} />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function GithubPage() {
  const [searchParams] = useSearchParams();
  const conflictWatchRef = useRef<HTMLDivElement>(null!);
  const prRefMap = useRef<Map<number, HTMLDivElement>>(new Map());
  const [conflictPulse, setConflictPulse] = useState(false);

  useEffect(() => {
    const prNum = searchParams.get("pr");
    const focus = searchParams.get("focus");
    if (prNum) {
      const el = prRefMap.current.get(Number(prNum));
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.style.outline = "2px solid #C84A1F";
          setTimeout(() => { el.style.outline = ""; }, 1500);
        }, 300);
      }
    }
    if (focus === "conflicts" && conflictWatchRef.current) {
      setTimeout(() => {
        conflictWatchRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        setConflictPulse(true);
        setTimeout(() => setConflictPulse(false), 1500);
      }, 200);
    }
  }, [searchParams]);

  return (
    <main className="h-full overflow-y-auto px-8 py-7" style={{ background: "var(--bg-page)" }}>
      {/* Header */}
      <header className="mb-6 flex items-start justify-between">
        <div>
          <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-[#C84A1F]">GitHub</p>
          <h1 className="mt-1.5 font-sans text-[38px] font-medium leading-none tracking-tight" style={{ color: "var(--text-default)" }}>Code status</h1>
          <div className="mt-2 flex flex-col gap-1">
            <div className="h-[3px] w-16 rounded-full bg-[#C84A1F]" />
            <div className="h-[3px] w-8 rounded-full" style={{ background: "var(--border-soft)" }} />
          </div>
          <p className="mt-2 font-sans text-[14px]" style={{ color: "var(--text-muted)" }}>
            Who's working on what — and where conflicts are brewing.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="font-mono text-[11px] uppercase tracking-[0.1em] px-3 py-1.5 rounded-full" style={{ background: "var(--bg-card)", border: "1px solid var(--border-soft)", color: "var(--text-default)" }}>
            orchestra-app/web ▾
          </span>
          <span className="font-mono text-[11px] px-2.5 py-1.5 rounded-full" style={{ background: "var(--tint-terracotta)", color: "#C84A1F" }}>main</span>
          <button type="button" onClick={() => window.open("https://github.com/orchestra-app/web", "_blank", "noopener,noreferrer")} className="transition-opacity hover:opacity-70" style={{ color: "var(--text-muted)" }} aria-label="Open mock GitHub repo">
            <ExternalLink size={14} strokeWidth={1.7} />
          </button>
        </div>
      </header>

      <BuildStatusStrip />
      <ConflictWatchPanel conflictWatchRef={conflictWatchRef} pulsing={conflictPulse} />
      <InFlightPanel prRefMap={prRefMap} />

      <div className="grid grid-cols-3 gap-5">
        <OpenPRsCard />
        <RecentCommitsCard />
        <BranchesCard />
      </div>
    </main>
  );
}
