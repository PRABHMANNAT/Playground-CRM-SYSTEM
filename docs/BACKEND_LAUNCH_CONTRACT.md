# Backend Launch Contract

## First Five Steps Production Audit Update — 2026-05-14

The current release-candidate audit target is `mvp-v0` after the MVP release-gate work. Historical commit references below are retained only for Day 1 provenance; the active MVP release gate is the latest `mvp-v0` head plus CI after push. Real HTTP launch proof is still environment-blocked until API, migrated Postgres/pgvector, Redis/BullMQ worker, object storage, AI provider, auth, and smoke credentials are configured.

Dry-run and mock smoke reports are not launch proof. Run `npm run smoke:http:preflight` before HTTP smoke; it is a readiness check only and must not be cited as launch proof. The only acceptable backend launch-loop artifact is `artifacts/smoke/backend-launch-loop-http-report.*` with `mode=http`, `proofLevel=http`, `status=passed`, `launchLoopProven=true`, `canBeUsedForLaunchProof=true`, non-zero executed HTTP requests, real created IDs, Product Brain version increment, Socrates citations/open targets, dashboard freshness/pressure proof, and client leak-denial proof.

Slack and ClickUp communication-provider rollout also requires `npm run communications:release-gate:dry-run` as a diagnostic gate. The non-dry communication-provider release gate is blocked until live Supabase schema/drift verification and deployed HTTP smoke with real Slack and ClickUp credentials have passed; dry-run/mock results are not live provider proof.

MVP dry-run and mock smoke reports are also diagnostics only. The only acceptable MVP launch-loop artifact is `artifacts/smoke/mvp-http-report.*` from `npm run smoke:mvp:http` with `mode=http`, `proofLevel=http`, `status=passed`, `launchLoopProven=true`, `canBeUsedForLaunchProof=true`, non-zero executed HTTP requests, required MVP created IDs, Socrates citations/open targets, disabled-provider/advanced-ops assertions, project-scoping assertions, and client/internal leak-denial proof. HTTP smoke remains environment-blocked until `npm run smoke:http:preflight` reports no blockers and the deployed API, migrated DB, worker, storage, AI provider, auth, and smoke credentials are ready.

Manual GitHub HTTP smoke requires the `staging` Environment secrets and variables documented in `MVP_HTTP_SMOKE_SECRETS.md`; missing values must fail in the readiness step before Prisma validate or HTTP smoke.

Provider-neutral ops dry-runs (`ops:readiness:dry-run`, `ops:retention:dry-run`, `ops:metrics:dry-run`, `ops:db:static-audit`, `ops:worker:dry-run`, `ops:staging-seed:dry-run`, `ops:release-rehearsal:dry-run`, `ops:load:dry-run`, and `security:scan:local`) are P1/P2 handoff diagnostics only. They confirm repository contracts, ADRs, threat models, SLOs, load-test coverage, staging seed contracts, and local gates before the DB/infrastructure owner runs `prisma migrate deploy`, backup/restore rehearsal, worker/storage/AI proof, `smoke:backend:http`, and live load testing.

The current audit also hardens Step 5 connector config persistence: connector metadata patches now reject token/secret/credential/password/API-key/authorization/private-key/signing-key fields and obvious OAuth/Bearer token values before Prisma persistence. Provider credentials must continue to enter only through OAuth/provider adapters and `CredentialVault`.

Security scan follow-up adds four release requirements: authenticated routes must rehydrate current active users before trusting access-token role claims; local storage keys must remain path-contained under `STORAGE_LOCAL_ROOT`; calendar OAuth state comparison and provider-error persistence must fail closed and redact secrets; and production `/metrics` must be protected by a strong `METRICS_TOKEN`.

## Part 4 AI Quality Gate

Launch readiness now includes the deterministic eval gate in addition to tests and smoke. `npm run eval:all` must pass before a backend release candidate is considered valid. The gate enforces minimum case counts, blocking safety categories, citation/open-target scoring, source-precedence scoring, client-safe leakage denial, low-evidence honesty, token-budget checks, false-positive resistance, and invalid-ref handling.

Five golden synthetic customer-project fixtures back the release gate: `marketplace_mvp`, `saas_admin_dashboard`, `logistics_dispatch_app`, `ai_chatbot_product`, and `fintech_onboarding_app`. Target-count cases are materialized under those fixture directories and must carry unique `materialityKey` values. Reports are emitted to `evals/outputs/` as JSON and Markdown for CI and local debugging, but generated report files are not committed.

The Day 1 baseline rows below are historical. Current gates run the full Socrates and message-intelligence suites, including the MVP Part 10 cases listed in [EVALS.md](EVALS.md). Check the latest `evals/outputs/*` report for exact case counts.

## Part 3 Socrates Structured Evidence Gate

Launch smoke now treats Socrates `done` SSE payloads as valid only when they include strict structured answer fields: `answer_md`, `citations`, `open_targets`, `suggested_prompts`, enum `confidence`, and `limitations`. Citations/open targets must be backend-validated and client-safe before persistence. Environment-owned HTTP smoke remains required to prove the live API/DB/worker path.

Day 1 baseline, module ownership, side-effect, job, and handoff contract for the Orchestra backend production sprint.

This document treats actual code as implementation truth and product docs as contract truth. It is the working handoff for Days 2-7 of backend hardening.

## Day 1 Baseline Results

Repo safety snapshot:

| Check | Result |
| --- | --- |
| Working directory | `C:\Users\rames\OneDrive\Desktop\Orchestrav2\orchestra-new-audited-complete-with-missing-docs\orchestra-new-audited` |
| Branch | `main` |
| Audit run timestamp | `2026-05-11 10:14:43 +10:00 Day 5 connector/worker reliability hardening` |
| Audited base commit | `18f77ff Audit Day 4 communication truth gating` |
| Remote | `origin https://github.com/KarthikRamesh9149/orchestrav2.git` |
| Pre-existing dirty state | Historical Day 1 note superseded: the mock frontend source and generated frontend artifacts have since been removed from the active backend repo. |
| Backend scripts | `dev`, `worker`, `build`, `typecheck`, `test`, `prisma:generate`, `prisma:migrate`, `prisma:deploy`, `seed`, `eval:socrates`, `eval:messages`, `eval:all` |

Baseline command results:

| Command | Result | Notes | Owner |
| --- | --- | --- | --- |
| `npm ci` | Passed | Dependency install is reproducible after audit fixes. `npm audit` reports 0 vulnerabilities. | Backend |
| `npm audit` | Passed | 0 vulnerabilities. | Backend/security |
| `npx prisma validate` | Failed | Prisma schema loaded, then failed with `P1012 Environment variable not found: DATABASE_URL` at `prisma/schema.prisma:7`. This is environment/DB handoff, not schema syntax failure. | DB owner |
| `npm run prisma:generate` | Passed | Prisma Client generated successfully after membership/job hardening changes. | Backend |
| `npm run typecheck` | Passed | `tsc -p tsconfig.json --noEmit` clean. | Backend |
| `npm run build` | Passed | `tsc -p tsconfig.json` clean. | Backend |
| `npm test -- communication` | Passed | 5 files / 44 tests passed, covering provider readiness, manual import, provider/sync safety, communication schemas, insights, and Day 4 truth-gating. | Backend |
| `npm test -- jobs` | Unsupported filter | Vitest returned `No test files found` for filter `jobs`; nearest job-specific substitute `npm test -- job-handlers` was run and passed. | Backend |
| `npm test -- job-handlers` | Passed | 1 file / 6 tests passed, covering shared handler coverage, invalid payload rejection, job policy metadata, and production inline-mode rejection. | Backend |
| `npm test` | Passed | 27 test files / 263 tests passed, including sanitized membership DTOs, connector credential-reference filtering, provider readiness, job policy, client internal-route blocking, route-level manager-only communication mutation blocking, Day 4 communication truth-policy hardening, project-scoped communication review mutations, acceptance-time provenance-link validation, Socrates suggestion idempotency key coverage, and Socrates evidence budget/source-diversity packing. | Backend |
| `npm run eval:socrates` | Passed | 52/52 Socrates evals passed. | Backend/evals |
| `npm run eval:messages` | Passed | 42/42 message-intelligence evals passed. | Backend/evals |
| `npm run eval:all` | Passed | Socrates 52/52 and message-intelligence 42/42 passed. | Backend/evals |

Audit code-change decision:

Safe hardening code was changed for membership mutation route/service DTOs, connector update/revoke DTOs, shared job handler payload validation, Socrates suggestion job idempotency-key coverage, and bounded Product Brain generation prompts. The auth hardening pass also pinned `@prisma/client` and `prisma` to `6.6.0` because clean `npm ci` had resolved the previous caret range to a newer Prisma 6.x client layout that broke deterministic generation/typechecking in this repo. The Socrates/RAG hardening pass added configurable prompt/evidence budgets, compact evidence packing, budget telemetry, and eval report budget fields without changing public Socrates route or SSE event names. Larger provider smoke and DB infra risks remain in the Day 2-7 hardening backlog.

## Day 2 Auth Hardening Results

