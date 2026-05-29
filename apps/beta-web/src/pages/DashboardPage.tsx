import { useEffect, useState } from "react";
import Avatar from "../components/ui/Avatar";
import {
  Brain,
  Calendar,
  GitBranch,
  GitCommit,
  GitPullRequest,
  Hash,
  MessageSquare,
  RefreshCw,
  Users,
} from "lucide-react";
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

const CARD = "rounded-xl border border-[#E8E0D3] bg-white p-6";
const EYEBROW = "font-mono text-[11px] uppercase tracking-[0.18em] text-[#C84A1F]";
const EYEBROW_MUTED = "font-mono text-[11px] uppercase tracking-[0.18em] text-[#8A8378]";
const TEAL_LINK = "font-mono text-[10px] uppercase tracking-[0.16em] text-[#2A9D8F] hover:underline cursor-pointer";

// ─── Stat Cards ───────────────────────────────────────────────────────────────

const STAT_ICONS = [GitPullRequest, MessageSquare, GitCommit, Users];

function StatCard({ stat, index }: { stat: DashboardStat; index: number }) {
  const Icon = STAT_ICONS[index] ?? GitPullRequest;
  return (
    <div className={`${CARD} flex flex-col gap-3`}>
      <div
        className="flex h-9 w-9 items-center justify-center rounded-lg"
        style={{ background: stat.iconBg }}
      >
        <Icon size={18} strokeWidth={1.7} style={{ color: stat.iconColor }} />
      </div>
      <div>
        <p className="font-sans text-[28px] font-medium leading-none text-[#1A1714]">{stat.value}</p>
        <p className={`mt-1 ${EYEBROW_MUTED}`}>{stat.label}</p>
      </div>
    </div>
  );
}

// ─── Team Card ────────────────────────────────────────────────────────────────

const APR_DAYS = [
  0, 0, 1, 2, 3, 4, 5,
  6, 7, 8, 9, 10, 11, 12,
  13, 14, 15, 16, 17, 18, 19,
  20, 21, 22, 23, 24, 25, 26,
  27, 28, 29, 30, 0, 0, 0,
];
const CAL_HEADERS = ["M", "T", "W", "T", "F", "S", "S"];
const CAL_TODAY = 22;
const CAL_EVENTS = new Set([8, 15, 22]);

