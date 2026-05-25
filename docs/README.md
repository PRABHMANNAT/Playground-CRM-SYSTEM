# Orchestra Documentation Index

This directory is the maintained documentation set for the current Orchestra backend. It is written for frontend engineers, database owners, QA/release engineers, backend engineers, and future coding agents.

Historical plans, duplicate implementation reports, and stale audit reports have been removed from the active documentation tree. Git history remains the archive. Do not use old local copies of removed files as product or launch truth.

## Canonical Reading Path

Use this order for launch onboarding:

1. [Frontend and DB Launch Guide](FRONTEND_DB_LAUNCH_GUIDE.md) - practical setup, integration, and launch checklist.
2. [Root README](PROJECT_README.md) - repo overview, commands, and owner map.
3. [Frontend Handoff](FRONTEND_HANDOFF.md) and [Frontend Contract](FRONTEND_CONTRACT.md) - frontend ownership boundary and screen-by-screen integration contract.
4. [MVP Scope](MVP_SCOPE.md), [MVP Feature Flags](MVP_FEATURE_FLAGS.md), [MVP Backend Plan](MVP_BACKEND_PLAN.md), [MVP Frontend Contract](MVP_FRONTEND_CONTRACT.md), [MVP Frontend Handoff](MVP_frontend.md), [MVP Smoke](MVP_SMOKE.md), [MVP HTTP Smoke Secrets](MVP_HTTP_SMOKE_SECRETS.md), and [MVP Release Checklist](MVP_RELEASE_CHECKLIST.md) - opt-in `mvp-v0` runtime profile, `.env.mvp.example` deployment template, equal-access policy, lightweight responsibility context, and final MVP proof rules.
5. [API Specification](API_SPEC.md) and [API Endpoint Guide](api_point.md) - route-level API behavior.
6. [Auth Runtime Contract](auth.md) - JWTs, refresh tokens, roles, and client shares.
7. [Schema Source of Truth](schema.md), [Data Model](DATA_MODEL.md), [DB Handoff](DB_HANDOFF.md), and [MVP Database Handoff](MVP_DAtabase.md) - Prisma, database, indexes, migrations, MVP runtime dependencies, and proof SQL.
8. [Environment and Deployment](ENV_AND_DEPLOYMENT.md) - runtime topology, required variables, and production fail-fast rules.
9. [Backend Launch Contract](BACKEND_LAUNCH_CONTRACT.md), [Evals](EVALS.md), and [Smoke README](smoke/README.md) - release gates and smoke proof rules.
10. [Fireflies Integration](FIREFLIES_INTEGRATION.md) and [Fireflies API Discovery](FIREFLIES_API_DISCOVERY.md) - Fireflies.ai transcript import, sync, webhook, truth-gating, client-safe rules, and official API verification.
11. [Production Readiness](PRODUCTION_READINESS.md), [Operations Runbook](OPERATIONS_RUNBOOK.md), [Observability](OBSERVABILITY.md), [Data Governance](DATA_GOVERNANCE.md), [API Compatibility](API_COMPATIBILITY.md), [Worker Reliability](WORKER_RELIABILITY.md), [SLOs](SLOS.md), [Load Testing](LOAD_TESTING.md), and [Staging Release Rehearsal](STAGING_RELEASE_REHEARSAL.md) - provider-neutral P0/P1/P2 operations handoff.
12. [Architecture Decision Records](adr/) and [Surface Threat Models](threat-models/) - production quality bar decisions and per-surface security model.

## Frontend Team Docs

- [FRONTEND_HANDOFF.md](FRONTEND_HANDOFF.md) states that the old mock frontend source was removed and the real frontend must be built from backend contracts.
- [FRONTEND_CONTRACT.md](FRONTEND_CONTRACT.md) is the primary page integration contract.
- [API_SPEC.md](API_SPEC.md) defines route groups, role requirements, request/response expectations, and smoke coverage.
- [ORCHESTRA_MCP_SERVER.md](ORCHESTRA_MCP_SERVER.md) documents Feature 11 Step 4 MVP MCP setup, token safety, provider gating, and database-safe migration behavior.
- [PRODUCT_BRAIN_AGENT_FILES.md](PRODUCT_BRAIN_AGENT_FILES.md) documents Feature 12 Step 1 MVP-safe generated Markdown file sets, preview/generate APIs, no-repo-write behavior, and truth boundaries.
- [api_point.md](api_point.md) gives practical endpoint examples and auth request flows.
- [auth.md](auth.md) explains access tokens, refresh tokens, client-share tokens, and role restrictions.
- [PAGES_AND_CONTEXT.md](PAGES_AND_CONTEXT.md) maps pages to Socrates context, selected refs, and open targets.
- [ROLE_CAPABILITIES.md](ROLE_CAPABILITIES.md) is the permission matrix for manager, dev, and client behavior.
- [MVP_SCOPE.md](MVP_SCOPE.md), [MVP_FEATURE_FLAGS.md](MVP_FEATURE_FLAGS.md), [MVP_BACKEND_PLAN.md](MVP_BACKEND_PLAN.md), [MVP_FRONTEND_CONTRACT.md](MVP_FRONTEND_CONTRACT.md), and [MVP_frontend.md](MVP_frontend.md) define the opt-in MVP runtime profile and frontend build handoff. `mvp-v0` keeps the same backend, schema, migrations, roles, audit, versioning, and truth-gating; it hides or relaxes selected behavior through policy flags.
- [FIREFLIES_INTEGRATION.md](FIREFLIES_INTEGRATION.md) explains how Fireflies.ai transcript evidence appears in internal communication pages and why it is excluded from client-safe views.
- [FIREFLIES_API_DISCOVERY.md](FIREFLIES_API_DISCOVERY.md) records the official Fireflies GraphQL, auth, pagination, rate-limit, and webhook contract used by the connector.

