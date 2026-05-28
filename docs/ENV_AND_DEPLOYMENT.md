# Orchestra Environment and Deployment

## Backend launch-loop smoke environment

Day 6 smoke variables:

- `SMOKE_BASE_URL`
- `SMOKE_ORG_NAME`
- `SMOKE_MANAGER_EMAIL`
- `SMOKE_MANAGER_PASSWORD`
- `SMOKE_DEV_EMAIL`
- `SMOKE_DEV_PASSWORD`
- `SMOKE_CLIENT_EMAIL`
- `SMOKE_CLIENT_PASSWORD`
- `SMOKE_PROJECT_NAME`
- `SMOKE_TIMEOUT_MS`
- `SMOKE_POLL_INTERVAL_MS`
- `SMOKE_KEEP_DATA`
- `SMOKE_DOCUMENT_PATH`
- `SMOKE_MANUAL_IMPORT_PATH`
- `SMOKE_EXPECT_AI`
- `SMOKE_EXPECT_WORKER`
- `SMOKE_CLIENT_PORTAL`

Default local/full-backend values are documented in `.env.example`. MVP production values are documented in `.env.mvp.example`. MVP staging HTTP proof values are documented in `.env.mvp.staging.example`. `SMOKE_EXPECT_WORKER=true` means parse/index and Product Brain worker timeouts are hard failures. `SMOKE_EXPECT_AI=true` means missing classifier/Socrates behavior is a hard failure. Set either to `false` only for degraded diagnostics.

Production-like HTTP smoke requires DB migrations, seed, API, worker, Redis/BullMQ, object storage, pgvector/vector indexes, and AI credentials. See `DB_HANDOFF.md`; for the full MVP DB/runtime owner handoff, see `MVP_DAtabase.md`.

For the connected MVP Supabase posture, see `MVP_SUPABASE_PRODUCTION_ALIGNMENT.md` and `MVP_DATABASE_PRODUCTION_CHECKLIST.md`. Prisma migrations are canonical for `mvp-v0`; `public._prisma_migrations` is the migration state that matters for the app, and Supabase-native migration tracking may remain empty while the app uses Prisma. Direct Supabase frontend table access is not part of MVP; frontend clients must use the backend API.

For manual HTTP smoke GitHub Environment secret setup, see `MVP_HTTP_SMOKE_SECRETS.md`.

The HTTP smoke runner treats malformed route envelopes, missing IDs/statuses, missing Socrates citations/open targets, missing dashboard freshness/pressure proof, missing Product Brain version increments, and client-safe internal field leaks as failures. Mock and dry-run modes never prove deployment readiness.

Smoke reports are mode-specific:

- `artifacts/smoke/backend-launch-loop-dry-run-report.*` is diagnostic only.
- `artifacts/smoke/backend-launch-loop-mock-report.*` is mock-only diagnostic output.
- `artifacts/smoke/backend-launch-loop-http-report.*` is launch proof only when `mode=http`, `proofLevel=http`, `status=passed`, `launchLoopProven=true`, `canBeUsedForLaunchProof=true`, and executed HTTP requests plus created IDs/version/citation/dashboard/client-leak proof are present.
- `artifacts/smoke/fireflies-connector-http-report.*` is Fireflies live-provider proof only when `mode=http`, `proofLevel=http`, `status=passed`, `firefliesLiveProviderProven=true`, `canBeUsedForFirefliesLaunchProof=true`, and the full-proof checklist has been exercised.

## Deployment validation profile

`NODE_ENV` is the Node/runtime mode. `DEPLOYMENT_ENV` is the application validation profile. Staging can run an optimized `NODE_ENV=production` process while using `DEPLOYMENT_ENV=staging` so production-only observability, cost, storage, and managed-vault checks do not block staging boot before those operations integrations are fully configured.

If `DEPLOYMENT_ENV` is omitted, the backend resolves it from `NODE_ENV`. This preserves backward compatibility: existing deployments with only `NODE_ENV=production` still receive the full strict production validation profile.

| Environment | `NODE_ENV` | `DEPLOYMENT_ENV` | Purpose | Strictness |
|---|---|---|---|---|
| Local dev | `development` | `development` | local work | relaxed |
| Test | `test` | `test` | automated tests | test-specific |
| MVP staging | `production` | `staging` | staging HTTP proof | production-like security; production-only ops/cost/vault/storage checks relaxed |
| Production | `production` | `production` | real users | full strict |

Staging still enforces security basics: no open signup, explicit CORS, security headers, rate limits, strong separate JWT secrets, non-placeholder Socrates models, model fallback, evidence-only degraded mode, and official Fireflies API URL. Production additionally requires BullMQ queue mode, non-local object storage, managed connector credential vault references, protected metrics, trace/error/uptime endpoints, and nonzero AI cost telemetry. Do not use `DEPLOYMENT_ENV=staging` for public production.

## Socrates CHR-RAG Part 2 environment

Socrates uses deterministic reranking by default for beta and production readiness. Part 5 configuration uses `SOCRATES_RERANK_*`; legacy `RERANK_*` values remain compatibility fallbacks only when the Socrates-specific provider is not set.

- `SOCRATES_ENABLE_RERANKER=auto|true|false`
- `SOCRATES_RERANK_PROVIDER=deterministic` for default beta/production readiness without a third-party rerank key
- `SOCRATES_RERANK_PROVIDER=openai` or `SOCRATES_RERANK_PROVIDER=llm` only if optional OpenAI LLM reranking is explicitly enabled with nonzero `SOCRATES_RERANK_COST_PER_1K`
- `SOCRATES_RERANK_MIN_CANDIDATES`, `SOCRATES_RERANK_MAX_CANDIDATES`, `SOCRATES_RERANK_TOP_K`, and `SOCRATES_RERANK_TIMEOUT_MS`
- `LLM_RERANK_MAX_CANDIDATES` and `LLM_RERANK_ENABLED_FOR_INTENTS`
- `RERANK_FAIL_OPEN_TO_DETERMINISTIC=true|false`

Token budget controls:

