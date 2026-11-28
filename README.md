# Playground CRM

This branch includes the Playground company workspace in `apps/beta-web` and the existing Orchestra API, retrieval, audit and approval services.

## Run the workspace locally

Install Node.js, PostgreSQL with pgvector, and Redis. On this Mac, the launcher uses the installed PostgreSQL 18 and Redis binaries.

```sh
npm ci
npm --prefix apps/beta-web ci
npm run playground
```

Open **http://127.0.0.1:5173**. The launcher prepares the database, applies migrations, and starts the API, background worker and frontend. No login or signup is required. `Ctrl+C` stops the app processes; PostgreSQL and Redis remain running, and the same records load next time.

- `npm run playground:setup` prepares just the database and queue.
- `.env` holds ignored local configuration and generated local secrets. Existing configuration is preserved.
- `.playground/postgres/` contains the persistent database, isolated from other PostgreSQL installations, on port 55432.
- `.playground/redis/` contains the durable background queue, on port 56379.
- `storage/` contains original uploaded files. `.playground/*.log` contains service logs.
- The API runs at `http://127.0.0.1:3000`. `/v1/workspace/bootstrap` checks the database connection and reports integration availability.

`AUTH_MODE=workspace` provisions one persistent shared workspace identity. Requests still use the existing project permissions, record versions, approvals and audits; all changes are attributed to that shared identity. Founders are record owners and dashboard views, with no separate accounts. Other Orchestra deployments retain token authentication with `AUTH_MODE=required`. Local services bind to loopback; this command does not publish a public deployment.

Socrates uses the existing OpenAI integration. A securely configured `OPENAI_API_KEY` is required for real answers and semantic indexing. Restart the app after connecting it. Without a key, records, calendars, notes and file storage work; AI shows an unavailable state and never generates simulated answers. Notes retain lexical indexing. Existing documents can be reprocessed through the document API after AI is connected.

Slack, Google Calendar and GitHub retain their existing OAuth/App integrations and require their own provider configuration and account connections. Settings reports these states and enables connection actions when configured. The native shared calendar and manual meeting links work independently of external calendar sync.

Preview data is disabled by default. `VITE_PREVIEW_MODE=true` explicitly enables development previews. The frontend uses a same-origin API proxy locally; separate frontend deployments can set `VITE_API_URL`.

Validation: `npm run typecheck`, `npm --prefix apps/beta-web run build`, and `npm test`. Set `PLAYGROUND_PG_TESTS=1` for real PostgreSQL persistence/concurrency/access tests; `PLAYGROUND_TEST_DATABASE_URL` optionally selects a test server. These tests create and remove only random test schemas.

## Hosted deployment

`vercel.json` deploys the Vite frontend, Fastify container and BullMQ worker together. Neon Postgres, Upstash Redis and a private Vercel Blob store provide persistent state in Sydney. Services and Daemons use Vercel's beta runtime. The Docker image contains compiled server code and production dependencies; local databases, uploads and environment files are excluded from deployment.

Production uses `AUTH_MODE=workspace`, `SIGNUP_MODE=disabled`, `PLAYGROUND_STORAGE_DRIVER=vercel_blob`, `QUEUE_MODE=bullmq`, and `OBSERVABILITY_MODE=platform`. The namespaced storage setting avoids a collision with Buildah's `STORAGE_DRIVER`. Platform monitoring uses Vercel's captured structured logs and metrics; it does not claim an external tracing/error-monitoring integration. Explicit host/origin checks, project scoping, rate limits and audit history remain enabled. Connector credentials require managed secret integration before live OAuth connectors can be enabled.

For a new managed database, pull its connection into an ignored env file, then run `npm run deploy:database -- --env-file=.playground/deployment.env`. This installs pgvector and pg_trgm directly in the `extensions` schema, prepares inert compatibility roles and applies the existing migrations. It never resets an existing database. Runtime connections may use the pooled URL; migrations use the unpooled connection.

The deployment repository is `AdiBoi007/playground-crm`, with production on `main`. The original Orchestra remote is retained as `orchestra-upstream`. For a manual staged release, run `npx vercel@66.1.0 deploy --prod --skip-domain`, verify the resulting deployment, then `npx vercel@66.1.0 promote <deployment-url>`. Promotion activates the worker. `npx vercel@66.1.0 daemons inspect worker` reports worker readiness.

The Hobby plan's 420 GB-hour monthly daemon allowance covers about 17.5 days of one continuously running 1 GiB worker. Check the hosting plan before sustained full-month operation. Socrates still requires a server-side OpenAI API key and configured model costs; missing integrations are exposed in Settings instead of simulated.

## Start Here

