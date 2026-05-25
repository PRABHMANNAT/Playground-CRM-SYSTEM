# MVP Database Handoff

## 1. Purpose

This document is the database and runtime dependency handoff for the Orchestra backend on the `mvp-v0` branch.

It is written for the database owner/team and for DB-focused AI agents that need to provision, configure, validate, operate, and prove the database layer for MVP staging and launch rehearsal. It is not a frontend contract, not a product feature spec, and not a replacement for the Prisma schema or migrations.

The DB team should be able to use this document to:

- Provision PostgreSQL.
- Enable required extensions, including `pgvector`.
- Configure Prisma access.
- Run migrations from an empty database.
- Validate the schema.
- Generate the Prisma client.
- Seed required smoke data.
- Configure runtime DB env vars for API and worker services.
- Configure Redis/BullMQ dependencies.
- Coordinate object storage references.
- Confirm MVP-specific models, tables, indexes, and vector indexes.
- Run backup and restore smoke.
- Support backend HTTP smoke and MVP HTTP smoke.

Dry-run and mock smoke commands are diagnostics only. Real launch proof requires HTTP smoke against a deployed API with a migrated database, worker, Redis/BullMQ, storage, AI provider credentials, smoke users, and MVP env profile.

## 2. Branch And Source Of Truth

The MVP backend branch is:

```bash
git fetch origin
git checkout mvp-v0
git pull origin mvp-v0
```

Branch and ownership facts:

| Item | Source Of Truth |
|---|---|
| MVP branch | `mvp-v0` |
| Full/future backend branch | `main`; do not merge `mvp-v0` into `main` unless explicitly instructed |
| Prisma schema source | `prisma/schema.prisma` |
| Migration source | `prisma/migrations/**` |
| Generated schema reference | `docs/schema.md` |
| Data model explanation | `docs/DATA_MODEL.md` |
| Existing DB handoff | `docs/DB_HANDOFF.md` |
| Deployment/env docs | `docs/ENV_AND_DEPLOYMENT.md` |
| MVP env examples | `.env.mvp.example`, `.env.mvp.staging.example` |
| General env example | `.env.example` |
| Smoke docs | `docs/MVP_SMOKE.md`, `docs/smoke/README.md` |
| Manual HTTP smoke GitHub secrets | `docs/MVP_HTTP_SMOKE_SECRETS.md` |
| Release gate docs | `docs/MVP_RELEASE_CHECKLIST.md`, `docs/BACKEND_LAUNCH_CONTRACT.md` |

Owner split:

| Owner | Owns |
|---|---|
| Backend owner | Code, API behavior, Prisma schema source, migration source, workers/jobs behavior, AI/Socrates logic, smoke/eval scripts, API/frontend contracts |
| Database owner | Postgres provisioning, pgvector, migration execution, DB roles/users/passwords, DB connection strings, indexes/performance, backups/restores, seed execution, DB observability, staging/prod DB readiness, proving API/worker can connect |
| Frontend owner | UI implementation, API consumption, Mermaid rendering, Socrates streaming UI, open-target navigation, file upload UI, dashboard pages |

## 3. What The DB Team Owns

| Area | DB Team Owns | Backend Team Owns | Notes |
|---|---|---|---|
| Postgres provisioning | Create local/staging/prod DB instances, storage, network access, SSL | Application expectations and schema | DB must not be publicly reachable without approved network controls |
| pgvector extension | Install/enable `vector` extension | Defines vector columns and retrieval code | Required for document, communication, and manual context retrieval |
| Migrations | Execute `prisma migrate deploy`, archive output | Writes migration files | Do not edit old migrations |
| Prisma generate/validate support | Provide `DATABASE_URL` and `DIRECT_URL` where required | Maintains Prisma schema and scripts | `npm run prisma:generate` does not need prod DB; `npx prisma validate` needs env |
| Seed | Run seed or create equivalent smoke data | Maintains `prisma/seed.ts` | Demo password is local only, not staging/prod secret policy |
| DB roles/users/passwords | Create app and migration users, rotate credentials | Documents required privileges | Least privilege is required before production |
| Connection strings | Provide API and worker connection strings | Reads env vars | Staging/prod should require SSL |
| Indexes | Verify all migration indexes exist | Defines required indexes | Use `pg_indexes` and query plans |
| Vector indexes | Verify ivfflat vector indexes exist and are usable | Defines vector columns/indexes | Run `ANALYZE` after bulk embedding loads |
| Backups/restores | Configure backup schedule, run restore proof | Defines app smoke proof | Backups contain sensitive data |
| DB observability | Connections, slow queries, locks, index usage, replication/backup health | App metrics and route/job telemetry | Coordinate with backend observability docs |
| Staging/prod DB environments | Provision, migrate, seed, prove readiness | Defines environment profile | MVP profile is runtime flags, not a separate schema |
| API DB connectivity | Prove API can connect and query | Provides API service | `/health` and HTTP smoke prove runtime path |
| Worker DB connectivity | Prove worker can claim/process jobs | Provides worker code | Worker needs the same schema and queue visibility |
| HTTP smoke DB readiness | Ensure DB supports smoke loop end to end | Maintains smoke scripts | Preflight is not launch proof |
| Data retention | Define retention/backup deletion policy | Implements delete/soft-delete behavior | Must cover docs, transcripts, context, backups |
| Migration rollback plan | Define restore/rollback process before prod | Advises on schema compatibility | Prefer backup restore over manual destructive rollback |

## 4. Required Runtime Components

| Component | Local | Staging | Production |
|---|---|---|---|
| PostgreSQL | Local Postgres acceptable | Managed or controlled Postgres with SSL | Managed HA Postgres recommended |
| pgvector | Must be enabled | Must be enabled before migrations that create vector columns/indexes | Must be enabled and monitored |
| Redis/BullMQ | `QUEUE_MODE=inline` acceptable for some local diagnostics; `bullmq` preferred for worker proof | `QUEUE_MODE=bullmq` with `REDIS_URL` | `QUEUE_MODE=bullmq` required by runtime validation |
| Object storage | `STORAGE_DRIVER=local` allowed | S3-compatible storage recommended/expected for HTTP proof | `STORAGE_DRIVER=s3`; local storage rejected when `DEPLOYMENT_ENV=production` |
| API service | `npm run dev` | Deployed API service | Deployed API service behind approved gateway |
| Worker service | `npm run worker` | Deployed worker service | Deployed worker service with queue monitoring |
| AI providers | Optional for degraded local diagnostics | Required when `SMOKE_EXPECT_AI=true` | Required; production models/cost vars must be real |
| Fireflies | Manual import can be used without live API | Live provider only if testing Fireflies API/webhook | Live provider requires provider secrets and readiness mode |
| Smoke users | Seeded local demo users | Staging smoke users with private credentials | Production launch proof should use controlled smoke users |
| Backup storage | Local backup folder acceptable | Secure backup target | Provider-managed backups plus restore proof |

## 5. Required Environment Variables

Do not commit real secrets. Values shown here are placeholders or local examples only.

### 5.0 Deployment Validation Profile

| Env Var | Required For | Local Example | Staging/Prod Rule | Owner | Notes |
|---|---|---|---|---|---|
| `NODE_ENV` | Node/runtime behavior | `development` | Staging and production normally use `production` | Backend/Infra | Conventional Node mode only |
| `DEPLOYMENT_ENV` | App validation strictness | `development` | `staging` for MVP staging proof; `production` for real production | Backend/Infra | If omitted, resolves from `NODE_ENV`; `NODE_ENV=production` remains strict |

### 5.1 Database

| Env Var | Required For | Local Example | Staging/Prod Rule | Owner | Notes |
|---|---|---|---|---|---|
| `DATABASE_URL` | API, worker, Prisma validate/migrate | `postgresql://postgres:postgres@localhost:5432/orchestra` | Required; use SSL and least privilege | DB | Main application connection string |
| `DIRECT_URL` | Prisma direct connection when pooler is used | Same as `DATABASE_URL` locally | Required if migration/Prisma needs direct DB access outside pooler | DB | Optional in env schema but often needed with managed poolers |

### 5.2 Redis / Queues