Day 2 hardened the route boundary for client users and standardized route error envelopes:

| Check | Result |
| --- | --- |
| Internal route client access | All internal module route files now use `internalAuthGuard`, which authenticates the JWT and rejects `workspaceRoleDefault=client` before service dispatch with `403 client_internal_access_forbidden`. |
| Client portal separation | Tokenized `/v1/client/:token/*` routes remain public-token routes and do not use JWT auth. Manager share-management routes use `internalAuthGuard` + `requireManager`. |
| Client token route shape | Public client route params reject malformed share tokens before HMAC/share lookup; accepted raw tokens are `cs_` plus 43 URL-safe base64url characters. |
| Manager-only route actions | Existing route/service tests cover project creation, membership management, dashboard refresh, change proposal accept/reject, client share management, connector/review actions, project ops mutations, and Feature 8 mutations. Project member add/update and communication connector/import/classification/review mutations now have route-level `requireManager` before service dispatch. Dev/client negative paths are enforced by `requireManager`, `ProjectService.ensureProjectManager`, or module authz helpers. |
| Refresh-token rotation | Refresh now verifies the stored token row matches the signed JWT subject/org, atomically revokes exactly one active row with `updateMany`, reloads the current active user, and issues new tokens from DB-current roles instead of stale JWT claims. |
| Public token logging | Global request error logs redact `/v1/client/:token/*` URL path tokens before logging. Public client routes still use tokenized paths, but logs no longer retain the raw bearer path segment. |
| Generic security headers/rate limiting | `src/app/build-app.ts` registers `@fastify/helmet` and `@fastify/rate-limit`; production env validation requires `SECURITY_HEADERS_ENABLED=true` and `RATE_LIMIT_ENABLED=true`. Route profiles protect auth, tokenized client portal, provider webhooks, document upload, and Socrates SSE stream endpoints. |
| P1/P2 ops diagnostics | `ops:readiness:dry-run`, `ops:retention:dry-run`, `ops:metrics:dry-run`, `ops:db:static-audit`, `ops:worker:dry-run`, `ops:staging-seed:dry-run`, `ops:release-rehearsal:dry-run`, `ops:load:dry-run`, and `security:scan:local` run without live DB/API keys and cannot claim launch proof. |
| Signup and share-link launch policy | Production rejects `SIGNUP_MODE=open`; use invite-only allowed domains or disabled signup. Client share URLs are built from `CLIENT_PORTAL_BASE_URL` / `FRONTEND_BASE_URL`, not implicitly from the API host. |
| Credential encryption separation | CredentialVault encryption uses `CONNECTOR_CREDENTIAL_ENCRYPTION_KEY`, while OAuth state signing remains on `CONNECTOR_OAUTH_STATE_SECRET`; production rejects weak or reused values. |
| Managed credential storage | Production requires `CONNECTOR_CREDENTIAL_VAULT_MODE=managed_reference`; local encrypted credential files are dev/pilot-only and cannot be used as public-launch proof. |
| Error shape | `src/app/build-app.ts` now installs the global error handler before module route registration, and `src/app/errors.ts` preserves Fastify HTTP auth errors instead of converting missing/invalid JWTs into `500 internal_error`. |
| Proof tests | `tests/routes.test.ts` blocks client JWTs from representative internal routes across projects, brain, documents, Socrates, communications, Live Doc, project ops, and client-share management before service dispatch. `tests/socrates-routes.test.ts` verifies client JWTs cannot access internal Socrates routes. |

## Socrates/RAG Production Hardening Results

This pass keeps public Socrates routes and SSE event names stable while hardening answer quality, token sustainability, citation safety, and eval observability.

| Area | Result |
| --- | --- |
| Config | `src/config/env.ts` now defines `SOCRATES_MAX_CONTEXT_TOKENS`, `SOCRATES_MAX_HISTORY_TURNS`, `SOCRATES_RETRIEVAL_TOP_K`, `SOCRATES_RERANK_TOP_K`, `SOCRATES_MAX_CITATIONS`, and `SOCRATES_MAX_OUTPUT_TOKENS` with production-safe defaults and validation. |
| Evidence packing | `src/modules/socrates/evidence.ts` builds a compact final evidence pack, preserves selected-object evidence first, caps history, trims excerpts, enforces source diversity, and drops lower-ranked evidence when the context budget is exceeded. |
| Prompt path | `SocratesService.streamAnswer` and `answerForEval` use Socrates-specific retrieval/rerank/history/output/citation budgets instead of hardcoded constants or generic retrieval limits. |
| Citation/open-target safety | Persisted citations are capped after backend validation against the final evidence set. Open-targets are validated against accepted citations and project/client safety before persistence or eval response. |
| Telemetry | Streaming answers emit audit payload fields for intent, page context, raw/reranked/final evidence counts, citation/open-target counts, dropped citation/open-target counts, estimated tokens, latencies, truncation reason, and model. Part 3 added the nullable `socrates_messages.answer_payload_json` migration for validated structured answer persistence. |
| Evals | Socrates eval JSON and Markdown reports now expose token/budget telemetry. Unit tests cover context-budget truncation, selected-object preservation, and defensive token estimation. |

## Module Ownership Contracts

### `auth`

| Field | Contract |
| --- | --- |
| Actual paths | `src/modules/auth/routes.ts`, `src/modules/auth/service.ts`, `src/app/auth.ts` |
| Purpose | Owns signup, login, token refresh, logout, `/me`, JWT authentication, refresh token persistence, and workspace-role helpers. |
| Route files | `src/modules/auth/routes.ts` mounted at `/v1/auth` |
| Schema files | Inline Zod schemas in `routes.ts` |
| Service files | `src/modules/auth/service.ts` |
| Authz helpers | `src/app/auth.ts` exports `authGuard`, `internalAuthGuard`, `blockClientInternalAccess`, `requireAuth`, `requireWorkspaceRole`, `requireManager` |
| Public API routes | `POST /v1/auth/signup`, `POST /v1/auth/login`, `POST /v1/auth/refresh`, `POST /v1/auth/logout`, `GET /v1/auth/me` |
| Key service methods | `signup`, `login`, `refresh`, `logout`, `getMe` |
| Read models owned | Safe authenticated user payload returned by `/me` and auth responses |
| Mutations owned | Organization/user creation, refresh token create/rotate/revoke |
| Database models touched | `Organization`, `User`, `RefreshToken`, `AuditEvent` |
| Jobs emitted | None |
| Jobs consumed | None |
| Audit events emitted | Signup/login/logout-style auth events through `AuditService` where implemented |
| Cross-feature side effects | Establishes org/user identity and default role for every internal module |
| Tests covering it | `tests/routes.test.ts` and auth-dependent route tests |
| Docs covering it | `auth.md`, `API_SPEC.md`, `ROLE_CAPABILITIES.md`, `FRONTEND_CONTRACT.md` |
| Known risks/gaps | Route schemas are inline rather than in a module schema file; acceptable for Day 1, but Day 2 should audit refresh-token rotation and production cookie/header policy. |

### `projects`

| Field | Contract |
| --- | --- |
| Actual paths | `src/modules/projects/routes.ts`, `src/modules/projects/service.ts` |
| Purpose | Owns project create/list/detail and the central project access helpers used by most modules. |
| Route files | `src/modules/projects/routes.ts` |
| Schema files | Inline Zod schemas in `routes.ts` |
| Service files | `src/modules/projects/service.ts` |
| Authz helpers | `ProjectService.ensureProjectAccess`, `ProjectService.ensureProjectManager` |
| Public API routes | `POST /v1/projects`, `GET /v1/projects`, `GET /v1/projects/:projectId` |
| Key service methods | `createProject`, `listProjects`, `getProject`, `ensureProjectAccess`, `ensureProjectManager`; membership-specific methods are documented under `memberships` |
| Read models owned | Project list/detail payload |
| Mutations owned | Project creation and initial manager membership creation |
| Database models touched | `Project`, `ProjectMember`, `User`, `AuditEvent` |
| Jobs emitted | Dashboard refresh after project creation |
| Jobs consumed | None |
| Audit events emitted | Project creation |
| Cross-feature side effects | Project access is the shared gate for documents, brain, dashboard, Socrates, communications, client shares, and project ops |
| Tests covering it | `tests/routes.test.ts`, downstream service tests |
| Docs covering it | `API_SPEC.md`, `ROLE_CAPABILITIES.md`, `FRONTEND_CONTRACT.md` |
| Known risks/gaps | Project-level access is service-owned and heavily reused. Day 2 should verify every route calls project access through the canonical service path. |

### `memberships`

