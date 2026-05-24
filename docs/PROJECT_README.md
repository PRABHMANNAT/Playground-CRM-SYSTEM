
# Orchestra Backend

Orchestra is a Product Brain backend for client-facing software teams. It turns source documents and reviewed project communication into versioned current product truth, then exposes that truth through Socrates, the Live Doc Viewer, dashboards, and client-safe portal routes.

This repository is the backend source of truth for frontend integration, database setup, worker operation, smoke tests, and launch-readiness checks.

## Frontend Source Policy

Frontend source is intentionally not included in this backend repo right now. The previous mock React/Vite frontend was removed from the active tree to avoid stale integration and fake launch progress.

The frontend owner should build the real production frontend from [FRONTEND_HANDOFF.md](FRONTEND_HANDOFF.md), [FRONTEND_CONTRACT.md](FRONTEND_CONTRACT.md), [API_SPEC.md](API_SPEC.md), and [api_point.md](api_point.md). Backend client-safe routes and `src/modules/client-view/**` remain part of this repository.

## Start Here

Read these files in order when onboarding a frontend, database, QA, or deployment owner:

1. [Documentation Index](README.md) - the canonical map of maintained docs.
2. [Frontend and DB Launch Guide](FRONTEND_DB_LAUNCH_GUIDE.md) - end-to-end setup and launch handoff.
3. [Frontend Contract](FRONTEND_CONTRACT.md) - page-by-page frontend integration behavior.
4. [API Specification](API_SPEC.md) and [API Endpoint Guide](api_point.md) - route contracts and examples.
5. [Schema Source of Truth](schema.md), [Data Model](DATA_MODEL.md), and [DB Handoff](DB_HANDOFF.md) - Prisma, PostgreSQL, pgvector, migrations, and DB proof.
6. [Environment and Deployment](ENV_AND_DEPLOYMENT.md) - runtime topology and environment variables.
7. [Backend Launch Contract](BACKEND_LAUNCH_CONTRACT.md), [Smoke Harness README](smoke/README.md), [MVP Smoke](MVP_SMOKE.md), and [MVP Release Checklist](MVP_RELEASE_CHECKLIST.md) - launch proof rules.
8. [Production Readiness](PRODUCTION_READINESS.md), [Operations Runbook](OPERATIONS_RUNBOOK.md), [Observability](OBSERVABILITY.md), [Data Governance](DATA_GOVERNANCE.md), [API Compatibility](API_COMPATIBILITY.md), [Worker Reliability](WORKER_RELIABILITY.md), [SLOs](SLOS.md), [Load Testing](LOAD_TESTING.md), and [Staging Release Rehearsal](STAGING_RELEASE_REHEARSAL.md) - provider-neutral operations handoff.
9. [Architecture Decision Records](adr/) and [Surface Threat Models](threat-models/) - P2 quality bar decisions and security model.

Historical plans, duplicate communication-layer build notes, and stale audit reports have been removed from the active tree so the team does not confuse old status with current runtime contracts. Git history remains the archive.

## Product Surfaces

The current backend supports:

- Product Brain and accepted current truth.
- Socrates retrieval-augmented answers with backend-validated citations and open targets.
- Live Doc Viewer, Live Doc drafts/comments/revisions, and accepted-change overlays.
- Dashboard awareness snapshots.
- Communication ingestion, connector readiness, normalized immutable evidence, conservative message intelligence, review-gated proposals, and manager-only truth acceptance.
- Fireflies.ai meeting transcript connector support through `fireflies_ai`: manual completed-transcript import is implemented, API sync requires server-side `FIREFLIES_API_KEY`, webhook delivery requires `FIREFLIES_WEBHOOK_SECRET`, and live provider proof remains separate from baseline launch smoke.
- Fireflies.ai official API discovery is tracked in [FIREFLIES_API_DISCOVERY.md](FIREFLIES_API_DISCOVERY.md), and provider-specific smoke diagnostics run through `npm run smoke:connectors:fireflies:dry-run` and `npm run smoke:connectors:fireflies:mock`.
- MVP `mvp-v0` runtime profile with lightweight `ProjectResponsibility` routes for team ownership/task context, dashboard summaries, Socrates responsibility evidence, and audit-backed change tracking.
- Client portal routes with server-side safe projections.
- Project Ops and Feature 8 calendar/cost support where implemented.

