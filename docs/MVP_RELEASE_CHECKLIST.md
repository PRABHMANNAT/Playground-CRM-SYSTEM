# MVP Release Checklist

This checklist defines the backend MVP release contract for `mvp-v0`. The branch is the same backend with an opt-in runtime profile, not a separate backend repository.

Branch strategy: `main` remains the full-product/future backend branch, while `mvp-v0` remains the separate MVP release branch/profile. GitHub Actions CI runs on pushes to both `main` and `mvp-v0`; MVP dry-run/mock smoke in CI is diagnostic only, and real HTTP smoke remains staging proof outside normal CI.

## Supported In MVP

- Auth, signup/login/refresh/logout/me, and internal JWT routes.
- Project creation, project access, and MVP equal access for active internal project members where policy allows.
- Team members and lightweight responsibilities/task context.
- Uploaded PRD/documents and generated PRD/SRS documents.
- Manual context notes, decisions, meeting notes, chat exports, manual transcripts, and image/chart/screenshot context with captions.
- Fireflies.ai and manual transcript evidence; live Fireflies API remains readiness-gated.
- Product Brain generation and Socrates Q&A over RAG evidence.
- Mermaid diagrams, saved project diagrams, and Live Doc diagram embedding.
- Coding requirements generation/current/history/flowchart.
- Persisted Socrates action suggestions with explicit Apply/Reject.
- Simple manual calendar/events display.
- MVP FDE Readiness Dashboard at `GET /v1/projects/:projectId/dashboard`, with `dashboardKind=fde_readiness`, readiness top cards/sections, Context Snapshot support through Agent Context Packs, and legacy bounded dashboard stats under `operationalSummary`.
- MVP provider gating: `manual_import`, `fireflies_ai`, `slack`, `clickup`, `granola`, and `microsoft_teams` enabled/visible; Gmail, Outlook, and WhatsApp Business direct providers disabled by default.
- Readiness dashboard, Socrates readiness answers, MCP readiness reads, and Product Brain Agent Files readiness projections remain evidence/warnings only and do not mutate Product Brain, Live Doc, proposals, accepted decisions, GitHub, or deployments.

## Deferred Or Out Of MVP

- Complex role hierarchy in MVP UI behavior.
- Direct Gmail/Outlook/WhatsApp integrations in MVP mode. Slack, ClickUp, Granola, and Microsoft Teams are intentionally allowed as read-first communication evidence providers.
- Direct WhatsApp provider integration; screenshots/text exports are manual context/import only.
- Raw audio transcription.
- Advanced finance, costs, subscriptions, renewals, Calendly, and external calendar sync unless explicitly flag-enabled.
- Complex project management, task boards, BI dashboards, and control towers.
- Visible version rollback and complex approval workflows.
- Frontend source and DB provisioning.

## Required Local And CI Gates

```powershell
npm run prisma:generate
npx prisma validate
npm run typecheck
npm run build
npm test
npm run eval:socrates
npm run eval:messages
npm run eval:all
npm run smoke:backend:dry-run
npm run smoke:backend:mock
npm run smoke:mvp:dry-run
npm run smoke:mvp:mock
npm run feature13:release-gate:dry-run
npm run communications:release-gate:dry-run
npm run ops:mvp:supabase-alignment
```

CI runs MVP dry-run/mock smoke as diagnostics. These do not prove launch readiness.

Feature 13 release hardening requires the dry-run release gate plus live Supabase compatibility verification. The dry-run gate checks the GitHub/FDE migrations for destructive operations, confirms the canonical dashboard payload is readiness-first, checks truth/no-write guardrails, validates Socrates/MCP/Agent Files readiness wiring, verifies smoke/eval/doc wiring, and confirms MVP hidden-provider redaction. The non-dry-run gate remains blocked until an operator sets `FEATURE13_LIVE_DB_VERIFIED=true` after live Supabase schema/drift verification. It is still not public launch proof unless real HTTP smoke has passed and `FEATURE13_HTTP_SMOKE_VERIFIED=true` is set.

Slack, ClickUp, and Granola production hardening requires `npm run communications:release-gate:dry-run` plus live Supabase schema/drift verification and deployed provider HTTP smoke before launch proof. The dry-run gate checks the MVP provider profile, env/examples, OAuth/API-key setup paths, webhook raw-body/signature rejection for providers that support webhooks, Granola polling-only behavior, idempotency, read-only/no-truth-mutation guardrails, docs/evals/smoke wiring, and secret/overclaim protections. It remains diagnostic until `COMMUNICATION_PROVIDERS_LIVE_DB_VERIFIED=true` and `COMMUNICATION_PROVIDERS_HTTP_SMOKE_VERIFIED=true` are set by the release owner after real verification.

