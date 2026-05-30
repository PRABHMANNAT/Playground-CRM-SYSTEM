import type {
  ActivityItem,
  CalendarEvent,
  DashboardStat,
  GitCommit,
  RecentChange,
  SlackMessage,
  SocratesQuery,
  Subscription,
  TeamMember,
} from "../types/dashboard";

function isMockMode() {
  return import.meta.env.DEV;
}

export async function getDashboardStats(): Promise<DashboardStat[]> {
  if (isMockMode()) {
    return [
      { id: "prs", label: "OPEN PRS", value: "12", iconBg: "rgba(200,74,31,0.08)", iconColor: "#C84A1F", trend: [3,5,4,6,8,7,9,10,8,11,9,12,11,12], route: "/github" },
      { id: "slack", label: "SLACK TODAY", value: "84", iconBg: "rgba(42,157,143,0.08)", iconColor: "#2A9D8F", trend: [62,71,58,80,75,82,90,78,85,91,76,88,80,84], route: "/timeline?source=slack" },
      { id: "commits", label: "COMMITS THIS WEEK", value: "47", iconBg: "rgba(124,111,217,0.08)", iconColor: "#7C6FD9", trend: [4,7,6,9,12,8,11,14,9,13,10,12,8,11], route: "/timeline?source=github" },
      { id: "active", label: "ACTIVE NOW", value: "5 / 6", iconBg: "rgba(229,166,99,0.12)", iconColor: "#E5A663", trend: [4,5,5,6,5,4,5,6,5,5,6,5,6,5], route: "/connectors?focus=team" },
    ];
  }
  throw new Error("getDashboardStats: backend not yet implemented");
}

export async function getTeam(): Promise<TeamMember[]> {
  if (isMockMode()) {
    return [
      { id: "1", name: "Sarah Chen", initials: "SC", color: "#C84A1F", role: "manager" },
      { id: "2", name: "Maya C", initials: "MC", color: "#2A9D8F", role: "dev" },
      { id: "3", name: "Devraj K", initials: "DK", color: "#7C6FD9", role: "dev" },
      { id: "4", name: "Priya S", initials: "PS", color: "#E5A663", role: "dev" },
      { id: "5", name: "James W", initials: "JW", color: "#B8543D", role: "manager" },
      { id: "6", name: "Lisa F", initials: "LF", color: "#8B7FD4", role: "client" },
    ];
  }
  throw new Error("getTeam: backend not yet implemented");
}

export async function getRecentChanges(): Promise<RecentChange[]> {
  if (isMockMode()) {
    return [
      { id: "1", title: "Manager approval required for driver assignment flow", status: "accepted", timeAgo: "2d ago" },
      { id: "2", title: "Pro subscription deferred to v2", status: "accepted", timeAgo: "3d ago" },
      { id: "3", title: "OAuth removed from v1 scope", status: "accepted", timeAgo: "5d ago" },
      { id: "4", title: "Promo code system requested", status: "pending", timeAgo: "2h ago" },
    ];
  }
  throw new Error("getRecentChanges: backend not yet implemented");
}

export async function getCalendarEvents(): Promise<CalendarEvent[]> {
  if (isMockMode()) {
    return [
      { id: "1", title: "BloomFast Standup", day: "TUE", time: "9:00 AM", duration: "15 min" },
      { id: "2", title: "Design review w/ Sarah", day: "WED", time: "2:00 PM" },
      { id: "3", title: "Sprint planning", day: "THU", time: "11:00 AM" },
    ];
  }
  throw new Error("getCalendarEvents: backend not yet implemented");
}

export async function getSlackPreview(): Promise<SlackMessage[]> {
  if (isMockMode()) {
    return [
      { id: "1", authorName: "Maya", initials: "MC", avatarColor: "#2A9D8F", timeAgo: "5m", preview: "merged the auth branch, deploying now 🚀" },
      { id: "2", authorName: "Dev", initials: "DK", avatarColor: "#7C6FD9", timeAgo: "22m", preview: "can someone review PR #47 before EOD" },
      { id: "3", authorName: "Priya", initials: "PS", avatarColor: "#E5A663", timeAgo: "1h", preview: "Socrates pulled in the new spec, looks clean" },
    ];
  }
  throw new Error("getSlackPreview: backend not yet implemented");
}