- `SOCRATES_MAX_CONTEXT_TOKENS`
- `SOCRATES_MAX_HISTORY_TURNS`
- `SOCRATES_MAX_EVIDENCE_ITEMS`
- `SOCRATES_MAX_EVIDENCE_EXCERPT_CHARS`
- `SOCRATES_MAX_SAME_SOURCE_ITEMS`
- `SOCRATES_MAX_OUTPUT_TOKENS`
- `SOCRATES_DASHBOARD_EVIDENCE_LIMIT`
- `SOCRATES_CURRENT_TRUTH_EVIDENCE_LIMIT`
- `SOCRATES_PROVENANCE_EVIDENCE_LIMIT`
- `SOCRATES_HISTORY_EVIDENCE_LIMIT`
- `SOCRATES_DIFF_EVIDENCE_LIMIT`

External rerank providers must never receive client-internal evidence. The backend filters client-view candidates before provider reranking and before prompt construction.
## 1. Purpose

This document defines the **runtime, environment, and deployment model** for the current Orchestra backend.

It is written for backend engineers, DevOps, and coding agents.

This repository currently deploys the backend/API/worker surface only. Production frontend source is owned separately and must be built from the contracts in `docs/FRONTEND_HANDOFF.md`, `docs/FRONTEND_CONTRACT.md`, `docs/API_SPEC.md`, and `docs/api_point.md`.

The current Orchestra backend is expected to support:
- Product Brain
- Socrates
- Live Doc Viewer
- Dashboard
- document ingestion and parsing
- retrieval with pgvector
- communication ingestion
- page-aware AI answers
- living-spec updates with provenance

This file defines:
- required infrastructure
- service topology
- environment variables
- local development rules
- staging/production rules
- security constraints
- observability expectations

Feature 7 does not add new required third-party infrastructure. Meetings, deadlines, financial summary, and subscriptions are stored in PostgreSQL and surfaced through existing API/worker/dashboard refresh infrastructure.

Feature 8 adds two new optional external integrations (Google Calendar, Outlook Calendar). These require additional environment variables (see section on Feature 8 env vars below). The feature gracefully rejects connection attempts if the corresponding env vars are not configured.

---

## 2. Recommended stack

## 2.1 Application runtime
- Node.js
- TypeScript
- Fastify

## 2.2 Primary database
- PostgreSQL
- `pgvector` extension enabled

## 2.3 ORM
- Prisma

## 2.4 Queue and short-lived cache
- Redis
- BullMQ for worker jobs

## 2.5 File/object storage
- S3-compatible storage
- local filesystem storage allowed only in development

## 2.6 AI providers
- **Reasoning:** OpenAI `gpt-4o-mini` by default for beta
- **Embeddings:** OpenAI `text-embedding-3-small`
- **Optional transcription:** Whisper or equivalent

## 2.7 Streaming / realtime
- SSE for Socrates answer streaming
- optional project-scoped SSE/WebSocket for job and snapshot invalidation events

---

## 3. Recommended production topology

Provider-neutral P1/P2 handoff checks are available without live DB/API keys:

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

These commands verify repo contracts, docs, metrics protection, retention policy coverage, local secret patterns, ADRs, threat models, SLOs, load-test coverage, staging seed contracts, and release rehearsal docs. They are not launch proof and do not replace live `smoke:backend:http` or live load testing.

Use separate deployable units.

```text
[Frontend]
    ↓
[API service]
    ├─ PostgreSQL + pgvector
    ├─ Redis
    ├─ S3-compatible storage
    └─ external AI providers

[Worker service]
    ├─ same codebase, worker entrypoint
    ├─ Redis / BullMQ
    ├─ PostgreSQL + pgvector
    └─ S3-compatible storage
```

## 3.1 API service responsibilities
- serve HTTP API
- auth
- route handling
- SSE Socrates streaming
- read models
- queueing jobs

## 3.2 Worker service responsibilities
- document parsing
- chunking/embedding
- Product Brain rebuild jobs
- communication sync jobs
- suggestion precompute
- dashboard snapshot refresh

## 3.3 Why split API and worker
- prevents long-running jobs from blocking API throughput
- simplifies autoscaling
- simplifies operational debugging
- makes retries and concurrency safer

---

## 4. Environment matrix

## 4.1 Local development
Intended for:
- solo backend dev
- fast iteration
- local parsing/testing
- mocked or real AI providers

### Local characteristics
- local file storage allowed
- relaxed CORS allowed
- inline test credentials allowed for connectors only in dev
- seeded/dev auth mode optional only if explicitly isolated from production

## 4.2 Staging
Intended for:
- integration testing
- frontend/backend contract testing
- connector validation
- performance sanity checks

### Staging characteristics
- real Postgres + pgvector
- real Redis
- S3-compatible storage preferred
- real auth flow preferred
- real AI provider keys preferred
- no dev auth shortcuts

## 4.3 Production
Intended for:
- customer-facing usage

### Production characteristics
- HTTPS only
- no dev auth mode
- no local storage
- secrets from managed secret store
- structured logs + tracing + error reporting
- queue monitoring enabled
- signed URLs for file access when raw files are exposed

---

## 5. Required environment variables

## 5.1 App runtime
- `NODE_ENV`
- `DEPLOYMENT_ENV`
- `PORT`
- `HOST`
- `LOG_LEVEL`
- `APP_BASE_URL`
- `FRONTEND_BASE_URL`
- `CLIENT_PORTAL_BASE_URL`
- `CORS_ALLOWED_ORIGINS`

## 5.2 Database
- `DATABASE_URL`
- `DIRECT_URL` (optional but recommended for migrations)

## 5.3 Redis / queue
- `REDIS_URL`
- `QUEUE_MODE` = `inline | bullmq`
- `QUEUE_PREFIX` optional
- `WORKER_CONCURRENCY` optional, default `5`
- `JOB_DEFAULT_ATTEMPTS` optional, default `3`
- `JOB_DEFAULT_BACKOFF_MS` optional, default `1000`

