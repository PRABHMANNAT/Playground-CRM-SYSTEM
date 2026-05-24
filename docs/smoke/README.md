# Backend Launch-Loop Smoke

This directory contains the Day 6 backend smoke harness for proving the Orchestra product loop through real APIs.

## Commands

- `npm run smoke:backend:dry-run` prints required env vars, route sequence, assertions, and report paths without making HTTP requests. It writes a diagnostic-only report.
- `npm run smoke:backend:mock` validates fixtures, route-shape coverage, SSE parsing, redaction, and report writing. It is mock-only and is not launch proof.
- `npm run smoke:backend:http` runs the real HTTP launch loop against `SMOKE_BASE_URL`. This is the only mode that can produce backend launch-loop proof.
- `npm run smoke:backend` defaults to HTTP mode.
- `npm run smoke:connectors:fireflies:dry-run` checks Fireflies env/docs/route-plan diagnostics without network calls.
- `npm run smoke:connectors:fireflies:mock` verifies Fireflies normalization, GraphQL auth, continuation-cursor behavior for capped provider pages, connector-scoped webhook signing, and report redaction with mock provider responses only.
- `npm run smoke:connectors:fireflies:http` is optional Fireflies live-provider diagnostics today and requires real backend infrastructure, manager smoke credentials, and Fireflies API readiness.
- `npm run ops:readiness:dry-run`, `npm run ops:retention:dry-run`, `npm run ops:metrics:dry-run`, `npm run ops:db:static-audit`, `npm run ops:worker:dry-run`, `npm run ops:staging-seed:dry-run`, `npm run ops:release-rehearsal:dry-run`, `npm run ops:load:dry-run`, and `npm run security:scan:local` are provider-neutral P1/P2 diagnostics that do not contact live DB/API/provider services.

## What HTTP Mode Proves

HTTP mode is intentionally strict. It fails when required response fields are missing, document processing fails or times out while `SMOKE_EXPECT_WORKER=true`, Product Brain versioning does not advance after proposal acceptance, Socrates does not emit structured `done` events with citations and open targets while `SMOKE_EXPECT_AI=true`, or client-safe responses contain internal communication/proposal/provider fields.

The route loop covers auth, projects/members, documents/list/detail/view/search/anchors/provenance, brain current/versions/graph, communications import/timeline/threads/messages/classification/review, proposal list/detail/accept, Socrates context/suggestions/stream/history, dashboards/refresh/team-summary, client portal routes, and authenticated client denial checks for internal routes.

Dry-run and mock diagnostics list Fireflies.ai readiness/import/webhook surfaces when present, but they do not prove live Fireflies API behavior. Fireflies manual transcript import is part of the communication evidence contract; live Fireflies GraphQL sync requires `FIREFLIES_READINESS_MODE=api` or `api_and_webhook`, server-side `FIREFLIES_API_KEY`, and a real provider account.

Fireflies provider smoke is separate from the baseline backend launch-loop smoke. A Fireflies HTTP report is provider proof only when it reports `mode=http`, `proofLevel=http`, `status=passed`, `firefliesLiveProviderProven=true`, `canBeUsedForFirefliesLaunchProof=true`, and the full-proof checklist has been exercised. Dry-run/mock/shallow HTTP Fireflies reports must not be cited as live provider proof.

## Required HTTP Dependencies

HTTP mode requires a running API, migrated database, Redis/BullMQ worker when `SMOKE_EXPECT_WORKER=true`, object storage, pgvector/vector indexes, and AI providers when `SMOKE_EXPECT_AI=true`.

The current auth model does not expose public same-org user invitation. For member-add proof, the DB owner should seed or create same-org users matching `SMOKE_DEV_EMAIL` and `SMOKE_CLIENT_EMAIL` before running HTTP mode.

Set `SMOKE_EXPECT_AI=false` only for degraded diagnostics. A degraded run is not launch proof.

An HTTP report is launch proof only when all of these fields are present in the JSON/Markdown report: `mode=http`, `proofLevel=http`, `status=passed`, `launchLoopProven=true`, `canBeUsedForLaunchProof=true`, non-zero `executedHttpRequests`, real created IDs (`projectId`, `documentId`, `messageId`, `proposalId`), `brainVersionBefore`, `brainVersionAfter`, Socrates citation/open-target proof, dashboard freshness/pressure proof, and client leak-denial proof.

## Reports

The script writes mode-specific reports:

- `artifacts/smoke/backend-launch-loop-dry-run-report.json`
- `artifacts/smoke/backend-launch-loop-dry-run-report.md`
- `artifacts/smoke/backend-launch-loop-mock-report.json`
- `artifacts/smoke/backend-launch-loop-mock-report.md`
- `artifacts/smoke/backend-launch-loop-http-report.json`
- `artifacts/smoke/backend-launch-loop-http-report.md`
- `artifacts/smoke/fireflies-connector-dry-run-report.json`
- `artifacts/smoke/fireflies-connector-dry-run-report.md`
- `artifacts/smoke/fireflies-connector-mock-report.json`
- `artifacts/smoke/fireflies-connector-mock-report.md`
- `artifacts/smoke/fireflies-connector-http-report.json`
- `artifacts/smoke/fireflies-connector-http-report.md`

Do not cite stale generic `backend-launch-loop-report.*` files as launch proof. Generated reports are ignored by Git; keep `artifacts/smoke/.gitkeep` tracked.

Ops dry-run reports are written under `artifacts/ops/` and are also ignored by Git. They support handoff, not launch proof.

Reports redact access tokens, refresh tokens, raw client share tokens, authorization headers, OAuth state, credential refs, API keys, provider tokens, and secret-like fields.

## Fixtures

- `docs/fixtures/smoke/launch-loop-prd.md` is uploaded as pasted Markdown through `/v1/projects/:projectId/documents/upload`.
- `fixtures/manual-import-requirement-change.json` is imported through `/v1/projects/:projectId/communications/import`.

## Feature 13 GitHub Diagnostics

Backend and MVP dry-run/mock smoke cover the GitHub foundation route plan, read-only configuration, signed webhook behavior, duplicate delivery handling, normalized mock PR/branch/commit/review evidence, and absence of GitHub write routes. These checks are diagnostics only; live GitHub proof requires deployed HTTP smoke with a real GitHub App installation and webhook secret.