| Env Var | Required For | Local Example | Staging/Prod Rule | Owner | Notes |
|---|---|---|---|---|---|
| `REDIS_URL` | BullMQ queue and worker | `redis://localhost:6379` | Required when `QUEUE_MODE=bullmq` | DB/Infra | Worker and API must agree |
| `QUEUE_MODE` | Job dispatch behavior | `inline` or `bullmq` | `DEPLOYMENT_ENV=production` must use `bullmq`; staging proof should use `bullmq` | Backend/DB | Runtime accepts only `bullmq` or `inline` |
| `QUEUE_PREFIX` | Queue namespace | `orchestra` | Stable per environment | DB/Infra | Worker queue is `${QUEUE_PREFIX}-jobs` |
| `WORKER_CONCURRENCY` | Worker throughput | `5` | Tune with DB/Redis capacity | Backend/DB | Env schema range is 1 to 50 |
| `JOB_DEFAULT_ATTEMPTS` | Job retry count | `3` | Tune with runbook | Backend/DB | Env schema range is 1 to 10 |
| `JOB_DEFAULT_BACKOFF_MS` | Retry backoff | `1000` | Tune with runbook | Backend/DB | Env schema range is 50 to 60000 |

### 5.3 Storage

| Env Var | Required For | Local Example | Staging/Prod Rule | Owner | Notes |
|---|---|---|---|---|---|
| `STORAGE_DRIVER` | Document/context attachment storage | `local` | `DEPLOYMENT_ENV=production` requires `s3`; staging may boot with local but should use S3 for HTTP proof | Infra/Backend | DB stores metadata/storage keys, not file bytes |
| `STORAGE_LOCAL_ROOT` | Local storage root | `./storage` | Not for production | Infra | DB stores metadata/storage keys, not file bytes |
| `S3_BUCKET` | S3 storage | blank locally | Required when `STORAGE_DRIVER=s3` | Infra | No real bucket names in repo |
| `S3_REGION` | S3 storage | blank locally | Required for S3 | Infra | Provider-specific |
| `S3_ENDPOINT` | S3-compatible endpoint | blank | Optional | Infra | Required only for non-AWS-compatible endpoints |
| `S3_ACCESS_KEY_ID` | S3 credential | blank | Required for S3 | Infra/Security | Secret |
| `S3_SECRET_ACCESS_KEY` | S3 credential | blank | Required for S3 | Infra/Security | Secret |
| `SIGNED_URL_TTL_SECONDS` | Signed URL lifetime | `3600` | Define environment policy | Backend/Infra | Used for temporary file access |
| `MAX_FILE_SIZE_BYTES` | Upload limit | `104857600` | Match gateway and storage limits | Backend/Infra | Env schema max is 500 MiB |

### 5.4 MVP Runtime Flags

| Env Var | Required For | Local Example | Staging/Prod Rule | Owner | Notes |
|---|---|---|---|---|---|
| `MVP_MODE` | MVP profile | `true` | `true` for MVP staging | Backend | Simplifies product surface without deleting modules |
| `MVP_EQUAL_PROJECT_ACCESS` | Internal manager/dev access | `true` | `true` for MVP profile | Backend | Lets active internal members share MVP-safe actions |
| `MVP_ENABLED_COMMUNICATION_PROVIDERS` | Provider gating | `manual_import,fireflies_ai,slack,clickup,granola,microsoft_teams` | MVP direct providers only | Backend | Gmail/Outlook/WhatsApp stay gated |
| `MVP_ENABLE_ADVANCED_CONNECTORS` | Advanced connector UI/API policy | `false` | `false` for MVP | Backend | Code remains present |
| `MVP_ENABLE_CLIENT_PORTAL` | Client portal exposure | `false` | MVP default false | Backend/Frontend | Client portal model remains in schema |
| `MVP_ENABLE_AUDIO_TRANSCRIPTION` | Audio transcription | `false` | MVP default false | Backend | Audio upload should be rejected/gated |
| `MVP_ENABLE_PROJECT_FINANCE` | Finance surface | `false` | MVP default false | Backend | Tables remain from full product |
| `MVP_ENABLE_PROJECT_SUBSCRIPTIONS` | Subscription surface | `false` | MVP default false | Backend | Tables remain from full product |
| `MVP_ENABLE_CALENDAR_SYNC` | External calendar sync | `false` | MVP default false | Backend | Manual/simple events remain |
| `MVP_ENABLE_CALENDLY` | Calendly integration | `false` | MVP default false | Backend | Not verified in repo as an implemented provider; DB owner must confirm if required |
| `MVP_SIMPLE_CHANGE_APPLY` | Simplified change apply | `true` | MVP default true | Backend | Keeps apply explicit |
| `MVP_REQUIRE_MANAGER_APPROVAL` | Approval policy | `false` for MVP | MVP default false | Backend | Full mode can require approval |
| `MVP_SHOW_VERSION_HISTORY` | Version history surface | `false` for MVP | MVP default false | Backend/Frontend | Versions still persist |
| `MVP_ENABLE_IMAGE_CONTEXT` | Captioned image context | `true` | MVP default true | Backend | Stores metadata and captions |
| `MVP_ENABLE_IMAGE_VISION_SUMMARY` | AI image vision | `false` | MVP default false | Backend | Caption-only by default |

### 5.5 Smoke

| Env Var | Required For | Local Example | Staging/Prod Rule | Owner | Notes |
|---|---|---|---|---|---|
| `SMOKE_BASE_URL` | Backend HTTP smoke | `http://localhost:3000` | Deployed API URL for proof | QA/Backend | Preflight blocks localhost unless explicitly allowed |
| `MVP_SMOKE_BASE_URL` | MVP HTTP smoke | fallback to `SMOKE_BASE_URL` | Deployed MVP API URL | QA/Backend | Used by `smoke:mvp:http` |
| `SMOKE_MANAGER_EMAIL` | Backend smoke auth | seeded user | Required | QA/DB | Use private staging credential |
| `SMOKE_MANAGER_PASSWORD` | Backend smoke auth | local demo only | Required | QA/DB | Secret |
| `SMOKE_DEV_EMAIL` | Equal/internal access check | seeded user | Required | QA/DB | Use private staging credential |
| `SMOKE_DEV_PASSWORD` | Equal/internal access check | local demo only | Required | QA/DB | Secret |
| `SMOKE_CLIENT_EMAIL` | Client leak checks if enabled | seeded user | Required when client portal check enabled | QA/DB | Secret |
| `SMOKE_CLIENT_PASSWORD` | Client leak checks if enabled | local demo only | Required when client portal check enabled | QA/DB | Secret |
| `SMOKE_DOCUMENT_PATH` | Backend HTTP document upload fixture | `docs/fixtures/smoke/launch-loop-prd.md` | File must exist in repo or runner workspace | QA/Backend | Checked by HTTP smoke preflight |
| `SMOKE_MANUAL_IMPORT_PATH` | Backend HTTP manual import fixture | `scripts/smoke/fixtures/manual-import-requirement-change.json` | File must exist in repo or runner workspace | QA/Backend | Checked by HTTP smoke preflight |
| `MVP_SMOKE_MANAGER_EMAIL` | MVP smoke auth | fallback to `SMOKE_MANAGER_EMAIL` | Required | QA/DB | Secret value is never committed |
| `MVP_SMOKE_MANAGER_PASSWORD` | MVP smoke auth | fallback to `SMOKE_MANAGER_PASSWORD` | Required | QA/DB | Secret |
| `MVP_SMOKE_DEV_EMAIL` | MVP equal access | fallback to `SMOKE_DEV_EMAIL` | Required | QA/DB | Secret |
| `MVP_SMOKE_DEV_PASSWORD` | MVP equal access | fallback to `SMOKE_DEV_PASSWORD` | Required | QA/DB | Secret |
| `MVP_SMOKE_CLIENT_EMAIL` | MVP client leak checks | fallback to `SMOKE_CLIENT_EMAIL` | Required by current preflight | QA/DB | If client portal disabled, backend smoke may still need leak proof |
| `MVP_SMOKE_CLIENT_PASSWORD` | MVP client leak checks | fallback to `SMOKE_CLIENT_PASSWORD` | Required by current preflight | QA/DB | Secret |
| `MVP_SMOKE_EXPECT_AI` | AI hard-fail flag | `true` | `true` for launch proof | QA/Backend | Set false only for degraded diagnostics |
| `MVP_SMOKE_EXPECT_WORKER` | Worker hard-fail flag | `true` | `true` for launch proof | QA/Backend | Set false only for degraded diagnostics |
| `MVP_SMOKE_EXPECT_FIREFLIES_LIVE` | Fireflies live proof | `false` | `true` only with real Fireflies credentials | QA/Backend | Manual transcript import can be tested without live API |
| `MVP_SMOKE_TIMEOUT_MS` | HTTP smoke timeout | `120000` | Tune for staging worker latency | QA/Backend | Used by smoke/preflight |
| `MVP_SMOKE_POLL_INTERVAL_MS` | Worker polling interval | `2000` | Tune for staging | QA/Backend | Used by smoke loop |

