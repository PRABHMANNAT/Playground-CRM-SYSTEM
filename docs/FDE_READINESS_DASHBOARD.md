# FDE Readiness Dashboard

Feature 13 Part 1 implements the GitHub Integration Foundation. Feature 13 Part 2 adds the MVP-safe Engineering Evidence Index. Part 3 creates FDE Readiness Intelligence on top of that evidence for Conflict Radar, Safe-to-Touch, Duplicate Work Detection, Live Working Map, Rationale Trace, and decision engineering links. Part 4 makes the FDE Readiness Dashboard the main project dashboard at `GET /v1/projects/:projectId/dashboard`. Part 5 is the production-hardening layer: database compatibility checks, safety gates, evals, smoke, docs, and release rollout controls for both `main` and `mvp-v0`.

Implemented now:

- GitHub App installation metadata.
- Repository metadata.
- Repository-to-project mapping.
- Optional GitHub user identity linking.
- Webhook signature verification and dedupe.
- Read-only backfill/sync-run foundation.
- Normalized GitHub engineering evidence records.
- Provider-neutral engineering evidence records from GitHub, Agent Runs, route registry, and manual entries.
- Mock vs Real Registry foundation.
- Integration Seams foundation.
- Branch & Deploy Truth foundation.
- TODO/FIXME foundation.
- Conflict Radar findings from deterministic overlap, route, TODO/drift, and agent/PR evidence.
- Safe-to-Touch signals with `green`, `yellow`, `red`, and `unknown` status.
- Duplicate work findings from file/route overlap.
- Near-real-time Live Working Map signals from evidence, not true IDE live presence.
- Rationale Trace records and trace hops with confidence labels.
- Decision engineering links to existing accepted decisions.
- Frontend/API readiness contracts for future setup screens.
- Canonical readiness-first project dashboard payload with `dashboardKind=fde_readiness`.
- `readinessSummary` top cards for Real Coverage, Open Seams, Blocking Conflicts, Decisions Today, Unsafe-to-Touch Files, Agent Runs Needing Review, stale context, and deploy truth.
- Existing operational dashboard stats preserved under `operationalSummary`.
- Dashboard sections for Mock vs Real, Integration Seams, Conflict Radar, Safe-to-Touch, Live Working Map, Rationale Trace/Decision Log, blocked/waiting graph, duplicate work, Branch & Deploy Truth, Agent Activity, TODO/FIXME, and Context Snapshot suggestions.
- Dashboard Context Snapshot endpoint powered by Agent Context Packs.
- Socrates/RAG readiness source contract: answers can cite readiness findings while distinguishing them from accepted Product Brain truth.
- Read-only MCP readiness tools/resources where MCP is enabled.
- Product Brain Agent Files include Engineering Readiness projection lines where Feature 12 exists.
- Feature 13 release gate diagnostics in `npm run feature13:release-gate:dry-run`; real release also requires live Supabase verification and real HTTP smoke.

Part 4 scope limits:

- This is not `/dashboard-v2`; the canonical route is `GET /v1/projects/:projectId/dashboard`.
- Part 3 does not implement the final full dashboard replacement; Part 4 makes the existing canonical dashboard readiness-first.
- Part 4 does not implement frontend UI code.
- Context Snapshot creates or previews an Agent Context Pack; it does not execute Claude, Codex, Cursor, or other external agents.
- Socrates readiness answers are grounded explanations, not accepted truth.
- MCP readiness tools are read-only.
- Generated Product Brain Agent Files are projections, not source truth.
- Part 4 does not write to GitHub.
- Part 4 does not mutate Product Brain.
- GitHub write automation.
- GitHub PR creation, branch creation, comments, review requests, file writes, or auto-merge.
- Deploy actions.
- True VS Code/Cursor/IDE live presence.
- Product Brain mutation.
- Live Doc mutation.
- Proposal acceptance/rejection.
- Accepted decision creation.

Part 5 hardening limits:

- Dry-run/mock smoke is diagnostic only and is not launch proof.
- Real launch readiness requires HTTP smoke against the deployed API, migrated Supabase database, worker, storage, and AI providers.
- Rationale Trace can be `confirmed`, `possible`, or low-confidence/abstained; weak semantic matches must not be promoted to confirmed rationale.
- GitHub evidence, agent claims, dashboard findings, MCP reads, context snapshots, and generated agent files remain evidence/projections/warnings.
- No Feature 13 path may accept/reject proposals, mutate Product Brain, mutate Live Doc, create accepted decisions, write GitHub, trigger deploys, or auto-merge.

GitHub data and FDE readiness findings are engineering evidence, not Product Brain truth. Readiness intelligence remains an operational warning/provenance layer unless a future reviewed workflow explicitly promotes a change through Orchestra's truth-gated path. Low-confidence rationale traces are possible related rationale, not confirmed truth.

MVP note: `mvp-v0` includes a read-first, MVP-safe dashboard profile. It excludes hidden communication providers by default, broad repo scanning, client-facing readiness output, PR automation, repo writes, auto-merge, true IDE presence, direct deploy actions, and any Product Brain/Live Doc/proposal mutation.

## Part 4 API Contract

`GET /v1/projects/:projectId/dashboard` returns a readiness-first payload. The primary fields are `dashboardKind`, `computedAt`, `project`, `readinessSummary`, section payloads, `contextSnapshotSuggestions`, `operationalSummary`, `quickLinks`, `limitations`, `warnings`, `citations`, and `openTargets`.

Supporting dashboard routes are internal and project-scoped:

- `GET /v1/projects/:projectId/dashboard/readiness`
- `GET /v1/projects/:projectId/dashboard/mock-real`
- `GET /v1/projects/:projectId/dashboard/seams`
- `GET /v1/projects/:projectId/dashboard/conflicts`
- `GET /v1/projects/:projectId/dashboard/files/:filePath/safe-to-touch`
- `POST /v1/projects/:projectId/dashboard/context-snapshot`
- `GET /v1/projects/:projectId/dashboard/rationale-trace`
- `GET /v1/projects/:projectId/dashboard/branch-deploy-truth`
- `GET /v1/projects/:projectId/dashboard/agent-activity`

All routes require active internal project membership, enforce org/project scope, block client-token access, preserve citations/openTargets, and include read-only/no-truth-mutation warnings. In MVP mode, disabled provider evidence is excluded with generic limitations only.

## Database Safety

Part 4 reuses the existing `dashboard_snapshots`, Agent Context Pack, MCP, Product Brain Agent Files, Engineering Evidence, and FDE Readiness Intelligence models. It does not add a new migration in `mvp-v0`; no tables, columns, enum values, indexes, constraints, credentials, or raw repository contents are added for Part 4. Part 5 also prefers no schema changes and treats migration work as a database compatibility operation only.

The Supabase production project must be checked before release with:

```powershell
npm run prisma:generate
npx prisma validate
supabase db push --linked --dry-run
npm run feature13:release-gate:dry-run
```

No raw GitHub tokens, private keys, webhook secrets, OAuth secrets, MCP tokens, provider credentials, or Supabase keys are stored in the database by this dashboard work. If migrations are required to synchronize an existing Supabase database, they must be additive, ordered, validated against the current database, and applied without reset, drop, truncate, destructive rename, or `db push` as the production source of truth.

## Part 5 Release Gate

`npm run feature13:release-gate:dry-run` performs static Feature 13 release checks for schema models, migration safety, dashboard contract, truth/no-write guardrails, Socrates/MCP/Agent Files integration, eval/smoke wiring, docs, secret patterns, and MVP provider gating. In `mvp-v0`, the default `feature13:release-gate` profile is MVP. In `main`, the default profile is full-product.

The non-dry-run release gate is intentionally blocked unless `FEATURE13_LIVE_DB_VERIFIED=true` is set by an operator after live Supabase drift/schema verification. It is not HTTP launch proof unless `FEATURE13_HTTP_SMOKE_VERIFIED=true` is also set after real HTTP smoke against deployed infrastructure.
