import type { Integration, Member, Workspace } from "../types/integrations";

function isMockMode() { return import.meta.env.DEV; }
const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const MOCK_INTEGRATIONS: Integration[] = [
  { id: "vscode", name: "VS Code", kind: "vscode", description: "Talk to Socrates directly from your editor using uploaded project memory and recent changes.", status: "connected", meta: "Paired device · MacBook Pro 14" },
  { id: "slack", name: "Slack", kind: "slack", description: "Connect Slack channels so Socrates can answer questions from real project discussions.", status: "not_configured", disclaimer: "Slack app credentials are not configured on the beta API yet. OAuth is gated for the beta release." },
  { id: "github", name: "GitHub", kind: "github", description: "Sync commits, pull requests, and branch activity into the project timeline and memory.", status: "connected", meta: "orchestra-app/web · main branch" },
  { id: "calendar", name: "Google Calendar", kind: "calendar", description: "Pull in sprint meetings and project events relevant to your team's planning cadence.", status: "connected", meta: "2 calendars synced · Engineering, Product" },
];

const MOCK_WORKSPACE: Workspace = {
  id: "ws-1",
  name: "Playground HQ · Beta Team",
  slug: "orchestra-beta-team",
  createdAt: "2026-04-12T10:00:00Z",
  plan: "beta",
};

const MOCK_MEMBERS: Member[] = [
  { id: "m1", name: "Sarah Chen", email: "sarah.chen@orchestra.dev", initials: "SC", avatarColor: "#C84A1F", role: "admin", status: "active", isCurrentUser: true },
  { id: "m2", name: "Maya Reddy", email: "maya@orchestra.dev", initials: "MR", avatarColor: "#2A9D8F", role: "admin", status: "active", isCurrentUser: false },
  { id: "m3", name: "Devraj Patel", email: "devraj@orchestra.dev", initials: "DP", avatarColor: "#7C6FD9", role: "member", status: "active", isCurrentUser: false },
  { id: "m4", name: "Priya Sharma", email: "priya@orchestra.dev", initials: "PS", avatarColor: "#E5A663", role: "member", status: "active", isCurrentUser: false },
  { id: "m5", name: "Liam O'Connor", email: "liam@orchestra.dev", initials: "LO", avatarColor: "#8B7FD4", role: "member", status: "active", isCurrentUser: false },
  { id: "m6", name: "Aisha Khan", email: "aisha@orchestra.dev", initials: "AK", avatarColor: "#B8543D", role: "member", status: "pending", isCurrentUser: false },
];

export function getIntegrations(): Integration[] {
  if (isMockMode()) return MOCK_INTEGRATIONS.map((i) => ({ ...i }));
  throw new Error("getIntegrations: backend not yet implemented");
}

export async function connectIntegration(id: string): Promise<Integration> {
  if (isMockMode()) {
    await delay(800);
    const found = MOCK_INTEGRATIONS.find((i) => i.id === id);
    if (!found) throw new Error("Not found");
    const connected: Integration = {
      ...found,
      status: "connected",
      meta: id === "slack" ? "3 channels synced · #engineering, #product, #design" : found.meta,
    };
    return connected;
  }
  throw new Error("connectIntegration: backend not yet implemented");
}

export async function disconnectIntegration(id: string): Promise<Integration> {
  if (isMockMode()) {
    await delay(400);
    const found = MOCK_INTEGRATIONS.find((i) => i.id === id);
    if (!found) throw new Error("Not found");
    return { ...found, status: "not_configured", meta: undefined };
  }
  throw new Error("disconnectIntegration: backend not yet implemented");
}

export function getWorkspaceSettings(): Workspace {
  if (isMockMode()) return { ...MOCK_WORKSPACE };
  throw new Error("getWorkspaceSettings: backend not yet implemented");
}

export async function updateWorkspace(patch: Partial<Workspace>): Promise<Workspace> {
  if (isMockMode()) { await delay(300); return { ...MOCK_WORKSPACE, ...patch }; }
  throw new Error("updateWorkspace: backend not yet implemented");
}

export function getMembers(): Member[] {
  if (isMockMode()) return MOCK_MEMBERS.map((m) => ({ ...m }));
  throw new Error("getMembers: backend not yet implemented");
}

export async function inviteMember(email: string, role: "admin" | "member"): Promise<Member> {
  if (isMockMode()) {
    await delay(600);
    const initials = email.slice(0, 2).toUpperCase();
    return { id: `m-${Date.now()}`, name: email.split("@")[0], email, initials, avatarColor: "#8A8378", role, status: "pending", isCurrentUser: false };
  }
  throw new Error("inviteMember: backend not yet implemented");
}

export async function updateMemberRole(id: string, role: "admin" | "member"): Promise<Member> {
  if (isMockMode()) {
    await delay(300);
    const m = MOCK_MEMBERS.find((m) => m.id === id);
    if (!m) throw new Error("Not found");
    return { ...m, role };
  }
  throw new Error("updateMemberRole: backend not yet implemented");
}

export async function removeMember(_id: string): Promise<void> {
  if (isMockMode()) { await delay(400); return; }
  throw new Error("removeMember: backend not yet implemented");
}