### 5.6 Auth / Security

| Env Var | Required For | Local Example | Staging/Prod Rule | Owner | Notes |
|---|---|---|---|---|---|
| `JWT_ACCESS_SECRET` | JWT signing | local placeholder | Strong secret, at least 32 chars in staging/production | Security/Backend | Secret |
| `JWT_REFRESH_SECRET` | Refresh JWT signing | local placeholder | Strong secret, at least 32 chars in staging/production | Security/Backend | Secret |
| `CLIENT_SHARE_TOKEN_SECRET` | Client share token signing | local placeholder | Strong secret, at least 32 chars in staging/production | Security/Backend | Secret |
| `SIGNUP_MODE` | Signup policy | `open` local | `invite_only` or `disabled` in staging/production | Backend/Security | Staging/production reject open signup |
| `SIGNUP_ALLOWED_EMAIL_DOMAINS` | Invite-only domains | blank local | Required when invite-only in staging/production | Backend/Security | Comma-separated |
| `PASSWORD_HASH_COST` | Password hashing | `12` | Keep 12 unless security approves change | Backend/Security | Env schema range 8 to 15 |
| `METRICS_TOKEN` | `/metrics` protection | blank local | Strong token required in production; optional warning-level in staging | Infra/Security | Preflight checks metrics only when provided |

### 5.7 AI

| Env Var | Required For | Local Example | Staging/Prod Rule | Owner | Notes |
|---|---|---|---|---|---|
| `ANTHROPIC_API_KEY` | Claude/Socrates generation | blank | Required when Anthropic models are used | Backend/Security | Secret |
| `ANTHROPIC_MODEL_REASONING` | Product Brain/generation | `claude-3-7-sonnet-latest` | Non-placeholder production model | Backend | Cost vars must be real in production |
| `OPENAI_API_KEY` | Embeddings/transcription | blank | Required for embeddings | Backend/Security | Secret |
| `OPENAI_EMBEDDING_MODEL` | Embeddings | `text-embedding-3-small` | Must match vector dimension expectations | Backend | Current vector columns are 1536-dimensional |
| `OPENAI_TRANSCRIPTION_MODEL` | Audio transcription | `gpt-4o-mini-transcribe` | MVP audio is disabled by default | Backend | Do not enable for MVP unless approved |
| `SOCRATES_MODEL_FAST` | Socrates fast model | `claude-3-5-haiku-latest` | Non-placeholder production model | Backend | Production rejects placeholder/mock |
| `SOCRATES_MODEL_HIGH_QUALITY` | Socrates high-quality model | `claude-3-7-sonnet-latest` | Non-placeholder production model | Backend | Production rejects placeholder/mock |
| `SOCRATES_MODEL_FALLBACK` | Socrates fallback | `claude-3-5-haiku-latest` | Non-placeholder production model | Backend | Fallback enabled in production |
| `SOCRATES_CLASSIFIER_MODEL` | Socrates classification | `claude-3-5-haiku-latest` | Non-placeholder production model | Backend | Production rejects placeholder/mock |
| `SOCRATES_SUMMARY_MODEL` | Summaries | `claude-3-5-haiku-latest` | Non-placeholder production model | Backend | Production rejects placeholder/mock |

### 5.8 Connector / Fireflies

| Env Var | Required For | Local Example | Staging/Prod Rule | Owner | Notes |
|---|---|---|---|---|---|
| `FIREFLIES_READINESS_MODE` | Fireflies behavior | `manual_only` | `api`, `webhook`, or `api_and_webhook` only when live provider is ready | Backend/Security | MVP can use manual import without live API |
| `FIREFLIES_API_BASE_URL` | Fireflies API | `https://api.fireflies.ai/graphql` | Use official endpoint unless changed by backend | Backend | URL validation applies |
| `FIREFLIES_API_KEY` | Fireflies API sync | blank | Required for API modes | Security | Secret |
| `FIREFLIES_WEBHOOK_SECRET` | Fireflies webhooks | blank | Required for webhook modes | Security | Secret |
| `FIREFLIES_SYNC_BATCH_SIZE` | Fireflies sync pagination | `50` | Tune with provider limits | Backend | Env schema range 1 to 50 |
| `FIREFLIES_SYNC_MAX_BACKFILL_DAYS` | Backfill window | `30` | Confirm policy | Backend/DB | Env schema range 1 to 365 |
| `FIREFLIES_SYNC_TIMEOUT_MS` | Provider timeout | `30000` | Tune with provider | Backend | Env schema range 1000 to 120000 |
| `FIREFLIES_ALLOW_RECORDING_URLS` | Provider URL exposure | `false` | Keep false unless approved | Security/Backend | Avoid leaking provider URLs |
| `FIREFLIES_ALLOW_TRANSCRIPT_PROVIDER_URLS` | Transcript provider URL exposure | `false` | Keep false unless approved | Security/Backend | Avoid leaking provider URLs |
| `CONNECTOR_CREDENTIAL_VAULT_MODE` | Provider credential storage | `encrypted_file` local | `managed_reference` in production; staging may use `encrypted_file` until managed vault is wired | Security/Infra | Production rejects non-managed mode |
| `CONNECTOR_CREDENTIAL_ENCRYPTION_KEY` | Local encrypted vault | placeholder | Strong, separate from OAuth state secret | Security | Secret |
| `CONNECTOR_OAUTH_STATE_SECRET` | OAuth state signing | placeholder | Strong, separate from credential encryption key | Security | Secret |

## 6. Postgres Requirements

Postgres major version is not pinned in the repo. Not verified in repo - DB owner must confirm with the hosting provider. Use PostgreSQL 15+ unless the provider/backend team specifies otherwise.