- [Project README](docs/PROJECT_README.md)
- [Documentation Index](docs/README.md)
- [Frontend and DB Launch Guide](docs/FRONTEND_DB_LAUNCH_GUIDE.md)
- [Frontend Handoff](docs/FRONTEND_HANDOFF.md)
- [Frontend Contract](docs/FRONTEND_CONTRACT.md)
- [MVP Scope](docs/MVP_SCOPE.md)
- [MVP Feature Flags](docs/MVP_FEATURE_FLAGS.md)
- [MVP Backend Plan](docs/MVP_BACKEND_PLAN.md)
- [MVP Frontend Contract](docs/MVP_FRONTEND_CONTRACT.md)
- [MVP Frontend Handoff](docs/MVP_frontend.md)
- [MVP Supabase Production Alignment](docs/MVP_SUPABASE_PRODUCTION_ALIGNMENT.md)
- [MVP Database Production Checklist](docs/MVP_DATABASE_PRODUCTION_CHECKLIST.md)
- [MVP Smoke](docs/MVP_SMOKE.md)
- [MVP HTTP Smoke Secrets](docs/MVP_HTTP_SMOKE_SECRETS.md)
- [MVP Release Checklist](docs/MVP_RELEASE_CHECKLIST.md)
- [Fireflies Integration](docs/FIREFLIES_INTEGRATION.md)
- [Fireflies API Discovery](docs/FIREFLIES_API_DISCOVERY.md)
- [GitHub Integration Foundation](docs/GITHUB_INTEGRATION.md)
- [FDE Readiness Dashboard](docs/FDE_READINESS_DASHBOARD.md)
- [Engineering Evidence Index](docs/ENGINEERING_EVIDENCE_INDEX.md)
- [API Specification](docs/API_SPEC.md)
- [API Endpoint Guide](docs/api_point.md)
- [Schema Source of Truth](docs/schema.md)
- [DB Handoff](docs/DB_HANDOFF.md)
- [MVP Database Handoff](docs/MVP_DAtabase.md)
- [Environment and Deployment](docs/ENV_AND_DEPLOYMENT.md)
- [Backend Launch Contract](docs/BACKEND_LAUNCH_CONTRACT.md)
- [Production Readiness](docs/PRODUCTION_READINESS.md)
- [Operations Runbook](docs/OPERATIONS_RUNBOOK.md)
- [Observability](docs/OBSERVABILITY.md)
- [Data Governance](docs/DATA_GOVERNANCE.md)
- [API Compatibility](docs/API_COMPATIBILITY.md)
- [Worker Reliability](docs/WORKER_RELIABILITY.md)
- [SLOs](docs/SLOS.md)
- [Load Testing](docs/LOAD_TESTING.md)
- [Staging Release Rehearsal](docs/STAGING_RELEASE_REHEARSAL.md)

## Quick Rules

