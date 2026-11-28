import type { AppearancePrefs, LinkedAccount, NotificationPref, Session, User, Workspace } from "../types/profile";

function isMockMode() { return import.meta.env.DEV; }
const delay = (ms = 400) => new Promise<void>((r) => setTimeout(r, ms));

const MOCK_USER: User = {
  id: "local",
  name: "Sarah Chen",
  email: "sarah.chen@orchestra.dev",
  emailVerified: true,
  initials: "SC",
  avatarColor: "#C84A1F",
  role: "admin",
  title: "Lead Engineer",
  timezone: "Asia/Kolkata · GMT+5:30",
  bio: "Building Playground HQ. Likes systems that explain themselves.",
  updatedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
  joinedAt: "2026-04-12T10:00:00Z",
};

const MOCK_PREFS: NotificationPref[] = [
  { key: "timeline_approvals", label: "Timeline approvals required", description: "Email me when an event needs my approval as admin.", enabled: true },
  { key: "slack_sync", label: "New Slack messages synced", description: "When Socrates ingests new Slack threads into project memory.", enabled: false },
  { key: "github_activity", label: "GitHub PR activity", description: "PR opened, merged, or commented on the connected repo.", enabled: true },
  { key: "socrates_digest", label: "Socrates digest", description: "Weekly summary of what Socrates learned and generated.", enabled: true },
  { key: "new_members", label: "New team members", description: "When someone joins the workspace.", enabled: false },
  { key: "mentions", label: "Mentions in chat", description: "When someone @-mentions you in Socrates.", enabled: true },
];

const MOCK_SESSIONS: Session[] = [
  { id: "s1", device: "MacBook Pro 14 · Chrome 127 · macOS 14.5", deviceType: "laptop", location: "Bangalore, IN · IP 103.211.•••.42", lastActiveAt: "Active now", isCurrent: true },
  { id: "s2", device: "iPhone 15 · Safari · iOS 17.6", deviceType: "phone", location: "Bangalore, IN · IP 103.211.•••.42", lastActiveAt: "1h ago", isCurrent: false },
  { id: "s3", device: "Chrome on Windows · Windows 11", deviceType: "browser", location: "Mumbai, IN · IP 49.36.•••.118", lastActiveAt: "2d ago", isCurrent: false },
  { id: "s4", device: "Safari on iPad · iPadOS 17.5", deviceType: "tablet", location: "Bangalore, IN · IP 103.211.•••.42", lastActiveAt: "5d ago", isCurrent: false },
];

const MOCK_WORKSPACES: Workspace[] = [
  { id: "w1", name: "Playground HQ · Beta Team", role: "admin", isCurrent: true, color: "#C84A1F" },
  { id: "w2", name: "BloomFast", role: "member", isCurrent: false, color: "#2A9D8F" },
  { id: "w3", name: "Sherlock AI", role: "admin", isCurrent: false, color: "#7C6FD9" },
  { id: "w4", name: "Personal Workspace", role: "admin", isCurrent: false, color: "#E5A663" },
];

const MOCK_LINKED: LinkedAccount[] = [
  { id: "la1", service: "google", connected: true, accountIdentifier: "sarah.chen@gmail.com" },
  { id: "la2", service: "github", connected: true, accountIdentifier: "@sarah-c" },
  { id: "la3", service: "microsoft", connected: false },
];

const MOCK_APPEARANCE: AppearancePrefs = { theme: "light", reduceMotion: false };

export function getCurrentUser(): User { if (isMockMode()) return { ...MOCK_USER }; throw new Error("getCurrentUser: backend not yet implemented"); }
export function getNotificationPrefs(): NotificationPref[] { if (isMockMode()) return MOCK_PREFS.map(p => ({ ...p })); throw new Error(); }
export function getActiveSessions(): Session[] { if (isMockMode()) return MOCK_SESSIONS.map(s => ({ ...s })); throw new Error(); }
export function getWorkspaces(): Workspace[] { if (isMockMode()) return MOCK_WORKSPACES.map(w => ({ ...w })); throw new Error(); }
export function getLinkedAccounts(): LinkedAccount[] { if (isMockMode()) return MOCK_LINKED.map(a => ({ ...a })); throw new Error(); }
export function getAppearancePrefs(): AppearancePrefs { if (isMockMode()) return { ...MOCK_APPEARANCE }; throw new Error(); }

export async function updateUser(patch: Partial<User>): Promise<User> {
  if (isMockMode()) { await delay(); return { ...MOCK_USER, ...patch, updatedAt: new Date().toISOString() }; }
  throw new Error();
}
export async function updateNotificationPref(_key: string, _value: boolean): Promise<void> {
  if (isMockMode()) { await delay(200); return; } throw new Error();
}
export async function revokeSession(_id: string): Promise<void> {
  if (isMockMode()) { await delay(); return; } throw new Error();
}
export async function switchWorkspace(_id: string): Promise<void> {
  if (isMockMode()) { await delay(600); return; } throw new Error();
}
export async function connectAccount(id: string): Promise<LinkedAccount> {
  if (isMockMode()) {
    await delay(1000);
    const svc = id === "la1" ? "google" : id === "la2" ? "github" : "microsoft";
    const ident = svc === "google" ? "sarah.chen@gmail.com" : svc === "github" ? "@sarah-c" : "sarah@outlook.com";
    return { id, service: svc, connected: true, accountIdentifier: ident };
  }
  throw new Error();
}
export async function disconnectAccount(id: string): Promise<LinkedAccount> {
  if (isMockMode()) {
    await delay(400);
    const svc = id === "la1" ? "google" : id === "la2" ? "github" : "microsoft";
    return { id, service: svc, connected: false };
  }
  throw new Error();
}
export async function updateAppearance(patch: Partial<AppearancePrefs>): Promise<AppearancePrefs> {
  if (isMockMode()) { await delay(200); return { ...MOCK_APPEARANCE, ...patch }; } throw new Error();
}