MVP Socrates eval minimums are required before pilot: at least 85 total MVP cases across the 10 MVP categories listed in [EVALS.md](EVALS.md). Current materialized MVP Socrates cases: 85. Release floor: 85. `tests/mvp-eval-coverage.test.ts` enforces both the per-category minimums and the total 85-case floor. `npm run eval:socrates` and `npm run eval:all` must pass, and failing MVP evals, total case counts below 85, or category counts below minimum block the backend release.

## Required MVP Environment Profile

- Create the deployed MVP `.env` from `.env.mvp.example`, not from the default local/full-backend `.env.example`.
- For staging proof, use `.env.mvp.staging.example` with `NODE_ENV=production` and `DEPLOYMENT_ENV=staging`. For real production, use `.env.mvp.example` with `NODE_ENV=production` and `DEPLOYMENT_ENV=production`.
- If `DEPLOYMENT_ENV` is omitted, `NODE_ENV=production` remains fully strict for backward compatibility.
- Verify `MVP_MODE=true`, `MVP_EQUAL_PROJECT_ACCESS=true`, `MVP_ENABLE_CLIENT_PORTAL=false`, `MVP_SIMPLE_CHANGE_APPLY=true`, `MVP_REQUIRE_MANAGER_APPROVAL=false`, and `MVP_SHOW_VERSION_HISTORY=false`.
- Verify advanced direct providers, finance, subscriptions, external calendar sync, and Calendly remain disabled unless deliberately re-enabled for a scoped staging test.
- Fill real database, Redis, storage, AI, and provider secrets only in private deployment configuration. Do not commit `.env`.

## Required Staging Proof

- Confirm Supabase database alignment with [MVP_SUPABASE_PRODUCTION_ALIGNMENT.md](MVP_SUPABASE_PRODUCTION_ALIGNMENT.md) and [MVP_DATABASE_PRODUCTION_CHECKLIST.md](MVP_DATABASE_PRODUCTION_CHECKLIST.md). Prisma migrations are canonical; `public._prisma_migrations` must match `prisma/migrations`, and Supabase-native migration tracking may remain empty while Prisma remains the app migration system.
- `npm run smoke:http:preflight` runs first and reports no blockers for backend or MVP HTTP smoke.
- The manual GitHub HTTP smoke workflow requires Environment `staging` secrets/variables; configure them from [MVP_HTTP_SMOKE_SECRETS.md](MVP_HTTP_SMOKE_SECRETS.md) before triggering it.
- `npm run smoke:backend:http` passes against deployed API, migrated DB, worker, storage, and AI infrastructure.
- `npm run smoke:mvp:http` passes against the same deployed stack with MVP flags enabled.
- Fireflies live HTTP smoke passes only if live Fireflies launch proof is required and credentials are configured.
- Granola live HTTP smoke passes only when a real Granola API key or managed secret reference is configured, the deployed API and worker can reach the migrated DB, folder listing succeeds, note backfill/incremental sync writes provider-neutral communication evidence, and no key material appears in responses/logs/audit/openTargets.
- HTTP smoke reports must show `mode=http`, `proofLevel=http`, `status=passed`, `launchLoopProven=true`, `canBeUsedForLaunchProof=true`, non-zero executed HTTP requests, required created IDs, Socrates citations/openTargets, provider gating, and client/internal leak checks.
- If preflight reports blockers, mark the release `environment-blocked`; do not describe dry-run/mock or preflight as launch proof.

## Handoff References

- Frontend contract: [MVP_FRONTEND_CONTRACT.md](MVP_FRONTEND_CONTRACT.md).
- Full MVP frontend handoff: [MVP_frontend.md](MVP_frontend.md).
- API contract: [API_SPEC.md](API_SPEC.md) and [api_point.md](api_point.md).
- DB handoff: [DB_HANDOFF.md](DB_HANDOFF.md).
- MVP Supabase alignment: [MVP_SUPABASE_PRODUCTION_ALIGNMENT.md](MVP_SUPABASE_PRODUCTION_ALIGNMENT.md).
- MVP DB production checklist: [MVP_DATABASE_PRODUCTION_CHECKLIST.md](MVP_DATABASE_PRODUCTION_CHECKLIST.md).
- Full MVP DB/runtime owner handoff: [MVP_DAtabase.md](MVP_DAtabase.md).
- Runtime/deploy: [ENV_AND_DEPLOYMENT.md](ENV_AND_DEPLOYMENT.md).
- MVP smoke: [MVP_SMOKE.md](MVP_SMOKE.md).
- Manual HTTP smoke GitHub secrets: [MVP_HTTP_SMOKE_SECRETS.md](MVP_HTTP_SMOKE_SECRETS.md).
- Backend launch: [BACKEND_LAUNCH_CONTRACT.md](BACKEND_LAUNCH_CONTRACT.md).

## Public Launch Blockers