Frontend rules that must not be worked around client-side:

- Internal JWT routes are not for clients.
- This repository does not currently include production frontend source. It keeps backend code plus frontend/API contracts.
- Tokenized `/v1/client/:token/*` routes are the only client portal routes.
- Client-safe projections must not expose raw communication bodies, message IDs, thread IDs, connector metadata, provider refs, raw proposal internals, internal decisions, or ops internals.
- Socrates citations and open targets are validated server-side; the frontend should render only the targets returned by the backend.

## Database Team Docs

- [schema.md](schema.md) is generated from runtime sources and is the schema source of truth for Prisma models, enums, mappings, routes, jobs, env, and invariants.
- [DATA_MODEL.md](DATA_MODEL.md) explains product-level data modeling and source-evidence/current-truth separation.
- [DB_HANDOFF.md](DB_HANDOFF.md) gives launch proof SQL and DB owner checklist.
- [MVP_DAtabase.md](MVP_DAtabase.md) is the full MVP DB/runtime handoff for provisioning, migrations, pgvector, Redis/BullMQ, storage, smoke proof, and DB-owner deliverables on `mvp-v0`.
- [ENV_AND_DEPLOYMENT.md](ENV_AND_DEPLOYMENT.md) defines required infrastructure and environment variables.

Database rules that must not be bypassed:

- Prisma model fields are camelCase, but database tables and columns are mapped to snake_case through `@@map` and `@map`.
- Primary IDs are UUIDs, not cuid IDs.
- `pgvector` is required for vector retrieval.
- Migrations must apply from zero in order.
- Old migrations must not be edited as a shortcut; add a new migration for intentional schema changes.
- Provider OAuth/API credentials belong in the credential vault, not raw Prisma rows or API responses; production requires managed secret references rather than local encrypted files.

## QA And Release Docs

- [BACKEND_LAUNCH_CONTRACT.md](BACKEND_LAUNCH_CONTRACT.md) defines what must be true before launch.
- [EVALS.md](EVALS.md) defines Socrates and message-intelligence evals.
- [smoke/README.md](smoke/README.md) defines dry-run, mock, and HTTP smoke modes.
- [MVP_SMOKE.md](MVP_SMOKE.md) defines MVP dry-run, mock, and HTTP smoke modes.
- [MVP_HTTP_SMOKE_SECRETS.md](MVP_HTTP_SMOKE_SECRETS.md) defines GitHub Environment `staging` secrets and variables for the manual HTTP smoke workflow.
- [MVP_RELEASE_CHECKLIST.md](MVP_RELEASE_CHECKLIST.md) defines supported MVP scope, deferred features, and release blockers.
- [PRODUCTION_READINESS.md](PRODUCTION_READINESS.md) defines local P1/P2 diagnostics and teammate-owned live P0 proof.
- [OPERATIONS_RUNBOOK.md](OPERATIONS_RUNBOOK.md), [OBSERVABILITY.md](OBSERVABILITY.md), [DATA_GOVERNANCE.md](DATA_GOVERNANCE.md), [API_COMPATIBILITY.md](API_COMPATIBILITY.md), and [WORKER_RELIABILITY.md](WORKER_RELIABILITY.md) define operational handoff and incident response.
- [SLOS.md](SLOS.md), [LOAD_TESTING.md](LOAD_TESTING.md), and [STAGING_RELEASE_REHEARSAL.md](STAGING_RELEASE_REHEARSAL.md) define production SLO targets, load scenarios, and repeatable staging release rehearsal proof.
- [adr/](adr/) records auth, truth-gating, client-safe filtering, connector credential, and Fireflies readiness decisions.
- [threat-models/](threat-models/) records per-surface threat models for auth, client portal, connectors, documents, AI/RAG, and workers.

