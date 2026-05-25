# Orchestra Frontend And Database Launch Guide

This guide is the operational handoff for the frontend and database teams. It explains how to connect the frontend to the backend, provision the database, run the worker, verify the product loop, and know which documents are authoritative.

Frontend source is intentionally not included in this backend repo. The previous mock frontend was removed from the active tree; the production frontend owner must build against the contracts linked below.

Use this file first. Then open the linked contract docs for exact route and schema details.

## 1. System Overview

Orchestra backend is a TypeScript/Fastify API with Prisma, PostgreSQL, pgvector, Redis/BullMQ workers, object storage, and AI provider integrations.

The production product loop is:

```text
project + members
  -> uploaded documents
  -> immutable document versions, sections, chunks, embeddings
  -> Source Package, Clarified Brief, Brain Graph, Product Brain
  -> Socrates answers with citations/open targets
  -> Live Doc Viewer opens exact evidence and accepted overlays
  -> Dashboard snapshots show freshness, pressure, docs, changes, decisions, communication review state
  -> manual/provider communication ingestion, including Fireflies.ai meeting transcripts
  -> immutable threads/messages, revisions, chunks
  -> conservative message/thread insights
  -> reviewable proposals/decisions
  -> manager acceptance
  -> newer Product Brain current truth version
  -> Socrates, Viewer, Dashboard, and client-safe projections update
```

Hard product rules:

- Original uploaded documents are immutable source evidence.
- Raw communication messages are immutable source evidence.
- Fireflies.ai transcripts are communication evidence, not truth; Fireflies summaries/action items stay metadata until manager-reviewed changes are accepted.
- Provider edits create message revisions; provider deletes soft-mark evidence.
- Insights and needs-review proposals are not truth.
- Only manager acceptance changes accepted current truth.
- Accepted truth is versioned through Product Brain.
- Client-safe routes never expose raw internal communication, connector metadata, provider refs, job payloads, raw proposal internals, or ops internals.

## 2. Authoritative Docs

Frontend owners should use:

- [FRONTEND_HANDOFF.md](FRONTEND_HANDOFF.md) for the repository boundary and frontend rebuild rules.
- [FRONTEND_CONTRACT.md](FRONTEND_CONTRACT.md) for screen-by-screen behavior.
- [MVP_frontend.md](MVP_frontend.md) for the complete MVP frontend build handoff.
- [API_SPEC.md](API_SPEC.md) for route groups and role rules.
- [api_point.md](api_point.md) for practical endpoint examples.
- [auth.md](auth.md) for JWT, refresh token, and client-share behavior.
- [ROLE_CAPABILITIES.md](ROLE_CAPABILITIES.md) for manager/dev/client permissions.
- [FIREFLIES_INTEGRATION.md](FIREFLIES_INTEGRATION.md) for Fireflies.ai transcript import, sync, webhook, truth-gating, and client-safe rules.

Database owners should use:

- [schema.md](schema.md) for generated Prisma/runtime schema source of truth.
- [DATA_MODEL.md](DATA_MODEL.md) for model intent and invariants.
- [DB_HANDOFF.md](DB_HANDOFF.md) for DB proof SQL and launch checklist.
- [MVP_DAtabase.md](MVP_DAtabase.md) for the complete MVP DB/runtime owner handoff.
- [ENV_AND_DEPLOYMENT.md](ENV_AND_DEPLOYMENT.md) for infrastructure and environment variables.

QA/release owners should use:

- [BACKEND_LAUNCH_CONTRACT.md](BACKEND_LAUNCH_CONTRACT.md).
- [EVALS.md](EVALS.md).
- [smoke/README.md](smoke/README.md).
- [MVP_SMOKE.md](MVP_SMOKE.md).
- [MVP_RELEASE_CHECKLIST.md](MVP_RELEASE_CHECKLIST.md).

If docs disagree, the order of authority is:

1. Runtime code and route handlers.
2. `prisma/schema.prisma` and migrations.
3. Generated [schema.md](schema.md).
4. API/Zod schemas in `src/modules/**/schemas.ts` and route files.
5. Canonical docs listed above.
6. Feature docs.

## 3. Local Backend Setup

Install dependencies:

```powershell
npm ci
```

Create a local `.env` from the deployment docs or your secret manager. Do not commit `.env` files.

Minimum local variables:

