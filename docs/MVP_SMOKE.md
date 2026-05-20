# MVP Smoke Harness

`scripts/smoke/mvp-smoke.ts` is the MVP-specific release diagnostic and staging proof harness. It covers the `mvp-v0` backend loop: auth, project/team access, PRD/SRS, context/image context, manual and Fireflies transcript evidence, Product Brain path, Socrates with citations/open targets, diagrams, Live Doc embedding, coding requirements, responsibilities, Socrates actions, simple calendar, dashboard, provider gating, advanced-ops gating, client/internal denial, project scoping, and response secret checks.

## Commands

```powershell
npm run smoke:mvp:dry-run
npm run smoke:mvp:mock
npm run smoke:mvp:http
```

CI runs only `smoke:mvp:dry-run` and `smoke:mvp:mock`. Do not require `smoke:mvp:http` in CI unless staging API, database, worker, storage, AI, auth, and smoke credentials are available.

Dry-run and mock can use repo defaults. HTTP MVP smoke must run against an actual MVP deployment environment; use `.env.mvp.example` as the recommended source for staging/deployment configuration and copy it to a private `.env` before filling real infrastructure values.

Smoke diagnostics are not a substitute for Socrates evals. MVP release also requires `npm run eval:socrates` and `npm run eval:all` to pass the 85-case MVP Socrates eval floor documented in [EVALS.md](EVALS.md).

## Modes

| Mode | Proof level | Real HTTP | Real DB/AI | Launch proof |
| --- | --- | ---: | ---: | ---: |
| `dry-run` | `diagnostic` | no | no | no |
| `mock` | `mock` | no | no | no |
| `http` | `http` | yes | yes | yes, only on full pass |

Dry-run reports use `status=diagnostic`, `launchLoopProven=false`, `canBeUsedForLaunchProof=false`, and `executedHttpRequests=0`.

Mock reports use `status=mock_passed` or `failed`, `launchLoopProven=false`, `canBeUsedForLaunchProof=false`, and `executedHttpRequests=0`.

HTTP reports can use `status=passed`, `launchLoopProven=true`, and `canBeUsedForLaunchProof=true` only when real HTTP requests were executed and all critical MVP assertions passed. HTTP mode must fail or degrade if required created IDs, Socrates citations/open targets, provider-gating assertions, client leak checks, or project-scoping checks are missing.

## Report Files

- `artifacts/smoke/mvp-dry-run-report.json`
- `artifacts/smoke/mvp-dry-run-report.md`
- `artifacts/smoke/mvp-mock-report.json`
- `artifacts/smoke/mvp-mock-report.md`
- `artifacts/smoke/mvp-http-report.json`
- `artifacts/smoke/mvp-http-report.md`

Generated reports are local artifacts. Do not commit runtime reports unless repo policy explicitly changes, and never commit reports containing live tokens, customer data, transcripts, or credentials.

## HTTP Prerequisites

- `MVP_SMOKE_BASE_URL` or `SMOKE_BASE_URL` points to the deployed API.
- Smoke auth credentials exist, are scoped to test data, and the manager/dev/client users can participate in the same smoke org/project profile. The HTTP harness can create missing users, but pre-seeding the smoke users in one org is the preferred staging setup.
- PostgreSQL migrations are deployed and `pgvector` is enabled.
- Worker, Redis/BullMQ if used, storage, and AI provider configuration are available.
- `MVP_MODE=true` and MVP flags match `.env.mvp.example` and `docs/MVP_FEATURE_FLAGS.md`.
- Optional live Fireflies proof is configured only when `MVP_SMOKE_EXPECT_FIREFLIES_LIVE=true`.

Useful flags:

- `MVP_SMOKE_EXPECT_AI=true|false`
- `MVP_SMOKE_EXPECT_WORKER=true|false`
- `MVP_SMOKE_EXPECT_FIREFLIES_LIVE=true|false`
- `MVP_SMOKE_KEEP_DATA=true|false`
- `MVP_SMOKE_TIMEOUT_MS`
- `MVP_SMOKE_POLL_INTERVAL_MS`

If a flag skips a critical MVP proof, the report must not claim launch proof.

Auth token responses from `/v1/auth/login` and `/v1/auth/signup` are used only to drive the smoke session and are excluded from the final response-secret scan. All non-auth JSON responses observed by the HTTP smoke remain scanned for credential refs, provider tokens, API keys, authorization headers, and password hashes.

## Troubleshooting

- Dry-run failures usually mean required docs, package scripts, or route-plan metadata are missing.
- Mock failures usually mean the smoke report semantics or mocked lifecycle assertions drifted.
- HTTP failures are release blockers only after staging infrastructure and credentials are confirmed ready.
- Dry-run/mock success does not prove a deploy, database, worker, storage, AI provider, or Fireflies live API.