| Field | Contract |
| --- | --- |
| Actual paths | No standalone `src/modules/memberships` implementation exists; membership ownership lives in `src/modules/projects/service.ts`, `src/modules/projects/routes.ts`, and Prisma `ProjectMember`. |
| Purpose | Defines project-scoped user access and project role behavior for manager/dev/client membership checks. |
| Route files | `src/modules/projects/routes.ts` exposes membership reads and manager mutations. |
| Schema files | Inline Zod schemas in `src/modules/projects/routes.ts`. |
| Service files | `src/modules/projects/service.ts` is the canonical owner for Day 1. |
| Authz helpers | `ProjectService.ensureProjectAccess`, `ProjectService.ensureProjectManager`. |
| Public API routes | `GET /v1/projects/:projectId/members`, `POST /v1/projects/:projectId/members`, `PATCH /v1/projects/:projectId/members/:memberId`. |
| Key service methods | `getMembers`, `addMember`, `updateMember`, `ensureProjectAccess`, `ensureProjectManager`. |
| Read models owned | Sanitized project member list/add/update payloads; user sub-objects include only `id`, `email`, `displayName`, `jobTitle`, and `isActive`. |
| Mutations owned | Initial manager membership during project creation, add/reactivate existing same-org user, update role metadata/allocation/capacity/active state. |
| Database models touched | `ProjectMember`, `User`, `Project`, `AuditEvent`. |
| Jobs emitted | Dashboard refresh after member add/update/deactivate/reactivate. |
| Jobs consumed | None. |
| Audit events emitted | `project_member_added`, `project_member_updated`, `project_member_deactivated`, `project_member_reactivated`, plus project creation for initial manager membership. |
| Cross-feature side effects | Membership checks gate internal access to documents, brain, dashboard, Socrates, communications, client shares, and project ops. |
| Tests covering it | `tests/project-service.test.ts`, `tests/routes.test.ts`, and downstream authz tests. |
| Docs covering it | `ROLE_CAPABILITIES.md`, `API_SPEC.md`, `FRONTEND_CONTRACT.md`, this contract. |
| Known risks/gaps | Membership is conceptual rather than a standalone module, by design for this hardening pass. If membership behavior grows beyond add/update/list/access checks, extract a `MembershipService`. |

### `documents`

| Field | Contract |
| --- | --- |
| Actual paths | `src/modules/documents/routes.ts`, `src/modules/documents/schemas.ts`, `src/modules/documents/service.ts`, parser/storage/embedding libs |
| Purpose | Owns immutable source document upload, parsing, chunking, embedding, document viewer, anchors, search, provenance, message evidence, and document reprocess. |
| Route files | `src/modules/documents/routes.ts` |
| Schema files | `src/modules/documents/schemas.ts` |
| Service files | `src/modules/documents/service.ts` |
| Authz helpers | Uses `ProjectService.ensureProjectAccess`; manager-only upload/reprocess is route/service enforced |
| Public API routes | `POST /v1/projects/:projectId/documents/upload`, `GET /v1/projects/:projectId/documents`, `GET /v1/projects/:projectId/documents/:documentId`, `GET /v1/projects/:projectId/documents/:documentId/view`, `GET /v1/projects/:projectId/documents/:documentId/anchors/:anchorId`, `GET /v1/projects/:projectId/documents/:documentId/search`, `GET /v1/projects/:projectId/documents/:documentId/anchors/:anchorId/provenance`, `POST /v1/projects/:projectId/documents/:documentId/reprocess` |
| Key service methods | `uploadFile`, `listDocuments`, `getDocument`, `getViewerPayload`, `getAnchor`, `searchDocument`, `getAnchorProvenance`, `getMessageEvidence`, `reprocess`, `processDocumentVersion`, `chunkDocumentVersion`, `embedDocumentChunks` |
| Read models owned | Document list/detail, viewer payload, anchor payload, search result, provenance bundle, message evidence payload |
| Mutations owned | Document/version creation, parse status, sections, chunks, embeddings, job-run records |
| Database models touched | `Document`, `DocumentVersion`, `DocumentSection`, `DocumentChunk`, `CommunicationMessage`, `CommunicationThread`, `JobRun`, `AuditEvent` |
| Jobs emitted | `parse_document`, `chunk_document`, `embed_document_chunks`, `generate_source_package` |
| Jobs consumed | `parse_document`, `chunk_document`, `embed_document_chunks` |
| Audit events emitted | Upload, reprocess, parse/index lifecycle events where implemented |
| Cross-feature side effects | Successful embedding queues Product Brain source package generation; viewer/provenance feeds Socrates, Live Doc, Client Portal, and communication-origin answers |
| Tests covering it | `tests/document-service.test.ts`, `tests/chunking.test.ts`, `tests/routes.test.ts` |
| Docs covering it | `feature1.md`, `feature3.md`, `API_SPEC.md`, `DATA_MODEL.md`, `FRONTEND_CONTRACT.md` |
| Known risks/gaps | Multipart route necessarily contains upload parsing and buffer materialization inline. This is acceptable but should receive file-size/storage failure smoke tests in Day 6. |

### `brain`

| Field | Contract |
| --- | --- |
| Actual paths | `src/modules/brain/routes.ts`, `src/modules/brain/schemas.ts`, `src/modules/brain/service.ts` |
| Purpose | Owns source package, clarified brief, brain graph, Product Brain artifact generation, current Product Brain reads, versions, and graph reads. |
| Route files | `src/modules/brain/routes.ts` |
| Schema files | `src/modules/brain/schemas.ts` |
| Service files | `src/modules/brain/service.ts` |
| Authz helpers | Uses project access; rebuild route requires manager |
| Public API routes | `POST /v1/projects/:projectId/brain/rebuild`, `GET /v1/projects/:projectId/brain/current`, `GET /v1/projects/:projectId/brain/versions`, `GET /v1/projects/:projectId/brain/graph/current` |
| Key service methods | `rebuild`, `getCurrentBrain`, `getBrainVersions`, `getCurrentGraph`, `generateSourcePackage`, `generateClarifiedBrief`, `generateBrainGraph`, `generateProductBrain` |
| Read models owned | Current Product Brain, versions list, graph payload |
| Mutations owned | `ArtifactVersion` creation for source package/brief/graph/product brain, graph materialization |
| Database models touched | `ArtifactVersion`, `BrainNode`, `BrainEdge`, `BrainSectionLink`, `Document*`, `JobRun`, `AuditEvent` |
| Jobs emitted | `generate_source_package`, `generate_clarified_brief`, `generate_brain_graph`, `generate_product_brain`, `generate_live_doc` |
| Jobs consumed | Same generation jobs except `generate_live_doc` is consumed by `live-doc` |
| Audit events emitted | Brain rebuild/generation lifecycle |
| Cross-feature side effects | Product Brain generation queues Live Doc generation; current truth feeds Socrates, Dashboard, Client Portal, and change application |
| Tests covering it | `tests/brain-service.test.ts`, Socrates evals |
| Docs covering it | `feature1.md`, `API_SPEC.md`, `DATA_MODEL.md`, `FRONTEND_CONTRACT.md` |
| Known risks/gaps | The generation chain is service-owned and idempotency-keyed. Product Brain generation now sends compact, truncated artifact context to the model instead of unbounded source/graph/change dumps while preserving full stored artifacts for signatures and fallback generation. Day 5 should verify worker/inline handler parity for every generation job. |

### `changes`

| Field | Contract |
| --- | --- |
| Actual paths | `src/modules/changes/routes.ts`, `src/modules/changes/schemas.ts`, `src/modules/changes/service.ts` |
| Purpose | Owns change proposals, manager acceptance/rejection, system proposal creation, and accepted-change application as the truth mutation gate. |
| Route files | `src/modules/changes/routes.ts` |
| Schema files | `src/modules/changes/schemas.ts` |
| Service files | `src/modules/changes/service.ts` |
| Authz helpers | Routes require manager for create/accept/reject and manager/dev for read; service uses project access/manager checks |
| Public API routes | `GET /v1/projects/:projectId/change-proposals`, `POST /v1/projects/:projectId/change-proposals`, `GET /v1/projects/:projectId/change-proposals/:proposalId`, `POST /v1/projects/:projectId/change-proposals/:proposalId/accept`, `POST /v1/projects/:projectId/change-proposals/:proposalId/reject` |
| Key service methods | `list`, `get`, `create`, `createOrUpdateSystemProposal`, `accept`, `reject`, `applyAcceptedProposal` |
| Read models owned | Proposal list/detail |
| Mutations owned | Proposal create/update/status transitions, accepted truth application links |
| Database models touched | `SpecChangeProposal`, `SpecChangeLink`, `DecisionRecord`, `ArtifactVersion`, `BrainNode`, `BrainSectionLink`, `LiveDocSectionRevision`, `JobRun`, `AuditEvent` |
| Jobs emitted | `apply_accepted_change`, `generate_live_doc`, dashboard refresh |
| Jobs consumed | `apply_accepted_change` |
| Audit events emitted | Proposal create/accept/reject/apply |
| Cross-feature side effects | Accepted proposals update Product Brain/current truth, regenerate Live Doc, affect viewer overlays, Socrates retrieval, and dashboard snapshots |
| Tests covering it | `tests/change-proposal-service.test.ts`, `tests/launch_gate_communication_truth.e2e.test.ts` |
| Docs covering it | `feature1.md`, `feature2.md`, `feature3.md`, `feature5.md`, `API_SPEC.md` |
| Known risks/gaps | This is the highest-integrity truth gate. Day 4 should re-audit every communication-derived proposal path against this service. |

### `live-doc`

