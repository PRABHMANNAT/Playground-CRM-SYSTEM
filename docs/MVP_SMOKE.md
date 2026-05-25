# MVP Smoke Harness

`scripts/smoke/mvp-smoke.ts` is the MVP-specific release diagnostic and staging proof harness. It covers the `mvp-v0` backend loop: auth, project/team access, PRD/SRS, context/image context, manual and Fireflies transcript evidence, Product Brain path, Socrates with citations/open targets, diagrams, Live Doc embedding, coding requirements, responsibilities, Socrates actions, simple calendar, the readiness-first FDE project dashboard, provider gating, advanced-ops gating, client/internal denial, project scoping, and response secret checks.

## Commands

```powershell
npm run smoke:http:preflight
npm run smoke:mvp:dry-run
npm run smoke:mvp:mock
npm run ops:mvp:supabase-alignment
npm run smoke:mvp:http
```

CI runs only `smoke:mvp:dry-run` and `smoke:mvp:mock`. Do not require `smoke:mvp:http` in CI unless staging API, database, worker, storage, AI, auth, and smoke credentials are available.

Dry-run and mock can use repo defaults. HTTP MVP smoke must run against an actual MVP deployment environment; run `npm run smoke:http:preflight` first. Use `.env.mvp.example` for MVP production (`NODE_ENV=production`, `DEPLOYMENT_ENV=production`) and `.env.mvp.staging.example` for staging proof (`NODE_ENV=production`, `DEPLOYMENT_ENV=staging`), then copy values into private deployment or shell configuration.

For manual HTTP smoke GitHub Environment secret setup, see [MVP_HTTP_SMOKE_SECRETS.md](MVP_HTTP_SMOKE_SECRETS.md).

For the full MVP frontend handoff, see [MVP_frontend.md](MVP_frontend.md).

For the full DB owner handoff needed to make HTTP smoke runnable, see [MVP_DAtabase.md](MVP_DAtabase.md).

For connected Supabase alignment, run `npm run ops:mvp:supabase-alignment` with `DATABASE_URL` set privately. The script is read-only and checks Prisma migration state, required MVP table families, RLS hard-deny posture, extension/index warnings, and raw-secret column shape. Its report is diagnostic evidence only and is not HTTP launch proof.

Smoke diagnostics are not a substitute for Socrates evals. MVP release also requires `npm run eval:socrates` and `npm run eval:all` to pass the at-least-85-case MVP Socrates eval floor documented in [EVALS.md](EVALS.md), with `tests/mvp-eval-coverage.test.ts` enforcing the category minimums and total floor.

Feature 13 Part 4 smoke coverage checks that the canonical project dashboard route is registered, returns `dashboardKind=fde_readiness`, preserves `operationalSummary`, exposes readiness sections and Context Snapshot routing, excludes hidden providers, and does not claim GitHub writes, auto-merge, deploy mutation, Product Brain mutation, Live Doc mutation, or proposal accept/reject.

## Modes

| Mode | Proof level | Real HTTP | Real DB/AI | Launch proof |
| --- | --- | ---: | ---: | ---: |
| `dry-run` | `diagnostic` | no | no | no |
| `mock` | `mock` | no | no | no |
| `http` | `http` | yes | yes | yes, only on full pass |

Dry-run reports use `status=diagnostic`, `launchLoopProven=false`, `canBeUsedForLaunchProof=false`, and `executedHttpRequests=0`.

Mock reports use `status=mock_passed` or `failed`, `launchLoopProven=false`, `canBeUsedForLaunchProof=false`, and `executedHttpRequests=0`.

HTTP reports can use `status=passed`, `launchLoopProven=true`, and `canBeUsedForLaunchProof=true` only when real HTTP requests were executed and all critical MVP assertions passed. HTTP mode must fail or degrade if required created IDs, Socrates citations/open targets, provider-gating assertions, client leak checks, or project-scoping checks are missing.

## Report Files

- `artifacts/smoke/http-smoke-preflight-report.json`
- `artifacts/smoke/http-smoke-preflight-report.md`
- `artifacts/smoke/mvp-dry-run-report.json`
- `artifacts/smoke/mvp-dry-run-report.md`
- `artifacts/smoke/mvp-mock-report.json`
- `artifacts/smoke/mvp-mock-report.md`
- `artifacts/smoke/mvp-http-report.json`
- `artifacts/smoke/mvp-http-report.md`

Generated reports are local artifacts. Do not commit runtime reports unless repo policy explicitly changes, and never commit reports containing live tokens, customer data, transcripts, or credentials.

