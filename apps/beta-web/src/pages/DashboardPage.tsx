import { AnimatePresence, motion } from "framer-motion";
import {
  Brain,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  GitBranch,
  GitCommit,
  GitPullRequest,
  Hash,
  MessageSquare,
  RefreshCw,
  Users,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { SiGithub, SiGooglecalendar, SiSlack } from "react-icons/si";
import { useNavigate } from "react-router-dom";
import Avatar from "../components/ui/Avatar";
import type {
  ActivityItem,
  CalendarEvent,
  DashboardStat,
  GitCommit as GitCommitType,
  RecentChange,
  SlackMessage,
  SocratesQuery,
  Subscription,
  TeamMember,
} from "../lib/types/dashboard";
import {
  getActivityFeed,
  getCalendarEvents,
  getDashboardStats,
  getGithubPreview,
  getRecentChanges,
  getRecentSocratesQueries,
  getSlackPreview,
  getSubscriptions,
  getTeam,
} from "../lib/mock/dashboard";

const CARD = "card-hover rounded-xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-6";
const EYEBROW = "font-mono text-[11px] uppercase tracking-[0.18em] text-[#C84A1F]";
const EYEBROW_MUTED = "font-mono text-[11px] uppercase tracking-[0.18em] text-[#8A8378]";
const TEAL_LINK = "font-mono text-[10px] uppercase tracking-[0.16em] text-[#2A9D8F] hover:underline cursor-pointer";

const MONTH_NAMES = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
const TODAY = { year: 2026, month: 3, day: 22 }; // April 22 2026

// Events only exist for April 2026 in mock data
const CAL_DAY_EVENTS: Record<number, { title: string; time: string; duration?: string }[]> = {
  8:  [{ title: "BloomFast Standup", time: "9:00 AM", duration: "15 min" }],
  10: [{ title: "Design Review", time: "2:00 PM" }],
  14: [{ title: "Sprint Planning", time: "10:00 AM", duration: "2h" }],
  15: [{ title: "BloomFast Standup", time: "9:00 AM", duration: "15 min" }],
  17: [{ title: "Demo Day", time: "3:00 PM", duration: "1h" }, { title: "Team sync", time: "4:30 PM" }],
  22: [{ title: "BloomFast Standup", time: "9:00 AM", duration: "15 min" }, { title: "Sprint Review", time: "11:00 AM" }],
  24: [{ title: "Design Review w/ Sarah", time: "2:00 PM" }],
  29: [{ title: "Sprint Planning", time: "11:00 AM", duration: "2h" }],
};

const SUB_URLS: Record<string, string> = {
  "1": "https://aws.amazon.com",
  "2": "https://supabase.com",
  "3": "https://stripe.com",
  "4": "https://firebase.google.com",
  "5": "https://vercel.com",
  "6": "https://sentry.io",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getMonthGrid(year: number, month: number) {
  const firstDay = new Date(year, month, 1).getDay();
  const offset = (firstDay + 6) % 7; // Monday-based
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const grid: number[] = [];
  for (let i = 0; i < offset; i++) grid.push(0);
  for (let d = 1; d <= daysInMonth; d++) grid.push(d);
  while (grid.length % 7 !== 0) grid.push(0);
  return grid;
}

function useCountUp(target: string, duration = 700) {
  const match = target.match(/\d+/);
  const endNum = match ? parseInt(match[0], 10) : null;
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    if (endNum === null) return;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setCurrent(Math.round(eased * endNum));
      if (t < 1) requestAnimationFrame(tick);
      else setCurrent(endNum);
    };
    requestAnimationFrame(tick);
  }, []); // eslint-disable-line
  if (endNum === null) return target;
  return target.replace(match![0], String(current));
}

// ─── Sparkline ────────────────────────────────────────────────────────────────