| Field | Contract |
| --- | --- |
| Actual paths | `src/modules/live-doc/routes.ts`, `src/modules/live-doc/schemas.ts`, `src/modules/live-doc/service.ts` |
| Purpose | Owns the PRD/SRS-backed current Live Doc layer, primary source selection, section draft edits, review comments, edit history, section provenance, diagrams, and artifact fallback refresh. |
| Route files | `src/modules/live-doc/routes.ts` |
| Schema files | `src/modules/live-doc/schemas.ts` |
| Service files | `src/modules/live-doc/service.ts` |
| Authz helpers | Internal manager/dev only via route role checks plus project access in service |
| Public API routes | `GET /v1/projects/:projectId/live-doc/current`, `GET /v1/projects/:projectId/live-doc/source`, `POST /v1/projects/:projectId/live-doc/source`, `PATCH /v1/projects/:projectId/live-doc/sections/:sectionKey`, `GET /v1/projects/:projectId/live-doc/comments`, `POST /v1/projects/:projectId/live-doc/comments`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/history`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/provenance`, `POST /v1/projects/:projectId/live-doc/diagrams/generate` |
| Key service methods | `getCurrent`, `patchSection`, `listComments`, `createComment`, `getSectionHistory`, `getSectionProvenance`, `generateDiagram`, `refreshCurrentArtifact` |
| Read models owned | PRD-backed Live Doc current payload, primary source payload, comments, history, provenance, diagram response |
| Mutations owned | Live Doc artifact refresh, drafts, comments, revisions, proposal-linked draft state |
| Database models touched | `ArtifactVersion`, `LiveDocSectionDraft`, `LiveDocComment`, `LiveDocSectionRevision`, `SpecChangeProposal`, `AuditEvent` |
| Jobs emitted | Dashboard refresh and proposal-related jobs indirectly; direct Live Doc refresh is consumed as `generate_live_doc` |
| Jobs consumed | `generate_live_doc` |
| Audit events emitted | Live Doc draft/comment/refresh events |
| Cross-feature side effects | First uploaded/generated PRD/SRS can set the primary source; draft edits can create proposals; accepted proposals create current-layer overlays on `doc:<documentSectionId>`; Socrates `live_doc` context cites Live Doc sections and original document sections |
| Tests covering it | `tests/live-doc-service.test.ts`, Socrates evals |
| Docs covering it | `feature3.md`, `feature2.md`, `API_SPEC.md`, `FRONTEND_CONTRACT.md` |
| Known risks/gaps | Diagram generation is intentionally ephemeral. Day 3 should verify citation/open-target behavior for Live Doc sections after frontend integration. |

### `socrates`

| Field | Contract |
| --- | --- |
| Actual paths | `src/modules/socrates/routes.ts`, `src/modules/socrates/schemas.ts`, `src/modules/socrates/service.ts`, `src/lib/retrieval/*` |
| Purpose | Owns Socrates sessions, page context, selected refs, suggestions, streaming answers, history, citations, open targets, and eval answer path. |
| Route files | `src/modules/socrates/routes.ts` |
| Schema files | `src/modules/socrates/schemas.ts` |
| Service files | `src/modules/socrates/service.ts` |
| Authz helpers | Uses project access in service; routes are authenticated |
| Public API routes | `POST /v1/projects/:projectId/socrates/sessions`, `PATCH /v1/projects/:projectId/socrates/sessions/:sessionId/context`, `GET /v1/projects/:projectId/socrates/sessions/:sessionId/suggestions`, `POST /v1/projects/:projectId/socrates/sessions/:sessionId/messages/stream`, `GET /v1/projects/:projectId/socrates/sessions/:sessionId/messages` |
| Key service methods | `createSession`, `patchContext`, `getSuggestions`, `precomputeSuggestions`, `streamAnswer`, `getHistory`, `answerForEval` |
| Read models owned | Session/context payload, suggestions, answer stream events, history |
| Mutations owned | Session create/update, message/citation/open-target persistence, suggestion cache |
| Database models touched | `SocratesSession`, `SocratesMessage`, `SocratesCitation`, `SocratesOpenTarget`, `SocratesSuggestion`, retrieval source tables |
| Jobs emitted | None currently visible for suggestions; job name exists and handler consumes direct calls |
| Jobs consumed | `precompute_socrates_suggestions` |
| Audit events emitted | Session/message events where implemented |
| Cross-feature side effects | Reads from accepted truth, original docs/messages, Live Doc, dashboard context; must not mutate truth |
| Tests covering it | `tests/socrates-*.test.ts`, `tests/socrates-routes.test.ts`, `evals/socrates/*` |
| Docs covering it | `feature2.md`, `SOCRATES_RAG_SPEC.md`, `PAGES_AND_CONTEXT.md`, `EVALS.md` |
| Known risks/gaps | SSE route intentionally bypasses JSON envelope. Day 3 should stress disconnect/retry behavior and ensure no internal-only citations leak to client contexts. |

### `dashboard`

| Field | Contract |
| --- | --- |
| Actual paths | `src/modules/dashboard/routes.ts`, `src/modules/dashboard/schemas.ts`, `src/modules/dashboard/service.ts`, `src/lib/dashboard/refresh.ts` |
| Purpose | Owns general/project dashboard snapshots, project team summary, refresh orchestration, and minimal summary integration from communications and project ops. |
| Route files | `src/modules/dashboard/routes.ts` |
| Schema files | `src/modules/dashboard/schemas.ts` |
| Service files | `src/modules/dashboard/service.ts` |
| Authz helpers | General dashboard manager-only; project dashboard/team summary via project access |
| Public API routes | `GET /v1/dashboard/general`, `GET /v1/projects/:projectId/dashboard`, `GET /v1/projects/:projectId/team-summary`, `POST /v1/projects/:projectId/dashboard/refresh` |
| Key service methods | `getGeneralDashboard`, `getProjectDashboard`, `getProjectTeamSummary`, `refreshProjectDashboard`, `refreshSnapshotJob` |
| Read models owned | General dashboard, project dashboard, team summary |
| Mutations owned | `DashboardSnapshot` upsert/refresh |
| Database models touched | `DashboardSnapshot`, `Project`, `ProjectMember`, docs/brain/comms/project-ops source tables |
| Jobs emitted | `refresh_dashboard_snapshot` through helper producers |
| Jobs consumed | `refresh_dashboard_snapshot` |
| Audit events emitted | Dashboard refresh events where implemented |
| Cross-feature side effects | Receives refresh requests from documents, brain, changes, communications, Live Doc, Feature 7, and Feature 8 |
| Tests covering it | `tests/dashboard-service.test.ts`, project-ops tests |
| Docs covering it | `feature4.md`, `API_SPEC.md`, `FRONTEND_CONTRACT.md` |
| Known risks/gaps | Day 6 should run launch-loop smoke with multiple producers refreshing dashboard to confirm no refresh storm or stale snapshot behavior. |

### `communications`

| Field | Contract |
| --- | --- |
| Actual paths | `src/modules/communications/*` |
| Purpose | Owns connector lifecycle, OAuth/webhooks, sync, manual import, normalization, message ingestion, indexing, timeline, insights, review queue, and communication-derived proposals. |
| Route files | `src/modules/communications/communications.routes.ts` |
| Schema files | `src/modules/communications/schemas.ts` |
| Service files | `communications.service.ts`, `connectors.service.ts`, `sync.service.ts`, `message-ingestion.service.ts`, `message-indexing.service.ts`, `message-insights.service.ts`, `thread-insights.service.ts`, `timeline.service.ts`, `communication-proposals.service.ts`, `impact-resolver.service.ts`, `message-normalizer.service.ts`, `communication-truth-policy.ts` |
| Authz helpers | `src/modules/communications/authz.ts`; manager-only communication mutations also use route-level `requireManager` |
| Public API routes | OAuth callbacks, provider webhooks, connector list/readiness/detail/update/connect/sync/revoke/sync-runs, project job-runs, manual import, timeline, thread/message detail, insight list/detail/classify/ignore/proposal, review queue |
| Key service methods | `importManualBatch`, connector `connect/update/revoke/handleOAuthCallback/handleWebhook`, sync `queueSync/runSyncJob`, ingestion `ingestNormalizedBatch`, indexing `runIndexJob`, insights `classifyMessage/classifyThread/autoCreateProposal`, `evaluateCommunicationTruthPolicy`, timeline reads |
| Read models owned | Credential-safe connector payloads, provider readiness matrix, sync runs, sanitized project job-runs, timeline, thread detail, message detail, insight/review payloads |
| Mutations owned | Connector records, OAuth state, sync runs, normalized threads/messages/revisions/attachments/chunks, insights, proposal links |
| Database models touched | `CommunicationConnector`, `CommunicationSyncRun`, `OAuthState`, `ProviderWebhookEvent`, `CommunicationThread`, `CommunicationMessage`, `CommunicationMessageRevision`, `CommunicationAttachment`, `CommunicationMessageChunk`, `MessageInsight`, `ThreadInsight`, `SpecChangeProposal`, `AuditEvent`, `JobRun` |
| Jobs emitted | `sync_communication_connector`, `ingest_communication_batch` when future producers enqueue normalized batches, `index_communication_message`, `classify_message_insight`, `classify_thread_insight`, `generate_change_proposal_from_insight` |
| Jobs consumed | Same jobs through the shared job handler factory |
| Audit events emitted | Connector lifecycle, sync, timeline access, indexing, classification, proposal conversion |
| Cross-feature side effects | Insight proposals feed `changes` only after backend truth-policy eligibility; ignored insights and proposal lifecycle changes refresh dashboard review pressure; accepted proposals update Product Brain/Live Doc/Dashboard/Socrates; message evidence feeds viewer/provenance |
| Tests covering it | `tests/communications-service.test.ts`, `tests/communication-providers.test.ts`, `tests/communication-insights.service.test.ts`, `tests/communications-schemas.test.ts`, `tests/launch_gate_communication_truth.e2e.test.ts`, message evals |
| Docs covering it | `feature5.md`, `FIREFLIES_INTEGRATION.md`, `COMMUNICATION_CONNECTORS_RUNBOOK.md`, `API_SPEC.md` |
| Known risks/gaps | Day 4 policy hardening is implemented: classifier refs are candidate-bound, same-body/state classifications do not overwrite history, review-only insight types do not auto-promote, and thread-derived proposals preserve all source messages. Day 5 adds provider readiness, credential-safe connector DTOs, deterministic manual-import attachment ids, sync cursor safety tests, manager-only sanitized project job-runs, job policy attempts/backoff, and production inline-mode rejection. Fireflies.ai manual transcript import is part of the communication evidence path; Fireflies dry-run/mock provider smoke is diagnostic only, API webhook sync requires explicit connector scoping, capped/full Fireflies provider pages persist a continuation cursor instead of skipping evidence, and live Fireflies GraphQL sync/webhook proof remains provider-credential and staging-infra gated unless `npm run smoke:connectors:fireflies:http` exercises the full-proof checklist and passes with `canBeUsedForFirefliesLaunchProof=true`. `ingest_communication_batch` now validates provider batch payload shape and routes multi-thread batches by message `providerThreadId`, but it still has no visible producer and remains intentionally future/deferred until a batch producer is added. |