## HTTP Prerequisites

- `MVP_SMOKE_BASE_URL` or `SMOKE_BASE_URL` points to the deployed API.
- Smoke auth credentials exist, are scoped to test data, and the manager/dev/client users can participate in the same smoke org/project profile. The HTTP harness can create missing users, but pre-seeding the smoke users in one org is the preferred staging setup.
- PostgreSQL migrations are deployed and `pgvector` is enabled.
- Prisma migrations are the canonical source of truth; `public._prisma_migrations` matches `prisma/migrations`.
- Direct Supabase table access is not required by the MVP frontend; the backend API enforces auth, org/project scoping, MVP provider gating, and client-safe filtering.
- Worker, Redis/BullMQ if used, storage, and AI provider configuration are available.
- `MVP_MODE=true` and MVP flags match `.env.mvp.example` and `docs/MVP_FEATURE_FLAGS.md`.
- Optional live Fireflies proof is configured only when `MVP_SMOKE_EXPECT_FIREFLIES_LIVE=true`.

`npm run smoke:http:preflight` is an environment readiness check, not launch proof. It reports `proofLevel=readiness_check`, whether backend and MVP HTTP smoke can run, checked URLs, exact missing env vars, fixture-path blockers, and warnings. It blocks localhost base URLs unless `SMOKE_ALLOW_LOCALHOST_HTTP=true` or `-- --allow-localhost` is used for an explicit local rehearsal.

Useful flags:

- `MVP_SMOKE_EXPECT_AI=true|false`
- `MVP_SMOKE_EXPECT_WORKER=true|false`
- `MVP_SMOKE_EXPECT_FIREFLIES_LIVE=true|false`
- `MVP_SMOKE_KEEP_DATA=true|false`
- `MVP_SMOKE_TIMEOUT_MS`
- `MVP_SMOKE_POLL_INTERVAL_MS`

If a flag skips a critical MVP proof, the report must not claim launch proof.

HTTP launch proof requires all of these fields in the final HTTP report: `mode=http`, `proofLevel=http`, `status=passed`, `launchLoopProven=true`, `canBeUsedForLaunchProof=true`, `executedHttpRequests > 0`, required created IDs, Socrates citations/openTargets, provider gating verified, advanced ops gating verified, client/internal leakage blocked, and response secret scan passed.

Auth token responses from `/v1/auth/login` and `/v1/auth/signup` are used only to drive the smoke session and are excluded from the final response-secret scan. All non-auth JSON responses observed by the HTTP smoke remain scanned for credential refs, provider tokens, API keys, authorization headers, and password hashes.

## Troubleshooting

- Dry-run failures usually mean required docs, package scripts, or route-plan metadata are missing.
- Mock failures usually mean the smoke report semantics or mocked lifecycle assertions drifted.
- HTTP failures are release blockers only after staging infrastructure and credentials are confirmed ready.
- Dry-run/mock success does not prove a deploy, database, worker, storage, AI provider, or Fireflies live API.
- If preflight is environment-blocked, DB/backend/frontend owners must provide the missing deployed API URL, migrated Postgres + pgvector, Redis/BullMQ worker, object storage, AI provider credentials, smoke users, and MVP profile flags before HTTP proof can run.

## Agent Context Pack Step 1

Feature 11 Step 1 adds project-scoped Agent Context Packs. Packs are derived, citation-backed, token-estimated artifacts available through `/v1/projects/:projectId/agent-context-packs`; they can be created, listed, viewed, refreshed, archived, and soft-deleted. Feature 11 Step 2 adds export smoke coverage for format listing, preview, and generation of copy-friendly Markdown, Claude, Codex, Cursor, AGENTS.md, JSON, GitHub issue brief, and GitHub PR brief outputs. Exports do not execute agents, create MCP tools, store agent runs, call GitHub APIs, mutate Product Brain or Live Doc truth, accept/reject proposals, or rewrite original PRD/SRS bytes. In `mvp-v0`, communication evidence defaults to manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams; Gmail/Outlook/WhatsApp evidence is filtered from exports by default. Granola smoke should cover readiness/API-key redaction plus folder, notes, detail-with-transcript, unavailable-note, and provider-neutral evidence ingestion paths in mock/local mode. Teams smoke should cover provider visibility, Microsoft config readiness gating, selected team/channel sync gating, no write actions, no webhook lifecycle overclaim, and no Product Brain/Live Doc mutation. Live proof still requires real provider credentials, deployed API, DB, worker, storage, and AI/mock configuration. See `docs/AGENT_CONTEXT_LAYER.md`.