function MiniCalendar() {
  return (
    <div className="min-w-0 flex-1">
      <p className={`mb-2 text-center ${EYEBROW_MUTED}`}>APR 2026</p>
      <div className="grid grid-cols-7 gap-y-0.5">
        {CAL_HEADERS.map((h, i) => (
          <div key={i} className="flex h-6 items-center justify-center font-mono text-[10px] text-[#8A8378]">
            {h}
          </div>
        ))}
        {APR_DAYS.map((day, i) => {
          const isToday = day === CAL_TODAY;
          const hasEvent = CAL_EVENTS.has(day) && !isToday;
          return (
            <div key={i} className="relative flex h-6 items-center justify-center">
              {day === 0 ? null : (
                <>
                  <span
                    className={[
                      "flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px]",
                      isToday
                        ? "bg-[#2A9D8F] font-medium text-white"
                        : "text-[#1A1714] hover:bg-[#F2EDE6]",
                    ].join(" ")}
                  >
                    {day}
                  </span>
                  {hasEvent && (
                    <span className="absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[#C84A1F]" />
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TeamCard({ members }: { members: TeamMember[] }) {
  const managers = members.filter((m) => m.role === "manager").length;
  const devs = members.filter((m) => m.role === "dev").length;
  const clients = members.filter((m) => m.role === "client").length;
  const total = members.length || 1;

  return (
    <div className={`${CARD} col-span-8 flex flex-col gap-5`}>
      <div className="flex items-center justify-between">
        <p className={EYEBROW}>Team</p>
        <button type="button" className={TEAL_LINK}>MANAGE →</button>
      </div>

      {/* Avatar stack + count + segment bar */}
      <div className="flex items-center gap-6">
        {/* Avatar stack */}
        <div className="flex items-center">
          {members.map((m, i) => (
            <div
              key={m.id}
              title={m.name}
              className="rounded-full border-2 border-white"
              style={{ marginLeft: i === 0 ? 0 : -10, zIndex: 20 - i }}
            >
              <Avatar seed={m.name} size={36} name={m.name} />
            </div>
          ))}
          {[0, 1].map((i) => (
            <div
              key={`add-${i}`}
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border-2 border-dashed border-[#E8E0D3] font-mono text-[11px] text-[#8A8378]"
              style={{ marginLeft: -10, zIndex: 14 - i }}
            >
              +
            </div>
          ))}
        </div>

        {/* Count */}
        <div>
          <p className="font-sans text-2xl font-medium text-[#1A1714]">{members.length}</p>
          <p className={EYEBROW_MUTED}>CURRENT TEAM SIZE</p>
        </div>

        {/* Segment bar */}
        <div className="flex-1">
          <div className="flex h-2 w-full overflow-hidden rounded-full">
            <div className="bg-[#7C6FD9]" style={{ width: `${(managers / total) * 100}%` }} />
            <div className="bg-[#2A9D8F]" style={{ width: `${(devs / total) * 100}%` }} />
            <div className="bg-[#E5A663]" style={{ width: `${(clients / total) * 100}%` }} />
          </div>
          <div className="mt-2 flex gap-4">
            {[
              { color: "#7C6FD9", label: "MANAGERS" },
              { color: "#2A9D8F", label: "DEVS" },
              { color: "#E5A663", label: "CLIENTS" },
            ].map(({ color, label }) => (
              <div key={label} className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
                <span className={EYEBROW_MUTED}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="h-px bg-[#F2EDE6]" />

      {/* Calendar + Today */}
      <div className="flex gap-6">
        <MiniCalendar />
        <div className="w-px bg-[#F2EDE6]" />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <p className={EYEBROW}>TODAY</p>
          <div className="flex items-center gap-3 rounded-lg border border-[#E8E0D3] p-3">
            <span className="h-2 w-2 flex-shrink-0 rounded-full bg-[#2A9D8F]" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-[11px] text-[#8A8378]">9:00 AM</span>
                <span className="truncate font-sans text-[13px] font-medium text-[#1A1714]">BloomFast Standup</span>
              </div>
            </div>
            <span className="flex-shrink-0 rounded-full bg-[#F2EDE6] px-2 py-0.5 font-mono text-[10px] text-[#5A5450]">15 min</span>
          </div>
          <p className="font-sans text-[12px] text-[#8A8378]">No other meetings today</p>
        </div>
      </div>
    </div>
  );
}

// ─── Recent Changes ───────────────────────────────────────────────────────────

function RecentChangesCard({ changes }: { changes: RecentChange[] }) {
  return (
    <div className={`${CARD} col-span-4 flex flex-col gap-4`}>
      <div className="flex items-center justify-between">
        <p className={EYEBROW}>Recent Changes</p>
        <button type="button" className={TEAL_LINK}>VIEW ALL →</button>
      </div>
      <div className="flex flex-col gap-3">
        {changes.map((c) => (
          <div key={c.id} className="flex items-start gap-3">
            <div
              className="mt-1 h-full w-[3px] flex-shrink-0 self-stretch rounded-full"
              style={{ background: c.status === "accepted" ? "#2A9D8F" : "#C84A1F", minHeight: 32 }}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-sans text-[13px] font-medium leading-snug text-[#1A1714]">{c.title}</p>
              <p className="mt-0.5 font-mono text-[10px] text-[#8A8378]">{c.timeAgo}</p>
            </div>
            <span
              className="mt-0.5 flex-shrink-0 rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em]"
              style={
                c.status === "accepted"
                  ? { background: "rgba(42,157,143,0.08)", color: "#2A9D8F" }
                  : { background: "rgba(200,74,31,0.08)", color: "#C84A1F" }
              }
            >
              {c.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Integration Cards ────────────────────────────────────────────────────────

function CalendarCard({ events }: { events: CalendarEvent[] }) {
  return (
    <div className={`${CARD} col-span-4 flex flex-col gap-4`}>
      <div className="flex items-center gap-2">
        <Calendar size={14} strokeWidth={1.7} className="text-[#8A8378]" />
        <p className={EYEBROW_MUTED}>Google Calendar</p>
      </div>
      <div className="flex items-center justify-between">
        <p className="font-sans text-[14px] font-medium text-[#1A1714]">Upcoming</p>
        <p className="font-mono text-[10px] text-[#8A8378]">google-calendar</p>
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
  return (
    <div className={`${CARD} col-span-4 flex flex-col gap-4`}>
      <div className="flex items-center gap-2">
        <Hash size={14} strokeWidth={1.7} className="text-[#8A8378]" />
        <p className={EYEBROW_MUTED}>Slack</p>
      </div>
      <div className="flex items-center justify-between">
        <button type="button" className="font-mono text-[12px] text-[#1A1714] hover:text-[#C84A1F]">
          #engineering ▾
        </button>
        <span className="rounded-full bg-[rgba(200,74,31,0.08)] px-2 py-0.5 font-mono text-[10px] text-[#C84A1F]">3 new</span>
      </div>
      <div className="flex flex-col gap-3">
        {messages.map((m) => (
          <div key={m.id} className="flex items-start gap-3">
            <div
              className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-medium text-white"
              style={{ background: m.avatarColor }}
            >
              {m.initials}
            </div>
            <div className="min-w-0">
              <p className="font-sans text-[12px]">
                <span className="font-medium text-[#1A1714]">{m.authorName}</span>
                <span className="ml-1 font-mono text-[10px] text-[#8A8378]">· {m.timeAgo}</span>
              </p>
              <p className="truncate font-sans text-[12px] text-[#5A5450]">{m.preview}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function GitBranchCard({ commits }: { commits: GitCommitType[] }) {
  return (
    <div className={`${CARD} col-span-4 flex flex-col gap-4`}>
      <div className="flex items-center gap-2">
        <GitBranch size={14} strokeWidth={1.7} className="text-[#8A8378]" />
        <p className={EYEBROW_MUTED}>GitHub</p>
      </div>
      <div className="flex items-center justify-between">
        <button type="button" className="font-mono text-[12px] text-[#1A1714] hover:text-[#C84A1F]">
          orchestra/web ▾
        </button>
        <span className="rounded-full bg-[rgba(200,74,31,0.08)] px-2 py-0.5 font-mono text-[10px] text-[#C84A1F]">main</span>
      </div>
      <div className="flex flex-col gap-3">
        {commits.map((c) => (
          <div key={c.hash} className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] text-[#2A9D8F]">{c.hash}</span>
              <p className="truncate font-sans text-[12px] font-medium text-[#1A1714]">{c.message}</p>
            </div>
            <p className="font-mono text-[10px] text-[#8A8378]">
              {c.author} · {c.timeAgo}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Activity Feed ────────────────────────────────────────────────────────────

const SOURCE_STYLES: Record<ActivityItem["source"], { bg: string; color: string; Icon: typeof Brain }> = {
  socrates: { bg: "rgba(42,157,143,0.1)", color: "#2A9D8F", Icon: Brain },
  github: { bg: "rgba(200,74,31,0.08)", color: "#C84A1F", Icon: GitBranch },
  slack: { bg: "rgba(124,111,217,0.1)", color: "#7C6FD9", Icon: Hash },
  manual: { bg: "rgba(120,113,108,0.08)", color: "#8A8378", Icon: MessageSquare },
};

function ActivityFeedCard({ items }: { items: ActivityItem[] }) {
  return (
    <div className={`${CARD} col-span-7 flex flex-col gap-4`}>
      <p className={EYEBROW}>Recent Activity</p>
      <div className="flex flex-col divide-y divide-[#F2EDE6]">
        {items.map((item) => {
          const style = SOURCE_STYLES[item.source];
          return (
            <div key={item.id} className="group flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
              <div
                className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full"
                style={{ background: style.bg }}
              >
                <style.Icon size={13} strokeWidth={1.8} style={{ color: style.color }} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-sans text-[13px] text-[#1A1714]">{item.text}</p>
                <p className="font-mono text-[10px] text-[#8A8378]">
                  {item.source} · {item.timeAgo}
                </p>
              </div>
              <span className="flex-shrink-0 font-sans text-[#C8C0B8] opacity-0 transition-opacity group-hover:opacity-100">→</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Socrates Queries ─────────────────────────────────────────────────────────

function SocratesQueriesCard({ queries }: { queries: SocratesQuery[] }) {
  return (
    <div className={`${CARD} col-span-5 flex flex-col gap-4`}>
      <p className={EYEBROW}>Recent Socrates Queries</p>
      <div className="flex flex-col gap-3">
        {queries.map((q) => (
          <div key={q.id} className="flex items-start gap-3">
            <span className="mt-0.5 flex-shrink-0 font-serif text-[16px] leading-none text-[#C84A1F]">"</span>
            <div className="min-w-0">
              <p className="font-sans text-[13px] italic text-[#1A1714]">{q.query}</p>
              <p className="mt-0.5 font-mono text-[10px] text-[#8A8378]">
                asked by {q.askedBy} · {q.timeAgo}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Subscriptions ────────────────────────────────────────────────────────────

function SubscriptionsCard({ subs }: { subs: Subscription[] }) {
  return (
    <div className={`${CARD} col-span-12 flex flex-col gap-5`}>
      <div className="flex items-center justify-between">
        <p className={EYEBROW}>Project Subscriptions</p>
        <span className="rounded-full border border-[#E8E0D3] bg-[#FAF7F1] px-3 py-1 font-mono text-[11px] text-[#1A1714]">
          $506 /mo
        </span>
      </div>
      <div className="grid grid-cols-3 gap-4">
        {subs.map((s) => (
          <div key={s.id} className="rounded-lg border border-[#F2EDE6] bg-[#FAF7F1] p-4">
            <div className="flex items-center gap-3">
              <div
                className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg text-[16px]"
                style={{ background: s.iconBg, color: s.iconTextColor }}
              >
                {s.iconLabel}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-sans text-[13px] font-medium text-[#1A1714]">{s.name}</p>
              </div>
              <span className="h-2 w-2 flex-shrink-0 rounded-full bg-[#2A9D8F]" />
            </div>
            <div className="mt-3 flex items-center justify-between">
              <p className={EYEBROW_MUTED}>{s.category}</p>
              <p className="font-sans text-[13px]">
                <span className="font-medium text-[#1A1714]">{s.price.split(" ")[0]}</span>
                <span className="ml-0.5 text-[#8A8378]"> {s.price.split(" ").slice(1).join(" ")}</span>
              </p>
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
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
  subscriptions: Subscription[];
};

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    Promise.all([
      getDashboardStats(),
      getTeam(),
      getRecentChanges(),
      getCalendarEvents(),
      getSlackPreview(),
      getGithubPreview(),
      getActivityFeed(),
      getRecentSocratesQueries(),
      getSubscriptions(),
    ]).then(([stats, team, changes, calendarEvents, slackMessages, gitCommits, activity, socratesQueries, subscriptions]) => {
      setData({ stats, team, changes, calendarEvents, slackMessages, gitCommits, activity, socratesQueries, subscriptions });
    });
  }, []);

  if (!data) {
    return (
      <main className="flex h-full items-center justify-center">
        <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#8A8378]">Loading...</p>
      </main>
    );
  }

  return (
    <main className="h-full overflow-y-auto px-8 py-8">
      {/* Header */}
      <header className="flex items-start justify-between">
        <div>
          <p className={EYEBROW}>Dashboard</p>
          <h1 className="mt-2 font-sans text-[46px] font-medium leading-none tracking-tight text-[#1A1714]">
            Mission control
          </h1>
          <div className="mt-2.5 flex flex-col gap-1">
            <div className="h-px w-20 bg-[#C84A1F]" />
            <div className="h-px w-10 bg-[#E8E0D3]" />
          </div>
          <p className="mt-3 font-sans text-[14px] text-[#8A8378]">
            Everything happening across your project, in one view.
          </p>
        </div>
        <div className="mt-1 flex items-center gap-2 text-[#8A8378]">
          <RefreshCw size={13} strokeWidth={1.7} />
          <span className="font-mono text-[10px] uppercase tracking-[0.12em]">Updated 2 min ago</span>
        </div>
      </header>

      {/* Grid */}
      <div className="mt-8 grid grid-cols-12 gap-6">
        {/* Row 1 — Stat cards */}
        {data.stats.map((stat, i) => (
          <div key={stat.id} className="col-span-3">
            <StatCard stat={stat} index={i} />
          </div>
        ))}

        {/* Row 2 — Team + Recent Changes */}
        <TeamCard members={data.team} />
        <RecentChangesCard changes={data.changes} />

        {/* Row 3 — Integration previews */}
        <CalendarCard events={data.calendarEvents} />
        <SlackCard messages={data.slackMessages} />
        <GitBranchCard commits={data.gitCommits} />

        {/* Row 4 — Activity + Socrates */}
        <ActivityFeedCard items={data.activity} />
        <SocratesQueriesCard queries={data.socratesQueries} />

        {/* Row 5 — Subscriptions */}
        <SubscriptionsCard subs={data.subscriptions} />
      </div>
    </main>
  );
}
