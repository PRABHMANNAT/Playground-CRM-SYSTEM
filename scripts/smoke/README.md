# Backend Launch-Loop Smoke

This directory contains the Day 6 backend smoke harness for proving the Orchestra product loop through real APIs.

## Commands

- `npm run smoke:backend:dry-run` prints required env vars, route sequence, assertions, and report paths without making HTTP requests.
- `npm run smoke:backend:mock` validates fixtures, route-shape coverage, SSE parsing, redaction, and report writing. It is diagnostic only.
- `npm run smoke:backend:http` runs the real HTTP launch loop against `SMOKE_BASE_URL`.
- `npm run smoke:backend` defaults to HTTP mode.

## What HTTP Mode Proves

HTTP mode is intentionally strict. It fails when required response fields are missing, document processing fails or times out while `SMOKE_EXPECT_WORKER=true`, Product Brain versioning does not advance after proposal acceptance, Socrates does not emit structured `done` events with citations and open targets while `SMOKE_EXPECT_AI=true`, or client-safe responses contain internal communication/proposal/provider fields.

The route loop covers auth, projects/members, documents/list/detail/view/search/anchors/provenance, brain current/versions/graph, communications import/timeline/threads/messages/classification/review, proposal list/detail/accept, Socrates context/suggestions/stream/history, dashboards/refresh/team-summary, client portal routes, and authenticated client denial checks for internal routes.

## Required HTTP Dependencies

HTTP mode requires a running API, migrated database, Redis/BullMQ worker when `SMOKE_EXPECT_WORKER=true`, object storage, pgvector/vector indexes, and AI providers when `SMOKE_EXPECT_AI=true`.

The current auth model does not expose public same-org user invitation. For member-add proof, the DB owner should seed or create same-org users matching `SMOKE_DEV_EMAIL` and `SMOKE_CLIENT_EMAIL` before running HTTP mode.

Set `SMOKE_EXPECT_AI=false` only for degraded diagnostics. A degraded run is not launch proof.

## Reports

The script writes:

- `artifacts/smoke/backend-launch-loop-report.json`
- `artifacts/smoke/backend-launch-loop-report.md`

Reports redact access tokens, refresh tokens, raw client share tokens, authorization headers, OAuth state, credential refs, API keys, provider tokens, and secret-like fields.

## Fixtures

- `fixtures/launch-loop-prd.md` is uploaded as pasted Markdown through `/v1/projects/:projectId/documents/upload`.
- `fixtures/manual-import-requirement-change.json` is imported through `/v1/projects/:projectId/communications/import`.