Slack MVP smoke must prove the read-only loop in mock/dry-run mode: provider readiness includes Slack, missing Slack env is reported as readiness-gated/not configured, OAuth URL generation uses Slack OAuth v2, OAuth callback stores credentials only through the vault path, channel listing is token-backed and secret-free, backfill uses `conversations.history` and `conversations.replies`, Events API signatures reject invalid/stale requests, URL verification returns the challenge, duplicate webhook deliveries are deduped, Slack messages appear as communication evidence/citations/openTargets, and Slack connector flows do not mutate Product Brain, Live Doc, or proposal acceptance state.

Step 4 smoke expectations for Slack and ClickUp are diagnostic in dry-run/mock mode: visible provider evidence can appear in the communication timeline, provider/source-subtype filters are accepted, message chunks preserve provider provenance, dashboard `providerPressure[]` reports Slack/ClickUp health and review pressure, pending provider-derived proposals remain pending, and provider sync/webhook/timeline/Socrates/dashboard paths do not mutate Product Brain, mutate Live Doc, accept/reject proposals, or leak raw provider tokens/secrets. HTTP launch proof still requires real deployed API, DB, worker, storage, AI/mock configuration, and real provider credentials.

Feature 12 Step 3 smoke covers MVP agent-file quality, drift, release gate, GitHub readiness, and GitHub PR dry-run contract. It verifies PR sync is disabled/readiness-gated by default, dry-run does not write GitHub, auto-merge is denied, only generated Markdown files are eligible, disabled providers are not leaked, and Product Brain/Live Doc/proposal truth is not mutated.

Feature 11 Step 3 adds MVP smoke coverage for Agent Run Memory route registration, manual run recording, lifecycle status/review states, dashboard pressure shape, and Socrates mock answerability through `agent_run` citations/open targets. Dry-run/mock smoke still does not prove deployed API, migrated DB, worker, storage, AI, or Fireflies live integration.
## Step 5 Smoke Coverage

MVP dry-run/mock smoke includes Agent Quality and Drift Detection route coverage for context-pack quality reports, agent-run quality reviews, Socrates review retrieval, dashboard review pressure, MVP-mode violation detection, and the invariant that reviews do not mutate Product Brain, Live Doc, proposals, or accepted decisions.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import` or `fireflies_ai`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Slack, ClickUp, Granola, and Microsoft Teams are read-first MVP evidence providers; Gmail/Outlook/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.

## Product Brain Agent Files

MVP smoke now includes Feature 12 Step 1 route coverage for previewing and generating Product Brain Agent Files. Dry-run/mock smoke verifies the contract shape only. HTTP mode, when real backend infrastructure is available, previews the default file set, generates persisted file versions inside Orchestra, asserts all seven Markdown files exist, checks MVP branch rules in `AGENTS.md`, checks hidden provider details are not leaked, and verifies `noRepoWrite: true`.

## GitHub Foundation

MVP dry-run/mock smoke includes Feature 13 route coverage for readiness, repo status/linking, webhook ingestion, backfill, and sync runs. Mock mode verifies valid webhook acceptance, invalid signature rejection, duplicate delivery dedupe, read-only enforcement, no GitHub writes, no auto-merge, no repo mutation, and no Product Brain/Live Doc/proposal mutation. HTTP mode is not live GitHub proof unless real staging GitHub App/webhook configuration is present.

## Engineering Evidence Index

MVP dry-run/mock smoke includes Feature 13 Part 2 route coverage for engineering evidence, source counts, Mock vs Real, Integration Seams, Branch & Deploy Truth, TODO/FIXME, and manual registry entries. Mock mode verifies the route contract and read-only/no-truth-mutation assertions only. It does not prove final FDE dashboard intelligence, real GitHub backfill, production/staging deployment truth, frontend repo scanning, or HTTP launch readiness.

## FDE Readiness Intelligence

MVP dry-run/mock smoke includes Feature 13 Part 3 route coverage for Conflict Radar, Safe-to-Touch, Duplicate Work, Live Working Map, Rationale Trace, and decision engineering links. Mock mode verifies read-first/no-truth-mutation/no-GitHub-write assertions and hidden-provider exclusion semantics only. It does not prove final dashboard replacement, Context Snapshot Button, true IDE live presence, deployed HTTP readiness, production database migration, or live GitHub/deploy provider evidence.
