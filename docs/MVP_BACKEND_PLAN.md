# MVP Backend Plan

The MVP backend is implemented as a runtime profile on the existing Orchestra backend. It does not fork the schema, delete advanced modules, remove roles, or bypass Product Brain truth-gating.

## Part 1 Status

Part 1 implements the policy foundation:

- MVP env parsing and validation.
- Central policy helpers.
- Equal access for selected MVP-safe actions when `MVP_MODE=true` and `MVP_EQUAL_PROJECT_ACCESS=true`.
- Provider gating for MVP communication sources.
- Advanced feature visibility gates.
- Tests and docs for the runtime profile.

## Authorization Model

Normal mode remains unchanged: manager-only routes still require managers, dev routes remain dev-safe, and clients remain filtered.

MVP mode simplifies the UI-facing model: active internal project members with role `manager` or `dev` can perform selected MVP actions equally. The backend still records actor, timestamp, project membership, audit events, source evidence, proposals, accepted changes, and Product Brain versions.

## Part 1 Integrated Surfaces

- Project member add/update and project audit listing.
- Document upload and reprocess.
- Product Brain rebuild and version-history visibility gate.
- Communication connector mutation/import/classification/review paths.
- Dashboard project refresh.
- Live Doc version-history visibility gate.
- Finance, subscription, and external-calendar visibility gates.

Socrates Q&A keeps its existing project-access behavior in Part 1. The new MVP policy exposes `canProjectMemberUseSocrates` for later action-layer work, but Part 1 does not widen or replace Socrates route authorization.

## Part 2 Status

Part 2 adds lightweight team/responsibility context:

- `ProjectResponsibility` Prisma model and migration.
- CRUD routes at `/v1/projects/:projectId/responsibilities`.
- Audit events `responsibility_created`, `responsibility_updated`, and `responsibility_deleted`.
- Project member DTO responsibility counts and primary areas.
- Project dashboard `responsibilities` summary with bounded counts/highlights.
- Socrates/RAG evidence type `project_responsibility` for ownership and blocked-task questions.

This is intentionally not a full project-management system. There is no Jira/Linear-style board, workflow automation, rollback, or history restore in Part 2.

Normal mode keeps mutations manager-only through the existing project authorization policy. MVP mode with equal access enabled lets active internal `manager` and `dev` project members mutate responsibility context. Client-token routes and JWT workspace clients remain separate and blocked from internal responsibility routes.

## Part 3 Status

Part 3 adds generated PRD/SRS documents as immutable project knowledge:

- `GET /v1/projects/:projectId/documents/generation-templates`.
- `POST /v1/projects/:projectId/documents/generate`.
- Templates `basic_mvp` for PRDs and `basic_srs` for SRS documents.
- Generated markdown is persisted through the normal `Document`/`DocumentVersion` pipeline with `sourceLabel=generated_by_socrates`.
- Normal parse/chunk/embed jobs make generated documents available to the viewer, document search, Socrates retrieval, and Product Brain rebuild.
- Optional `rebuildBrain=true` queues the existing Product Brain rebuild path after document creation.
- Audit event `generated_document_created` records actor, document/version ids, kind, template, prompt hash/length, context count, and rebuild status.

Generated PRD/SRS documents are source context. They are not accepted Product Brain truth until the existing Product Brain generation and acceptance path uses them as evidence.

## Deferred MVP Steps

Later MVP parts should add structured context entries beyond responsibilities, diagram persistence, coding requirements extraction, Socrates actions, MVP-specific smoke, and simple apply UX if required. Those features should reuse `src/lib/mvp/policy.ts` rather than adding scattered `MVP_MODE` checks.

## Release Boundary

Dry-run and mock tests are not live launch proof. HTTP launch proof still requires a deployed API, migrated Postgres, worker, storage, AI provider, and configured provider credentials where applicable.