```powershell
$env:NODE_ENV='development'
$env:APP_BASE_URL='http://127.0.0.1:3000'
$env:FRONTEND_BASE_URL='http://localhost:3001'
$env:CLIENT_PORTAL_BASE_URL='http://localhost:3001'
$env:CORS_ALLOWED_ORIGINS='http://localhost:3001'
$env:DATABASE_URL='postgresql://postgres:postgres@localhost:5432/orchestra'
$env:REDIS_URL='redis://localhost:6379'
$env:QUEUE_MODE='inline'
$env:STORAGE_DRIVER='local'
$env:STORAGE_LOCAL_ROOT='./storage'
$env:JWT_ACCESS_SECRET='local_access_secret_at_least_16_chars'
$env:JWT_REFRESH_SECRET='local_refresh_secret_at_least_16_chars'
$env:SIGNUP_MODE='invite_only'
$env:SIGNUP_ALLOWED_EMAIL_DOMAINS='orchestra.local'
$env:CONNECTOR_OAUTH_STATE_SECRET='local_connector_state_secret_32_chars_min'
$env:CONNECTOR_CREDENTIAL_ENCRYPTION_KEY='local_connector_encryption_secret_32_chars_min'
$env:CLIENT_SHARE_TOKEN_SECRET='local_client_share_secret_32_chars_min'
```

For full AI behavior, configure:

```powershell
$env:ANTHROPIC_API_KEY='...'
$env:OPENAI_API_KEY='...'
```

Generate Prisma client:

```powershell
npm run prisma:generate
```

Validate Prisma:

```powershell
npx prisma validate
```

Apply migrations:

```powershell
npm run prisma:deploy
```

Seed local smoke users and sample data when needed:

```powershell
npm run seed
```

Start API:

```powershell
npm run dev
```

Start worker when using BullMQ:

```powershell
npm run worker
```

## 4. Database Setup

Required database:

- PostgreSQL.
- `pgvector` extension.
- UUID-capable database.
- Prisma migrations applied from zero.

Enable pgvector:

```sql
create extension if not exists vector;
```

Validate extension:

```sql
select extname from pg_extension where extname = 'vector';
```

Apply migrations:

```powershell
npm run prisma:deploy
```

Migration rules:

- Do not edit old migrations to patch production state.
- Do not edit `prisma/migrations/0001_init/migration.sql` unless there is an explicit migration-reset strategy.
- Intentional schema changes require `prisma/schema.prisma` plus a new migration.
- `schema.md` is generated documentation, not the source that Prisma migrates from.

Database owner must prove:

- Migrations apply from zero.
- `pgvector` exists.
- Prisma validate/generate pass.
- Seed users exist for smoke.
- API and worker can connect.
- Vector and lexical indexes exist.
- Job, audit, dashboard, client-share, communication, project-ops, and Feature 8 indexes exist.
- Backup/restore smoke has been completed.
- Real HTTP smoke passes after restore.

Use [DB_HANDOFF.md](DB_HANDOFF.md) for exact SQL.

## 5. Production Environment Rules

Production must not use:

- `QUEUE_MODE=inline`.
- `STORAGE_DRIVER=local`.
- Wildcard CORS origins.
- Weak/default JWT secrets.
- Weak/default `CLIENT_SHARE_TOKEN_SECRET`.
- Weak/default `CONNECTOR_OAUTH_STATE_SECRET`.
- Weak/default `CONNECTOR_CREDENTIAL_ENCRYPTION_KEY`, or reusing the OAuth state secret as the credential encryption key.
- `SIGNUP_MODE=open`; production must use `invite_only` with an allowed-domain policy or `disabled`.
- Missing `CLIENT_PORTAL_BASE_URL` / `FRONTEND_BASE_URL`, because client share links must not point at the API host.
- Unsafe credential vault mode.
- Placeholder AI model names.

Production should use:

- `QUEUE_MODE=bullmq`.
- Redis/BullMQ worker service.
- S3-compatible object storage.
- Managed secret store.
- Explicit CORS origins.
- Real AI model names and AI cost variables.
- `CONNECTOR_CREDENTIAL_VAULT_MODE=managed_reference` in production with platform-managed secret storage/KMS; `encrypted_file` is dev/pilot-only.

See [ENV_AND_DEPLOYMENT.md](ENV_AND_DEPLOYMENT.md) for the full environment matrix.

## 6. Frontend Integration Basics

API base path:

```text
/v1
```

Internal authenticated calls use:

```http
Authorization: Bearer <accessToken>
```

Client portal calls use tokenized routes:

```text
/v1/client/:token/*
```

Frontend must not call internal routes with a client token. Internal routes reject client workspace-role tokens, and client-safe routes intentionally return filtered projections.

Auth sequence:

1. `POST /v1/auth/signup` creates an organization and first manager.
2. `POST /v1/auth/login` returns access and refresh tokens.
3. `GET /v1/auth/me` returns the safe current-user payload.
4. `POST /v1/auth/refresh` rotates refresh tokens.
5. `POST /v1/auth/logout` revokes a refresh token.

Token handling:

- Store access tokens according to the frontend app security model.
- Refresh tokens are raw only on issue/rotation and are hashed in the database.
- Do not expose refresh tokens to third-party analytics, logs, URLs, or browser extensions.
- Client-share tokens are separate from user JWTs.

## 7. Frontend Page Integration Map

Use [FRONTEND_CONTRACT.md](FRONTEND_CONTRACT.md) for full wire behavior. This is the launch wiring summary.

Dashboard:

- Internal project dashboard is for managers and assigned devs.
- General dashboard is manager-only.
- Client portal must not render internal dashboard communication/ops details.

Product Brain:

- Current Product Brain is accepted current truth.
- Previous versions remain inspectable.
- Accepted changes create newer Product Brain versions.

Live Doc Viewer:

- Viewer opens parsed sections, anchors, pages, chunks, and provenance.
- Accepted overlays are derived from accepted changes.
- Viewer must not treat raw source edits as accepted truth.

Socrates:

- Create or reuse sessions per project/page context.
- Patch page context and selected refs when navigation changes.
- Stream answers through SSE.
- Render only backend-returned citations/open targets.
- Client context must not show internal communication or proposal targets.

Communication Layer:

- Internal timeline/thread/message routes are manager/dev internal surfaces only where documented.
- Manager mutation routes cover provider connect/revoke/sync, manual import, classification, ignore, proposal creation, and accept/reject.
- Fireflies.ai may appear internally as meeting transcript evidence with meeting title, speaker, timestamp, excerpt, and backend-validated message open targets.
- Frontend must not infer accepted truth from a Fireflies transcript, summary, action item, or needs-review proposal; accepted Product Brain/current-truth responses remain authoritative.
- Clients must never see raw communication evidence.

Client Portal:

- Use manager-created share tokens.
- Treat all client responses as already filtered by the server.
- Do not attempt to reconstruct internal provenance from client-safe summaries.

## 8. Worker And Job Behavior

The worker handles long-running and retryable work:

- Document parsing, chunking, and embeddings.
- Source Package, Clarified Brief, Brain Graph, and Product Brain generation.
- Accepted change application.
- Dashboard snapshot refresh.
- Socrates suggestion precompute.
- Communication connector sync, message indexing, classification, thread classification, and proposal generation.
- Fireflies transcript imports and API syncs use the same communication indexing/classification/dashboard refresh path.
- Feature 8 calendar sync where configured.

Job expectations:

- Payloads are validated.
- Side effects are idempotent.
- Failures are visible in `job_runs`.
- Production uses BullMQ, not inline queue mode.
- Connector sync uses locking and retry/backoff behavior.

Frontend should poll documented status routes or respond to returned job/status fields; it should not assume a long-running request means work completed synchronously.

## 9. Smoke And Launch Proof

Provider-neutral P1 diagnostics can be run before live DB/API setup:

```powershell
npm run ops:readiness:dry-run
npm run ops:retention:dry-run
npm run ops:metrics:dry-run
npm run ops:db:static-audit
npm run ops:worker:dry-run
npm run ops:staging-seed:dry-run
npm run ops:release-rehearsal:dry-run
npm run ops:load:dry-run
npm run security:scan:local
```

These commands are for handoff confidence only. They do not connect to the teammate-owned live database, deployed API, object storage, AI providers, or Fireflies account. The P2 dry-runs validate ADRs, threat models, SLOs, load-test coverage, staging seed fixtures, and release rehearsal docs so frontend/DB QA has a repeatable live-proof script once infrastructure exists.

Diagnostic commands:

```powershell
npm run smoke:backend:dry-run
npm run smoke:backend:mock
```

These do not prove launch readiness.

Real proof command:

```powershell
$env:SMOKE_BASE_URL='https://staging-api.example.com'
$env:SMOKE_EXPECT_WORKER='true'
$env:SMOKE_EXPECT_AI='true'
npm run smoke:http:preflight
npm run smoke:backend:http
npm run smoke:mvp:http
```

HTTP smoke requires:

- Running API.
- Migrated PostgreSQL database with pgvector.
- Worker and Redis when worker expectations are enabled.
- Object storage.
- AI provider credentials when AI expectations are enabled.
- Seeded or available smoke manager/dev/client users.
- MVP env profile when running `smoke:mvp:http`.