Required extensions found in migrations:

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE SCHEMA IF NOT EXISTS "extensions";
ALTER EXTENSION "vector" SET SCHEMA "extensions";
ALTER EXTENSION "pg_trgm" SET SCHEMA "extensions";
```

Database recommendations:

| Requirement | Rule |
|---|---|
| Encoding | Not verified in repo - DB owner must confirm. Use UTF-8 unless provider default differs. |
| Collation | Not verified in repo - DB owner must confirm. Keep consistent across staging/prod. |
| Timezone | Store timestamps in UTC; Postgres `timestamptz` is not used explicitly in schema, but app uses JS `DateTime`. |
| SSL | Required in staging/prod. |
| Pooling | API and worker both need DB access; tune max connections for both. |
| Shadow DB | Needed only for local `prisma migrate dev`; production should use `prisma migrate deploy`. |
| RLS | Public tables use explicit restrictive deny policies for `anon` and `authenticated`. API/service layer enforces auth and project/org scoping. DB owner should not add permissive direct-client RLS unless backend signs off. |

## 7. Prisma Workflow

Install dependencies and generate Prisma client:

```bash
npm ci
npm run prisma:generate
```

Validate schema with Bash:

```bash
DATABASE_URL="postgresql://user:pass@host:5432/orchestra?sslmode=require" npx prisma validate
```

Validate schema with PowerShell:

```powershell
$env:DATABASE_URL="postgresql://user:pass@host:5432/orchestra?sslmode=require"
npx prisma validate
```

Deploy migrations from zero:

```bash
DATABASE_URL="postgresql://user:pass@host:5432/orchestra?sslmode=require" npx prisma migrate deploy
```

Repo scripts:

| Script | Command | DB Meaning |
|---|---|---|
| `npm run prisma:generate` | `prisma generate` | Generates Prisma client; should not require production DB |
| `npm run prisma:migrate` | `prisma migrate dev` | Local development only; may use shadow DB |
| `npm run prisma:deploy` | `prisma migrate deploy` | Staging/prod migration deploy path |
| `npm run seed` | `tsx prisma/seed.ts` | Creates demo org/users/project |

## 8. Migration Inventory

| Order | Migration Folder | Purpose / Main Change | DB Owner Notes |
|---|---|---|---|
| 1 | `0001_init` | Creates base enums/tables for orgs, users, refresh tokens, projects, project members, documents, document versions/sections/chunks, Product Brain artifacts/nodes/edges/links, spec proposals, decisions, communication threads/messages, audit events, job runs. Enables `pgcrypto` and `vector`. Adds document vector and lexical indexes. | First migration must run on an empty DB with extension privileges. Creates `document_chunks.embedding vector(1536)` and `document_chunks_embedding_idx`. |
| 2 | `0002_socrates_and_dashboard` | Adds Socrates sessions/messages/citations/open targets/suggestions and dashboard snapshots. | Required for Socrates and dashboard smoke. |
| 3 | `0003_socrates_perf_indexes` | Adds concurrent Socrates message session/created index. | Requires migration role that can create indexes concurrently. |
| 4 | `0004_socrates_hardening` | Adds Socrates suggestion expiry and citation project/ref indexes. | Verify `socrates_suggestions_session_page_exp_idx`; `socrates_citations_project_ref_idx` is superseded by the canonical project/citation/ref index in the Supabase advisor hardening migration. |
| 5 | `0005_communication_embeddings` | Adds `communication_message_chunks` with `embedding vector(1536)`, ivfflat vector index, lexical GIN index, and message/thread indexes. | Required for communication transcript retrieval. |
| 6 | `0006_live_doc_viewer_read_model_indexes` | Enables `pg_trgm`; adds Live Doc/read model indexes for document versions, sections, chunks, communication threads/messages, citations, and trigram text search. | Required for Live Doc viewer/open-target performance. |
| 7 | `0007_dashboard_snapshot_project_index` | Adds dashboard project/scope index. | Required for dashboard freshness lookups. |
| 8 | `0008_communication_layer_c1` | Adds communication connector/sync/OAuth/webhook tables, provider/status enums, communication revisions/attachments, connector-scoped uniqueness, and provider indexes. | Required for Slack/Gmail/Outlook/Teams/WhatsApp/Fireflies provider framework; MVP gates unsupported providers off. |
| 9 | `0009_communication_layer_c2` | Adds message/thread insight enums and tables with status/type indexes. | Required for proposal/insight workflows. |
| 10 | `0010_client_portal` | Adds client share enum/table/token indexes. | Client portal is disabled by default in MVP but schema remains. |
| 11 | `0011_live_doc_surface` | Adds Live Doc drafts, comments, revisions, statuses, and indexes. | Required for Live Doc viewer/provenance and diagram embedding flow. |
| 12 | `0012_feature7_project_ops` | Adds project events, deadlines, financial summaries, subscriptions, and related indexes. | Finance/subscriptions are hidden in MVP, but tables remain. |
| 13 | `0013_feature8_project_ops_automation` | Adds recurrence, calendar connection/sync, cost entry enums/tables/indexes. | Calendar sync is disabled in MVP; simple/manual events remain. |
| 14 | `0014_part3_socrates_answer_payload` | Adds persisted Socrates answer payload support on `socrates_messages`. | Required for richer answer metadata. |
| 15 | `0015_fireflies_ai_provider` | Adds `fireflies_ai` value to `CommunicationProvider`. | Required for Fireflies transcript evidence. No Fireflies-specific primary table. |
| 16 | `0016_enterprise_audit_indexes` | Adds audit event project/org/actor/event indexes. | Required for audit query performance. |
| 17 | `0017_mvp_project_responsibilities` | Adds responsibility enums and `project_responsibilities` table/indexes. | MVP team responsibility/task QA depends on this. |
| 18 | `0018_mvp_manual_context` | Adds manual context enums, `project_context_entries`, `project_context_chunks`, `project_context_attachments`, vector/lexical indexes. | Required for manual notes, transcripts, chat exports, image captions, and Socrates retrieval. |
| 19 | `0019_mvp_image_context_attachments` | Adds attachment kind/status enums and image attachment metadata columns/index. | Required for captioned image/chart/screenshot context. |
| 20 | `0020_mvp_project_diagrams` | Adds project diagram enums/tables and Live Doc section diagram embedding table/indexes. | Required for persisted Mermaid diagrams and Live Doc embedding. |
| 21 | `0021_mvp_coding_requirements` | Adds `engineering_requirements` artifact type and `project_coding_requirements` table/indexes. | Required for coding requirements extraction/current/history/flowchart. |
| 22 | `0022_mvp_socrates_actions` | Adds Socrates action status/type enums, `socrates_actions`, and action indexes. | Required for suggested action apply/reject proof. |
| 23 | `0023_mvp_socrates_project_event_open_targets` | Adds `project_event` to `SocratesOpenTargetType`. | Required for calendar/simple event open targets. |
| 24 | `0024_socrates_action_applying_status` | Adds transient `applying` to `SocratesActionStatus`. | Required to claim action execution without holding long transactions during domain side effects. |

## 9. Zero-Database Migration Procedure

1. Create an empty database.
2. Grant the migration role privileges to create extensions, enums, tables, foreign keys, and indexes.
3. Enable required extensions if the provider does not allow migrations to create them:

   ```sql
   CREATE EXTENSION IF NOT EXISTS "pgcrypto";
   CREATE EXTENSION IF NOT EXISTS "vector";
   CREATE EXTENSION IF NOT EXISTS pg_trgm;
   ```

4. Set `DATABASE_URL` and `DIRECT_URL` if a direct connection is required.
5. Run `npm ci`.
6. Run `npm run prisma:generate`.
7. Run `npm run prisma:deploy` or `npx prisma migrate deploy`.
8. Run `npx prisma validate`.
9. Run `npm run seed` if using demo smoke data, or create equivalent private smoke users/projects.
10. Confirm tables, enums, extensions, and indexes exist.
11. Start API.
12. Start worker.
13. Run `npm run smoke:http:preflight`.
14. If preflight passes against real staging, run `npm run smoke:backend:http`.
15. If backend HTTP smoke passes, run `npm run smoke:mvp:http`.

Rollback/restore rule: do not manually roll back destructive migrations in staging/prod. Use a tested backup restore or an approved Prisma/backend rollback strategy. DB owner must define rollback and restore procedures before production.

## 10. Seed Requirements

Seed script:

```bash
npm run seed
```

Script source:

```text
prisma/seed.ts
```

Verified seed behavior:

| Seed Item | Value |
|---|---|
| Organization | `Orchestra Demo` |
| Manager user | `manager@orchestra.local`, display `Demo Manager`, default role `manager`, global role `owner` |
| Developer user | `dev@orchestra.local`, display `Demo Developer`, default role `dev` |
| Client user | `client@orchestra.local`, display `Demo Client`, default role `client` |
| Project | `Sample Product` |
| Project memberships | manager/dev/client all active |
| Local demo password | `Password123!` in seed source; do not use as staging/prod credential |

Staging/prod smoke user requirements:

- One manager user.
- One dev/internal user.
- One client user if client leak checks are enabled.
- One project with active memberships.
- Passwords generated privately and stored only in the staging secret manager or CI secrets.
- No real customer data in smoke fixtures.

If the DB team does not run `npm run seed`, it must create equivalent users/project/memberships and provide exact smoke env vars to QA/backend.

## 11. MVP Data Model Overview

| Domain | Purpose | Prisma Models | Key Relations | MVP Usage / Notes |
|---|---|---|---|---|
| Organization/users/auth | Tenant and user identity | `Organization`, `User`, `RefreshToken` | Users belong to orgs; refresh tokens belong to users/orgs | Required for login, seeded users, auth smoke |
| Projects/project members | Project scoping and roles | `Project`, `ProjectMember` | Projects belong to orgs; members connect users to projects | MVP equal internal access still needs active project membership |
| Audit events | Security and operational trail | `AuditEvent` | Optional project/user references | API-level audit; DB owner verifies indexes |
| Documents/document versions/sections/chunks | Source documents and retrieval | `Document`, `DocumentVersion`, `DocumentSection`, `DocumentChunk` | Chunks/sections belong to document versions/projects | PRD/SRS upload, viewer, Product Brain, Socrates |
| Product Brain/artifacts | Current-truth artifacts | `ArtifactVersion`, `BrainNode`, `BrainEdge`, `BrainSectionLink`, `SpecChangeProposal`, `SpecChangeLink`, `DecisionRecord` | Artifact versions belong to projects; brain graph links to sections | Fireflies/manual context do not mutate accepted truth automatically |
| Socrates sessions/messages/suggestions/actions | Chat, citations, open targets, suggestions, apply/reject actions | `SocratesSession`, `SocratesMessage`, `SocratesCitation`, `SocratesOpenTarget`, `SocratesSuggestion`, `SocratesAction` | Messages belong to sessions; actions belong to project/session | MVP QA and action apply proof depend on these |
| Responsibilities/team context | Lightweight ownership/task context | `ProjectResponsibility` | May link to `ProjectMember`; can also carry `assigneeName` | MVP simple team responsibilities and Socrates QA |
| Manual context | Manual notes/transcripts/chat exports | `ProjectContextEntry`, `ProjectContextChunk`, `ProjectContextAttachment` | Entries have chunks/attachments | Treated as evidence, not accepted truth |
| Image/chart/screenshot context | Captioned images and metadata | `ProjectContextEntry`, `ProjectContextAttachment`, `ProjectContextChunk` | Attachment metadata links to context entry | Caption-only by default; no OCR/vision unless enabled |
| Diagrams/Live Doc embedding | Persisted Mermaid diagrams and section embedding | `ProjectDiagram`, `LiveDocSectionDiagram` | Section diagram links project/section/diagram | Supports Mermaid safety and Live Doc open targets |
| Coding requirements | Engineering requirements artifacts | `ProjectCodingRequirements`, `ArtifactVersion`, `ProjectDiagram` | May link to source artifact and diagram | Supports current/history/flowchart |
| Communication connectors/messages | Provider evidence and imports | `CommunicationConnector`, `CommunicationSyncRun`, `CommunicationThread`, `CommunicationMessage`, `CommunicationMessageRevision`, `CommunicationAttachment`, `CommunicationMessageChunk`, `MessageInsight`, `ThreadInsight` | Messages/chunks connect to threads/connectors/projects | Manual import, Fireflies, Slack, ClickUp, and Granola direct providers in MVP |
| Fireflies provider data | Fireflies transcript evidence | Communication models plus provider enum `fireflies_ai` | No Fireflies-specific primary table found | Provider URLs gated by env flags |
| Dashboard snapshots | Dashboard read model | `DashboardSnapshot` | Optional project scope | Dashboard smoke and project summary |
| Live Doc/viewer/provenance | Editable/viewable living doc sections | `LiveDocSectionDraft`, `LiveDocComment`, `LiveDocSectionRevision` plus document/artifact models | Drafts and revisions link to projects/artifacts/proposals | Frontend consumes API; DB verifies indexes |
| Client view/share tokens | Tokenized client portal | `ProjectClientShare` | Shares link to project/org/user | Disabled by default in MVP but schema remains |
| Project ops/calendar/manual events | Events, deadlines, calendar sync, costs | `ProjectEvent`, `ProjectEventSeries`, `ProjectCalendarConnection`, `ProjectCalendarSyncRun`, `ProjectCostEntry`, `ProjectDeadline`, `ProjectFinancialSummary`, `ProjectSubscription` | Project/org scoped | MVP keeps simple manual events; sync/finance/subscriptions gated |
| Workers/job runs | Job audit/status | `JobRun` | Idempotency key and payload/status | Worker proof should show completed job rows |
| OAuth/webhook state/events | Connector auth/webhook state | `OAuthState`, `ProviderWebhookEvent` | Provider/project scoped | Advanced providers gated in MVP |
| Telemetry/metrics | Runtime metrics | Not verified as persisted DB tables | `/metrics` protected by `METRICS_TOKEN` | DB owner monitors DB separately |

Prisma enum inventory from `prisma/schema.prisma`:

| Area | Enum Names |
|---|---|
| Auth/projects | `GlobalRole`, `WorkspaceRoleDefault`, `ProjectStatus`, `ProjectRole` |
| MVP responsibilities/context/diagrams | `ProjectResponsibilityArea`, `ProjectResponsibilityStatus`, `ProjectResponsibilitySource`, `ProjectContextType`, `ProjectContextImportance`, `ProjectContextSource`, `ProjectContextStatus`, `ProjectContextAttachmentKind`, `ProjectContextAttachmentStorageStatus`, `ProjectDiagramType`, `ProjectDiagramSource`, `ProjectDiagramStatus` |
| Documents/Product Brain | `DocumentKind`, `DocumentVisibility`, `DocumentVersionStatus`, `ArtifactType`, `ArtifactStatus`, `BrainNodeType`, `BrainNodeStatus`, `BrainNodePriority`, `BrainEdgeType`, `BrainSectionRelationship`, `ProposalType`, `ProposalStatus`, `ChangeLinkType`, `ChangeRelationship`, `DecisionStatus` |
| Communications | `CommunicationProvider`, `CommunicationConnectorStatus`, `CommunicationSyncType`, `CommunicationSyncStatus`, `CommunicationMessageType`, `AttachmentStorageStatus`, `WebhookEventStatus`, `MessageInsightType`, `MessageInsightStatus` |
| Socrates/dashboard | `JobRunStatus`, `SocratesPageContext`, `SocratesSelectedRefType`, `SocratesMessageRole`, `SocratesResponseStatus`, `SocratesActionStatus`, `SocratesActionType`, `SocratesCitationType`, `SocratesOpenTargetType`, `DashboardSnapshotScope` |
| Project ops/client view | `ProjectEventType`, `ProjectEventSource`, `DeadlineStatus`, `BillingType`, `SubscriptionStatus`, `EventRecurrenceFrequency`, `EventRecurrenceStatus`, `ProjectCalendarProvider`, `CalendarConnectionStatus`, `CalendarSyncType`, `CalendarSyncStatus`, `CostEntryCategory`, `LiveDocDraftStatus`, `LiveDocCommentType`, `LiveDocRevisionEventType`, `ClientShareStatus` |

## 12. MVP-Specific Models Added In `mvp-v0`

| Model | Table | Purpose | Required Indexes | Smoke/Eval Usage |
|---|---|---|---|---|
| `ProjectResponsibility` | `project_responsibilities` | Lightweight owner/task/responsibility evidence | `org_id`, `project_id,status`, `project_id,area`, `project_id,member_id`, `project_id,created_at` | Responsibility QA, assignment/action apply |
| `ProjectContextEntry` | `project_context_entries` | Manual notes, decisions, transcripts, chat exports, team/task notes, image captions | `org_id`, `project_id,type`, `project_id,status`, `project_id,importance`, `project_id,source_date`, `project_id,linked_member_id`, `project_id,created_at` | Manual context retrieval, low-evidence honesty |
| `ProjectContextChunk` | `project_context_chunks` | Chunked searchable manual context | unique `context_entry_id,chunk_index`, `project_id`, `project_id,context_entry_id`, GIN lexical, ivfflat vector | Socrates context retrieval |
| `ProjectContextAttachment` | `project_context_attachments` | Attachment metadata/storage references | `project_id`, `context_entry_id`, `project_id,attachment_kind` | Image/chart/screenshot evidence; storage metadata |
| `ProjectDiagram` | `project_diagrams` | Persisted Mermaid diagram source and metadata | `org_id`, `project_id,status`, `project_id,diagram_type`, `project_id,source`, `project_id,created_at` | Mermaid generation/save/retrieval |
| `LiveDocSectionDiagram` | `live_doc_section_diagrams` | Embeds diagrams in Live Doc sections | unique `project_id,section_key,diagram_id`, `project_id,section_key`, `diagram_id` | Live Doc diagram open target |
| `ProjectCodingRequirements` | `project_coding_requirements` | Persisted coding requirements, unknowns, build order, flowchart | `org_id`, `project_id,created_at`, `project_id,artifact_version_id`, `project_id,mermaid_diagram_id` | Coding requirements current/history/flowchart |
| `SocratesAction` | `socrates_actions` | Suggested/applyable Socrates action records | `org_id`, `project_id,status`, `project_id,action_type`, `project_id,session_id`, `project_id,created_at DESC` | Suggested action create/apply/reject proof |

## 13. Required Indexes And Performance Checks

Use these SQL patterns after migration deploy:

```sql
SELECT schemaname, tablename, indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;
```

### 13.1 Document / Retrieval Indexes

Verify:

- `document_versions_document_id_checksum_sha256_key`
- `document_versions_document_id_created_at_desc_idx`
- `document_versions_project_id_status_processed_at_desc_idx`
- `document_versions_project_id_status_parse_revision_idx`
- `doc_sections_version_revision_anchor_key`
- `doc_sections_version_revision_section_key`
- `doc_sections_version_revision_order_idx`
- `document_sections_project_id_anchor_id_idx`
- `document_sections_project_id_page_number_order_index_idx`
- `doc_chunks_version_revision_chunk_key`
- `document_chunks_project_id_document_version_id_idx`
- `doc_chunks_version_revision_chunk_idx`
- `document_chunks_section_id_idx`
- `document_chunks_document_version_id_parse_revision_section_id_idx`
- `document_chunks_embedding_idx`
- `document_chunks_lexical_content_idx`
- `document_sections_normalized_text_trgm_idx`

Acceptance criteria: document upload/viewer/section/chunk queries use indexes, document chunks have embeddings when AI embedding is expected, and Socrates document citations can open to document/section targets.

### 13.2 pgvector Indexes

Vector columns:

| Table | Prisma Model | Column | Dimension | Index |
|---|---|---|---|---|
| `document_chunks` | `DocumentChunk` | `embedding` | `vector(1536)` | `document_chunks_embedding_idx` using `ivfflat` `vector_cosine_ops` lists `100` |
| `communication_message_chunks` | `CommunicationMessageChunk` | `embedding` | `vector(1536)` | `communication_message_chunks_embedding_idx` using `ivfflat` `vector_cosine_ops` lists `50` |
| `project_context_chunks` | `ProjectContextChunk` | `embedding` | `vector(1536)` | `project_context_chunks_embedding_idx` using `ivfflat` `vector_cosine_ops` lists `50` |

Verify extension and indexes:

```sql
SELECT extname FROM pg_extension WHERE extname = 'vector';

