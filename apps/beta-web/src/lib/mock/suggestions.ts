import type { Suggestion } from "../types/suggestions";
import { canUseMockFallback } from "../api";

export const mockSuggestions: Suggestion[] = [
  {
    id: "s1", category: "merge_conflicts", severity: "high",
    title: "PR #47 and PR #52 both modifying auth core",
    description: "Maya's auth refactor and Devraj's session improvements both touch auth.ts, session.ts, and middleware/auth.ts. Merging either first will require the other to rebase.",
    detectedAt: "2h ago",
    evidence: { type: "merge_conflict", prs: [{ number: 47, title: "feat: magic-link auth refactor", author: "maya-c" }, { number: 52, title: "fix: session token rotation", author: "devraj" }], overlappingFiles: ["auth.ts", "session.ts", "middleware/auth.ts"] },
    primaryAction: { label: "PROMOTE TO TIMELINE", variant: "terracotta-filled", target: "/timeline" },
  },
  {
    id: "s2", category: "merge_conflicts", severity: "medium",
    title: "PR #51 and PR #54 both editing API routes",
    description: "Priya's promo code endpoints and Liam's rate limiter both modify routes/api/index.ts.",
    detectedAt: "6h ago",
    evidence: { type: "merge_conflict", prs: [{ number: 51, title: "feat: stripe promo codes", author: "priya-s" }, { number: 54, title: "feat: api rate limiter", author: "liam-o" }], overlappingFiles: ["routes/api/index.ts"] },
    primaryAction: { label: "VIEW IN GITHUB", variant: "outline", target: "/github" },
  },
  {
    id: "s3", category: "spec_drift", severity: "high",
    title: "OAuth is shipping despite PRD saying v1 is magic-link only",
    description: "BloomFast PRD v2 §2.1 specifies magic-link auth for v1. PR #47 (in review) implements OAuth flows. Either the PRD needs updating or the PR needs scoping back.",
    detectedAt: "1d ago",
    evidence: { type: "spec_drift", docQuote: "\"v1 ships with magic-link only. OAuth deferred to v2 pending design review.\"", docSource: "BloomFast PRD v2 §2.1", realityQuote: "\"feat: implement OAuth flow with Google + GitHub providers\"", realitySource: "PR #47 description" },
    primaryAction: { label: "OPEN IN MEMORY", variant: "outline", target: "/memory" },
  },
  {
    id: "s4", category: "stalled_work", severity: "medium",
    title: "PR #43 has had no activity in 7 days",
    description: "Devraj's database migration PR is waiting on review from Sarah. Last comment 7 days ago.",
    detectedAt: "just now",
    evidence: { type: "stalled", pr: { number: 43, title: "migration: add soft-delete columns", author: "devraj", additions: 247, deletions: 12 }, lastActivityDays: 7, blockedOn: "Sarah Chen" },
    primaryAction: { label: "VIEW PR", variant: "outline", target: "/github?pr=43" },
  },
  {
    id: "s5", category: "reviewer_suggestions", severity: "low",
    title: "PR #47 has no reviewers assigned",
    description: "Based on file history, Maya (14/18 files) and Devraj (middleware owner) are the best fit.",
    detectedAt: "30m ago",
    evidence: { type: "reviewer", pr: { number: 47, title: "feat: magic-link auth refactor" as string, author: "maya-c" }, suggestions: [{ name: "Maya Chen", initials: "MC", reason: "Touched 14 of 18 changed files" }, { name: "Devraj Patel", initials: "DP", reason: "Owns middleware/* directory" }] },
    primaryAction: { label: "ASSIGN REVIEWER", variant: "outline" },
  },
  {
    id: "s6", category: "decision_conflicts", severity: "high",
    title: "Slack consensus contradicts shipped Pro tier code",
    description: "Thread in #product on May 12 reached consensus to defer Pro subscription to v2. PR #38 (merged) added Stripe Pro tier logic.",
    detectedAt: "3h ago",
    evidence: { type: "decision_conflict", slackQuote: "\"Agreed — Pro tier deferred to v2. Beta launches with free tier only.\"", slackSource: "#product · May 12", codeQuote: "\"feat: add stripe pro subscription tier with monthly + annual\"", codeSource: "a3f9c21 · main" },
    primaryAction: { label: "RECONCILE IN TIMELINE", variant: "terracotta-filled", target: "/timeline" },
  },
  {
    id: "s7", category: "coverage_gaps", severity: "medium",
    title: "Driver Assignment spec has no engineering activity",
    description: "BloomFast PRD v2 §3.2 hasn't been referenced in any commit or PR for 18 days. Scoped for sprint 4 — currently sprint 5.",
    detectedAt: "1d ago",
    evidence: { type: "coverage_gap", docSection: "BloomFast PRD v2 · §3.2 Driver Assignment", inactivityDays: 18, scopedSprint: 4, currentSprint: 5 },
    primaryAction: { label: "ASK SOCRATES", variant: "outline", target: "/socrates?prefill=What's%20the%20status%20of%20driver%20assignment%3F" },
  },
];

export function getSuggestions(): Suggestion[] {
  if (canUseMockFallback()) return [...mockSuggestions];
  throw new Error("getSuggestions: backend not yet implemented");
}