Production must use `QUEUE_MODE=bullmq`. The backend fails fast if `DEPLOYMENT_ENV=production` and `QUEUE_MODE=inline`, because parsing, sync, Product Brain generation, and dashboard refresh jobs must not run inline by accident. MVP staging should also use BullMQ for real HTTP proof, but `DEPLOYMENT_ENV=staging` does not block inline mode for constrained staging diagnostics.

## 5.4 Storage
- `STORAGE_DRIVER` = `local | s3`
- `STORAGE_LOCAL_ROOT` (dev only)
- `S3_BUCKET`
- `S3_REGION`
- `S3_ENDPOINT` if non-AWS
- `S3_ACCESS_KEY_ID`
- `S3_SECRET_ACCESS_KEY`
- `S3_PUBLIC_BASE_URL` optional
- `SIGNED_URL_TTL_SECONDS`

## 5.5 Auth
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `JWT_ACCESS_TTL`
- `JWT_REFRESH_TTL`
- `SIGNUP_MODE` = `open | invite_only | disabled`
- `SIGNUP_ALLOWED_EMAIL_DOMAINS` comma-separated list used when `SIGNUP_MODE=invite_only`
- `PASSWORD_HASH_COST`

Staging and production reject `SIGNUP_MODE=open`. Use `SIGNUP_MODE=invite_only` with an explicit allowed-domain list for controlled org creation, or `SIGNUP_MODE=disabled` when orgs/users are provisioned out of band.

## 5.6 AI
- `OPENAI_API_KEY`
- `OPENAI_GENERATION_MODEL` default `gpt-4o-mini`
- `SOCRATES_MODEL_FAST`, `SOCRATES_MODEL_HIGH_QUALITY`, `SOCRATES_MODEL_FALLBACK`, `SOCRATES_CLASSIFIER_MODEL`, and `SOCRATES_SUMMARY_MODEL` must all use OpenAI generation model IDs in staging/production.
- `OPENAI_API_KEY`
- `OPENAI_EMBEDDING_MODEL` default `text-embedding-3-small`
- `OPENAI_TRANSCRIPTION_MODEL` optional

## 5.7 Retrieval
- `RETRIEVAL_TOP_K`
- `RETRIEVAL_MIN_SCORE`
- `RETRIEVAL_USE_HYBRID`
- `RETRIEVAL_DOC_WEIGHT`
- `RETRIEVAL_COMM_WEIGHT`
- `RETRIEVAL_ACCEPTED_TRUTH_BOOST`

## 5.7.1 Socrates budget and answer controls
Socrates has a separate production budget contract from generic retrieval so answer quality does not depend on whole-project prompt dumps.

- `SOCRATES_MAX_CONTEXT_TOKENS` default `12000`: total estimated prompt budget for system instructions, recent history, user question, and compact evidence.
- `SOCRATES_MAX_HISTORY_TURNS` default `8`: maximum recent completed turns included in answer prompts and eval prompts.
- `SOCRATES_RETRIEVAL_TOP_K` default `32`: broad retrieval candidate count before deterministic reranking.
- `SOCRATES_RERANK_TOP_K` default `8`: maximum evidence candidates considered for final prompt packing.
- `SOCRATES_MAX_CITATIONS` default `6`: maximum persisted citations after backend citation validation; minimum is `1`.
- `SOCRATES_MAX_OUTPUT_TOKENS` default `1800`: answer generation output cap for Socrates answers.

The backend records Socrates answer telemetry in audit payloads, including intent, page context, candidate counts, final evidence count, citation/open-target counts, estimated input/output tokens, retrieval/rerank/generation latency, truncation reason, and model name. No schema migration is required for this telemetry.

## 5.8 Connector credentials / OAuth
- Slack client id/secret + signing secret
- ClickUp client id/secret, redirect URI, webhook secret/base URL, sync limits, and read-only flags; OAuth, selected task/comment/event sync, and webhook verification are implemented as read-first evidence ingestion.
- Google OAuth client id/secret
- Microsoft OAuth client id/secret + tenant + redirect URI
- connector vault mode
- connector OAuth state secret
- connector sync batch size
- connector max backfill days
- WhatsApp Business webhook verify token / app secret / readiness mode
- Fireflies.ai readiness mode, API base URL, API key, webhook secret, sync limits, timeout, and URL-retention flags
- provider webhook verification tokens if relevant

## 5.9 Rate limiting and security
- `MAX_FILE_SIZE_BYTES`
- `SECURITY_HEADERS_ENABLED`
- `RATE_LIMIT_ENABLED`
- `RATE_LIMIT_MAX`
- `RATE_LIMIT_WINDOW_MS`
- `AUTH_RATE_LIMIT_MAX`
- `AUTH_RATE_LIMIT_WINDOW_MS`
- `CLIENT_RATE_LIMIT_MAX`
- `CLIENT_RATE_LIMIT_WINDOW_MS`
- `WEBHOOK_RATE_LIMIT_MAX`
- `WEBHOOK_RATE_LIMIT_WINDOW_MS`
- `UPLOAD_RATE_LIMIT_MAX`
- `UPLOAD_RATE_LIMIT_WINDOW_MS`
- `SOCRATES_STREAM_RATE_LIMIT_MAX`
- `SOCRATES_STREAM_RATE_LIMIT_WINDOW_MS`

The backend now registers Fastify security headers through `@fastify/helmet` when `SECURITY_HEADERS_ENABLED=true` and generic request limiting through `@fastify/rate-limit` when `RATE_LIMIT_ENABLED=true`. `DEPLOYMENT_ENV=staging` and `DEPLOYMENT_ENV=production` fail fast if either control is disabled.

`RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MS` define the global baseline. Stricter public-route profiles are applied to:
- `POST /v1/auth/signup`, `POST /v1/auth/login`, and `POST /v1/auth/refresh` via `AUTH_RATE_LIMIT_*`
- tokenized `/v1/client/:token/*` routes via `CLIENT_RATE_LIMIT_*`
- `/v1/webhooks/*` routes via `WEBHOOK_RATE_LIMIT_*`
- `POST /v1/projects/:projectId/documents/upload` via `UPLOAD_RATE_LIMIT_*`
- `POST /v1/projects/:projectId/socrates/sessions/:sessionId/messages/stream` via `SOCRATES_STREAM_RATE_LIMIT_*`