### `client-view`

| Field | Contract |
| --- | --- |
| Actual paths | `src/modules/client-view/*` |
| Purpose | Owns manager-created client shares, token hashing/rotation/revocation, and public token-scoped client-safe projections. |
| Route files | `src/modules/client-view/client-view.routes.ts` |
| Schema files | `src/modules/client-view/client-view.schemas.ts` |
| Service files | `client-shares.service.ts`, `client-view.service.ts`, `client-view.projections.ts`, `client-share-token.ts` |
| Authz helpers | Manager share routes use `internalAuthGuard` + `requireManager`; public client routes use token resolution |
| Public API routes | `GET/POST /v1/projects/:projectId/client-shares`, `GET/PATCH /v1/projects/:projectId/client-shares/:shareId`, `POST /rotate-token`, `POST /revoke`, `GET /v1/client/:token/bootstrap`, `project-summary`, `brain`, `brain/graph`, `documents`, document viewer/anchor/search/provenance |
| Key service methods | Shares: `listShares`, `createShare`, `getShare`, `updateShare`, `rotateToken`, `revokeShare`, `resolveShareByToken`; client view: `getBootstrap`, `getProjectSummary`, `getBrain`, `getGraph`, `listDocuments`, `getDocumentView`, `getAnchor`, `searchDocument`, `getProvenance` |
| Read models owned | Client-safe bootstrap, project summary, brain, graph, documents, viewer, provenance |
| Mutations owned | Share create/update/rotate/revoke |
| Database models touched | `ProjectClientShare`, `Project`, `Document*`, `ArtifactVersion`, `BrainNode`, `AuditEvent` |
| Jobs emitted | None |
| Jobs consumed | None |
| Audit events emitted | Share create/update/rotate/revoke/resolve events where implemented |
| Cross-feature side effects | Reads accepted Product Brain/docs through client-safe filters; must not expose communications/project ops/internal dashboard |
| Tests covering it | `tests/client-view.test.ts`, `tests/routes.test.ts` |
| Docs covering it | `feature6.md`, `API_SPEC.md`, `FRONTEND_CONTRACT.md` |
| Known risks/gaps | Public token routes intentionally do not use JWT auth. They resolve only by hashed share token and must stay projection-filtered. |

### `project-ops`

| Field | Contract |
| --- | --- |
| Actual paths | `src/modules/project-ops/*` |
| Purpose | Owns Feature 7 project ops and Feature 8 automation: meetings, deadlines, financial summaries, subscriptions, recurring series, calendar connections/sync, cost entries, rollups, renewals, and ops summaries. |
| Route files | `src/modules/project-ops/routes.ts` |
| Schema files | `src/modules/project-ops/schemas.ts` |
| Service files | `service.ts`, `recurring.service.ts`, `calendar-connections.service.ts`, `cost-entries.service.ts`, `rollups.service.ts` |
| Authz helpers | `src/modules/project-ops/authz.ts`; manager mutates, manager/dev read, client blocked |
| Public API routes | `/v1/calendar`, meetings CRUD, deadlines CRUD, financials get/put, subscriptions CRUD, event-series CRUD/materialize, calendar connection connect/callback/sync/revoke/sync-runs, cost entries CRUD, financial breakdown, renewals, ops summary |
| Key service methods | `ProjectOpsService` CRUD/calendar/summary methods, `RecurringService` series/materialise methods, `CalendarConnectionsService` connect/sync methods, `CostEntriesService` CRUD, `RollupsService` breakdown/renewals/summary |
| Read models owned | Calendar grouped payload, meeting/deadline/subscription/financial payloads, recurrence, sync runs, cost ledger, rollups, renewals, ops summary |
| Mutations owned | Project events/deadlines/financials/subscriptions/series/connections/sync runs/cost entries |
| Database models touched | `ProjectEvent`, `ProjectDeadline`, `ProjectFinancialSummary`, `ProjectSubscription`, `ProjectEventSeries`, `ProjectCalendarConnection`, `ProjectCalendarSyncRun`, `ProjectCostEntry`, `AuditEvent`, `JobRun` |
| Jobs emitted | `refresh_dashboard_snapshot`, `sync_calendar_connection` |
| Jobs consumed | `sync_calendar_connection`; recurrence materialization is synchronous service work today |
| Audit events emitted | Project ops CRUD, recurrence, calendar connection/sync, cost-entry events |
| Cross-feature side effects | Dashboard refresh and operational context; no Product Brain truth mutation and no client exposure by default |
| Tests covering it | `tests/project-ops.service.test.ts`, `tests/feature8-project-ops.test.ts`, `tests/dashboard-service.test.ts` |
| Docs covering it | `feature7.md`, `feature8.md`, `API_SPEC.md`, `FRONTEND_CONTRACT.md`, `ROLE_CAPABILITIES.md` |
| Known risks/gaps | `materialiseOccurrences` is synchronous and not represented by a formal worker job. This is acceptable at current scale but should be reviewed on Day 5 if recurrence volume grows. |

### `audit`

| Field | Contract |
| --- | --- |
| Actual paths | `src/modules/audit/service.ts` |
| Purpose | Owns append-only audit event persistence used by all modules. |
| Route files | None |
| Schema files | None |
| Service files | `src/modules/audit/service.ts` |
| Authz helpers | None |
| Public API routes | None |
| Key service methods | `record` |
| Read models owned | None |
| Mutations owned | `AuditEvent` create |
| Database models touched | `AuditEvent` |
| Jobs emitted | None |
| Jobs consumed | None |
| Audit events emitted | N/A; it writes events for other modules |
| Cross-feature side effects | Shared observability and accountability surface |
| Tests covering it | Indirect through service tests |
| Docs covering it | `DATA_MODEL.md`, feature docs |
| Known risks/gaps | No audit-read/admin API is launch-required. Day 7 should verify sensitive payloads do not store secrets. |

### `jobs/workers`

| Field | Contract |
| --- | --- |
| Actual paths | `src/lib/jobs/types.ts`, `src/lib/jobs/keys.ts`, `src/lib/jobs/queue.ts`, `src/worker.ts`, `src/setup-context.ts`, `src/lib/dashboard/refresh.ts` |
| Purpose | Owns job names, idempotency keys, BullMQ/inline dispatch, worker registration, and local inline execution. |
| Route files | None |
| Schema files | None |
| Service files | Dispatcher classes in `queue.ts`; job handlers are registered in `worker.ts` and `setup-context.ts` |
| Authz helpers | N/A |
| Public API routes | N/A |
| Key service methods | `InlineJobDispatcher.enqueue`, `BullMqDispatcher.enqueue`, `registerWorker` |
| Read models owned | `JobRun` status records are written by producers/services |
| Mutations owned | Queue enqueue and telemetry; services own `JobRun` records |
| Database models touched | `JobRun` indirectly |
| Jobs emitted | All jobs via module services |
| Jobs consumed | Worker consumes registered handlers |
| Audit events emitted | Worker telemetry logs/metrics; service-specific audit events |
| Cross-feature side effects | Async backbone for documents, brain, Live Doc, changes, dashboard, communications, and calendar sync |
| Tests covering it | Indirect through inline mode service tests |
| Docs covering it | `ENV_AND_DEPLOYMENT.md`, this document |
| Known risks/gaps | Handler maps now share `createJobHandlers`. `src/lib/jobs/policy.ts` centralizes attempts/backoff/heavy-job metadata and production rejects `QUEUE_MODE=inline`. `ingest_communication_batch` has a handler but still lacks an active producer; it is documented as future/deferred rather than removed. |