The backend does not treat raw communication insights, thread insights, or needs-review proposals as truth. Accepted truth changes must pass through manager review and create a newer Product Brain version.

## Local Setup

Prerequisites:

- Node.js 22 or compatible with the TypeScript toolchain in `package.json`.
- npm.
- PostgreSQL with the `pgvector` extension.
- Redis if using `QUEUE_MODE=bullmq`.
- S3-compatible object storage for production-like deployments. Local storage is development-only.
- AI provider credentials for full Socrates, embeddings, classifier, and smoke proof.

Install dependencies:

```powershell
npm ci
```

Generate Prisma client:

```powershell
npm run prisma:generate
```

Validate the Prisma schema with a real or syntactically valid PostgreSQL URL:

```powershell
$env:DATABASE_URL='postgresql://user:pass@localhost:5432/orchestra'
npx prisma validate
```

Apply migrations in a managed environment:

```powershell
npm run prisma:deploy
```

Run the API:

```powershell
npm run dev
```

Run the worker in another terminal when `QUEUE_MODE=bullmq`:

```powershell
npm run worker
```

## Required Quality Gates

Run these before handing a branch to frontend, DB, or launch owners:

```powershell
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
npm run smoke:connectors:fireflies:dry-run
npm run smoke:connectors:fireflies:mock
npm run ops:readiness:dry-run
npm run ops:retention:dry-run
npm run ops:metrics:dry-run
npm run ops:db:static-audit
npm run ops:worker:dry-run
npm run ops:staging-seed:dry-run
npm run ops:release-rehearsal:dry-run
npm run ops:load:dry-run
npm run security:scan:local
npm run prisma:generate
npx prisma validate
```

`npm run smoke:backend:dry-run` and `npm run smoke:backend:mock` are diagnostics only. Real backend launch proof requires `npm run smoke:backend:http` against a ready API, migrated DB, worker, storage, Redis, and AI provider setup. A valid HTTP smoke report must say `mode=http`, `proofLevel=http`, `status=passed`, `launchLoopProven=true`, and `canBeUsedForLaunchProof=true`.

`npm run smoke:mvp:dry-run` and `npm run smoke:mvp:mock` are MVP diagnostics only. Real MVP proof requires `npm run smoke:mvp:http` against the deployed MVP profile with real API, DB, worker, storage, AI, auth, and smoke credentials.

`npm run smoke:connectors:fireflies:dry-run` and `npm run smoke:connectors:fireflies:mock` are also diagnostics only. Real Fireflies live-provider proof requires `npm run smoke:connectors:fireflies:http` with real Fireflies API credentials and provider-ready backend infrastructure.

The ops/security dry-runs are P1/P2 handoff diagnostics that require no live database or API keys. They prepare the repo for the infrastructure owner; they do not replace `smoke:backend:http`.

Public-launch env must keep `SECURITY_HEADERS_ENABLED=true` and `RATE_LIMIT_ENABLED=true`. The API process applies generic Fastify security headers and rate limits, with stricter profiles for auth, tokenized client portal, webhooks, document upload, and Socrates SSE streaming. Multi-instance public deployments should also keep shared gateway/WAF controls in front of the API.

Public-launch auth, share-link, and credential policy must also be explicit: `SIGNUP_MODE=open` is rejected in production, `CLIENT_PORTAL_BASE_URL` or `FRONTEND_BASE_URL` is required for client share links, `CONNECTOR_CREDENTIAL_ENCRYPTION_KEY` must be separate from `CONNECTOR_OAUTH_STATE_SECRET`, and production connector secrets must use `CONNECTOR_CREDENTIAL_VAULT_MODE=managed_reference` with platform-managed secret storage/KMS.