- HTTP backend smoke or MVP smoke has not passed.
- HTTP smoke preflight is blocked by missing staging env, deployed API, DB, worker, storage, AI, or smoke users.
- Database migrations cannot apply from zero.
- Feature 13 release gate fails, live Supabase compatibility is not verified, or the database differs from the Prisma migration shape.
- Prisma migration state does not match `public._prisma_migrations` in the target Supabase database.
- The frontend requires direct Supabase table access without reviewed, scoped RLS policies.
- `pgvector`, worker, storage, Redis/BullMQ where required, or AI providers are unavailable.
- `SIGNUP_MODE=open` in staging or production.
- Security headers or rate limiting disabled in staging or production.
- Connector credentials are stored as raw secrets instead of managed references.
- Dry-run/mock smoke is presented as launch proof.
- Feature 13 evidence, readiness findings, rationale traces, context snapshots, Socrates answers, MCP reads, or generated agent files are presented as accepted Product Brain truth.
- Any Feature 13 route can write GitHub, create PRs, comment on GitHub, auto-merge, trigger deploys, mutate Product Brain, mutate Live Doc, or accept/reject proposals.

## Agent Context Pack Step 1

Feature 11 Step 1 adds project-scoped Agent Context Packs. Packs are derived, citation-backed, token-estimated artifacts available through `/v1/projects/:projectId/agent-context-packs`; they can be created, listed, viewed, refreshed, archived, and soft-deleted. Feature 11 Step 2 exports existing packs as copy-friendly Markdown, Claude, Codex, Cursor, AGENTS.md, JSON, GitHub issue brief, and GitHub PR brief content. Exports do not execute agents, create MCP tools, store agent runs, call GitHub APIs, mutate Product Brain or Live Doc truth, accept/reject proposals, or rewrite original PRD/SRS bytes. In `mvp-v0`, communication evidence defaults to manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams; disabled providers are filtered again at export time. Granola launch proof requires deployed API, real DB, credential vault, worker/indexing path, a real Granola API key where live proof is claimed, and smoke proving API-key redaction plus note/summary/transcript evidence ingestion. Microsoft Teams launch proof requires deployed API, real DB, credential vault, worker/indexing path, Microsoft OAuth credentials/test tenant/admin consent where needed, selected teams/channels, and smoke proving token redaction plus channel/reply evidence ingestion. See `docs/AGENT_CONTEXT_LAYER.md`.

Feature 12 Step 3 release checklist:

- Quality report exists and has no critical findings.
- Drift report exists and has no critical findings.
- Release gate is `pass` or understood `pass_with_warnings`.
- GitHub PR sync is disabled/readiness-gated by default in MVP.
- Any dry-run PR plan includes only generated Markdown agent files.
- No auto-merge, direct protected-branch write, code-file write, Product Brain mutation, Live Doc mutation, or proposal accept/reject path is enabled.
- Disabled provider evidence is excluded from generated files, reports, dashboard summaries, MCP outputs, and PR body text.
## Feature 11 Step 5 Release Checks

- Generate a context pack and quality report.
- Export the pack, record a manual agent run, and generate an agent-run quality review.
- Confirm review findings cite `agent_quality_review`/`agent_run` evidence and preserve openTargets.

## Feature 12 Step 1 Release Checks

- Preview the default Product Brain Agent File Set and confirm all seven Markdown files are present.
- Generate the default file set and confirm versions are persisted inside Orchestra only.
- Confirm `AGENTS.md` includes MVP branch rules and no hidden-provider details.
- Confirm generated responses return `noRepoWrite: true`.
- Confirm Product Brain, Live Doc, proposals, GitHub, and repository files are not mutated by preview/generate.
- Confirm dashboard/review pressure exposes possible drift and follow-up counts.
- Confirm disabled MVP providers are flagged/excluded.
- Confirm review reports do not mutate Product Brain, Live Doc, proposals, accepted decisions, source evidence, or repository state.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import` or `fireflies_ai`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Slack, ClickUp, Granola, and Microsoft Teams are read-first MVP evidence providers; Gmail/Outlook/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.

## Feature 13 GitHub Foundation Checks

- Confirm only `main` and `mvp-v0` branches are used for backend delivery.
- Confirm GitHub flags are read-only: `GITHUB_READ_ONLY_MODE=true`, `GITHUB_WRITE_ACTIONS_ENABLED=false`, `GITHUB_CONTENT_SCAN_ENABLED=false`, `MVP_GITHUB_PR_AUTOMATION_ENABLED=false`.
- Confirm migrations are additive and do not store raw tokens, private keys, webhook secrets, OAuth secrets, PATs, or unbounded repo contents.
- Run GitHub unit/API tests, `npm run eval:github-integration`, backend dry-run/mock smoke, MVP dry-run/mock smoke, and Fireflies dry-run/mock smoke.
- Do not claim live GitHub/HTTP launch proof until deployed API, migrated DB, worker/storage/AI, and a real GitHub App/webhook configuration are tested.