SELECT table_name, column_name, udt_name
FROM information_schema.columns
WHERE udt_name = 'vector';

SELECT schemaname, tablename, indexname, indexdef
FROM pg_indexes
WHERE indexdef ILIKE '%vector%' OR indexdef ILIKE '%ivfflat%' OR indexdef ILIKE '%hnsw%';
```

If `information_schema.columns` does not show vector type for the provider, inspect `pg_attribute` and `pg_type`:

```sql
SELECT c.relname AS table_name, a.attname AS column_name, t.typname AS type_name
FROM pg_attribute a
JOIN pg_class c ON c.oid = a.attrelid
JOIN pg_type t ON t.oid = a.atttypid
WHERE t.typname = 'vector' AND a.attnum > 0 AND NOT a.attisdropped;
```

### 13.3 Communication Indexes

Verify connector/thread/message indexes:

- `communication_connectors_project_id_provider_key`
- `communication_connectors_project_id_status_idx`
- `communication_sync_runs_connector_id_created_at_idx`
- `communication_sync_runs_project_id_status_idx`
- `oauth_states_nonce_hash_key`
- `oauth_states_project_id_provider_idx`
- `oauth_states_expires_at_idx`
- `provider_webhook_events_provider_event_id_key`
- `provider_webhook_events_provider_received_at_idx`
- `provider_webhook_events_project_id_status_idx`
- `communication_threads_connector_id_provider_thread_id_key`
- `communication_threads_project_id_provider_last_message_at_idx`
- `communication_threads_connector_id_last_message_at_idx`
- `communication_messages_connector_id_provider_message_id_key`
- `communication_messages_project_id_provider_sent_at_idx`
- `communication_messages_thread_id_sent_at_desc_idx`
- `communication_message_chunks_project_id_provider_thread_id_idx`
- `communication_message_chunks_embedding_idx`
- `communication_message_chunks_lexical_content_idx`
- `communication_message_revisions_message_id_revision_index_key`
- `communication_message_revisions_project_id_provider_created_at_idx`
- `communication_attachments_message_id_provider_attachment_id_key`
- `message_insights_message_id_body_hash_key`
- `message_insights_project_id_insight_type_status_idx`
- `thread_insights_thread_id_thread_state_hash_key`
- `thread_insights_project_id_insight_type_status_idx`

Acceptance criteria: Fireflies/manual transcript evidence can be retrieved by project/provider/thread/message and Socrates can cite message/transcript evidence.

### 13.4 Dashboard Indexes

Verify:

- `dashboard_snapshots_org_scope_idx`
- `dashboard_snapshots_project_scope_idx`

Acceptance criteria: latest org/project dashboard snapshot can be loaded quickly by `org_id`, `project_id`, `scope`, and `computed_at DESC`.

### 13.5 MVP Context/Diagram/Coding/Action Indexes

Verify:

- All `project_responsibilities_*` indexes.
- All `project_context_entries_*` indexes.
- `project_context_chunks_context_entry_id_chunk_index_key`
- `project_context_chunks_lexical_text_idx`
- `project_context_chunks_embedding_idx`
- All `project_context_attachments_*` indexes.
- All `project_diagrams_*` indexes.
- All `live_doc_section_diagrams_*` indexes.
- All `project_coding_requirements_*` indexes.
- All `socrates_actions_*` indexes.

Acceptance criteria: MVP Socrates evals and HTTP smoke can retrieve responsibilities, manual/image context, diagrams, coding requirements, and action records without table scans on project-scoped queries.

### 13.6 Project Ops / Calendar Indexes

Verify:

- `project_events_project_id_starts_at_idx`
- `project_events_org_id_starts_at_idx`
- `project_events_project_id_event_type_starts_at_idx`
- `project_events_series_id_idx`
- `project_event_series_project_status_idx`
- `project_event_series_project_start_idx`
- `project_event_series_org_start_idx`
- `project_calendar_connections_project_provider_idx`
- `project_calendar_connections_project_status_idx`
- `project_calendar_sync_runs_connection_created_idx`
- `project_calendar_sync_runs_project_status_idx`
- `project_deadlines_project_id_due_at_idx`
- `project_deadlines_project_id_status_due_at_idx`
- `project_cost_entries_project_occurred_idx`
- `project_subscriptions_project_id_status_idx`

Acceptance criteria: simple manual events work in MVP; disabled finance/calendar-sync tables still migrate cleanly.

### 13.7 Job/Worker Indexes

`JobRun` has table mapping `job_runs` and Prisma-level `idempotencyKey` uniqueness in the schema/migration. Verify:

```sql
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'job_runs';
```

Acceptance criteria: idempotency key uniqueness exists, worker-created job rows can be queried by status/type using app code, and stuck job investigation is possible. If status/type/scheduled indexes become necessary under load, DB owner should request a backend migration rather than adding ad hoc indexes silently.

## 14. pgvector And Embeddings

`pgvector` is required because Socrates/RAG retrieval depends on vector similarity over:

- Document chunks.
- Communication message chunks.
- Manual/context chunks.

If embeddings are missing, Socrates may fall back to lexical/context evidence, return lower confidence, or fail smoke/evals that require citations/open targets. If the `vector` extension or vector indexes are missing, migration deploy or retrieval performance can fail.

Verification SQL:

```sql
SELECT extname FROM pg_extension WHERE extname = 'vector';