This is application-level protection. Public multi-instance deployments should still keep gateway/WAF controls in front of the API so abuse limits are shared across instances, but the app no longer depends on a future gateway to have a generic limiter.

## 5.10 Observability
- `METRICS_TOKEN` required in production

The current repo exposes `/metrics` from the API process. Local/test/staging deployments may leave `METRICS_TOKEN` unset, though staging preflight will warn that `/metrics` was not checked. `DEPLOYMENT_ENV=production` fails fast unless `METRICS_TOKEN` is a non-placeholder value of at least 32 characters. Runtime comparison uses a length-checked timing-safe comparison. Sentry/OTLP exporter envs are not wired in this backend revision.

---

## 6. Example local .env

```bash
NODE_ENV=development
PORT=3000
HOST=0.0.0.0
LOG_LEVEL=debug
APP_BASE_URL=http://localhost:3000
FRONTEND_BASE_URL=http://localhost:3001
CLIENT_PORTAL_BASE_URL=http://localhost:3001
CORS_ALLOWED_ORIGINS=http://localhost:3001

DATABASE_URL=postgresql://orchestra:orchestra@localhost:5432/orchestra
DIRECT_URL=postgresql://orchestra:orchestra@localhost:5432/orchestra

REDIS_URL=redis://localhost:6379
QUEUE_MODE=inline
QUEUE_PREFIX=orchestra
WORKER_CONCURRENCY=5
JOB_DEFAULT_ATTEMPTS=3
JOB_DEFAULT_BACKOFF_MS=1000

STORAGE_DRIVER=local
STORAGE_LOCAL_ROOT=./storage
SIGNED_URL_TTL_SECONDS=3600
MAX_FILE_SIZE_BYTES=104857600

JWT_ACCESS_SECRET=dev_access_secret
JWT_REFRESH_SECRET=dev_refresh_secret
JWT_ACCESS_TTL=15m
JWT_REFRESH_TTL=30d
SIGNUP_MODE=invite_only
SIGNUP_ALLOWED_EMAIL_DOMAINS=orchestra.local
PASSWORD_HASH_COST=12

OPENAI_API_KEY=<openai_api_key>
OPENAI_GENERATION_MODEL=gpt-4o-mini
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
OPENAI_TRANSCRIPTION_MODEL=gpt-4o-mini-transcribe

SLACK_CLIENT_ID=<slack_client_id>
SLACK_CLIENT_SECRET=<slack_client_secret>
SLACK_SIGNING_SECRET=<slack_signing_secret>
SLACK_REDIRECT_URI=http://localhost:3000/v1/oauth/slack/callback

GOOGLE_CLIENT_ID=<google_client_id>
GOOGLE_CLIENT_SECRET=...
GOOGLE_REDIRECT_URI=http://localhost:3000/v1/oauth/google/callback
GOOGLE_PUBSUB_TOPIC=

MICROSOFT_CLIENT_ID=...
MICROSOFT_CLIENT_SECRET=...
MICROSOFT_REDIRECT_URI=http://localhost:3000/v1/oauth/microsoft/callback
MICROSOFT_TENANT_ID=common

WHATSAPP_WEBHOOK_VERIFY_TOKEN=...
WHATSAPP_APP_SECRET=
WHATSAPP_READINESS_MODE=webhook_inbound

FIREFLIES_READINESS_MODE=manual_only
FIREFLIES_API_BASE_URL=https://api.fireflies.ai/graphql
FIREFLIES_API_KEY=
FIREFLIES_WEBHOOK_SECRET=
FIREFLIES_SYNC_BATCH_SIZE=50
FIREFLIES_SYNC_MAX_BACKFILL_DAYS=30
FIREFLIES_SYNC_TIMEOUT_MS=30000
FIREFLIES_ALLOW_RECORDING_URLS=false
FIREFLIES_ALLOW_TRANSCRIPT_PROVIDER_URLS=false
FIREFLIES_SMOKE_BASE_URL=
FIREFLIES_SMOKE_MANAGER_EMAIL=
FIREFLIES_SMOKE_MANAGER_PASSWORD=
FIREFLIES_SMOKE_PROJECT_ID=
FIREFLIES_SMOKE_TRANSCRIPT_ID=
FIREFLIES_SMOKE_EXPECT_LIVE_API=false
FIREFLIES_SMOKE_EXPECT_WEBHOOK=false
FIREFLIES_SMOKE_KEEP_DATA=false

GRANOLA_CONNECTOR_ENABLED=true
GRANOLA_API_BASE_URL=https://public-api.granola.ai/v1
GRANOLA_BACKFILL_ENABLED=true
GRANOLA_INCREMENTAL_SYNC_ENABLED=true
GRANOLA_WEBHOOKS_ENABLED=false
GRANOLA_SYNC_BATCH_SIZE=10
GRANOLA_MAX_BACKFILL_DAYS=30
GRANOLA_MAX_NOTES_PER_SYNC=100
GRANOLA_INCLUDE_TRANSCRIPT_DEFAULT=true
GRANOLA_INCLUDE_SUMMARY_DEFAULT=true
GRANOLA_INCLUDE_CALENDAR_EVENT_DEFAULT=true
GRANOLA_INCLUDE_ATTENDEES_DEFAULT=true
GRANOLA_WRITE_ACTIONS_ENABLED=false
GRANOLA_ATTACHMENT_INGESTION_ENABLED=false

CONNECTOR_CREDENTIAL_VAULT_MODE=managed_reference
CONNECTOR_MANAGED_SECRET_PROVIDER=external_reference
CONNECTOR_MANAGED_SECRET_PREFIX=orchestra/prod/
CONNECTOR_OAUTH_STATE_SECRET=replace_with_long_random_secret
CONNECTOR_CREDENTIAL_ENCRYPTION_KEY=replace_with_separate_long_random_secret
CONNECTOR_SYNC_BATCH_SIZE=100
CONNECTOR_SYNC_MAX_BACKFILL_DAYS=30

# Feature 8: Calendar integrations use the shared Google/Microsoft OAuth envs above.
# Redirects: APP_BASE_URL + /v1/oauth/google-calendar/callback and
# APP_BASE_URL + /v1/oauth/outlook-calendar/callback.
# Calendar state signing uses CONNECTOR_OAUTH_STATE_SECRET.

RETRIEVAL_TOP_K=8
RETRIEVAL_MIN_SCORE=0.2
RETRIEVAL_USE_HYBRID=true
RETRIEVAL_DOC_WEIGHT=1.0
RETRIEVAL_COMM_WEIGHT=0.8
RETRIEVAL_ACCEPTED_TRUTH_BOOST=1.2
METRICS_TOKEN=
```

