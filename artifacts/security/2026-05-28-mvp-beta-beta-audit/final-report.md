# mvp-beta-beta adversarial security audit

Date: 2026-05-28
Branch: mvp-beta-beta
Head before fixes: 7cd1d90932804299e5fca6481b6493af3e650f99

## Verdict

FAIL for production readiness today.

The backend beta security posture is materially improved and local static/mock verification passes, but production readiness is not proven because live Supabase migration/RLS/advisor checks and deployed HTTP smoke were not available. The beta web app also still needs production auth wiring and mock-fallback removal before pilot production use.

## Threat model

Attackers considered:
- Anonymous internet user probing beta routes.
- Authenticated but non-member user attempting project-memory IDOR.
- Inactive member attempting stale access.
- Project member attempting cross-project memory reads.
- VS Code connector token thief.
- Pairing-code brute-force attacker.
- Prompt-injection attacker through uploaded documents or selected editor text.
- DB insider inspecting stored connector fields.
- Deployment/operator mistake exposing beta-disabled modules.

Sensitive assets:
- Uploaded PDF/DOCX source files and extracted chunks.
- Socrates sessions, messages, citations, and openTargets.
- VS Code pairing codes and connector tokens.
- Project/org membership and auth tokens.
- Supabase rows, RLS posture, and migration state.

## Findings

### Fixed: VS Code selected editor text persisted into Socrates message history

Severity: High
Affected component: VS Code connector backend

Before the fix, `askSocratesWithVsCodeToken` appended selected editor text to the Socrates question body. `askBetaProjectMemory` persists user messages, so transient selected code could be stored in Socrates history. This violated the beta rule that selected text is optional transient context and must not be saved as project memory by default.

Fix:
- Backend now passes only the user's question to Socrates.
- Audit events keep only a boolean-style signal that selected text was provided.
- Regression test verifies selected text is not sent into persisted Socrates content.

### Fixed: Clean install broke Prisma type/runtime resolution

Severity: High
Affected component: build/release pipeline

The branch shadowed `@prisma/client` through a TypeScript path alias to `src/generated/prisma-client.ts`. After `npm ci`, `typecheck`, `build`, and tests could fail because the wrapper did not preserve Prisma's generated type surface consistently.

Fix:
- Removed the `@prisma/client` path alias.
- Deleted the wrapper file.
- Code now uses Prisma's official generated package directly.

### Fixed: Local security scanner failed on deleted tracked files in a dirty working tree

Severity: Low
Affected component: security scan tooling

The local scanner enumerated git-index files and attempted to read a deleted wrapper file before it was committed, failing with ENOENT. This could block local CI-style validation during safe cleanup.

Fix:
- Scanner now skips files missing from the working tree while preserving normal scan behavior.

### Remaining blocker: beta web auth is not production-ready

Severity: High
Affected component: beta web frontend

The beta frontend still uses localStorage role/project state and mock fallback behavior in API helpers. Backend auth/scoping is stronger, but the frontend should not silently show mock project-memory/connectors in production when the API/auth layer fails.

Required fix:
- Wire real backend login/signup/invite flow.
- Derive projects from authenticated backend state.
- Disable mock fallback outside development.
- Prefer httpOnly-cookie/BFF auth or harden bearer handling with CSP/XSS controls if SPA tokens remain.

### Remaining blocker: live Supabase and deployed API were not verified

Severity: High
Affected component: deployment/database proof

Static Prisma validation and DB static audit passed. Live `_prisma_migrations`, actual table/RLS policy state, storage bucket policies, advisors, and deployed beta HTTP smoke were not checked because no safe live `DATABASE_URL`/Supabase read-only tool/deployed smoke env was available.

Required fix:
- Run `npx prisma migrate status` against the target DB.
- Confirm migration `0040_mvp_beta_editor_connectors` is applied.
- Run read-only Supabase schema/RLS/advisor checks.
- Run deployed beta HTTP smoke with real API, DB, worker, storage, and AI configuration.

## Attack chains

1. Selected-code persistence chain: VS Code selected text -> backend appends to Socrates prompt -> Socrates persists user message -> DB insider or future UI export can see local code/secrets. Fixed by not persisting selected text.

2. Frontend mock-confidence chain: auth/API failure -> beta web silently falls back to mock data -> pilot believes memory/connector paths work -> production defect goes unnoticed. Not fixed in this pass; blocks production readiness.

3. Deployment drift chain: static schema passes -> live Supabase migration/RLS differs -> backend route assumptions fail or rows become overexposed. Not proven without live read-only Supabase checks; blocks production readiness.

## Verification

Passed:
- npm ci
- npm run prisma:generate
- npx prisma validate with placeholder static DATABASE_URL
- npm run typecheck
- npm run build
- npm test: 86 files, 802 tests
- npm run eval:all
- npm run security:scan:local
- npm audit --omit=dev
- npm --prefix apps/beta-web audit --omit=dev
- npm --prefix apps/vscode-extension audit --omit=dev
- npm run smoke:beta:dry-run
- npm run smoke:beta:mock
- npm run smoke:backend:dry-run
- npm run smoke:backend:mock
- npm run ops:db:static-audit
- npm run ops:worker:dry-run
- npm run beta:web:build
- npm run beta:vscode:build
- npm run communications:release-gate:dry-run

Blocked:
- npm run smoke:http:preflight: environment-blocked; no deployed smoke configuration.
- npx prisma migrate status: skipped; no safe live DATABASE_URL was available.
- Supabase live RLS/advisor checks: skipped; no callable Supabase read-only DB tool was available in this session.