SELECT table_name, column_name, udt_name
FROM information_schema.columns
WHERE udt_name = 'vector';

SELECT schemaname, tablename, indexname, indexdef
FROM pg_indexes
WHERE indexdef ILIKE '%vector%' OR indexdef ILIKE '%ivfflat%' OR indexdef ILIKE '%hnsw%';

SELECT COUNT(*) AS document_chunks_with_embeddings
FROM document_chunks
WHERE embedding IS NOT NULL;

SELECT COUNT(*) AS communication_chunks_with_embeddings
FROM communication_message_chunks
WHERE embedding IS NOT NULL;

SELECT COUNT(*) AS context_chunks_with_embeddings
FROM project_context_chunks
WHERE embedding IS NOT NULL;
```

Acceptance criteria:

- Extension row exists.
- Three vector columns exist.
- Three ivfflat indexes exist.
- Embedding counts are non-zero after document/context/message indexing jobs run, unless the environment is explicitly degraded.

## 15. API And Worker DB Connectivity

API commands:

```bash
npm run dev
# production build:
npm run build
npm run start
```

Worker commands:

```bash
npm run worker
# production build:
npm run build
npm run start:worker
```

Connectivity proof:

| Proof | Command / Check | Owner |
|---|---|---|
| API starts | `npm run dev` or deployed service logs | Backend/Infra |
| API health route | `GET /health` | Backend/QA |
| Auth route reachable | `POST /v1/auth/login` with smoke credentials | Backend/QA |
| Prisma validate | `DATABASE_URL=... npx prisma validate` | DB |
| Worker starts | `npm run worker` or deployed worker logs | Backend/Infra |
| Worker can process jobs | Upload PRD and watch document/brain jobs complete | Backend/DB |
| Queue connected | Worker uses `${QUEUE_PREFIX}-jobs` | DB/Infra |
| Smoke preflight | `npm run smoke:http:preflight` | QA/DB |
| Backend HTTP smoke | `npm run smoke:backend:http` | QA/Backend/DB |
| MVP HTTP smoke | `npm run smoke:mvp:http` | QA/Backend/DB |

## 16. Redis / BullMQ / Queue Requirements

Runtime validation accepts `QUEUE_MODE=bullmq` or `QUEUE_MODE=inline`. Production rejects `QUEUE_MODE=inline`; staging launch proof should use `bullmq` so worker behavior is real.

Worker queue name:

```text
${QUEUE_PREFIX}-jobs
```

Job names from `src/lib/jobs/types.ts`:

| Job Name | Domain | Notes |
|---|---|---|
| `parse_document` | Document ingestion | Heavy |
| `chunk_document` | Document retrieval | Heavy |
| `embed_document_chunks` | Document retrieval | Heavy |
| `generate_source_package` | Product Brain | Heavy |
| `generate_clarified_brief` | Product Brain | Heavy |
| `generate_brain_graph` | Product Brain | Heavy |
| `generate_product_brain` | Product Brain | Heavy |
| `generate_live_doc` | Live Doc | Heavy |
| `apply_accepted_change` | Truth-gated changes | Heavy |
| `precompute_socrates_suggestions` | Socrates | Light |
| `refresh_dashboard_snapshot` | Dashboard | Light |
| `sync_communication_connector` | Communications | Heavy |
| `ingest_communication_batch` | Communications | Heavy |
| `index_communication_message` | Communications/RAG | Light |
| `index_project_context_entry` | MVP manual context/RAG | Light |
| `classify_message_insight` | Communications intelligence | Light |
| `classify_thread_insight` | Communications intelligence | Light |
| `generate_change_proposal_from_insight` | Spec proposals | Light |
| `sync_calendar_connection` | Project ops/calendar | Heavy |

`materialize_recurring_events` is not listed in `JobNames`; recurrence behavior exists in project-ops code but no separate job name was verified in repo.

## 17. Storage Requirements

The database stores file metadata and storage keys. It does not store file bytes.

Storage-backed areas:

| Area | DB Models / Tables | Stored DB Data |
|---|---|---|
| Documents | `Document`, `DocumentVersion` | Filename, MIME type, checksum, storage key/path metadata |
| Context attachments | `ProjectContextAttachment` | Attachment kind, filename/original filename, MIME type, storage key, storage status |
| Communication attachments | `CommunicationAttachment` | Provider attachment ID, filename, MIME type, storage key/status |

Rules:

- Local storage is development-only.
- Production requires `STORAGE_DRIVER=s3`.
- DB owner coordinates object storage with infra/backend owner.
- Storage keys must not be exposed directly to clients unless backend returns signed/client-safe URLs.
- `SIGNED_URL_TTL_SECONDS` controls temporary access duration.

## 18. MVP Smoke Dependency Map

| Smoke Step | DB Tables/Models Needed | Worker Needed? | Storage Needed? | AI Needed? | Notes |
|---|---|---|---|---|---|
| Signup/login | `Organization`, `User`, `RefreshToken` | No | No | No | Signup may be disabled; seeded login preferred |
| Create project | `Project`, `ProjectMember`, `AuditEvent` | No | No | No | Smoke needs created project ID |
| Add member | `User`, `ProjectMember` | No | No | No | Equal access proof needs active dev member |
| Equal project access | `ProjectMember` | No | No | No | MVP flag controls internal access policy |
| Upload PRD | `Document`, `DocumentVersion`, `JobRun` | Yes for parse/index | Yes | Maybe embeddings | Worker must process when expected |
| Generate PRD/SRS | `Document`, `DocumentVersion`, `ArtifactVersion` | Maybe | Maybe | Yes if AI expected | Generated docs persist as evidence |
| Document viewer | `DocumentVersion`, `DocumentSection`, `DocumentChunk` | Yes if parse not complete | No | No | Open targets rely on section/chunk rows |
| Manual context | `ProjectContextEntry`, `ProjectContextChunk` | Yes for indexing | Maybe | Maybe embeddings | Evidence, not accepted truth |
| Image context | `ProjectContextEntry`, `ProjectContextAttachment`, `ProjectContextChunk` | Yes for indexing | Yes | No by default | Caption-only unless vision enabled |
| Manual transcript import | Communication or context models depending route | Yes for indexing | No | Maybe embeddings | Manual import enabled in MVP |
| Fireflies readiness/import | `CommunicationConnector`, `CommunicationThread`, `CommunicationMessage`, `CommunicationMessageChunk` | Yes for sync/index | No | Maybe embeddings | Live Fireflies needs provider secrets |
| Product Brain rebuild | `ArtifactVersion`, `BrainNode`, `BrainEdge`, `BrainSectionLink` | Yes | No | Yes | Accepted truth must be explicit |
| Socrates Q&A | Socrates models plus retrieval source models | Maybe | No | Yes unless degraded | Must produce citations/open targets for proof |
| Mermaid diagram | `ProjectDiagram` | No | No | Maybe | Mermaid source persisted; frontend renders |
| Live Doc embed | `LiveDocSectionDiagram`, Live Doc models | No | No | No | Requires known section/diagram IDs |
| Coding requirements | `ProjectCodingRequirements`, `ArtifactVersion`, `ProjectDiagram` | Maybe | No | Yes | Current/history/flowchart proof |
| Responsibility/task | `ProjectResponsibility`, `ProjectMember` | No | No | No | Simple team responsibilities |
| Socrates action apply | `SocratesAction`, target model | No | No | Maybe | Must require explicit apply |
| Simple calendar event | `ProjectEvent` | No | No | No | External calendar sync disabled in MVP |
| Dashboard | `DashboardSnapshot`, project/source tables | Maybe refresh job | No | Maybe | Dashboard freshness proof |
| Provider gating | Communication provider config/tables | No | No | No | Direct providers limited to manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams |
| Client/internal leak check | Client share/auth/source tables | No | No | No | Backend filters API responses |

## 19. Backend HTTP Smoke Support

Required proof commands:

```bash
npm run smoke:http:preflight
npm run smoke:backend:http
npm run smoke:mvp:http
```

HTTP smoke pass criteria:

- `mode=http`
- `proofLevel=http`
- `status=passed`
- `launchLoopProven=true`
- `canBeUsedForLaunchProof=true`
- `executedHttpRequests > 0`
- Required created IDs present.
- Socrates citations/open targets present.
- Provider gating verified.
- Client/internal leakage blocked.

Dry-run/mock are not launch proof. Preflight is a readiness check only. If preflight blocks, report environment-blocked and list exact DB/backend/frontend owner actions.

## 20. Backup And Restore Smoke

Create a local/staging custom-format backup:

```bash
mkdir -p backup
pg_dump "$DATABASE_URL" --format=custom --file="backup/orchestra_mvp_$(date +%Y%m%d_%H%M%S).dump"
```

Plain SQL alternative:

```bash
pg_dump "$DATABASE_URL" --format=plain --file="backup/orchestra_mvp_$(date +%Y%m%d_%H%M%S).sql"
```

Restore to a fresh DB:

```bash
createdb orchestra_restore
pg_restore --dbname="postgresql://user:pass@host:5432/orchestra_restore" backup/orchestra_mvp_YYYYMMDD_HHMMSS.dump
DATABASE_URL="postgresql://user:pass@host:5432/orchestra_restore" npx prisma validate
```

Acceptance criteria:

- Backup completes without errors.
- Restore completes into a fresh DB.
- `_prisma_migrations` table is intact.
- Prisma validate passes.
- API can connect to restored DB.
- Smoke preflight passes against restored staging API if wired.
- No data corruption errors appear in API/worker logs.

Production notes:

- Prefer provider-managed backups where possible.
- Test restore before pilot.
- Define RPO/RTO before launch.
- Treat backups as sensitive data.

## 21. Security And Data Safety

DB security requirements:

- Use separate migration and app users if the hosting model supports it.
- Apply least privilege.
- Do not expose DB publicly.
- Require SSL in staging/prod.
- Do not commit `.env`, connection strings, provider tokens, or credential files.
- Rotate passwords/secrets by policy.
- Size connection pools for API plus worker.
- Encrypt backups and restrict access.
- Do not store raw provider credentials in Prisma rows.
- Production connector credentials require managed secret references.
- Protect transcript/message/manual context data as sensitive project data.
- Retain audit logs according to policy.
- Client-safe filtering is API-level; DB owner must not expose raw DB access to frontend.

## 22. Data Retention And Privacy Notes

Data classes requiring retention policy:

| Data Class | Tables / Models | DB Owner Decision |
|---|---|---|
| Documents | `documents`, `document_versions`, `document_sections`, `document_chunks` | Retention/deletion period and backup retention |
| Product Brain artifacts | `artifact_versions`, `brain_*`, proposals/decisions | Version retention and audit retention |
| Fireflies transcripts | Communication thread/message/chunk tables | Transcript retention and provider deletion handling |
| Manual context | `project_context_entries`, `project_context_chunks`, `project_context_attachments` | Manual note/transcript retention |
| Image metadata | `project_context_attachments` | Metadata and storage retention |
| Communication messages | Communication tables | Message retention and deletion policy |
| Client shares | `project_client_shares` | Expiry/revocation cleanup |
| Audit events | `audit_events` | Security retention |
| Backups | Provider backup storage | RPO/RTO and deletion schedule |
| Soft-deleted rows | Status fields such as `deleted` where present | Cleanup/archive policy |

No real customer data should be used in smoke fixtures or seed data.

## 23. Troubleshooting

| Symptom | Likely Cause | Command / Check | Fix / Owner |
|---|---|---|---|
| `type "vector" does not exist` | pgvector not enabled | `SELECT extname FROM pg_extension WHERE extname='vector';` | Enable extension before migrations; DB owner |
| Extension permission denied | Migration role lacks extension privilege | Migration logs | Grant extension privilege or pre-enable extension; DB owner |
| Prisma generate fails | Dependencies missing or Prisma engine issue | `npm ci && npm run prisma:generate` | Backend/DB check Node/Prisma versions |
| Prisma validate fails | Missing/invalid `DATABASE_URL` or schema/env mismatch | `DATABASE_URL=... npx prisma validate` | DB fixes URL; backend fixes schema if real bug |
| Migration deploy fails | Existing dirty DB, missing extension, permissions, enum conflict | `_prisma_migrations`, migration output | Restore fresh DB or fix permissions; do not edit old migrations |
| Shadow DB/direct URL issue | Using `migrate dev` against managed pooler | Check `DIRECT_URL` | Use `migrate deploy` for staging/prod; DB owner |
| Vector dimension mismatch | Embedding model output differs from `vector(1536)` | Inspect embedding model and insert errors | Use `text-embedding-3-small` or backend-approved dimension migration |
| SSL connection failure | URL missing SSL mode or provider requires cert | App/Prisma error | Add provider SSL params; DB/Infra |
| Pool exhaustion | API + worker over connection limit | DB metrics | Tune pool, worker concurrency, service replicas |
| Worker cannot connect | Missing `DATABASE_URL`/`REDIS_URL`, network, queue mismatch | Worker logs, Redis logs | Infra/DB fix env/network |
| Redis not reachable | Bad `REDIS_URL` or network | Worker/API logs | Infra fixes Redis |
| Jobs stuck | Worker down, queue mismatch, failed AI/storage | `job_runs`, BullMQ dashboard/logs | Backend/Infra triage |
| Embeddings empty | Embedding job not run or `OPENAI_API_KEY` missing | Count embedding rows | Configure AI and rerun indexing jobs |
| Dashboard missing | Refresh job not run or source data absent | `dashboard_snapshots` | Run dashboard refresh path; backend/worker |
| Document parse stuck | Worker/storage/parser failure | `document_versions.status`, worker logs | Backend/worker/storage triage |
| Context indexing missing | `index_project_context_entry` not processed | `project_context_chunks` | Worker/AI config |
| HTTP smoke cannot login | Missing users, wrong passwords, signup disabled | Auth route response, seed output | DB/QA create smoke users/secrets |
| Smoke cannot upload file | Storage/gateway/multipart limit | API logs, storage logs | Infra/backend align limits |
| Socrates returns no citations | Retrieval evidence missing or AI degraded | Socrates response, chunk counts | DB/worker/AI fix evidence/indexing |
| Fireflies readiness gated | `FIREFLIES_READINESS_MODE` or secrets missing | Provider readiness endpoint/logs | Backend/Security configure provider |
| Storage signed URL fails | S3 env or permission issue | Storage service logs | Infra fixes bucket/policy |
| Backup restore fails | Incomplete backup or version mismatch | `pg_restore` logs | DB owner validates compatible restore path |

## 24. Acceptance Checklist

### Local DB Checklist

- [ ] Postgres running
- [ ] pgvector enabled
- [ ] `npm ci`
- [ ] `npm run prisma:generate`
- [ ] `npx prisma validate`
- [ ] `npm run prisma:deploy` or local `npx prisma migrate deploy`
- [ ] `npm run seed`
- [ ] API connects
- [ ] Worker connects
- [ ] Dry-run/mock smoke runs

### Staging DB Checklist

- [ ] Staging DB provisioned
- [ ] SSL enforced
- [ ] pgvector enabled
- [ ] Migrations from zero pass
- [ ] Seed/smoke users created
- [ ] API connected
- [ ] Worker connected
- [ ] Redis connected
- [ ] Storage connected
- [ ] AI envs configured
- [ ] Backup created
- [ ] Restore tested
- [ ] Smoke preflight passes
- [ ] Backend HTTP smoke passes
- [ ] MVP HTTP smoke passes

### Production Readiness Checklist

- [ ] Least privilege DB credentials
- [ ] Backups scheduled
- [ ] Restore tested
- [ ] Monitoring enabled
- [ ] Connection pool configured
- [ ] Retention policy approved
- [ ] No real secrets committed
- [ ] Launch HTTP smoke passes

## 25. Exact Handoff Package

DB team should receive:

- `docs/MVP_DAtabase.md`
- `docs/MVP_RELEASE_CHECKLIST.md`
- `docs/MVP_SMOKE.md`
- `docs/DB_HANDOFF.md`
- `docs/schema.md`
- `docs/DATA_MODEL.md`
- `docs/ENV_AND_DEPLOYMENT.md`
- `prisma/schema.prisma`
- `prisma/migrations/**`
- `.env.example`
- `.env.mvp.example`
- `.env.mvp.staging.example`
- `package.json`
- `scripts/smoke/**`
- `README.md`

Branch and proof details:

| Item | Value |
|---|---|
| Branch | `mvp-v0` |
| Current inspected commit | `150aaf0 Add HTTP smoke preflight and staging proof gate` |
| Final commit for this doc | DB owner should use the commit containing `docs/MVP_DAtabase.md` after merge/push to `mvp-v0` |
| Expected DB proof artifacts | Migration output, Prisma validate output, seed output, extension/index SQL output, backup/restore proof, smoke preflight report, backend HTTP smoke report, MVP HTTP smoke report |

## 26. Final DB Owner Deliverables

The DB owner must return:

1. Database provider/environment used.
2. Postgres version.
3. pgvector version.
4. Migration deploy output.
5. Prisma validate output.
6. Seed output.
7. API connection proof.
8. Worker connection proof.
9. Index verification output.
10. Vector index verification output.
11. Backup file/proof.
12. Restore proof.
13. Smoke preflight report.
14. Backend HTTP smoke report.
15. MVP HTTP smoke report.
16. Known risks.
17. Approval that DB is ready for frontend/backend staging.