## Route Thinness Findings

| Route group | Classification | Finding | Day 1 action |
| --- | --- | --- | --- |
| `auth/routes.ts` | Thin | Inline Zod schemas and response mapping; delegates to `AuthService`. | No code change. Consider moving schemas only if auth grows. |
| `projects/routes.ts` | Thin | Inline schemas and service delegation. | No code change. |
| `documents/routes.ts` | Acceptable inline | Multipart upload route handles content-type split, file extraction, field parsing, and buffer materialization before delegating to `DocumentService`. | No code change; document as intentionally route-owned transport parsing. |
| `brain/routes.ts` | Thin | Routes validate params, enforce manager on rebuild, delegate to service. | No code change. |
| `changes/routes.ts` | Thin | Routes enforce role and delegate proposal operations to service. | No code change. |
| `socrates/routes.ts` | Acceptable inline | SSE stream route intentionally returns outside standard JSON envelope and delegates lifecycle to `SocratesService.streamAnswer`. | No code change; document streaming exception. |
| `dashboard/routes.ts` | Thin | Routes validate query/params and delegate to dashboard service. | No code change. |
| `live-doc/routes.ts` | Thin | Routes enforce manager/dev and delegate to Live Doc service. | No code change. |
| `communications.routes.ts` | Acceptable inline / Day 5 hardened | OAuth callbacks and webhooks perform provider-specific HTTP response handling in routes; protected internal routes delegate to services. Public webhook routes are unauthenticated by design and rely on service verification. Connector readiness and sanitized job-run visibility are service-owned. | Day 5 added provider readiness and job-run routes plus provider/webhook/sync tests; live-provider E2E remains a staging smoke item. |
| `client-view.routes.ts` | Acceptable inline | Public token routes catch token resolution failures and map to 404; manager share routes delegate to service. | No code change. Day 7 should recheck client-safe errors and no-leak behavior. |
| `project-ops/routes.ts` | Acceptable inline / flagged for size | Feature 7/8 CRUD routes are thin schema/auth/service delegation. Calendar OAuth callback routes are unauthenticated provider transport endpoints using signed `state` in `CalendarConnectionsService`. | No code change. Day 5 can split routes by subdomain and add provider callback contract tests. |

## Service Ownership Findings

| Area | Finding | Risk | Disposition |
| --- | --- | --- | --- |
| Worker registration | `src/worker.ts` and `src/setup-context.ts` use shared `createJobHandlers`. | Handler drift risk is reduced; future jobs must be added to the shared factory and handler parity test. | Keep `tests/job-handlers.test.ts` in the release gate. |
| Batch ingestion job | `JobNames.ingestCommunicationBatch` and `jobKeys.ingestCommunicationBatch` exist and have a shared handler through `MessageIngestionService.runIngestBatchJob`, but no visible producer currently enqueues it. | Future producers can enqueue safely, but unused job surface can still confuse ownership. | Intentional deferred surface; do not enqueue it until a real producer is added. |
| Recurrence materialization | `RecurringService.materialiseOccurrences` runs synchronously on create/update/reactivation; no `materialize_recurring_events` job exists. | Large recurrence windows could make manager mutations slow. | Keep synchronous for current bounded `MAX_MATERIALISE=200`; add worker only after load testing proves need. |
| Connector webhooks | Provider webhooks are intentionally unauthenticated route endpoints and rely on service verification. | Live provider configuration may expose provider-specific edge cases not covered by deterministic fixtures. | Fixture tests cover Slack signature/dedupe, Microsoft validationToken, and WhatsApp challenge/signature/status-only behavior; live-provider staging smoke remains Day 6/infra. |
| `npm ci` audit | Dependency audit was remediated after Day 1 by upgrading `@fastify/jwt`, `bullmq`, `uuid`, and affected transitive XML/URI packages. | Major auth dependency upgrade can regress token verification if not gated. | `npm audit` now reports 0 vulnerabilities; keep auth route tests in every release gate. |
| DB env | `npx prisma validate` fails without `DATABASE_URL`. | Local baseline cannot prove Prisma config without DB env. | DB owner handoff. |

No obvious small route/service boundary issue was safe enough to patch without expanding Day 1 beyond documentation and ownership.

## Cross-Feature Side Effect Map

| Flow | Producer | Consumer/job | Idempotency key | Audit event | Dashboard impact | Truth/provenance impact | Client-safety impact |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Document upload | `DocumentService.uploadFile` | `parse_document` | `parse:{documentVersionId}:{parseRevision}` | Upload/job events | Readiness and project dashboard affected after processing | New immutable source evidence; no accepted truth until brain/review flow | Client can see only shared documents |
| Document reprocess | `DocumentService.reprocess` | `parse_document` then chunk/embed/source package | `parse:{documentVersionId}:{parseRevision}` | Reprocess/job events | Viewer and dashboard readiness affected | New parse revision affects source evidence and future brain generation | Client-safe projections must continue filtering by share config |
| Parse/chunk/embed chain | `DocumentService.processDocumentVersion` | `chunk_document`, `embed_document_chunks`, `generate_source_package` | `chunk:*`, `embed:*`, `source-package:*` | Job lifecycle events | Project readiness/freshness affected | Chunks and embeddings become Socrates/retrieval inputs | Internal-only docs remain filtered |
| Brain rebuild | `BrainService.rebuild/generate*` | `generate_source_package`, `generate_clarified_brief`, `generate_brain_graph`, `generate_product_brain`, `generate_live_doc` | `source-package:*`, `clarified-brief:*`, `brain-graph:*`, `product-brain:*`, `live-doc:*` | Brain generation events | Dashboard freshness and Product Brain status affected | Accepted current truth artifacts update from current `ready|partial` document versions only; strict artifact schemas reject unknown AI fields | Client portal reads accepted and filtered projections only |
| Proposal accepted | `ChangeProposalService.accept` | `apply_accepted_change`, `generate_live_doc`, dashboard refresh | `apply-change:{proposalId}`, `live-doc:{projectId}:*` | Proposal accepted/applied | Project dashboard and general summaries affected | Product Brain/current truth changes; viewer overlays and provenance links update | No unaccepted proposal leaks as truth |
| Communication import/sync | `CommunicationsService.importManualBatch`, `SyncService.runSyncJob` | `index_communication_message`, `classify_message_insight`, `classify_thread_insight`, `generate_change_proposal_from_insight` | `sync-connector:*` includes `syncRunId`, plus `index-message:*`, `classify-message:*`, `classify-thread:*`, `proposal-from-insight:*` | Sync/import/index/classify/proposal events | Communication summary affected | Insights remain non-truth until manager acceptance | Client portal must not expose internal messages/threads |
| Client share create/rotate/revoke | `ClientSharesService` | None | N/A | Share lifecycle events | None | No truth mutation | Public token access is filtered projection only |
| Feature 7 mutation | `ProjectOpsService` | `refresh_dashboard_snapshot` | `dashboard:{scope}:{target}:{signature}` | Meeting/deadline/financial/subscription events | Project/general ops summaries refresh | No Product Brain truth mutation | No client exposure by default |
| Feature 8 mutation/sync | `RecurringService`, `CalendarConnectionsService`, `CostEntriesService` | `sync_calendar_connection`, dashboard refresh | Calendar sync key in service, dashboard key | Series/calendar/cost events | Ops rollups and dashboard summaries refresh | No Product Brain truth mutation | No client exposure by default |
| Live Doc edit/proposal/accept | `LiveDocService.patchSection`, `ChangeProposalService.accept` | Proposal creation/update, `generate_live_doc` after acceptance | Proposal/live-doc keys | Draft/revision/proposal events | Dashboard affected after accepted truth changes | Drafts are not truth; accepted proposal regenerates Live Doc | Internal-only surface |
| Socrates session/context/suggestion | `SocratesService` | `precompute_socrates_suggestions` if enqueued by caller/future flow | No visible producer today | Session/message events where implemented | None directly | Reads truth/provenance; does not mutate truth | Role-safe filtering required, especially client contexts |

## Job Ownership and Idempotency Map