function Sparkline({ data, color }: { data: number[]; color: string }) {
  const W = 200;
  const H = 32;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => ({
    x: (i / (data.length - 1)) * W,
    y: H - 4 - ((v - min) / range) * (H - 8),
  }));
  const pathD = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x},${p.y}`).join(" ");
  const fillD = `${pathD} L ${W},${H} L 0,${H} Z`;
  const last = pts[pts.length - 1];
  const pct = Math.round(((data[data.length - 1] - data[0]) / data[0]) * 100);
  const isUp = pct >= 0;
  const gradId = `spark-${color.replace("#", "")}`;

  return (
    <div className="mt-3">
      <p className="mb-1 text-right font-mono text-[9px]" style={{ color: isUp ? "#2A9D8F" : "#C84A1F" }}>
        {isUp ? "↑" : "↓"} {Math.abs(pct)}% vs last week
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" height={H}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.1} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <path d={fillD} fill={`url(#${gradId})`} />
        <path d={pathD} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={last.x} cy={last.y} r={3} fill={color} />
      </svg>
    </div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

const STAT_ICONS = [GitPullRequest, MessageSquare, GitCommit, Users];

function StatCard({ stat, index }: { stat: DashboardStat; index: number }) {
  const navigate = useNavigate();
  const Icon = STAT_ICONS[index] ?? GitPullRequest;
  const displayed = useCountUp(stat.value);

  return (
    <div
      className={`${CARD} group flex cursor-pointer flex-col transition-all duration-150 hover:-translate-y-px hover:shadow-[0_4px_16px_rgba(0,0,0,0.06)]`}
      onClick={() => navigate(stat.route)}
    >
      <div className="flex items-start justify-between">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg" style={{ background: stat.iconBg }}>
          <Icon size={18} strokeWidth={1.7} style={{ color: stat.iconColor }} />
        </div>
        <ExternalLink size={12} strokeWidth={1.7} className="mt-1 opacity-0 transition-opacity duration-150 group-hover:opacity-40" style={{ color: stat.iconColor }} />
      </div>
      <p className="mt-3 font-sans text-[28px] font-medium leading-none text-[#1A1714]">{displayed}</p>
      <p className={`mt-1 ${EYEBROW_MUTED}`}>{stat.label}</p>
      <Sparkline data={stat.trend} color={stat.iconColor} />
    </div>
  );
}

// ─── Mini Calendar ────────────────────────────────────────────────────────────

const CAL_HEADERS = ["M", "T", "W", "T", "F", "S", "S"];

function MiniCalendar({
  year, month, selectedDay, onSelect, onPrev, onNext,
}: {
  year: number; month: number; selectedDay: number;
  onSelect: (d: number) => void; onPrev: () => void; onNext: () => void;
}) {
  const grid = getMonthGrid(year, month);
  const isCurrentMonth = year === TODAY.year && month === TODAY.month;
  const hasEventsForMonth = year === 2026 && month === 3;

  return (
    <div className="min-w-0 flex-1">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" onClick={onPrev} aria-label="Previous month" className="flex h-5 w-5 items-center justify-center rounded text-[var(--text-muted)] hover:text-[var(--text-default)]">
          <ChevronLeft size={12} strokeWidth={2} />
        </button>
        <p className={`text-center text-[10px] ${EYEBROW_MUTED}`}>{MONTH_NAMES[month]} {year}</p>
        <button type="button" onClick={onNext} aria-label="Next month" className="flex h-5 w-5 items-center justify-center rounded text-[var(--text-muted)] hover:text-[var(--text-default)]">
          <ChevronRight size={12} strokeWidth={2} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-y-0.5">
        {CAL_HEADERS.map((h, i) => (
          <div key={i} className="flex h-6 items-center justify-center font-mono text-[10px] text-[var(--text-muted)]">{h}</div>
        ))}
        {grid.map((day, i) => {
          if (day === 0) return <div key={i} />;
          const isToday = isCurrentMonth && day === TODAY.day;
          const isSelected = day === selectedDay;
          const eventCount = hasEventsForMonth ? (CAL_DAY_EVENTS[day]?.length ?? 0) : 0;

          let circleClass = "flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px] text-[var(--text-default)] transition-colors hover:bg-[var(--bg-hover)]";
          if (isSelected) {
            circleClass = "flex h-6 w-6 items-center justify-center rounded-full bg-[var(--teal)] font-mono text-[11px] font-medium text-white";
          } else if (isToday) {
            circleClass = "flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px] text-[var(--teal)] ring-1 ring-[var(--teal)] transition-colors hover:bg-[var(--tint-teal)]";
          }

          return (
            <div key={i} className="relative flex h-6 items-center justify-center">
              <button type="button" className={circleClass} onClick={() => onSelect(day)} aria-label={`Select ${MONTH_NAMES[month]} ${day}, ${year}`}>{day}</button>
              {eventCount === 1 && (
                <span className="pointer-events-none absolute bottom-0 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[var(--terracotta)]" />
              )}
              {eventCount >= 2 && (
                <div className="pointer-events-none absolute bottom-0 left-1/2 flex -translate-x-1/2 gap-[2px]">
                  <span className="h-1 w-1 rounded-full bg-[var(--terracotta)]" />
                  <span className="h-1 w-1 rounded-full bg-[var(--terracotta)]" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Team Card ────────────────────────────────────────────────────────────────

function TeamCard({ members }: { members: TeamMember[] }) {
  const navigate = useNavigate();
  const managers = members.filter((m) => m.role === "manager").length;
  const devs = members.filter((m) => m.role === "dev").length;
  const clients = members.filter((m) => m.role === "client").length;
  const total = members.length || 1;

  const [calYear, setCalYear] = useState(TODAY.year);
  const [calMonth, setCalMonth] = useState(TODAY.month);
  const [selectedDay, setSelectedDay] = useState(TODAY.day);

  const isSelectedToday = calYear === TODAY.year && calMonth === TODAY.month && selectedDay === TODAY.day;
  const hasEventsForMonth = calYear === 2026 && calMonth === 3;
  const selectedEvents = hasEventsForMonth ? (CAL_DAY_EVENTS[selectedDay] ?? []) : [];
  const dayLabel = isSelectedToday
    ? "TODAY"
    : new Date(calYear, calMonth, selectedDay).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }).toUpperCase();

  const prevMonth = () => {
    if (calMonth === 0) { setCalYear(y => y - 1); setCalMonth(11); } else setCalMonth(m => m - 1);
    setSelectedDay(1);
  };
  const nextMonth = () => {
    if (calMonth === 11) { setCalYear(y => y + 1); setCalMonth(0); } else setCalMonth(m => m + 1);
    setSelectedDay(1);
  };

  return (
    <div className={`${CARD} col-span-8 flex flex-col gap-5`}>
      <div className="flex items-center justify-between">
        <p className={EYEBROW}>Team</p>
        <button type="button" onClick={() => navigate("/connectors?focus=team")} className={TEAL_LINK}>MANAGE →</button>
      </div>

      <div className="flex items-center gap-6">
        <div className="flex items-center">
          {members.map((m, i) => (
            <div key={m.id} aria-label={m.name} className="rounded-full ring-2 ring-[var(--bg-card)]" style={{ marginLeft: i === 0 ? 0 : -10, zIndex: 20 - i }}>
              <Avatar seed={m.name} size={36} name={m.name} />
            </div>
          ))}
          {[0, 1].map((i) => (
            <div key={`add-${i}`} className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border-2 border-dashed border-[#E8E0D3] font-mono text-[11px] text-[#8A8378]" style={{ marginLeft: -10, zIndex: 14 - i }}>+</div>
          ))}
        </div>
        <div>
          <p className="font-sans text-2xl font-medium text-[#1A1714]">{members.length}</p>
          <p className={EYEBROW_MUTED}>CURRENT TEAM SIZE</p>
        </div>
        <div className="flex-1">
          <div className="flex h-2 w-full overflow-hidden rounded-full">
            <div className="bg-[#7C6FD9]" style={{ width: `${(managers / total) * 100}%` }} />
            <div className="bg-[#2A9D8F]" style={{ width: `${(devs / total) * 100}%` }} />
            <div className="bg-[#E5A663]" style={{ width: `${(clients / total) * 100}%` }} />
          </div>
          <div className="mt-2 flex gap-4">
            {[{ color: "#7C6FD9", label: "MANAGERS" }, { color: "#2A9D8F", label: "DEVS" }, { color: "#E5A663", label: "CLIENTS" }].map(({ color, label }) => (
              <div key={label} className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
                <span className={EYEBROW_MUTED}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="h-px bg-[#F2EDE6]" />

      <div className="flex gap-6">
        <MiniCalendar year={calYear} month={calMonth} selectedDay={selectedDay} onSelect={setSelectedDay} onPrev={prevMonth} onNext={nextMonth} />
        <div className="w-px bg-[#F2EDE6]" />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <p className={EYEBROW}>{dayLabel}</p>
          {selectedEvents.length > 0 ? (
            selectedEvents.map((ev, i) => (
              <div key={i} className="flex items-center gap-3 rounded-lg border border-[#E8E0D3] p-3">
                <span className="h-2 w-2 flex-shrink-0 rounded-full bg-[#2A9D8F]" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-[11px] text-[#8A8378]">{ev.time}</span>
                    <span className="truncate font-sans text-[13px] font-medium text-[#1A1714]">{ev.title}</span>
                  </div>
                </div>
                {ev.duration && <span className="flex-shrink-0 rounded-full bg-[#F2EDE6] px-2 py-0.5 font-mono text-[10px] text-[#5A5450]">{ev.duration}</span>}
              </div>
            ))
          ) : (
            <p className="font-sans text-[12px] text-[#8A8378]">No meetings on this day</p>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Recent Changes ───────────────────────────────────────────────────────────

function RecentChangesCard({ changes }: { changes: RecentChange[] }) {
  const navigate = useNavigate();
  return (
    <div className={`${CARD} col-span-4 flex flex-col gap-4`}>
      <div className="flex items-center justify-between">
        <p className={EYEBROW}>Recent Changes</p>
        <button type="button" onClick={() => navigate("/timeline")} className={TEAL_LINK}>VIEW ALL →</button>
      </div>
      <div className="flex flex-col gap-2">
        {changes.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => navigate(`/timeline?event=${c.id}`)}
            className="flex items-start gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-[#FAF7F1]"
          >
            <div
              className="mt-1 w-[3px] flex-shrink-0 self-stretch rounded-full"
              style={{ background: c.status === "accepted" ? `linear-gradient(to bottom, #2A9D8F, rgba(42,157,143,0.7))` : `linear-gradient(to bottom, #C84A1F, rgba(200,74,31,0.7))`, minHeight: 36 }}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-sans text-[13px] font-medium leading-snug text-[#1A1714]">{c.title}</p>
              <p className="mt-0.5 font-mono text-[10px] text-[#8A8378]">{c.timeAgo}</p>
            </div>
            <span
              className="mt-0.5 flex-shrink-0 rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em]"
              style={c.status === "accepted" ? { background: "rgba(42,157,143,0.08)", color: "#2A9D8F" } : { background: "rgba(200,74,31,0.08)", color: "#C84A1F" }}
            >
              {c.status}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Integration Cards ────────────────────────────────────────────────────────

function CalendarCard({ events }: { events: CalendarEvent[] }) {
  const navigate = useNavigate();
  return (
    <div className={`${CARD} col-span-4 flex flex-col gap-4`}>
      <button type="button" onClick={() => navigate("/connectors?focus=calendar")} className="flex items-center gap-2 hover:opacity-80 transition-opacity text-left">
        <SiGooglecalendar size={14} color="#4285F4" />
        <p className={EYEBROW_MUTED}>Google Calendar</p>
      </button>
      <div className="flex items-center justify-between">
        <p className="font-sans text-[14px] font-medium text-[#1A1714]">Upcoming</p>
      </div>
      <div className="flex flex-col gap-2">
        {events.map((e) => (
          <div key={e.id} className="flex items-center gap-3">
            <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[#2A9D8F]" />
            <p className="flex-1 truncate font-sans text-[13px] font-medium text-[#1A1714]">{e.title}</p>
            <div className="flex-shrink-0 text-right">
              <p className="font-mono text-[10px] uppercase text-[#8A8378]">{e.day}</p>
              <p className="font-mono text-[11px] text-[#5A5450]">{e.time}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SlackCard({ messages }: { messages: SlackMessage[] }) {
  const navigate = useNavigate();
  return (
    <div className={`${CARD} col-span-4 flex flex-col gap-4`}>
      <button type="button" onClick={() => navigate("/connectors?focus=slack")} className="flex items-center gap-2 hover:opacity-80 transition-opacity text-left">
        <SiSlack size={14} color="#4A154B" />
        <p className={EYEBROW_MUTED}>Slack</p>
      </button>
      <div className="flex items-center justify-between">
        <span className="font-mono text-[12px] text-[#1A1714]">#engineering</span>
        <span className="rounded-full bg-[rgba(200,74,31,0.08)] px-2 py-0.5 font-mono text-[10px] text-[#C84A1F]">3 new</span>
      </div>
      <div className="flex flex-col gap-3">
        {messages.map((m) => (
          <button key={m.id} type="button" onClick={() => navigate("/memory")} className="flex items-start gap-3 text-left hover:opacity-80 transition-opacity">
            <Avatar seed={m.authorName} size={28} name={m.authorName} />
            <div className="min-w-0">
              <p className="font-sans text-[12px]">
                <span className="font-medium text-[#1A1714]">{m.authorName}</span>
                <span className="ml-1 font-mono text-[10px] text-[#8A8378]">· {m.timeAgo}</span>
              </p>
              <p className="truncate font-sans text-[12px] text-[#5A5450]">{m.preview}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function GitBranchCard({ commits }: { commits: GitCommitType[] }) {
  const navigate = useNavigate();
  return (
    <div className={`${CARD} col-span-4 flex flex-col gap-4`}>
      <button type="button" onClick={() => navigate("/github")} className="flex items-center gap-2 hover:opacity-80 transition-opacity text-left">
        <SiGithub size={14} className="github-dark-invert text-[var(--text-default)]" />
        <p className={EYEBROW_MUTED}>GitHub</p>
      </button>
      <div className="flex items-center justify-between">
        <span className="font-mono text-[12px] text-[#1A1714]">orchestra/web</span>
        <span className="rounded-full bg-[rgba(200,74,31,0.08)] px-2 py-0.5 font-mono text-[10px] text-[#C84A1F]">main</span>
      </div>
      <div className="flex flex-col gap-3">
        {commits.map((c) => (
          <button key={c.hash} type="button" onClick={() => navigate(`/timeline?ref=${c.hash}`)} className="flex flex-col gap-0.5 text-left hover:opacity-80 transition-opacity">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] text-[#2A9D8F]">{c.hash}</span>
              <p className="truncate font-sans text-[12px] font-medium text-[#1A1714]">{c.message}</p>
            </div>
            <p className="font-mono text-[10px] text-[#8A8378]">{c.author} · {c.timeAgo}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Activity Feed ────────────────────────────────────────────────────────────

const SOURCE_STYLES: Record<ActivityItem["source"], { bg: string; color: string; Icon: typeof Brain; route: string }> = {
  socrates: { bg: "rgba(42,157,143,0.1)", color: "#2A9D8F", Icon: Brain, route: "/socrates" },
  github: { bg: "rgba(200,74,31,0.08)", color: "#C84A1F", Icon: GitBranch, route: "/github" },
  slack: { bg: "rgba(124,111,217,0.1)", color: "#7C6FD9", Icon: Hash, route: "/timeline?source=slack" },
  manual: { bg: "rgba(120,113,108,0.08)", color: "#8A8378", Icon: MessageSquare, route: "/timeline?source=manual" },
};

function ActivityFeedCard({ items }: { items: ActivityItem[] }) {
  const navigate = useNavigate();
  return (
    <div className={`${CARD} col-span-7 flex flex-col gap-4`}>
      <p className={EYEBROW}>Recent Activity</p>
      <div className="flex flex-col divide-y divide-[#F2EDE6]">
        {items.map((item) => {
          const style = SOURCE_STYLES[item.source];
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(style.route)}
              className="group flex items-center gap-3 py-2.5 text-left transition-colors first:pt-0 last:pb-0 hover:opacity-80"
            >
              <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full" style={{ background: style.bg }}>
                <style.Icon size={13} strokeWidth={1.8} style={{ color: style.color }} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-sans text-[13px] text-[#1A1714]">{item.text}</p>
                <p className="font-mono text-[10px] text-[#8A8378]">{item.source} · {item.timeAgo}</p>
              </div>
              <span className="flex-shrink-0 font-sans text-[#C8C0B8] opacity-0 transition-opacity group-hover:opacity-100">→</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Socrates Queries ─────────────────────────────────────────────────────────

function SocratesQueriesCard({ queries }: { queries: SocratesQuery[] }) {
  const navigate = useNavigate();
  return (
    <div className={`${CARD} col-span-5 flex flex-col gap-4`}>
      <p className={EYEBROW}>Recent Socrates Queries</p>
      <div className="flex flex-col gap-2">
        {queries.map((q) => (
          <button
            key={q.id}
            type="button"
            onClick={() => navigate(`/socrates?prefill=${encodeURIComponent(q.query)}`)}
            className="flex items-start gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-[#FAF7F1]"
          >
            <span className="mt-0.5 flex-shrink-0 font-serif text-[16px] leading-none text-[#C84A1F]">"</span>
            <div className="min-w-0">
              <p className="font-sans text-[13px] italic text-[#1A1714]">{q.query}</p>
              <p className="mt-0.5 font-mono text-[10px] text-[#8A8378]">asked by {q.askedBy} · {q.timeAgo}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Add Subscription Modal ───────────────────────────────────────────────────

function AddSubscriptionModal({ onClose, onAdd }: {
  onClose: () => void;
  onAdd: (s: Subscription) => void;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("INFRASTRUCTURE");
  const [price, setPrice] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd({
      id: `new-${Date.now()}`,
      name: name.trim(),
      category,
      price: price ? `$${price} /mo` : "Usage-based",
      iconLabel: name.trim()[0].toUpperCase(),
      iconBg: "#F2F2F2",
      iconTextColor: "#1A1714",
      active: true,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[400] flex items-center justify-center">
      <div className="absolute inset-0 bg-[#1A1714]/40" onClick={onClose} />
      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.15 }}
        className="relative z-10 w-full max-w-[440px] rounded-2xl bg-white p-8 shadow-[0_24px_64px_rgba(0,0,0,0.12)]">
        <div className="mb-6 flex items-center justify-between">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#C84A1F]">Add Subscription</p>
          <button type="button" onClick={onClose} className="text-[#8A8378] hover:text-[#1A1714]"><X size={15} /></button>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Service name" required
            className="w-full rounded-lg border border-[#E8E0D3] bg-[#FAF7F1] px-3 py-2.5 font-sans text-[13px] text-[#1A1714] outline-none focus:border-[#C84A1F]" />
          <select value={category} onChange={e => setCategory(e.target.value)}
            className="w-full rounded-lg border border-[#E8E0D3] bg-white px-3 py-2.5 font-mono text-[12px] text-[#1A1714] outline-none focus:border-[#C84A1F]">
            {["INFRASTRUCTURE","DATABASE","PAYMENTS","NOTIFICATIONS","HOSTING","MONITORING","ANALYTICS","OTHER"].map(c => <option key={c}>{c}</option>)}
          </select>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 font-sans text-[13px] text-[#8A8378]">$</span>
            <input value={price} onChange={e => setPrice(e.target.value)} placeholder="0" type="number" min="0"
              className="w-full rounded-lg border border-[#E8E0D3] bg-[#FAF7F1] py-2.5 pl-7 pr-16 font-sans text-[13px] text-[#1A1714] outline-none focus:border-[#C84A1F]" />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[11px] text-[#8A8378]">/mo</span>
          </div>
          <div className="flex items-center justify-end gap-3 pt-1">
            <button type="button" onClick={onClose} className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A8378] hover:text-[#1A1714]">Cancel</button>
            <button type="submit" disabled={!name.trim()} className="rounded-full bg-[#C84A1F] px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-white hover:opacity-90 disabled:opacity-40">
              Add Subscription
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

// ─── Subscriptions ────────────────────────────────────────────────────────────

function SubscriptionsCard({ subs, onAddSub }: { subs: Subscription[]; onAddSub: () => void }) {
  const totalMo = subs.reduce((acc, s) => {
    const n = parseFloat(s.price.replace(/[^0-9.]/g, ""));
    return acc + (isNaN(n) ? 0 : n);
  }, 0);

  return (
    <div className={`${CARD} col-span-12 flex flex-col gap-5`}>
      <div className="flex items-center justify-between">
        <p className={EYEBROW}>Project Subscriptions</p>
        <span className="rounded-full border border-[#E8E0D3] bg-[#FAF7F1] px-3 py-1 font-mono text-[11px] text-[#1A1714]">
          ${totalMo.toFixed(0)} /mo
        </span>
      </div>
      <div className="grid grid-cols-3 gap-4">
        {subs.map((s) => (
          <a
            key={s.id}
            href={SUB_URLS[s.id] ?? "#"}
            target="_blank"
            rel="noopener noreferrer"
            className="group rounded-lg border border-[#F2EDE6] bg-[#FAF7F1] p-4 transition-all hover:-translate-y-px hover:border-[#E8E0D3] hover:shadow-[0_2px_8px_rgba(0,0,0,0.04)]"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg text-[16px]" style={{ background: s.iconBg, color: s.iconTextColor }}>
                {s.iconLabel}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-sans text-[13px] font-medium text-[#1A1714]">{s.name}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <motion.span
                  animate={{ opacity: [0.6, 1, 0.6] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  className="h-2 w-2 flex-shrink-0 rounded-full bg-[#2A9D8F]"
                />
                <ExternalLink size={10} strokeWidth={1.7} className="text-[#C8C0B8] opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <p className={EYEBROW_MUTED}>{s.category}</p>
              <p className="font-sans text-[13px]">
                <span className="font-medium text-[#1A1714]">{s.price.split(" ")[0]}</span>
                <span className="ml-0.5 text-[#8A8378]"> {s.price.split(" ").slice(1).join(" ")}</span>
              </p>
            </div>
          </a>
        ))}
      </div>
      <button
        type="button"
        onClick={onAddSub}
        className="flex w-full items-center justify-center rounded-lg border border-dashed border-[#E8E0D3] py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A8378] transition-colors hover:border-[#C84A1F] hover:text-[#C84A1F]"
      >
        + Add Subscription
      </button>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type DashboardData = {
  stats: DashboardStat[];
  team: TeamMember[];
  changes: RecentChange[];
  calendarEvents: CalendarEvent[];
  slackMessages: SlackMessage[];
  gitCommits: GitCommitType[];
  activity: ActivityItem[];
  socratesQueries: SocratesQuery[];
};

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState("2 min ago");
  const [showAddSub, setShowAddSub] = useState(false);
  const [shimmer, setShimmer] = useState(false);

  useEffect(() => {
    Promise.all([
      getDashboardStats(), getTeam(), getRecentChanges(), getCalendarEvents(),
      getSlackPreview(), getGithubPreview(), getActivityFeed(),
      getRecentSocratesQueries(), getSubscriptions(),
    ]).then(([stats, team, changes, calendarEvents, slackMessages, gitCommits, activity, socratesQueries, subs]) => {
      setData({ stats, team, changes, calendarEvents, slackMessages, gitCommits, activity, socratesQueries });
      setSubscriptions(subs);
    });
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    setShimmer(true);
    setTimeout(() => { setRefreshing(false); setLastUpdated("just now"); }, 600);
    setTimeout(() => setShimmer(false), 800);
  };

  if (!data) {
    return (
      <main className="flex h-full items-center justify-center">
        <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#8A8378]">Loading...</p>
      </main>
    );
  }

  return (
    <main className="h-full overflow-y-auto px-8 py-8">
      <header className="flex items-start justify-between">
        <div>
          <p className={EYEBROW}>Dashboard</p>
          <h1 className="mt-2 font-sans text-[46px] font-medium leading-none tracking-tight text-[#1A1714]">Mission control</h1>
          <div className="mt-2.5 flex flex-col gap-1">
            <div className="h-px w-20 bg-[#C84A1F]" />
            <div className="h-px w-10 bg-[#E8E0D3]" />
          </div>
          <p className="mt-3 font-sans text-[14px] text-[#8A8378]">Everything happening across your project, in one view.</p>
        </div>
        <button type="button" onClick={handleRefresh} className="mt-1 flex items-center gap-2 text-[#8A8378] hover:text-[#1A1714]">
          <RefreshCw size={13} strokeWidth={1.7} style={{ transform: refreshing ? "rotate(360deg)" : "rotate(0deg)", transition: "transform 600ms ease" }} />
          <span className="font-mono text-[10px] uppercase tracking-[0.12em]">Updated {lastUpdated}</span>
        </button>
      </header>

      <div className={`mt-8 grid grid-cols-12 gap-6 transition-opacity duration-300 ${shimmer ? "opacity-70" : "opacity-100"}`}>
        {data.stats.map((stat, i) => (
          <div key={stat.id} className="col-span-3">
            <StatCard stat={stat} index={i} />
          </div>
        ))}
        <TeamCard members={data.team} />
        <RecentChangesCard changes={data.changes} />
        <CalendarCard events={data.calendarEvents} />
        <SlackCard messages={data.slackMessages} />
        <GitBranchCard commits={data.gitCommits} />
        <ActivityFeedCard items={data.activity} />
        <SocratesQueriesCard queries={data.socratesQueries} />
        <SubscriptionsCard subs={subscriptions} onAddSub={() => setShowAddSub(true)} />
      </div>

      <AnimatePresence>
        {showAddSub && (
          <AddSubscriptionModal
            onClose={() => setShowAddSub(false)}
            onAdd={(s) => setSubscriptions((prev) => [...prev, s])}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