---

## 7. Local development bootstrap

## 7.1 Required services locally
- Postgres with pgvector
- Redis
- API service
- Worker service

## 7.2 Suggested local startup order
1. start Postgres
2. enable pgvector extension
3. start Redis
4. run Prisma migrations
5. start API server
6. start worker server
7. optionally seed dev org/user/project

## 7.3 Local storage rules
- allowed only in dev
- must write under configured safe root
- never assume local storage path behavior in production code

---

## 8. Production safety rules

## 8.1 No dev auth in production
If a dev-header auth mode exists for local iteration, production boot must fail if it is enabled.

## 8.2 No local file storage in production
Production must fail fast if `STORAGE_DRIVER=local`.
This is enforced by `src/config/env.ts`; production must use `STORAGE_DRIVER=s3` with the required bucket, region, and access key settings.
The local storage driver is still path-contained for development/test: resolved object keys must stay under `STORAGE_LOCAL_ROOT`, and traversal keys are rejected before read/write. Internal context attachment viewers must not expose raw local filesystem paths; local/dev context attachment access returns an authenticated backend content route instead of a filesystem path.

## 8.3 No wildcard CORS in production
CORS must be explicit.
This is enforced by `src/config/env.ts`; `CORS_ALLOWED_ORIGINS` cannot contain `*` when `DEPLOYMENT_ENV=staging` or `DEPLOYMENT_ENV=production`.

## 8.4 No weak production token secrets
Production JWT, connector OAuth state, connector credential encryption, client-share token, and metrics-token secrets must be at least 32 characters and must not use placeholder/default text such as `change_me`, `replace_me`, `dev_*`, or `password`.

## 8.5 No plaintext connector credentials in DB
Use managed secret storage/KMS references in staging/production.

The current repo stores provider credentials only through `CredentialVault`.

- development/test may use `CONNECTOR_CREDENTIAL_VAULT_MODE=memory`
- local pilot/dev may use `CONNECTOR_CREDENTIAL_VAULT_MODE=encrypted_file`
- MVP staging may use `CONNECTOR_CREDENTIAL_VAULT_MODE=encrypted_file` while managed vault integration is still being wired, but direct provider launch proof is stronger with managed references
- production must use `CONNECTOR_CREDENTIAL_VAULT_MODE=managed_reference`
- `CONNECTOR_MANAGED_SECRET_PROVIDER=external_reference` means Prisma stores only an external secret reference; the platform owner must wire that reference to the deployment's managed secret/KMS system before live connector proof
- OAuth state signing uses `CONNECTOR_OAUTH_STATE_SECRET`
- credential encryption uses the separate `CONNECTOR_CREDENTIAL_ENCRYPTION_KEY`; production fails fast if it is weak or equals `CONNECTOR_OAUTH_STATE_SECRET`
- encrypted credential-vault directories/files are created with restrictive modes where the host filesystem supports POSIX permissions
- `communication_connectors.credentials_ref` and `project_calendar_connections.credentials_ref` store only vault references, never raw OAuth tokens

## 8.6 OAuth and webhook rules
- Slack OAuth requires:
  - `SLACK_CLIENT_ID`
  - `SLACK_CLIENT_SECRET`
  - `SLACK_REDIRECT_URI`
  - `SLACK_SIGNING_SECRET`
  - `SLACK_SCOPES=channels:read,channels:history,groups:read,groups:history`
  - `SLACK_WEBHOOKS_ENABLED=true` for Events API ingestion
  - `SLACK_BACKFILL_ENABLED=true` for manual/incremental backfills
  - `SLACK_WRITE_ACTIONS_ENABLED=false`; Slack posting/reactions/files/workflows are not part of MVP Step 2
- ClickUp read-first provider uses:
  - `CLICKUP_CLIENT_ID`
  - `CLICKUP_CLIENT_SECRET`
  - `CLICKUP_REDIRECT_URI`
  - `CLICKUP_WEBHOOK_SECRET`
  - `CLICKUP_WEBHOOK_SECRET_STORAGE_MODE=connector_vault`
  - `CLICKUP_API_BASE_URL=https://api.clickup.com/api/v2`
  - `CLICKUP_WEBHOOK_BASE_URL`
  - `CLICKUP_CONNECTOR_ENABLED=true`
  - `CLICKUP_WEBHOOKS_ENABLED=true`
  - `CLICKUP_BACKFILL_ENABLED=true`
  - `CLICKUP_SYNC_BATCH_SIZE`, `CLICKUP_MAX_BACKFILL_DAYS`, and `CLICKUP_MAX_TASKS_PER_SYNC`
  - `CLICKUP_ATTACHMENT_INGESTION_ENABLED=false` and `CLICKUP_WRITE_ACTIONS_ENABLED=false`
  - OAuth, selected task/comment/event sync, and webhook verification are implemented as read-first evidence ingestion
- Gmail OAuth requires:
  - `GOOGLE_CLIENT_ID`
  - `GOOGLE_CLIENT_SECRET`
  - `GOOGLE_REDIRECT_URI`