| Job | Owner | Producers | Worker handler | Inline handler | Payload | Idempotency key | Side effects/failure visibility | Tests |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `parse_document` | Documents | `DocumentService.uploadFile`, `reprocess` | `DocumentService.processDocumentVersion` | Same in `setup-context.ts` | `{ documentVersionId, parseRevision }` | `parse:{documentVersionId}:{parseRevision}` | Updates document version parse state, records `JobRun`, logs worker telemetry | `document-service`, routes |
| `chunk_document` | Documents | `processDocumentVersion` | `chunkDocumentVersion` | Same | `{ documentVersionId, parseRevision }` | `chunk:{documentVersionId}:{parseRevision}` | Creates sections/chunks and job records | `document-service`, `chunking` |
| `embed_document_chunks` | Documents | `chunkDocumentVersion` | `embedDocumentChunks` | Same | `{ documentVersionId, parseRevision }` | `embed:{documentVersionId}:{parseRevision}` | Writes embeddings, then queues source package | `document-service` |
| `generate_source_package` | Brain | Documents and brain rebuild chain | `BrainService.generateSourcePackage` | Same | `{ projectId }` | `source-package:{projectId}:{signature}` | Creates artifact from each document’s current `ready|partial` version, excludes superseded ready versions, queues clarified brief | `brain-service` |
| `generate_clarified_brief` | Brain | `generateSourcePackage` | `generateClarifiedBrief` | Same | `{ projectId }` | `clarified-brief:{projectId}:{sourceArtifactId}` | Creates artifact, queues graph | `brain-service` |
| `generate_brain_graph` | Brain | `generateClarifiedBrief` | `generateBrainGraph` | Same | `{ projectId }` | `brain-graph:{projectId}:{clarifiedBriefArtifactId}` | Creates graph artifact and materialized graph | `brain-service` |
| `generate_product_brain` | Brain | `generateBrainGraph` / rebuild | `generateProductBrain` | Same | `{ projectId }` | `product-brain:{projectId}:{signature}` | Creates current Product Brain, queues Live Doc | `brain-service`, evals |
| `generate_live_doc` | Live Doc | Brain product brain generation, accepted changes | `LiveDocService.refreshCurrentArtifact` | Same | `{ projectId, actorUserId?, proposalId?, reason? }` | `live-doc:{projectId}:{signature}` | Refreshes Live Doc artifact/history | `live-doc-service` |
| `apply_accepted_change` | Changes | `ChangeProposalService.accept` | `applyAcceptedProposal` | Same | `{ projectId, proposalId }` | `apply-change:{proposalId}` | Mutates accepted truth, queues Live Doc/dashboard | `change-proposal`, launch gate |
| `precompute_socrates_suggestions` | Socrates | No visible current producer | `SocratesService.precomputeSuggestions` | Same | `{ projectId, sessionId }` | `socrates-suggestions:{projectId}:{sessionId}` | Suggestion cache generation | `job-handlers` key coverage plus Socrates tests indirectly |
| `refresh_dashboard_snapshot` | Dashboard | Dashboard helper from many modules | `DashboardService.refreshSnapshotJob` | Same | `{ scope, orgId, projectId?, reason? }` | `dashboard:{scope}:{targetId}:{signature}` | Upserts dashboard snapshot; worker telemetry | `dashboard-service` |
| `sync_communication_connector` | Communications | `SyncService.queueSync`, connector OAuth/webhook flows | `SyncService.runSyncJob` | Same | `{ connectorId, projectId, syncType, syncRunId, idempotencyKey? }` | `sync-connector:{connectorId}:{syncType}:{cursorRunHash}` where the hash includes cursor/webhook context and `syncRunId` | Provider sync, ingestion, sync run status, telemetry | communications tests |
| `ingest_communication_batch` | Communications | No visible producer | `MessageIngestionService.runIngestBatchJob` via shared handler | Same shared handler | `NormalizedCommunicationBatch`, Zod-validated before dispatch | `ingest-batch:{connectorId}:{syncRunId}:{batchHash}` | Ingests normalized messages, queues indexing, refreshes dashboard; no producer today | `job-handlers` |
| `index_communication_message` | Communications | `MessageIngestionService` | `MessageIndexingService.runIndexJob` | Same | `{ messageId, idempotencyKey? }` | `index-message:{messageId}:{bodyHash}` | Chunks/embeds message, queues message classification | communications tests |
| `classify_message_insight` | Communications | `MessageIndexingService` | `MessageInsightsService.runClassificationJob` | Same | `{ projectId, messageId, idempotencyKey? }` | `classify-message:{messageId}:{bodyHash}` | Writes message insight, may queue thread classification/proposal | message evals, communications tests |
| `classify_thread_insight` | Communications | `MessageInsightsService` | `ThreadInsightsService.runClassificationJob` | Same | `{ projectId, threadId, idempotencyKey? }` | `classify-thread:{threadId}:{threadStateHash}` | Writes thread insight, may queue proposal | message evals, communications tests |
| `generate_change_proposal_from_insight` | Communications/Changes | Message/thread insight services | Message/thread `autoCreateProposal` dispatch | Same | `{ projectId, insightId? , threadInsightId? }` | `proposal-from-insight:{insightId}` | Creates system proposal subject to thresholds/dedupe | launch gate, message evals |
| `sync_calendar_connection` | Project Ops | `CalendarConnectionsService` | `CalendarConnectionsService.runSyncJob` | Same | `{ connectionId, projectId, syncType, syncRunId, idempotencyKey? }` | Service-generated sync key | Imports calendar events and refreshes dashboard | `feature8-project-ops` |
| `materialize_recurring_events` | Project Ops | Not defined in `JobNames` | Missing by design today | Missing | N/A | N/A | Recurrence materialization currently happens synchronously in `RecurringService.materialiseOccurrences` with bounded `MAX_MATERIALISE=200`. Treat as a Day 5 scaling decision, not a runnable job. | `feature8-project-ops` covers synchronous behavior |

Handler parity note: `src/worker.ts` and `src/setup-context.ts` now both use `src/lib/jobs/handlers.ts#createJobHandlers`. `tests/job-handlers.test.ts` verifies every `JobNames` value has a handler and invalid payloads fail with `job_payload_invalid` before service dispatch.

## DB Owner Handoff Requirements

The backend expects the DB owner to provide the following before Day 6 launch-loop smoke. Day 1 did not provision DB infrastructure.