Launch proof exists only when the HTTP report says:

- `mode=http`.
- `proofLevel=http`.
- `status=passed`.
- `launchLoopProven=true`.
- `canBeUsedForLaunchProof=true`.
- `executedHttpRequests` is greater than zero.
- Created IDs are present for project, document or fixture document, message, proposal, and Product Brain versions.
- Product Brain version increments after accepted proposal.
- Socrates returns citations and open targets.
- Dashboard freshness/pressure proof is present.
- Client leak-denial proof is present.

Dry-run/mock/preflight reports are useful for setup debugging but must never be sent as launch approval evidence. If preflight is blocked, label the handoff `environment-blocked` and give the missing item to the owning team.

## 10. Release Gates

Run before launch handoff:

```powershell
npm run typecheck
npm run build
npm test
npm run eval:socrates
npm run eval:messages
npm run eval:all
npm run smoke:backend:dry-run
npm run smoke:backend:mock
npm run prisma:generate
npx prisma validate
```

Run HTTP smoke only when real infrastructure is ready:

```powershell
npm run smoke:http:preflight
npm run smoke:backend:http
npm run smoke:mvp:http
```

If HTTP smoke is blocked by missing DB/API/worker/storage/AI, document the blocker and do not claim launch proof.

The DB owner must also archive migration, backup/restore, worker, storage, and AI-provider proof using [PRODUCTION_READINESS.md](PRODUCTION_READINESS.md).

## 11. Troubleshooting Checklist

Database connection fails:

- Confirm `DATABASE_URL`.
- Confirm Postgres is reachable from API and worker.
- Confirm migrations are applied.
- Confirm `pgvector` exists.

Prisma validate fails:

- Use a syntactically valid PostgreSQL `DATABASE_URL`.
- Check `prisma/schema.prisma`.
- Do not edit migrations as a shortcut.

Jobs do not complete:

- Confirm `QUEUE_MODE`.
- Confirm Redis and worker.
- Check `job_runs`.
- In local inline mode, confirm the API process has required env and provider keys.

Document upload or parsing fails:

- Confirm storage configuration.
- Confirm file size/type support.
- Check document processing run/status.
- Check worker logs.

Socrates has low evidence:

- Confirm documents are parsed, chunked, and embedded.
- Confirm Product Brain exists.
- Confirm API has AI provider keys.
- Check eval output and Socrates retrieval docs.

Communication classification is missing:

- Confirm message import/sync created messages and chunks.
- Confirm classifier job ran.
- Confirm AI env and queue/worker settings.
- Remember that insights are review signals, not truth.

Client portal leaks internal fields:

- Treat as a release blocker.
- Do not hide the leak in the frontend.
- Fix backend projection or route authorization and rerun tests/smoke.

## 12. Documentation Maintenance

When backend behavior changes:

- Update API docs and frontend contract.
- Regenerate `schema.md` when schema, route inventory, job, env, provider, or AI contracts change.
- Update DB handoff when migrations, indexes, or infra requirements change.
- Update smoke docs when proof semantics change.
- Remove or rewrite stale docs immediately instead of leaving contradictory guidance.

## 13. MVP Runtime Profile

For MVP launch on `mvp-v0`, the frontend should treat `MVP_MODE=true` as a runtime profile on this same backend, not a separate API. The MVP contract is documented in [MVP_SCOPE.md](MVP_SCOPE.md), [MVP_FEATURE_FLAGS.md](MVP_FEATURE_FLAGS.md), and [MVP_BACKEND_PLAN.md](MVP_BACKEND_PLAN.md).

For MVP staging, DB and frontend handoff should use `.env.mvp.example` as the deployment profile source. `.env.example` is the default local/full-backend example and is not the authority for simplified MVP behavior.

MVP mode hides roles in the UI while the backend keeps role fields for compatibility. Active internal `manager` and `dev` project members share selected MVP-safe actions when `MVP_EQUAL_PROJECT_ACCESS=true`; client-token routes remain separate and client-safe projections remain filtered. Manual transcript import, Fireflies.ai, Slack, ClickUp, and Granola are the MVP communication provider profile. Direct Gmail, Outlook, Microsoft Teams, and WhatsApp providers are disabled by default in MVP mode.

The current `mvp-v0` branch includes generated PRD/SRS, structured context entries, diagram persistence, coding requirements extraction, persisted Socrates actions, and MVP smoke diagnostics/proof paths. Frontend handoff should use [MVP_frontend.md](MVP_frontend.md) and hide disabled full-product surfaces.
