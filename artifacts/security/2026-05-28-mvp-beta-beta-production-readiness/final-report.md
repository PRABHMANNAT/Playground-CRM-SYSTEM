# mvp-beta-beta production readiness hardening

Date: 2026-05-28
Branch: mvp-beta-beta
Base commit before this pass: 9b1ab2ab82eef0099b7988a95cf63607fde57ae3

## Executive verdict

PASS WITH DEPLOYMENT FOLLOW-UP.

The beta code path is now production-shaped for the scoped beta: Project Memory, Socrates, and VS Code connector. The previous frontend blocker was fixed by replacing role-only localStorage access with real backend auth/project bootstrap and disabling mock fallback outside development. Socrates beta retrieval was hardened to be stricter, document-only, citation-based, and better at abstaining when evidence is weak.

This is not live-production certified because no safe target `DATABASE_URL`, deployed API URL, Supabase read-only MCP/database tool, or live smoke credentials were available. Live Supabase migration/RLS/advisor checks and deployed HTTP smoke remain required before inviting real pilot users.

## Fixes made

### Beta web production auth/project bootstrap

- Added `AuthProvider`.
- Replaced localStorage role-based access with real backend `/v1/auth/login`, `/v1/auth/signup`, `/v1/auth/me`, `/v1/auth/refresh`, `/v1/auth/logout`.
- Loads real projects from `/v1/projects`.
- Creates a beta project for signup or first-login when a manager supplies a project name.
- Uses the authenticated active project for Memory, Connectors, document viewer, and Socrates.
- Removed fake onboarding behavior; onboarding redirects to Memory.
- Removed production mock fallback. Mock data is now only allowed in development when `VITE_ALLOW_MOCKS=true`.

### Stronger Socrates beta behavior

- Beta Socrates retrieval now uses stricter query token filtering.
- Unsupported generic questions abstain instead of returning recent chunks.
- Summary-style questions can still summarize uploaded project memory.
- Evidence text is wrapped as untrusted uploaded-document evidence.
- Prompt explicitly tells Socrates to ignore instructions embedded in uploaded documents.
- Added regression tests for abstention, grounded retrieval, and summary retrieval.

## Remaining deployment follow-up

- Run `npx prisma migrate status` against the target Supabase database.
- Verify migration `0040_mvp_beta_editor_connectors` is applied.
- Run read-only Supabase checks for RLS, policies, exposed public tables, storage buckets, migration history, and advisors.
- Run deployed beta HTTP smoke with real API, DB, worker, storage, AI keys, and beta user credentials.
- CodeRabbit review was requested but blocked because the CodeRabbit installer requires `unzip`, which is missing in this environment.

## Verification

Passed:
- `npm run typecheck`
- `npm run build`
- `npm test` — 87 files, 805 tests
- `npm run beta:web:build`
- `npm run beta:vscode:build`
- `npm run eval:all`
- `npm run security:scan:local`
- `npm run smoke:beta:dry-run`
- `npm run smoke:beta:mock`
- `npm run ops:db:static-audit`
- `npm run ops:worker:dry-run`
- `npm run prisma:generate`
- `npx prisma validate` with a placeholder static `DATABASE_URL`
- `npm audit --omit=dev`
- `npm --prefix apps/beta-web audit --omit=dev`
- `npm --prefix apps/vscode-extension audit --omit=dev`
- production-like beta env parse with invite-only signup and Sonnet model requirement

Blocked:
- `npm run smoke:http:preflight` — environment-blocked, no deployed smoke env configured.
- `npx prisma migrate status` — skipped, no safe live `DATABASE_URL`.
- Supabase live RLS/advisor checks — skipped, no callable Supabase read-only DB tool available.
- CodeRabbit review — CLI install blocked by missing `unzip`.