Release proof rules:

- `npm run smoke:backend:dry-run` is diagnostic only.
- `npm run smoke:backend:mock` is diagnostic/mock only.
- `npm run smoke:mvp:dry-run` is diagnostic only.
- `npm run smoke:mvp:mock` is diagnostic/mock only.
- `npm run smoke:connectors:fireflies:dry-run` and `npm run smoke:connectors:fireflies:mock` are provider diagnostics only.
- `npm run ops:readiness:dry-run`, `npm run ops:retention:dry-run`, `npm run ops:metrics:dry-run`, `npm run ops:db:static-audit`, `npm run ops:worker:dry-run`, `npm run ops:staging-seed:dry-run`, `npm run ops:release-rehearsal:dry-run`, `npm run ops:load:dry-run`, and `npm run security:scan:local` are provider-neutral diagnostics only.
- `npm run smoke:http:preflight` is an HTTP smoke readiness check only; it lists blockers but is not launch proof.
- `npm run smoke:backend:http` is the only backend launch-loop proof.
- `npm run smoke:mvp:http` is the only MVP end-to-end launch-loop proof.
- `npm run smoke:connectors:fireflies:http` is Fireflies live-provider proof only when real backend infrastructure and Fireflies credentials are configured.
- HTTP smoke is launch proof only when preflight has no blockers and the HTTP report has `mode=http`, `proofLevel=http`, `status=passed`, `launchLoopProven=true`, `canBeUsedForLaunchProof=true`, non-zero executed HTTP requests, created IDs, Product Brain version increment, Socrates citations/open targets, dashboard proof, provider gating where applicable, and client leak-denial proof.

## Product And Feature Docs

- [PRODUCT_OVERVIEW.md](PRODUCT_OVERVIEW.md) explains the current Orchestra product.
- [FEATURES.md](FEATURES.md) summarizes active features.
- [feature1.md](feature1.md) through [feature8.md](feature8.md) provide feature-level product behavior.
- [COMMUNICATION_CONNECTORS_RUNBOOK.md](COMMUNICATION_CONNECTORS_RUNBOOK.md) is the operational runbook for Step 5 communication connectors.
- [FIREFLIES_INTEGRATION.md](FIREFLIES_INTEGRATION.md) is the Fireflies.ai provider-specific handoff and runbook.
- [FIREFLIES_API_DISCOVERY.md](FIREFLIES_API_DISCOVERY.md) is the Fireflies.ai official API discovery record.
- [SOCRATES_RAG_SPEC.md](SOCRATES_RAG_SPEC.md) is the Socrates/RAG contract.
- [SPEC_UPDATE_RULES.md](SPEC_UPDATE_RULES.md) defines truth-gated spec update behavior.
- [AI_RUNBOOK.md](AI_RUNBOOK.md) covers AI operation and troubleshooting.
- [PRODUCT_BRAIN_AGENT_FILES.md](PRODUCT_BRAIN_AGENT_FILES.md) covers generated Product Brain Agent Files.

Feature docs are product references, not the source of database or route truth. If feature docs conflict with route schemas, Prisma schema, or generated `schema.md`, update the feature doc.

## Documentation Maintenance Rules

- Keep this index current whenever adding or removing Markdown files.
- Do not reintroduce historical audit reports into the active handoff path.
- Do not add duplicate frontend auth docs under a reintroduced `frontend/`; use [auth.md](auth.md).
- Do not add duplicate RAG docs at repo root; use [SOCRATES_RAG_SPEC.md](SOCRATES_RAG_SPEC.md).
- Regenerate [schema.md](schema.md) with `npm run docs:generate:schema` after schema, route, job, env, provider, or AI contract changes.
- Generated smoke/eval artifacts should stay ignored unless a repo policy explicitly says otherwise.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import` or `fireflies_ai`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Slack, ClickUp, Granola, and Microsoft Teams are read-first MVP evidence providers; Gmail/Outlook/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.

## Feature 13 GitHub Foundation

See [GitHub Integration Foundation](GITHUB_INTEGRATION.md), [Engineering Evidence Index](ENGINEERING_EVIDENCE_INDEX.md), and [FDE Readiness Dashboard](FDE_READINESS_DASHBOARD.md). Part 1 is read-first GitHub App installation/repo mapping, optional identity linking, verified webhook ingestion, backfill sync runs, and normalized engineering evidence. Part 2 adds provider-neutral engineering evidence, Mock vs Real, seams, branch/deploy, TODO/FIXME, and manual registry foundations. Neither part implements dashboard intelligence, GitHub writes, PR creation, auto-merge, Product Brain mutation, Live Doc mutation, or proposal acceptance/rejection.