export async function getGithubPreview(): Promise<GitCommit[]> {
  if (isMockMode()) {
    return [
      { hash: "a3f9c21", message: "fix: socrates panel collapse animation", author: "maya-c", timeAgo: "2h ago" },
      { hash: "8b2e445", message: "feat: dashboard stat cards", author: "devraj", timeAgo: "4h ago" },
      { hash: "c7d1f88", message: "refactor: rename connectors to integrations", author: "priya-s", timeAgo: "yesterday" },
    ];
  }
  throw new Error("getGithubPreview: backend not yet implemented");
}

export async function getActivityFeed(): Promise<ActivityItem[]> {
  if (isMockMode()) {
    return [
      { id: "1", source: "socrates", text: "Generated API map for /auth endpoints", timeAgo: "12m ago" },
      { id: "2", source: "github", text: "PR #47 merged into main by maya-c", timeAgo: "1h ago" },
      { id: "3", source: "slack", text: "New decision logged from #product: defer Pro to v2", timeAgo: "2h ago" },
      { id: "4", source: "socrates", text: "Answered 4 questions about onboarding flow", timeAgo: "3h ago" },
      { id: "5", source: "manual", text: "Sarah added 'Promo code system requested' to timeline", timeAgo: "5h ago" },
      { id: "6", source: "github", text: "3 commits pushed to feature/socrates-panel", timeAgo: "8h ago" },
    ];
  }
  throw new Error("getActivityFeed: backend not yet implemented");
}

export async function getRecentSocratesQueries(): Promise<SocratesQuery[]> {
  if (isMockMode()) {
    return [
      { id: "1", query: "How does our auth flow handle refresh tokens?", askedBy: "Sarah", timeAgo: "1h ago" },
      { id: "2", query: "What's the scope of v1 vs v2?", askedBy: "Maya", timeAgo: "3h ago" },
      { id: "3", query: "Show me the API structure as a diagram", askedBy: "Devraj", timeAgo: "yesterday" },
      { id: "4", query: "Who owns the Stripe integration?", askedBy: "Priya", timeAgo: "yesterday" },
    ];
  }
  throw new Error("getRecentSocratesQueries: backend not yet implemented");
}

export async function getSubscriptions(): Promise<Subscription[]> {
  if (isMockMode()) {
    return [
      { id: "1", name: "AWS (EC2 + RDS)", category: "INFRASTRUCTURE", price: "$420 /mo", iconLabel: "A", iconBg: "#FBEAE5", iconTextColor: "#C84A1F", active: true },
      { id: "2", name: "Supabase Pro", category: "DATABASE", price: "$25 /mo", iconLabel: "⚡", iconBg: "#E8F5EE", iconTextColor: "#2A9D8F", active: true },
      { id: "3", name: "Stripe", category: "PAYMENTS", price: "USAGE /txn", iconLabel: "S", iconBg: "#EEEAFC", iconTextColor: "#7C6FD9", active: true },
      { id: "4", name: "Firebase", category: "NOTIFICATIONS", price: "$15 /mo", iconLabel: "🔥", iconBg: "#FEF3E2", iconTextColor: "#E5A663", active: true },
      { id: "5", name: "Vercel Pro", category: "HOSTING", price: "$20 /mo", iconLabel: "▲", iconBg: "#F2F2F2", iconTextColor: "#1A1714", active: true },
      { id: "6", name: "Sentry", category: "MONITORING", price: "$26 /mo", iconLabel: "◇", iconBg: "#EEEAFC", iconTextColor: "#7C6FD9", active: true },
    ];
  }
  throw new Error("getSubscriptions: backend not yet implemented");
}
