# Backend Release Candidate Report

## Part 4 Eval Gate Note

This report predates the Part 4 eval expansion. The current release contract is stricter: `npm run eval:all` now includes materialized Socrates and message-intelligence suites, golden synthetic fixtures, category minimums, unique materiality-key checks, and blocking citation/open-target/source-precedence/client-safety/false-positive gates. Current Part 4 totals are 274 Socrates cases and 262 message-intelligence cases. Any future release report should quote the new case counts and aggregated JSON/Markdown outputs from `evals/outputs/`.

## Executive Verdict

**PASS WITH ENV/DB BLOCKERS**

Backend code-level release gates passed on Day 7. The remaining blocker is environment-owned: `npm run smoke:backend:http` still requires a ready API, migrated Postgres/pgvector database, Redis/BullMQ worker, object storage, and AI/provider env. DB/infra provisioning is explicitly out of scope for backend Day 7.

## Git Baseline

- Date/time: 2026-05-11T13:28:51+10:00
- Branch: `main`
- Remote: `origin https://github.com/KarthikRamesh9149/orchestrav2.git`
- Starting commit: `af75bec`
- Starting working tree: one existing generated artifact dirty, `frontend/tsconfig.app.tsbuildinfo`
- Final Day 7 commit: `35b13b32dc6519f67229f3847def1b32f7a6bc1f`
- Push result: `git push origin HEAD` succeeded; `origin/main` resolves to `35b13b32dc6519f67229f3847def1b32f7a6bc1f`.

## Commands Run

| Command | Result | Notes |
| --- | --- | --- |
| `git status --short` | Passed | Only pre-existing generated `frontend/tsconfig.app.tsbuildinfo` was dirty before Day 7 edits. |
| `git diff --stat` | Passed | Baseline diff was limited to `frontend/tsconfig.app.tsbuildinfo`. |
| `git branch --show-current` | Passed | `main`. |
| `git remote -v` | Passed | `origin` points to `https://github.com/KarthikRamesh9149/orchestrav2.git`. |
| `npm run typecheck` | Passed | `tsc -p tsconfig.json --noEmit`. |
| `npm run build` | Passed | `tsc -p tsconfig.json`. |
| `npm test` | Passed | 28 test files, 275 tests after the calendar credential fix. |
| `npm run eval:socrates` | Passed | 52/52 Socrates evals passed. |
| `npm run eval:messages` | Passed | 42/42 message-intelligence evals passed. |
| `npm run eval:all` | Passed | Socrates 52/52 and message-intelligence 42/42. |
| `npm run prisma:generate` | Passed | Prisma Client generated successfully. Prisma warned that implicit generator output path is deprecated for Prisma 7 and showed a Prisma 7 major-version update notice. |
| `npm test -- feature8-project-ops` | Passed | 17/17 after fixing calendar credential vaulting. |

## Release Audit Rerun

The Day 7 audit reran the release gates after push:

- `npm run typecheck`: passed.
- `npm run build`: passed.
- `npm test`: passed, 28 test files and 275 tests.
- `npm run eval:socrates`: passed, 52/52.
- `npm run eval:messages`: passed, 42/42.
- `npm run eval:all`: passed.
- `npm run prisma:generate`: passed with the same Prisma generator output-path deprecation warning.
- Git verification: local `HEAD`, `origin/main`, and remote `refs/heads/main` all resolve to `35b13b32dc6519f67229f3847def1b32f7a6bc1f`.

## Security Checks