## Launch Ownership

- Frontend owner: use [FRONTEND_HANDOFF.md](FRONTEND_HANDOFF.md), [FRONTEND_CONTRACT.md](FRONTEND_CONTRACT.md), [API_SPEC.md](API_SPEC.md), [api_point.md](api_point.md), and [auth.md](auth.md).
- Database owner: use [schema.md](schema.md), [DATA_MODEL.md](DATA_MODEL.md), [DB_HANDOFF.md](DB_HANDOFF.md), and [ENV_AND_DEPLOYMENT.md](ENV_AND_DEPLOYMENT.md).
- QA/release owner: use [EVALS.md](EVALS.md), [BACKEND_LAUNCH_CONTRACT.md](BACKEND_LAUNCH_CONTRACT.md), and [smoke/README.md](smoke/README.md).
- Operations owner: use [PRODUCTION_READINESS.md](PRODUCTION_READINESS.md), [OPERATIONS_RUNBOOK.md](OPERATIONS_RUNBOOK.md), [OBSERVABILITY.md](OBSERVABILITY.md), [DATA_GOVERNANCE.md](DATA_GOVERNANCE.md), [WORKER_RELIABILITY.md](WORKER_RELIABILITY.md), [SLOS.md](SLOS.md), [LOAD_TESTING.md](LOAD_TESTING.md), and [STAGING_RELEASE_REHEARSAL.md](STAGING_RELEASE_REHEARSAL.md).
- Security owner: use [threat-models/](threat-models/) and [adr/](adr/) before public launch review.
- Connector/security owner: use [COMMUNICATION_CONNECTORS_RUNBOOK.md](COMMUNICATION_CONNECTORS_RUNBOOK.md), [feature5.md](feature5.md), and [ROLE_CAPABILITIES.md](ROLE_CAPABILITIES.md).
- Fireflies owner: use [FIREFLIES_INTEGRATION.md](FIREFLIES_INTEGRATION.md), [FIREFLIES_API_DISCOVERY.md](FIREFLIES_API_DISCOVERY.md), [COMMUNICATION_CONNECTORS_RUNBOOK.md](COMMUNICATION_CONNECTORS_RUNBOOK.md), and [ENV_AND_DEPLOYMENT.md](ENV_AND_DEPLOYMENT.md). Manual transcript import is the fallback when live Fireflies credentials are not configured.

If two docs disagree, treat code, Prisma schema, route schemas, and generated `schema.md` as authoritative. Then update the stale doc in the same change.

## MVP Runtime Profile

The `mvp-v0` branch is the same backend codebase with runtime flags, not a separate backend repo. Use [MVP_SCOPE.md](MVP_SCOPE.md), [MVP_FEATURE_FLAGS.md](MVP_FEATURE_FLAGS.md), and [MVP_BACKEND_PLAN.md](MVP_BACKEND_PLAN.md) for MVP launch handoff.

When `MVP_MODE=true` and `MVP_EQUAL_PROJECT_ACCESS=true`, active internal project members with project role `manager` or `dev` can perform selected MVP-safe actions equally. Client workspace users, project-role clients, client-share tokens, inactive members, non-members, and wrong-project users remain blocked. The DB team still uses the same Prisma schema and migrations; role fields, audit, Product Brain versions, and truth-gating internals remain intact.

## Feature 13 GitHub Foundation

Feature 13 Part 1 adds read-first GitHub App installation, repository/project mapping, optional identity-only GitHub user linking, webhook verification/dedupe, safe backfill sync runs, and normalized engineering evidence for future FDE Readiness Dashboard work. `mvp-v0` keeps the same foundation read-only and MVP-safe: no client-facing GitHub surface, no PR creation, no comments, no repo mutation, no auto-merge, and no truth mutation.