- Microsoft OAuth requires:
  - `MICROSOFT_CLIENT_ID`
  - `MICROSOFT_CLIENT_SECRET`
  - `MICROSOFT_REDIRECT_URI`
  - `MICROSOFT_TENANT_ID`
- WhatsApp Business webhook ingestion requires:
  - `WHATSAPP_WEBHOOK_VERIFY_TOKEN`
  - optional `WHATSAPP_APP_SECRET` for signature verification
  - `WHATSAPP_READINESS_MODE=webhook_inbound` to enable inbound ingestion
- Fireflies.ai completed transcript ingestion:
  - `FIREFLIES_READINESS_MODE=manual_only` enables manager manual transcript import without live provider credentials
  - `FIREFLIES_READINESS_MODE=api` or `api_and_webhook` requires `FIREFLIES_API_KEY`
  - `FIREFLIES_READINESS_MODE=webhook` or `api_and_webhook` requires `FIREFLIES_WEBHOOK_SECRET`
  - `FIREFLIES_READINESS_MODE=webhook` verifies and records signed Fireflies events but does not fetch transcript details unless API mode is also enabled
  - Fireflies API-dependent webhook sync must use a connector-scoped webhook URL such as `/v1/webhooks/fireflies?connectorId=<communicationConnectorId>`; unscoped signed events are ignored safely rather than imported into the wrong project
  - `FIREFLIES_API_BASE_URL` defaults to `https://api.fireflies.ai/graphql`
  - Fireflies pull cursor advancement is conservative: capped/full provider pages persist a `firefliesContinuation` cursor with the same date window plus next `skip` offset and report `hasMore=true` so later syncs continue without skipping transcript evidence
  - canonical provider runbook: [FIREFLIES_INTEGRATION.md](FIREFLIES_INTEGRATION.md)
  - official API discovery: [FIREFLIES_API_DISCOVERY.md](FIREFLIES_API_DISCOVERY.md)
  - `FIREFLIES_SMOKE_*` variables configure optional provider-specific HTTP smoke; dry-run/mock connector smoke does not require them
  - live provider proof requires real Fireflies credentials and backend infrastructure; dry-run/mock smoke only proves diagnostics and must not be cited as live Fireflies launch proof
  - `FIREFLIES_ALLOW_RECORDING_URLS=false` and `FIREFLIES_ALLOW_TRANSCRIPT_PROVIDER_URLS=false` should remain the production default unless an internal retention review approves storing provider links
- OAuth callback state is one-time-use and expires quickly
- webhook handlers must verify provider signatures/timestamps and queue heavy work
- Gmail is currently implemented with robust polling/manual sync fallback; push/watch wiring is intentionally deferred
- Outlook and Microsoft Teams use the shared `/v1/oauth/microsoft/callback` route and mocked/provider-ready Microsoft Graph webhook endpoints
- connector sync uses connector-level runtime locking and retries provider rate limits with retry-after aware backoff
- `npm run communications:release-gate:dry-run` is a diagnostic release gate for Slack and ClickUp provider hardening. It does not replace live Supabase drift checks or deployed HTTP provider smoke.

## 8.6 Signed file access
If raw files need direct access:
- use signed URLs
- short TTL
- per-resource validation

## 8.7 Client-safe projections only
Client routes must be filtered server-side, never by frontend convention only.

---

## 9. Queue design and worker deployment

## 9.1 Core job types for current product
- `parse_document`
- `chunk_document`
- `embed_document_chunks`
- `generate_source_package`
- `generate_clarified_brief`
- `generate_brain_graph`
- `generate_product_brain`
- `generate_live_doc`
- `apply_accepted_change`
- `sync_communication_connector`
- `ingest_communication_batch`
- `index_communication_message`
- `classify_message_insight`
- `classify_thread_insight`
- `generate_change_proposal_from_insight`
- `sync_calendar_connection`
- `precompute_socrates_suggestions`
- `refresh_dashboard_snapshot`

`materialize_recurring_events` is not a worker job in the current implementation; Feature 8 recurrence materialization remains synchronous and must stay bounded by service-level validation until a real job is added.

## 9.2 Worker rules
- jobs must be idempotent where possible
- use stable idempotency keys
- retries must not duplicate source docs/messages
- long-running jobs must be auditable
- failures must be visible to the API/UI through state rows or job history
- BullMQ enqueue applies job policy metadata: default attempts, exponential backoff, stable idempotency keys, and worker concurrency from env
- inline mode is allowed only for local/dev/test execution
- project-scoped job-run visibility is available through `GET /v1/projects/:projectId/job-runs`; payload bodies and credential material are not returned

## 9.3 Concurrency guidance
Recommended separate concurrency groups:
- document parse jobs
- embedding jobs
- AI generation jobs
- connector sync jobs
- snapshot refresh jobs

The current BullMQ worker uses `WORKER_CONCURRENCY` as the process-level cap. `src/lib/jobs/policy.ts` assigns jobs to document, brain, communication, dashboard, and project-ops concurrency groups for operator reasoning and future queue sharding.

---

## 10. Realtime guidance

## 10.1 Socrates streaming
Use SSE for streamed assistant responses.

## 10.2 Operational invalidation events
Optional project-scoped event feed can be used for:
- document processing completion
- connector sync completion
- dashboard snapshot refresh
- accepted change applied
- suggestion invalidation

## 10.3 Do not require realtime for correctness
The product should still work if realtime is unavailable.

---

## 11. Recommended hosting options

## 11.1 Good simple stack
- API + worker on Railway / Render / Fly
- Postgres + pgvector on Supabase / Neon / self-hosted Postgres
- Redis via Upstash / self-hosted
- S3-compatible storage via AWS S3 / Cloudflare R2 / Supabase Storage

## 11.2 Why this works
- small team friendly
- fast to ship
- good enough for early production
- avoids premature infra complexity

---

## 12. Observability requirements

## 12.1 Logging
- structured JSON logs
- request id on every request
- job id on every job log
- project id/session ids where relevant
- do not log raw secrets or full tokens

## 12.2 Error tracking
Use Sentry or equivalent.

