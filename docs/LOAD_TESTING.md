# Load Testing

This plan defines public-launch load proof. The local dry-run validates this contract only; it performs no network calls and is not launch proof.

## Preconditions

Run load tests only after `npm run smoke:backend:http` passes against the same deployed API, migrated Postgres database, worker, object storage, AI provider, and seeded users. Do not run load against production customer data without an approved window and rollback owner.

## Required Scenarios

| Scenario | Routes / surface | Initial target | Failure signal |
| --- | --- | --- | --- |
| auth | `POST /v1/auth/signup`, `POST /v1/auth/login`, `POST /v1/auth/refresh`, `GET /v1/auth/me` | 50 concurrent users for 10 minutes | p95 latency above SLO, 5xx, lockout/rate-limit bypass |
| document upload | `POST /v1/projects/:projectId/documents/upload` plus parse/chunk/embed worker jobs | 10 concurrent uploads with realistic PRDs | upload failures, object storage errors, worker backlog growth |
| Socrates SSE | `POST /v1/projects/:projectId/socrates/sessions/:sessionId/messages/stream` | 20 concurrent streams with AI enabled | stream start > 5s, dropped SSE events, provider budget failures |
| connector sync | `POST /v1/projects/:projectId/connectors/:connectorId/sync` and worker sync jobs | 5 concurrent connector sync requests per provider class | duplicate active syncs, rate-limit storm, cursor/idempotency regression |
| client-token | `/v1/client/:token/bootstrap`, `/project-summary`, `/brain`, `/documents` | 100 concurrent client-safe reads | token leak, 5xx, client-safe internal field leakage |

## Evidence To Archive

- Load tool config and commit SHA.
- Start/end timestamps.
- Request rate, p50/p95/p99 latency, 4xx/5xx rate, and timeout count.
- Worker queue depth and oldest job age during the run.
- DB CPU, connection count, slow-query samples, and index observations.
- Object storage error/latency samples for upload tests.
- AI provider latency/cost/degraded-mode counts for Socrates tests.
- Client-safe leak scan results for client-token payloads.

## Dry-Run

```powershell
npm run ops:load:dry-run
```

The dry-run checks that this plan covers auth, document upload, Socrates SSE, connector sync, and client-token routes, and that SLO/observability docs contain the required launch targets. It cannot prove live capacity.
