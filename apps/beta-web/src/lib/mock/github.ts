import { canUseMockFallback } from "../api";

export interface GithubPR { number: number; title: string; author?: string; additions: number; deletions: number; age: string; status: "open" | "draft" | "ready" | "stalled"; hasConflict?: boolean }
export interface GithubPerson { name: string; initials: string; color: string }
export interface InFlightLane { person: GithubPerson; prCount: number; lastCommit: string; prs: GithubPR[] }
export interface GithubConflict { id: string; severity: "high" | "medium"; prs: { number: number; title: string; author: string }[]; overlappingFiles: string[] }
export interface GithubCommit { hash: string; message: string; author: string; age: string; ci: "passing" | "failing" }
export interface GithubBranch { name: string; commitsAhead: number; commitsBehind: number; author: string; status: "active" | "stale" }

export interface GithubData {
  buildStatus: { mainBranch: { status: string; lastCommitHash: string; lastCommitAt: string }; openPRs: { total: number; readyToMerge: number }; failingChecks: number; testCoverage: { current: number; trend: string; delta: number } };
  conflicts: GithubConflict[];
  inFlight: InFlightLane[];
  recentCommits: GithubCommit[];
  branches: GithubBranch[];
}

export const mockGithubData: GithubData = {
  buildStatus: {
    mainBranch: { status: "passing", lastCommitHash: "a3f9c21", lastCommitAt: "2h ago" },
    openPRs: { total: 6, readyToMerge: 2 },
    failingChecks: 1,
    testCoverage: { current: 78, trend: "up", delta: 2 },
  },
  conflicts: [
    { id: "c1", severity: "high", prs: [{ number: 47, title: "feat: magic-link auth refactor", author: "maya-c" }, { number: 52, title: "fix: session token rotation", author: "devraj" }], overlappingFiles: ["auth.ts", "session.ts", "middleware/auth.ts"] },
    { id: "c2", severity: "medium", prs: [{ number: 51, title: "feat: stripe promo codes", author: "priya-s" }, { number: 54, title: "feat: api rate limiter", author: "liam-o" }], overlappingFiles: ["routes/api/index.ts"] },
  ],
  inFlight: [
    { person: { name: "Maya Chen", initials: "MC", color: "#C84A1F" }, prCount: 2, lastCommit: "1h ago", prs: [{ number: 47, title: "feat: magic-link auth refactor", additions: 1842, deletions: 203, age: "2d ago", status: "open", hasConflict: true }, { number: 49, title: "fix: token refresh edge case", additions: 47, deletions: 12, age: "5h ago", status: "ready" }] },
    { person: { name: "Devraj Patel", initials: "DP", color: "#7C6FD9" }, prCount: 2, lastCommit: "3h ago", prs: [{ number: 52, title: "fix: session token rotation", additions: 312, deletions: 89, age: "1d ago", status: "open", hasConflict: true }, { number: 43, title: "migration: add soft-delete columns", additions: 247, deletions: 12, age: "8d ago", status: "stalled" }] },
    { person: { name: "Priya Sharma", initials: "PS", color: "#E5A663" }, prCount: 1, lastCommit: "6h ago", prs: [{ number: 51, title: "feat: stripe promo codes", additions: 524, deletions: 18, age: "3d ago", status: "open", hasConflict: true }] },
    { person: { name: "Liam O'Connor", initials: "LO", color: "#2A9D8F" }, prCount: 2, lastCommit: "30m ago", prs: [{ number: 54, title: "feat: api rate limiter", additions: 187, deletions: 34, age: "12h ago", status: "open", hasConflict: true }, { number: 55, title: "chore: dependency updates", additions: 12, deletions: 8, age: "1h ago", status: "draft" }] },
    { person: { name: "Sarah Chen", initials: "SC", color: "#C84A1F" }, prCount: 1, lastCommit: "yesterday", prs: [{ number: 50, title: "docs: API documentation map", additions: 0, deletions: 0, age: "2d ago", status: "ready" }] },
  ],
  recentCommits: [
    { hash: "a3f9c21", message: "fix: socrates panel collapse animation", author: "maya-c", age: "2h ago", ci: "passing" },
    { hash: "8b2e445", message: "feat: dashboard stat cards", author: "devraj", age: "4h ago", ci: "passing" },
    { hash: "c7d1f88", message: "refactor: rename connectors to integrations", author: "priya-s", age: "yesterday", ci: "passing" },
    { hash: "3e4f112", message: "fix: session rotation edge case", author: "devraj", age: "2d ago", ci: "failing" },
    { hash: "7d8b321", message: "docs: add API map", author: "sarah-c", age: "2d ago", ci: "passing" },
  ],
  branches: [
    { name: "main", commitsAhead: 0, commitsBehind: 0, author: "system", status: "active" },
    { name: "feature/magic-link-auth", commitsAhead: 14, commitsBehind: 2, author: "maya-c", status: "active" },
    { name: "feature/session-rotation", commitsAhead: 8, commitsBehind: 3, author: "devraj", status: "active" },
    { name: "feature/stripe-promo", commitsAhead: 6, commitsBehind: 5, author: "priya-s", status: "active" },
    { name: "feature/rate-limiter", commitsAhead: 4, commitsBehind: 1, author: "liam-o", status: "active" },
    { name: "chore/dep-bump-may", commitsAhead: 2, commitsBehind: 12, author: "liam-o", status: "stale" },
  ],
};

export function getGithubData(): GithubData {
  if (canUseMockFallback()) return mockGithubData;
  throw new Error("getGithubData: backend not yet implemented");
}