Capture:
- unhandled API exceptions
- worker failures
- connector failures
- invalid state transitions

## 12.3 Metrics
At minimum measure:
- request latency by route
- job duration by job type
- voice transcription count and parse duration
- Socrates first-token latency
- Socrates total answer latency
- document parse duration
- chunk/embedding duration
- connector sync duration
- dashboard refresh duration
- queue depth

The current repo exposes a Prometheus-style `/metrics` endpoint from the API process. Production requires `METRICS_TOKEN`; callers must send a matching `x-metrics-token` header.

## 12.4 Audit trail
Ensure important actions land in `audit_events`, such as:
- document uploads
- brain rebuilds
- connector changes
- accepted/rejected spec changes
- accepted/rejected decisions
- membership changes
- client-share/token events

---

## 13. Backups and retention

## 13.1 Database backups
- daily full backup minimum
- PITR preferred for production

## 13.2 Object storage retention
- keep original source files
- versioning recommended if storage provider supports it

## 13.3 Message retention
Unless product policy changes, retain normalized messages because provenance depends on them.

## 13.4 Job retention
Keep completed job metadata for operational debugging for a reasonable rolling window.

---

## 14. Deployment pipeline guidance

## 14.1 CI should run
- typecheck
- lint
- unit tests
- integration tests where available
- schema validation tests
- API contract tests

## 14.2 CD rules
- migrations run before app promotion
- worker and API must be compatible with current schema before rollout
- blue/green or rolling deploy preferred if feasible

---

## 15. Production checklist

Before first production use, confirm:
- Postgres has pgvector enabled
- Redis available and durable enough for current needs
- S3/R2 bucket configured
- JWT secrets set
- OpenAI key set
- CORS explicit
- no dev auth mode
- no local storage mode
- migrations applied
- worker running
- Sentry/logging wired
- dashboard refresh jobs working
- connector secrets stored safely

---

## 16. What not to build into deployment right now

Do not overcomplicate infra with:
- microservices for every module
- separate vector DB if Postgres + pgvector is enough
- mandatory WebSocket infrastructure for everything
- overengineered event buses
- multi-region active/active before the product needs it

The current product is strong with:
- one API service
- one worker service
- one Postgres
- one Redis
- one S3-compatible storage layer

---

## 17. Final deployment rule

If a deployment setup makes it harder to preserve provenance, auditability, and correctness, it is the wrong setup for Orchestra.
# Part 5 AI Ops Configuration

Socrates and communication intelligence now use explicit model-tier, pricing, timeout, limit, and degraded-mode configuration.

Required production AI ops defaults:

- `SOCRATES_MODEL_FAST`, `SOCRATES_MODEL_HIGH_QUALITY`, `SOCRATES_MODEL_FALLBACK`, `SOCRATES_CLASSIFIER_MODEL`, and `SOCRATES_SUMMARY_MODEL` identify the configured model tiers and must be OpenAI generation models.
- `SOCRATES_ENABLE_MODEL_FALLBACK=true` and `SOCRATES_ENABLE_EVIDENCE_ONLY_DEGRADED_MODE=true` are required in production.
- `SOCRATES_MODEL_*_INPUT_COST_PER_1M`, `SOCRATES_MODEL_*_OUTPUT_COST_PER_1M`, `SOCRATES_EMBEDDING_COST_PER_1M`, and `SOCRATES_RERANK_COST_PER_1K` drive estimated-cost telemetry.
- `SOCRATES_MAX_*`, `SOCRATES_GENERATION_TIMEOUT_MS`, `SOCRATES_RETRIEVAL_TIMEOUT_MS`, and `SOCRATES_RERANK_TIMEOUT_MS` enforce context, retrieval, evidence, output, citation, open-target, repair, and timeout budgets.
- `SOCRATES_MAX_REQUESTS_PER_USER_PER_WINDOW`, `SOCRATES_MAX_REQUESTS_PER_PROJECT_PER_WINDOW`, `SOCRATES_MAX_CONCURRENT_STREAMS_PER_USER`, `SOCRATES_MAX_CONCURRENT_STREAMS_PER_PROJECT`, `SOCRATES_MAX_CLASSIFICATION_JOBS_PER_PROJECT`, and optional daily cost budgets protect production usage.
- Staging/production config validation rejects placeholder or non-OpenAI model names for beta AI runtime. Production also rejects zero model/embedding prices and requires nonzero `SOCRATES_RERANK_COST_PER_1K` only when OpenAI LLM reranking is enabled.
- Missing generation credentials do not short-circuit Socrates retrieval. Retrieval runs first, and if safe evidence exists the stream returns a schema-valid degraded evidence-only `done` payload with validated citations/open targets.

Raw prompts are not persisted by default. Redis-backed rate/concurrency limits are required for multi-instance production; the in-memory limiter is for tests and local development.

## MVP Runtime Environment

The MVP profile is controlled by `MVP_*` variables. `.env.example` is the local/full-backend example and is not the MVP deployment authority. For MVP production, copy `.env.mvp.example` to `.env`, keep `NODE_ENV=production` and `DEPLOYMENT_ENV=production`, then fill real `DATABASE_URL`, Redis, storage, AI, observability, cost, vault, and provider secrets privately. For MVP staging HTTP proof, use `.env.mvp.staging.example` with `NODE_ENV=production` and `DEPLOYMENT_ENV=staging`; this keeps production-like Node runtime behavior while applying staging validation. Do not commit `.env`.

`.env.mvp.example` sets `MVP_MODE=true`, `MVP_EQUAL_PROJECT_ACCESS=true`, `MVP_ENABLE_CLIENT_PORTAL=false`, `MVP_SIMPLE_CHANGE_APPLY=true`, `MVP_REQUIRE_MANAGER_APPROVAL=false`, `MVP_SHOW_VERSION_HISTORY=false`, and keeps broad advanced providers, finance, subscriptions, external calendar sync, and Calendly disabled while enabling `manual_import,fireflies_ai,slack,clickup,granola,microsoft_teams`.