| Requirement | Status / Notes |
| --- | --- |
| Deployment validation profile | `NODE_ENV` controls Node runtime behavior. `DEPLOYMENT_ENV` controls app validation. MVP staging should use `NODE_ENV=production` with `DEPLOYMENT_ENV=staging`; production uses `NODE_ENV=production` with `DEPLOYMENT_ENV=production`. Omitting `DEPLOYMENT_ENV` preserves old strict behavior for `NODE_ENV=production`. |
| Required DB env | Provide `DATABASE_URL` for API/worker runtime. Current shell is missing it and `npx prisma validate` fails with `P1012`. |
| Direct migration env | Provide `DIRECT_URL` if the hosted Postgres platform separates pooled runtime connections from direct migration connections. |
| Queue env | Provide production `REDIS_URL`, set `QUEUE_MODE=bullmq`, set `WORKER_CONCURRENCY`, `JOB_DEFAULT_ATTEMPTS`, and `JOB_DEFAULT_BACKOFF_MS`, and confirm API plus worker use the same `QUEUE_PREFIX`. `DEPLOYMENT_ENV=production` with `QUEUE_MODE=inline` now fails startup; staging HTTP proof should still use BullMQ to prove worker behavior. |
| Storage env | For production document upload/viewer flows set `STORAGE_DRIVER=s3`, `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, and endpoint/path-style values if using non-AWS S3. |
| Postgres extension | Enable `pgvector` before migrations that depend on vector columns/indexes. |
| Migration commands | With real env, run `npx prisma validate`, `npm run prisma:generate`, and `npm run prisma:deploy`. Record the deployed migration set and database URL target. |
| From-zero migration proof | Apply all migrations from an empty database and verify Features 1-8 tables, enums, FKs, unique constraints, and indexes exist. |
| Vector index proof | Confirm document/message embedding vector indexes or equivalent pgvector search indexes are created and queryable for retrieval paths. |
| Seed proof | Run `npm run seed` against staging if seed data is launch-required; otherwise explicitly mark seed as non-launch-critical. |
| API connectivity smoke | Start API with real DB/Redis/storage env and run `/health`, auth signup/login, project create/list, document upload metadata path, dashboard read, and one protected project route. |
| Worker connectivity smoke | Start worker with the same env and verify it can connect to Redis, consume at least one lightweight job, update `JobRun`, and log failure visibility for a forced bad payload. |
| Object storage smoke | Upload and retrieve one small document through the backend storage driver; verify no local-disk fallback is active in staging/production. |
| Backup/restore smoke | Before launch, run a restore drill or documented point-in-time recovery check for the staging database. |
| Owner | DB teammate owns DB/Redis/storage provisioning and env delivery; backend owns rerunning gates once env is available. |

## Day 2-7 Backend Hardening Backlog

### Day 2: Auth, roles, memberships

| Priority | File/path | Issue | Risk | Suggested fix | Owner |
| --- | --- | --- | --- | --- | --- |
| P1 | `src/modules/projects/service.ts`, conceptual `memberships` module | Membership ownership remains in `ProjectService` by design. | If membership features grow, service can become broad. | Extract `MembershipService` only if membership behavior expands beyond list/add/update/access checks. | Backend |
| P0 resolved / monitor | `src/app/auth.ts`, route modules | Internal route client access is now blocked centrally by `internalAuthGuard`; project-role checks still happen in services. | Future routes could accidentally use plain `authGuard` and bypass client blocking. | Keep route import sweep and representative client-denial test in release gates; use `internalAuthGuard` for every internal product route. | Backend |
| P1 | `src/modules/client-view/*` | Public token routes are intentionally unauthenticated. | Any projection regression can leak internal data. | Add client-safety regression suite across docs/brain/ops/comms fields. | Backend/QA |

### Day 3: Socrates, RAG, citations, eval stability

| Priority | File/path | Issue | Risk | Suggested fix | Owner |
| --- | --- | --- | --- | --- | --- |
| P0 | `src/modules/socrates/service.ts`, `src/lib/retrieval/*` | SSE, page context, selected refs, and citation/open-target behavior are central launch UX. | Broken citations or wrong truth precedence erode product correctness. | Run adversarial eval expansion for Live Doc, communications, client-safe contexts. | Backend/evals |
| P1 | `src/lib/retrieval/hybrid.ts` | Socrates communication retrieval can call `ensureCommunicationChunksIndexed` and embed/write missing message chunks on the answer path. | Read-path indexing can add latency/cost spikes and hides a side effect inside retrieval. | Move message chunk/index guarantees fully to ingestion/index jobs; make Socrates retrieval read-only and fall back to bounded lexical message evidence when chunks are missing. | Backend/jobs |
| P1 | `src/modules/socrates/routes.ts` | SSE route is a documented envelope exception. | Frontend/API contract drift. | Add explicit API spec section and route test for SSE event sequence. | Backend/frontend |

### Day 4: Communication intelligence and truth gating

| Priority | File/path | Issue | Risk | Suggested fix | Owner |
| --- | --- | --- | --- | --- | --- |
| P0 resolved / monitor | `src/modules/communications/*`, `src/modules/changes/service.ts` | Day 4 added `communication-truth-policy.ts`, candidate-bound affected refs, no fallback ref hydration, no same-hash insight overwrites, dashboard refresh on ignore, stronger proposal dedupe, and all-source-message thread proposal links. The follow-up audit hardened project-scoped insight mutation, disabled no-ref global decision proposal creation, and validates persisted source/affected links again before proposal acceptance. | Future classifier or proposal changes could reintroduce false positives, project-scope bypasses, or invalid provenance links. | Keep communication truth-policy tests, project-scoping tests, acceptance-link validation tests, and message evals as release gates; any new insight type must define explicit proposal eligibility in policy before it can generate proposals. | Backend/evals |
| P1 | `evals/message_intelligence/*` | Evals pass now but should continue expanding with provider-specific examples. | Connector launch broadens message shapes. | Maintain and expand cases for Slack/ClickUp/Gmail/Outlook/Teams/WhatsApp/Fireflies.ai source patterns, including transcript false positives and timestamped provenance. | Backend/evals |

### Day 5: Connectors, workers, jobs

| Priority | File/path | Issue | Risk | Suggested fix | Owner |
| --- | --- | --- | --- | --- | --- |
| P1 | `src/lib/jobs/types.ts`, `src/modules/communications/message-ingestion.service.ts` | `ingest_communication_batch` has a handler but no visible producer. | Producer-less job surface can confuse integration ownership. | Keep documented as future/deferred and do not enqueue until a real provider batch producer exists. | Backend |
| P1 | `src/lib/jobs/handlers.ts`, `src/lib/jobs/policy.ts` | Shared handler and policy factories must remain the single source of worker truth. | Future job additions may bypass parity/policy tests if not reviewed. | Keep handler coverage and job policy tests required in CI/release gate. | Backend |
| P1 | `src/modules/project-ops/recurring.service.ts` | Recurrence materialization is synchronous and no `materialize_recurring_events` job exists. | Slow manager mutations at higher recurrence volume. | Load-test bounded sync path before adding a formal job. | Backend/QA |
| P0 | Live provider staging | Fixture tests cover provider readiness/webhook/sync behavior, but live-provider E2E is not run locally. | Provider account setup differences can break OAuth/webhook subscriptions. | Day 6 staging smoke with real provider credentials where available; manual import remains pilot fallback. | Infra/backend |

### Day 6: Launch-loop smoke, DB handoff, staging

| Priority | File/path | Issue | Risk | Suggested fix | Owner |
| --- | --- | --- | --- | --- | --- |
| P0 | DB/env/deployment | `DATABASE_URL` missing in current shell blocked Prisma validate. | Backend cannot prove staging migration readiness locally. | DB owner provides env; run validate/deploy/seed/API/worker smoke. | DB owner + backend |
| P0 | Cross-feature loop | Full launch loop has many async producers. | Stale dashboard or partial truth propagation. | Smoke: upload doc -> brain -> live doc -> Socrates -> comm proposal -> accept -> dashboard/client filters. | Backend/QA |

### Day 7: Final release, security, docs, eval gates

| Priority | File/path | Issue | Risk | Suggested fix | Owner |
| --- | --- | --- | --- | --- | --- |
| P0 | Dependency tree | Dependency audit remediation is complete as of the post-Day-1 security pass. | Future dependency drift can reintroduce CVEs. | Keep `npm audit`, build, tests, and evals in release gates before each push. | Backend/security |
| P0 | Docs and evals | Launch contract, API spec, feature docs, and eval outputs must stay aligned. | Teams build against stale contracts. | Final docs diff review and CI release gate requiring build/test/evals. | Backend/docs/QA |

## Launch Gate Commands

Required backend release gate:

```powershell
npm ci
npx prisma validate
npm run prisma:generate
npm run typecheck
npm run build
npm test
npm run eval:all
npm run smoke:backend:dry-run
npm run smoke:backend:mock
npm run smoke:connectors:fireflies:dry-run
npm run smoke:connectors:fireflies:mock
```

Optional expanded gate:

```powershell
npm run eval:socrates
npm run eval:messages
npm run smoke:connectors:fireflies:http
npm run seed
```

`npx prisma validate`, `npm run prisma:deploy`, and `npm run seed` require DB-owner-provided environment.
# Part 5 AI Ops Launch Gate

Backend launch readiness now requires the normal release gates plus AI ops evidence:

- `npm run eval:all` must pass with AI ops report fields present.
- `npm run smoke:backend:mock -- --assert-telemetry` must validate smoke report redaction and telemetry shape; it is not launch proof.
- `npm run smoke:backend:mock -- --assert-telemetry --simulate-ai-provider-failure --simulate-rerank-failure --simulate-low-evidence` must validate a strict degraded Socrates payload shape, validated citation/open-target preservation, and AI ops latency/model/cost fields.
- HTTP smoke is launch proof only when live API, DB, Redis/worker, storage, pgvector, and provider infrastructure are available.
- Production must configure explicit non-placeholder Socrates model tiers, non-zero model/embedding prices, fallback enabled, evidence-only degraded mode enabled, and Redis-backed rate/concurrency/cost limits.

## MVP Runtime Launch Contract

`mvp-v0` launch uses the same backend launch contract plus MVP flag verification. The branch keeps the full backend and schema; `MVP_MODE=true` changes selected authorization and feature visibility only through runtime policy.

MVP launch proof must run `npm run smoke:http:preflight`, `npm run smoke:backend:http`, and `npm run smoke:mvp:http` against deployed API, migrated DB, worker, storage, and AI infrastructure. If preflight is blocked, the release status is environment-blocked; dry-run/mock reports remain diagnostics only.

Do not claim MVP public launch readiness from dry-run/mock results alone.

## Agent Context Pack Step 1

Feature 11 Step 1 adds project-scoped Agent Context Packs. Packs are derived, citation-backed, token-estimated artifacts available through `/v1/projects/:projectId/agent-context-packs`; they can be created, listed, viewed, refreshed, archived, and soft-deleted. Feature 11 Step 2 exports existing packs as copy-friendly Markdown, Claude, Codex, Cursor, AGENTS.md, JSON, GitHub issue brief, and GitHub PR brief content. Exports do not execute agents, create MCP tools, store agent runs, call GitHub APIs, mutate Product Brain or Live Doc truth, accept/reject proposals, or rewrite original PRD/SRS bytes. In `mvp-v0`, communication evidence defaults to manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams; disabled providers are filtered again at export time. See `docs/AGENT_CONTEXT_LAYER.md`.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import` or `fireflies_ai`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Slack, ClickUp, Granola, and Microsoft Teams are read-first MVP evidence providers; Gmail/Outlook/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.

## Feature 13 Launch Gate

Dry-run/mock smoke must confirm GitHub config flags load, readiness/repo-link/webhook/backfill/sync-run routes are registered, valid mock webhooks verify, invalid mock webhooks fail, duplicate deliveries dedupe, mock PR/branch/commit/review evidence normalizes, read-only mode is enforced, no GitHub write routes exist, and no Product Brain/Live Doc/proposal mutation occurs. Real launch proof still requires HTTP smoke against deployed API, migrated database, worker/storage/AI infrastructure, and a real GitHub App/webhook configuration.
