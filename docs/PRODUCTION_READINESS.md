# Production Readiness

This document defines the provider-neutral launch handoff for the backend/API/worker repo.

## Current Status

- Implemented and locally verified: typecheck, build, tests, evals, Prisma schema validation, backend dry-run/mock smoke, Fireflies dry-run/mock smoke, ops dry-run checks, and local secret/dependency scans.
- Ready for teammate live DB/API proof: production env contract, migration command, HTTP smoke command, worker/storage/AI proof checklist, and rollback/incident runbooks.
- Not launch proof until real HTTP smoke passes against deployed API, real Postgres, worker, object storage, AI provider, and configured smoke users.

## P0 Live Proof Checklist

The teammate who owns live infrastructure must run and archive:

- `npm run prisma:deploy` against the target Postgres instance.
- DB backup creation and restore rehearsal against a non-production restore target.
- Worker proof with `QUEUE_MODE=bullmq`, real Redis, and at least one parse/brain/dashboard job completed.
- Object-storage proof with `STORAGE_DRIVER=s3` or equivalent configured object storage.
- AI provider proof with real model credentials, non-placeholder model names, and non-zero cost config.
- `npm run smoke:backend:http` with real API, DB, worker, storage, AI, manager/dev/client credentials, and generated `backend-launch-loop-http-report.*`.
- `npm run smoke:connectors:fireflies:http` only if real Fireflies credentials exist and live provider proof is in scope.

## Local P1 Gates

These commands are CI-safe and do not require live DB/API keys:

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

They are diagnostics only. They must never set `canBeUsedForLaunchProof=true`.

## Local P2 Quality Bar

The P2 quality bar is implemented as repository artifacts and dry-run checks that do not require live DB/API keys:

- ADRs under `docs/adr/` record auth/signup, truth-gating, client-safe filtering, connector credential, and Fireflies readiness decisions.
- Threat models under `docs/threat-models/` cover auth, client portal, connectors, documents, AI/RAG, and worker surfaces.
- `docs/SLOS.md` defines API latency, worker freshness, Socrates response time, dashboard freshness, connector sync delay, and client-safe leakage targets.
- `docs/STAGING_RELEASE_REHEARSAL.md` and `docs/fixtures/staging/release-rehearsal-seed.json` define the repeatable staging rehearsal path for the teammate with live infrastructure.
- `docs/LOAD_TESTING.md` defines public-launch load scenarios for auth, document upload, Socrates SSE, connector sync, and client-token routes.
- `npm run ops:staging-seed:dry-run` validates the seed contract without writes.
- `npm run ops:release-rehearsal:dry-run` validates ADR, threat-model, SLO, and release-rehearsal coverage without live services.
- `npm run ops:load:dry-run` validates load-test coverage and SLO/observability alignment without network calls.

## Managed Secrets

Production/staging credential policy is now provider-neutral and KMS-ready:

- `CONNECTOR_CREDENTIAL_VAULT_MODE=managed_reference` is required for production validation.
- Prisma connector rows may store only external secret references such as `orchestra/<env>/<provider>/<connectorId>`, never raw tokens.
- The local `encrypted_file` and `memory` modes remain dev/pilot/test conveniences only.
- Until a platform secret manager resolves managed references, live connector proof remains delegated to the teammate configuring production secrets.

## Admin/Audit Visibility

Managers can inspect redacted project audit events through `GET /v1/projects/:projectId/audit-events`. This supports acceptance reviews, share lifecycle checks, transcript imports, connector revokes, and retention/admin investigations without exposing raw tokens, credential refs, raw transcript bodies, or provider secrets.

## Release Decision Rule

Backend public launch is blocked until the HTTP smoke report has:

- `mode=http`
- `proofLevel=http`
- `status=passed`
- `launchLoopProven=true`
- `canBeUsedForLaunchProof=true`
- non-zero executed HTTP requests
- Product Brain version increment after accepted proposal
- Socrates citations/open targets
- dashboard freshness/pressure proof
- client leak-denial proof

Dry-run, mock, and ops reports can support readiness, but they cannot replace live HTTP proof.