- Backend code, Prisma schema, route schemas, and generated `docs/schema.md` are authoritative.
- The main Live Doc is PRD/SRS-backed: `/live-doc/current` renders the current layer over the primary uploaded/generated PRD/SRS, while the document viewer remains immutable source/provenance.
- Accepted changes update Live Doc overlays/revisions and Product Brain truth; pending proposals/drafts are internal markers and never rewrite original PRD/SRS bytes.
- `mvp-v0` is the same backend codebase with an opt-in runtime profile, not a separate backend repo or stripped file copy.
- `.env.example` is the default local/full-backend example. Use `.env.mvp.example` for MVP production and `.env.mvp.staging.example` for staging HTTP proof. `NODE_ENV` controls Node runtime behavior; `DEPLOYMENT_ENV` controls app validation strictness. Omitting `DEPLOYMENT_ENV` preserves old behavior, so `NODE_ENV=production` remains fully strict.
- `MVP_MODE=true` with `MVP_EQUAL_PROJECT_ACCESS=true` lets active internal `manager`/`dev` project members share selected MVP-safe actions; normal mode keeps the existing role model unchanged.
- MVP mode keeps role fields, migrations, Product Brain versioning, audit, and truth-gating internals; it hides advanced surfaces through feature flags instead of deleting code.
- Part 2 adds lightweight team responsibility context through `ProjectResponsibility`; it is internal project context for dashboard/Socrates, not a full task-management system.
- Part 3 adds generated PRD/SRS documents that persist as normal immutable source documents with `sourceLabel=generated_by_socrates`.
- Part 4 adds internal manual context entries for notes, decisions, meeting notes, chat exports, manual transcripts, and team/task notes. Part 5 adds stored captioned image/chart/screenshot context through multipart `/context` uploads. Part 6 adds persisted Mermaid diagrams and Live Doc section embedding. Part 7 adds coding requirements extraction. Part 8 adds persisted Socrates action proposals with explicit Apply/Reject. These artifacts are source evidence/internal workflow state; they are not accepted Product Brain truth by themselves.
- OCR-heavy behavior, AI vision summaries by default, raw audio transcription, direct WhatsApp integration, server-side Mermaid rendering, image/PDF diagram export, and autonomous Socrates execution without user apply remain deferred. MVP smoke exists now; dry-run/mock are diagnostics and HTTP smoke is the real staging proof once deployed infrastructure is ready.
- Fireflies.ai meeting transcripts are communication evidence under provider enum `fireflies_ai`; they do not become Product Brain truth automatically.
- Feature 13 Part 1 adds a read-first GitHub App integration foundation for installation/repo mapping, optional identity linking, verified webhooks, backfill sync runs, and normalized engineering evidence. It does not write to GitHub, create PRs, comment, auto-merge, mutate Product Brain, mutate Live Doc, or accept/reject proposals.
- Feature 13 Part 2 adds the MVP-safe Engineering Evidence Index foundation for GitHub records, Agent Runs, route metadata, manual registry notes, Mock vs Real, seams, branch/deploy, and TODO/FIXME evidence. It is read-first, internal-only by default, and does not implement the final dashboard intelligence layer or GitHub writes.
- Fireflies-derived proposals require manager acceptance before they can create a newer Product Brain version.
- Manual Fireflies transcript import can be available while live Fireflies API sync remains readiness-gated.
- MVP mode exposes `manual_import`, `fireflies_ai`, `slack`, `clickup`, `granola`, and `microsoft_teams` as direct communication providers; Gmail, Outlook, and WhatsApp Business remain hidden unless explicitly enabled.
- MVP mode keeps simple manual calendar/meeting display available while external calendar sync, finance, subscriptions, cost ledger, renewals, and advanced recurring ops are disabled by default.
- Fireflies dry-run/mock connector smoke is diagnostic only; live provider proof requires `npm run smoke:connectors:fireflies:http` with real Fireflies credentials, backend infrastructure, and the full-proof checklist exercised.
- Production requires backend security headers and generic route rate limiting enabled (`SECURITY_HEADERS_ENABLED=true`, `RATE_LIMIT_ENABLED=true`); auth, client portal, webhooks, upload, and Socrates stream routes have stricter profiles.
- Production must use `SIGNUP_MODE=invite_only` with allowed domains or `SIGNUP_MODE=disabled`; open signup is local/dev only.
- Configure `CLIENT_PORTAL_BASE_URL` or `FRONTEND_BASE_URL` before sending client share links.
- Keep `CONNECTOR_CREDENTIAL_ENCRYPTION_KEY` separate from `CONNECTOR_OAUTH_STATE_SECRET`.
- Client portal work must use tokenized `/v1/client/:token/*` routes only.
- Dry-run/mock smoke is diagnostic only.
- MVP dry-run/mock smoke (`smoke:mvp:dry-run`, `smoke:mvp:mock`) is diagnostic only.
- Real launch proof starts with `npm run smoke:http:preflight`, then requires HTTP smoke against ready API, DB, worker, storage, and AI infrastructure.
- Manual GitHub HTTP smoke requires Environment `staging` secrets and variables; see [MVP HTTP Smoke Secrets](docs/MVP_HTTP_SMOKE_SECRETS.md).
- Real MVP proof requires `npm run smoke:backend:http` and `npm run smoke:mvp:http` against the deployed MVP profile; do not claim launch readiness from dry-run/mock/preflight reports.
- Provider-neutral ops dry-runs (`ops:readiness:dry-run`, `ops:retention:dry-run`, `ops:metrics:dry-run`, `ops:db:static-audit`, `ops:worker:dry-run`, `ops:staging-seed:dry-run`, `ops:release-rehearsal:dry-run`, `ops:load:dry-run`) are handoff diagnostics only; your DB/infrastructure owner must still run real migration, backup/restore, worker, storage, AI, HTTP smoke, and load proof.
- Production connector credentials require managed secret references (`CONNECTOR_CREDENTIAL_VAULT_MODE=managed_reference`); local encrypted credential files are dev/pilot-only.
- Architecture decisions live under `docs/adr/`, surface threat models live under `docs/threat-models/`, and SLO/rehearsal docs define what the teammate must prove once live infrastructure exists.

## Agent Context Pack Step 1

Feature 11 Step 1 adds project-scoped Agent Context Packs. Packs are derived, citation-backed, token-estimated artifacts available through `/v1/projects/:projectId/agent-context-packs`; they can be created, listed, viewed, refreshed, archived, and soft-deleted. Feature 11 Step 2 exports existing packs as copy-friendly Markdown, Claude, Codex, Cursor, AGENTS.md, JSON, GitHub issue brief, and GitHub PR brief content. Exports do not execute agents, create MCP tools, store agent runs, call GitHub APIs, mutate Product Brain or Live Doc truth, accept/reject proposals, or rewrite original PRD/SRS bytes. In `mvp-v0`, communication evidence defaults to manual import and Fireflies only unless MVP flags explicitly enable more providers, and disabled providers are filtered again at export time. See `docs/AGENT_CONTEXT_LAYER.md`.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import` or `fireflies_ai`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Direct Slack/Gmail/Outlook/Teams/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.
# mvp-beta-beta

`mvp-beta-beta` is a focused beta branch based on `mvp-v0`.

Visible beta features:

- Project Memory
- Socrates side panel
- VS Code Connector

Hidden/disabled in beta:

- communication providers
- dashboard intelligence
- Live Doc approval/update flow
- GitHub/FDE
- agent context/runs/files
- MCP external product surface
- finance/calendar/client portal

The beta uses the current Orchestra database. It adds one safe additive table, `project_editor_connectors`, for VS Code pairing and read-only connector tokens.

Run locally:

```bash
cp .env.beta.example .env
npm run prisma:generate
npm run build
npm run beta:web:build
npm run smoke:beta:dry-run
npm run smoke:beta:mock
```