Microsoft Teams is MVP-visible as a read-first Microsoft Graph OAuth provider. It requires Microsoft OAuth env (`MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `MICROSOFT_REDIRECT_URI`, `MICROSOFT_TENANT_ID`) and selected teams/channels before sync; some tenants require admin consent for Teams channel message read scopes. Teams does not send messages, edit channels, mutate Product Brain, mutate Live Doc, or bypass review/truth gates.

Granola uses API keys, not OAuth, in the current official docs. Personal and Enterprise API keys are created in the Granola desktop app under Settings -> Connectors -> API keys. Production managed-reference vault deployments must pass a `managedSecretRef`; raw Granola API keys must never be committed, logged, stored in connector config, or returned by APIs.

Part 10 adds MVP smoke variables in `.env.example`: `MVP_SMOKE_BASE_URL`, manager/dev/client smoke credentials, `MVP_SMOKE_EXPECT_AI`, `MVP_SMOKE_EXPECT_WORKER`, `MVP_SMOKE_EXPECT_FIREFLIES_LIVE`, `MVP_SMOKE_KEEP_DATA`, `MVP_SMOKE_TIMEOUT_MS`, and `MVP_SMOKE_POLL_INTERVAL_MS`. Run `npm run smoke:http:preflight` before HTTP smoke. `smoke:mvp:http` should run against smoke-only users that are pre-seeded into the same staging org/project profile; dry-run/mock/preflight smoke does not prove launch readiness.

Part 5 image/screenshot context flags:

- `MVP_ENABLE_IMAGE_CONTEXT=true` enables stored captioned image/chart/screenshot context in MVP mode.
- `MVP_ENABLE_IMAGE_VISION_SUMMARY=false` keeps AI vision disabled by default; production does not require a vision provider while this is false.
- `MVP_IMAGE_CONTEXT_MAX_FILE_SIZE_BYTES=10485760` caps image uploads.
- `MVP_CONTEXT_ATTACHMENT_MAX_FILE_SIZE_BYTES=26214400` caps non-image context attachments.
- Image/context uploads must pass both MIME and extension validation. `application/octet-stream` is accepted only for text-like TXT/Markdown after bounded sniffing; binary octet-stream content is rejected.
- `MVP_IMAGE_CONTEXT_ALLOWED_MIME_TYPES=image/png,image/jpeg,image/webp`.
- `MVP_CONTEXT_ALLOWED_FILE_MIME_TYPES=application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown`.

Audio files remain rejected in MVP mode even if a transcription provider is configured elsewhere. Direct WhatsApp provider integration remains gated by communication-provider flags/readiness; WhatsApp screenshots are manual image context.

MVP mode is allowed in production, but it is a product profile, not launch proof. Live readiness still requires migrated Postgres, worker, storage, AI provider, provider credentials where applicable, and passing `smoke:http:preflight`, `smoke:backend:http`, and `smoke:mvp:http`.
## Feature 11 Step 4 MVP MCP Environment

MVP MCP is enabled in `.env.mvp.example` for local/team/internal readiness checks. The application code default remains disabled unless `MCP_ENABLED=true` is set, and client-facing MCP remains rejected in MVP.

| Variable | Default | Notes |
| --- | --- | --- |
| `MCP_ENABLED` | `true` in `.env.mvp.example`; code default `false` | Enables MCP token creation and `POST /v1/mcp` for MVP local/team readiness. |
| `MCP_MODE` | `local_dev` | `local_dev` and `team_internal` are supported. `client_safe_future` is rejected in MVP. |
| `MCP_ALLOW_CONTROLLED_WRITES` | `false` | Enables only `orchestra.record_agent_run` when the token also permits it. Does not enable truth mutation. |
| `MCP_RATE_LIMIT_MAX` | `120` | Process-local requests per token per window. |
| `MCP_RATE_LIMIT_WINDOW_MS` | `60000` | Process-local MCP rate-limit window. |

Raw MCP tokens are shown once on creation and stored only as hashes in `mcp_tokens`. Do not log or commit raw MCP tokens. MVP MCP reads apply `MVP_ENABLED_COMMUNICATION_PROVIDERS`, so hidden direct providers stay excluded unless explicitly enabled.


## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import` or `fireflies_ai`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Slack, ClickUp, Granola, and Microsoft Teams are read-first MVP evidence providers; Gmail/Outlook/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.

## Feature 13 GitHub Configuration

GitHub integration is disabled until configured. Set `GITHUB_INTEGRATION_ENABLED=true` only with a GitHub App ID, private key in managed environment/secret storage, setup URL, and webhook secret when webhooks are enabled. Keep `GITHUB_READ_ONLY_MODE=true`, `GITHUB_WRITE_ACTIONS_ENABLED=false`, and `GITHUB_CONTENT_SCAN_ENABLED=false` for Part 1. In `mvp-v0`, keep `MVP_GITHUB_READ_ONLY=true`, `MVP_GITHUB_WRITE_ACTIONS_ENABLED=false`, `MVP_GITHUB_CONTENT_SCAN_ENABLED=false`, and `MVP_GITHUB_PR_AUTOMATION_ENABLED=false`.

Never store raw GitHub tokens, app private keys, webhook secrets, OAuth secrets, or PATs in the database. Production migration remains normal Prisma migration deployment; do not use `db push` as the production source of truth.

MVP Supabase checks should include `npm run ops:mvp:supabase-alignment` with `DATABASE_URL` supplied privately. The checker is read-only and must not be treated as HTTP launch proof.
# Beta Environment

For `mvp-beta-beta`, set:

- `ORCHESTRA_PROFILE=mvp_beta`
- `MVP_BETA_MODE=true`
- `VSCODE_CONNECTOR_TOKEN_SECRET`
- normal database, storage, auth, Socrates, and AI environment variables

Use the current Orchestra database with migrations applied. The beta adds one additive table, `project_editor_connectors`, for VS Code pairing/token lifecycle. No new database is required unless you want separate staging isolation.

Do not enable communication provider secrets for beta unless explicitly expanding scope.
