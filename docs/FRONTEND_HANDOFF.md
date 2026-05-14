# Frontend Handoff

This repository is now a backend/API/contracts repository. The previous tracked React/Vite frontend source was removed from the active tree because it was not the production frontend source of truth and still contained mock-heavy/stale implementation paths.

Git history and the archive branch `archive/mock-frontend-before-removal` preserve the removed code for reference. Do not treat that archived frontend as launch-ready.

## What The Frontend Owner Should Build From

Use these maintained backend contracts:

- [FRONTEND_CONTRACT.md](FRONTEND_CONTRACT.md) for page-by-page shell, Socrates, viewer, dashboard, communication, and client portal behavior.
- [api_point.md](api_point.md) for practical endpoint examples and auth flows.
- [API_SPEC.md](API_SPEC.md) for route groups, request/response shapes, role requirements, pagination, and error envelopes.
- [auth.md](auth.md) for JWT access tokens, refresh tokens, and client-share token behavior.
- [ROLE_CAPABILITIES.md](ROLE_CAPABILITIES.md) for manager/dev/client permissions.
- [PAGES_AND_CONTEXT.md](PAGES_AND_CONTEXT.md) for Socrates page contexts, selected refs, and open-target routing.
- [FRONTEND_DB_LAUNCH_GUIDE.md](FRONTEND_DB_LAUNCH_GUIDE.md) for the full integration and launch checklist.

## Non-Negotiable Frontend Rules

- Use real backend auth. Do not implement local role switching as a production path.
- Use the backend API routes as documented. Do not invent client-side truth or mock backend states in production paths.
- Use tokenized `/v1/client/:token/*` routes for client portal pages. Do not call internal JWT routes from a client portal token context.
- Render only Socrates citations and open targets returned by the backend. Do not synthesize unvalidated targets client-side.
- Treat Product Brain, accepted changes, decisions, and accepted communication-derived proposals as current truth. Raw messages, insights, and needs-review proposals are not truth.
- Never expose raw communication bodies, message IDs, thread IDs, provider refs, connector metadata, job payloads, raw proposal internals, or internal ops/team data in client-safe views.
- Do not claim a production frontend exists in this repo until a real implementation is added and wired to the backend contracts.

## Backend Client Portal Code Is Still Present

The backend client-safe route implementation remains in `src/modules/client-view/**` and the tokenized `/v1/client/:token/*` routes. Removing the mock frontend source does not remove backend client portal support.

## Launch Proof Boundary

Frontend readiness is separate from backend launch proof. Backend launch proof requires `npm run smoke:backend:http` against real API, DB, worker, storage, and AI infrastructure, with a report showing `mode=http`, `proofLevel=http`, `status=passed`, `launchLoopProven=true`, and `canBeUsedForLaunchProof=true`.

Dry-run and mock smoke reports are diagnostics only. They are not frontend or backend launch proof.
