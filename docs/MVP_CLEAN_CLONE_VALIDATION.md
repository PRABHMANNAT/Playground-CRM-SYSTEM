# MVP Clean-Clone Validation

## Result

Status: PASSED

This document records a fresh-clone validation run for the `mvp-v0` branch. It proves install, Prisma client generation, schema validation, typecheck, build, tests, evals, dry-run/mock smoke diagnostics, Fireflies connector diagnostics, local security scan, and whitespace diff checks from a clean clone of `origin/mvp-v0`.

This is not HTTP launch proof. Dry-run and mock smoke commands are diagnostic only. Real launch proof still requires `npm run smoke:http:preflight`, `npm run smoke:backend:http`, and `npm run smoke:mvp:http` against a deployed API with migrated Postgres/pgvector, worker, Redis/BullMQ, storage, AI providers, and seeded or creatable smoke users.

## Environment

| Field | Value |
|---|---|
| Branch | `mvp-v0` |
| Validated commit | `ae82eed232944413a9dffcdbf23e263618f67a6a` |
| Validation timestamp | `2026-05-21T15:13:52.7612832+10:00` |
| Clean clone path | `C:\Users\rames\OneDrive\Desktop\Orchestrav2\orchestra-new-audited-complete-with-missing-docs\orchestrav2-clean-validation` |
| Remote | `https://github.com/KarthikRamesh9149/orchestrav2.git` |
| Node.js | `v24.14.0` |
| npm | `11.9.0` |
| Git | `2.52.0.windows.1` |
| Prisma validation database URL | Synthetic local placeholder: `postgresql://user:pass@localhost:5432/orchestra` |

The Prisma validation URL above was used only for schema validation. It is not a real deployed DB proof and does not prove staging or production database connectivity.

## Command Results

| Command | Result | Duration |
|---|---:|---:|
| `npm ci` | passed | 34.49s |
| `npm run prisma:generate` | passed | 6.49s |
| `DATABASE_URL="postgresql://user:pass@localhost:5432/orchestra" npx prisma validate` | passed | 3.84s |
| `npm run typecheck` | passed | 33.98s |
| `npm run build` | passed | 36.66s |
| `npm test` | passed, 671/671 tests | 23.43s |
| `npm run eval:socrates` | passed, 364/364 evals | 5.30s |
| `npm run eval:messages` | passed, 268/268 evals | 3.70s |
| `npm run eval:all` | passed, Socrates 364/364 and message intelligence 268/268 | 7.01s |
| `npm run smoke:backend:dry-run` | passed, diagnostic only | 1.97s |
| `npm run smoke:backend:mock` | passed, mock only | 1.70s |
| `npm run smoke:mvp:dry-run` | passed, diagnostic only | 1.60s |
| `npm run smoke:mvp:mock` | passed, mock only | 1.60s |
| `npm run smoke:connectors:fireflies:dry-run` | passed, diagnostic only | 1.73s |
| `npm run smoke:connectors:fireflies:mock` | passed, mock only | 1.86s |
| `npm run security:scan:local` | passed | 2.61s |
| `git diff --check` | passed | 0.36s |

## GitHub Actions Status

`gh run list --branch mvp-v0 --workflow CI --limit 5` returned a successful latest CI run for this validated commit:

| Run ID | Commit / Title | Status | Trigger | Duration | Timestamp |
|---|---|---|---|---:|---|
| `26206740925` | `Fix Fireflies staging readiness mode` | completed / success | push | 1m45s | `2026-05-21T05:09:40Z` |

Older CI runs may remain historically failed, but the latest visible CI run for `mvp-v0` after the Fireflies staging readiness fix succeeded.

## Remaining Launch Proof Gap

This clean-clone validation is a release-readiness gate, not a replacement for staging HTTP proof. Before claiming the MVP backend is launch-proven, operators must still run and pass:

```powershell
npm run smoke:http:preflight
npm run smoke:backend:http
npm run smoke:mvp:http
```

Those commands require real staging infrastructure and configured secrets: deployed API, migrated Postgres with pgvector, worker service, Redis/BullMQ, object storage, AI provider credentials, smoke users/projects, and the MVP staging environment profile.

## Acceptance Statement

For commit `ae82eed232944413a9dffcdbf23e263618f67a6a`, the `mvp-v0` branch passed clean-clone install/build/test/eval/mock-smoke/security validation. No real HTTP smoke was run as part of this proof.
