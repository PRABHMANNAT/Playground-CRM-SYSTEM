export type DashboardStat = {
  id: string;
  label: string;
  value: string;
  iconBg: string;
  iconColor: string;
  trend: number[];
  route: string;
};

export type TeamMember = {
  id: string;
  name: string;
  initials: string;
  color: string;
  role: "manager" | "dev" | "client";
};

export type CalendarEvent = {
  id: string;
  title: string;
  day: string;
  time: string;
  duration?: string;
};

export type RecentChange = {
  id: string;
  title: string;
  status: "accepted" | "pending";
  timeAgo: string;
};

export type SlackMessage = {
  id: string;
  authorName: string;
  initials: string;
  avatarColor: string;
  timeAgo: string;
  preview: string;
};

export type GitCommit = {
  hash: string;
  message: string;
  author: string;
  timeAgo: string;
};

export type ActivityItem = {
  id: string;
  source: "slack" | "github" | "socrates" | "manual";
  text: string;
  timeAgo: string;
};

export type SocratesQuery = {
  id: string;
  query: string;
  askedBy: string;
  timeAgo: string;
};

export type Subscription = {
  id: string;
  name: string;
  category: string;
  price: string;
  iconLabel: string;
  iconBg: string;
  iconTextColor: string;
  active: boolean;
};
