# MVP Clean-Clone Validation

## Result

Status: PASSED

This document records a fresh-clone validation run for the `mvp-v0` branch. It proves install, Prisma client generation, schema validation, typecheck, build, tests, evals, dry-run/mock smoke diagnostics, Fireflies connector diagnostics, local security scan, and whitespace diff checks from a clean clone of `origin/mvp-v0`.

This is not HTTP launch proof. Dry-run and mock smoke commands are diagnostic only. Real launch proof still requires `npm run smoke:http:preflight`, `npm run smoke:backend:http`, and `npm run smoke:mvp:http` against a deployed API with migrated Postgres/pgvector, worker, Redis/BullMQ, storage, AI providers, and seeded or creatable smoke users.

## Environment

| Field | Value |
|---|---|
| Branch | `mvp-v0` |
| Validated commit | `acec21a73347f76f256b91746455ba258539b941` |
| Validation timestamp | `2026-05-21T16:54:19.2765245+10:00` |
| Clean clone path | `C:\Users\rames\OneDrive\Desktop\Orchestrav2\orchestra-new-audited-complete-with-missing-docs\orchestrav2-clean-validation-acec21a` |
| Remote | `https://github.com/KarthikRamesh9149/orchestrav2.git` |
| Node.js | `v24.14.0` |
| npm | `11.9.0` |
| Git | `2.52.0.windows.1` |
| Prisma validation database URL | Synthetic local placeholder: `postgresql://user:pass@localhost:5432/orchestra` |

The Prisma validation URL above was used only for schema validation. It is not a real deployed DB proof and does not prove staging or production database connectivity.

## Command Results

| Command | Result | Duration |
|---|---:|---:|
| `npm ci` | passed | 44.90s |
| `npm run prisma:generate` | passed | 4.80s |
| `DATABASE_URL="postgresql://user:pass@localhost:5432/orchestra" npx prisma validate` | passed | 4.10s |
| `npm run typecheck` | passed | 36.90s |
| `npm run build` | passed | 37.80s |
| `npm test` | passed, 674/674 tests | 26.50s |
| `npm run eval:socrates` | passed, 364/364 evals | 5.10s |
| `npm run eval:messages` | passed, 268/268 evals | 3.80s |
| `npm run eval:all` | passed, Socrates 364/364 and message intelligence 268/268 | 6.60s |
| `npm run smoke:backend:dry-run` | passed, diagnostic only | 1.80s |
| `npm run smoke:backend:mock` | passed, mock only | 1.70s |
| `npm run smoke:mvp:dry-run` | passed, diagnostic only | 1.50s |
| `npm run smoke:mvp:mock` | passed, mock only | 1.50s |
| `npm run smoke:connectors:fireflies:dry-run` | passed, diagnostic only | 1.80s |
| `npm run smoke:connectors:fireflies:mock` | passed, mock only | 1.70s |
| `npm run security:scan:local` | passed | 3.10s |
| `git diff --check` | passed | 0.50s |

## GitHub Actions Status

`gh run list --branch mvp-v0 --workflow CI --limit 5` returned a successful latest CI run for this validated commit:

| Run ID | Commit / Title | Status | Trigger | Duration | Timestamp |
|---|---|---|---|---:|---|
| `26210075665` | `Harden Socrates action apply transaction boundary` | completed / success | push | 1m46s | `2026-05-21T06:44:01Z` |

Older CI runs may remain historically failed, but the latest visible CI run for `mvp-v0` after the Socrates action transaction hardening succeeded.

## Remaining Launch Proof Gap

This clean-clone validation is a release-readiness gate, not a replacement for staging HTTP proof. Before claiming the MVP backend is launch-proven, operators must still run and pass:

```powershell
npm run smoke:http:preflight
npm run smoke:backend:http
npm run smoke:mvp:http
```

Those commands require real staging infrastructure and configured secrets: deployed API, migrated Postgres with pgvector, worker service, Redis/BullMQ, object storage, AI provider credentials, smoke users/projects, and the MVP staging environment profile.

## Acceptance Statement

For commit `acec21a73347f76f256b91746455ba258539b941`, the `mvp-v0` branch passed clean-clone install/build/test/eval/mock-smoke/security validation. No real HTTP smoke was run as part of this proof.