| Check | Result | Evidence |
| --- | --- | --- |
| No secrets staged/committed | Passed | Tracked-file secret scan found no real secret values. The bundled `rg.exe` was inaccessible in this desktop environment, so PowerShell `Select-String` was used over `git ls-files` excluding output/build folders. |
| No `.env` committed | Passed | Only `.env.example` is tracked; `.env` and `.env.local` are absent. |
| No credential vault files committed | Passed | `.vault/` is absent/untracked. |
| Output artifacts not committed | Passed | Only `.gitkeep` placeholders are tracked under `artifacts/smoke` and `evals/outputs`; generated smoke/eval reports and build folders are ignored and untracked. |
| No provider tokens in Prisma rows | Fixed and passed | Communication connectors already stored `credentialsRef` only. Day 7 fixed Feature 8 calendar OAuth so Google/Outlook tokens are stored via `CredentialVault`, not `project_calendar_connections.configJson`. |
| Client-safe leak checks | Passed | Client projections strip raw communication bodies, message/thread IDs, connector IDs, provider permalinks, internal user IDs, proposal refs, and ops internals. |
| Manager-only routes | Passed | Internal auth blocks client users; manager mutation routes call `requireManager` and/or service-level `ensureProjectManager`. |
| OAuth state replay | Passed | Communication OAuth state is HMAC-signed, provider-bound, nonce-hashed, expiring, and marked used. Feature 8 calendar OAuth state is signed, nonce-checked, provider-scoped through the pending connection, and clears pending nonce metadata after callback. |
| Webhook signature bypass | Passed | Slack verifies raw-body signatures and timestamp; WhatsApp validates verify-token and HMAC signature when configured; Microsoft validation-token paths return directly through provider handlers; webhook routes use 1 MiB body limits and dedupe provider events. |

## Findings And Fixes

- **Fixed:** Feature 8 calendar OAuth callback stored raw `accessToken` and `refreshToken` in `project_calendar_connections.configJson`.
- **Change:** Calendar credentials now go through `CredentialVault`; Prisma stores only `credentialsRef`, non-secret nonce metadata, token expiry, and account email.
- **Tests:** Added Feature 8 regression tests proving calendar OAuth stores tokens in the vault and sync loads credentials from the vault.
- **Docs:** Updated Feature 8, data model, env/deployment, and schema docs to remove stale “tokens in configJson” wording.

## Docs Updated

- `docs/RELEASE_CANDIDATE_REPORT.md`: created Day 7 release report.
- `feature8.md`: documented vault-only calendar credential handling.
- `docs/DATA_MODEL.md`: corrected `ProjectCalendarConnection` credential storage contract.
- `docs/ENV_AND_DEPLOYMENT.md`: documented calendar credential refs alongside communication connector credential refs.
- `schema.md`: corrected `ProjectCalendarConnection` runtime contract comments.

## DB Handoff Status

`DB_HANDOFF.md` is present and ready. DB/infra owner must still prove:

- migrations apply from zero
- pgvector is enabled
- Prisma validate/generate/deploy pass in target environment
- seed works
- API and worker connect to DB/Redis/storage
- vector and lexical indexes exist for documents and communication chunks
- connector/sync, dashboard, job, audit, project ops, Feature 8, and client share indexes exist
- backup/restore smoke is complete
- `npm run smoke:backend:http` passes against a fresh ready DB/API/worker stack

## Remaining Risks

- `npm run smoke:backend:http` has not been run in this local environment because no ready API/DB/worker stack is running. This is an environment readiness blocker, not a code-level gate failure.
- Existing calendar connections created before this Day 7 fix would need reconnecting or an operator migration if any staging DB already contains raw calendar tokens in `configJson`.
- Prisma warns that the generator output path should be made explicit before Prisma 7 adoption.

## Day 1-Day 7 Production Audit Addendum

A follow-up Day 1-Day 7 production audit was run from commit `de9a6ef8a96997d0dd9a8b9c736d6f6f06c7013d` on `main`.

Additional fixes:

- Clean-install Prisma client resolution now works for both TypeScript and `tsx` eval runtime through the `@prisma/client` path mapping in `tsconfig.json`.
- Production env validation now rejects local storage, wildcard CORS, weak/default JWT secrets, weak/default connector OAuth state secrets, and weak/default client-share token secrets.
- Document upload is explicitly manager-only at the route layer.
- Malformed refresh tokens now return controlled `401 refresh_invalid` instead of bubbling an internal error.
- Root `auth.md` documents the implemented auth contract.

Additional gate results:

- `npm ci`: passed.
- `npm run typecheck`: passed.
- `npm run build`: passed.
- `npm test`: passed, 30 files and 281 tests.
- `npm run eval:socrates`: passed, 52/52.
- `npm run eval:messages`: passed, 42/42.
- `npm run eval:all`: passed.
- `npm run prisma:generate`: passed with the existing Prisma 7 output-path deprecation warning.
- `npx prisma validate`: still requires `DATABASE_URL`; with a placeholder PostgreSQL URL the schema validates successfully.

The detailed audit report is `docs/DAY_1_7_PRODUCTION_AUDIT_REPORT.md`.
