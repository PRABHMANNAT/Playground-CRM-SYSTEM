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
- Part 9 defaults gate advanced communication providers to Fireflies/manual import only, keep simple calendar visible, and disable finance/subscription/cost/recurring ops surfaces in MVP mode unless explicitly enabled.
- Feature 13 Part 4 makes `GET /v1/projects/:projectId/dashboard` the readiness-first FDE dashboard, with old bounded dashboard stats preserved under `operationalSummary`.

Socrates Q&A keeps its existing project-access behavior in Part 1. The new MVP policy exposes `canProjectMemberUseSocrates` for later action-layer work, but Part 1 does not widen or replace Socrates route authorization.

## Feature 13 Part 4 Backend Notes

Part 4 builds on GitHub Foundation, Engineering Evidence Index, FDE Readiness Intelligence, Agent Context Packs, Product Brain Agent Files, MCP, and Socrates retrieval. It does not duplicate those systems. The dashboard assembler consumes existing evidence/readiness snapshots, creates dashboard snapshots in the existing dashboard snapshot table, and uses Agent Context Pack creation for Context Snapshot.

The MVP backend keeps this surface internal and read-first: no GitHub writes, PR creation, deploy actions, auto-merge, Product Brain mutation, Live Doc mutation, proposal accept/reject, accepted-decision creation, or hidden-provider leakage.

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

## Current MVP Steps

Structured context entries, diagram persistence, coding requirements extraction, and the Socrates action apply layer are implemented on `mvp-v0` and reuse `src/lib/mvp/policy.ts`/project access helpers rather than scattered `MVP_MODE` checks. Full MVP launch smoke remains a later release-gate expansion.

## Part 8 Socrates Action Apply Layer

Part 8 adds persisted backend action proposals:

- Migration `0022_mvp_socrates_actions` adds `SocratesAction`, `SocratesActionType`, and `SocratesActionStatus`.
- Routes: `POST /v1/projects/:projectId/socrates/sessions/:sessionId/actions`, `GET /v1/projects/:projectId/socrates/actions`, `GET /:actionId`, `POST /:actionId/apply`, and `POST /:actionId/reject`.
- Socrates answer payloads may include `suggested_actions[]`, but the backend persists valid suggestions and returns `actionId`; frontend clients must not execute raw model payloads.
- Apply revalidates payloads and references, then calls existing services for generated documents, manual context, diagrams, Live Doc diagram embeds, coding requirements, responsibilities/tasks, and Project Ops meetings.
- Status flow is `proposed -> applying -> applied|failed` or `proposed -> rejected`; already applied actions are idempotent when result JSON exists.
- Audit events are `socrates_action_created`, `socrates_action_applied`, `socrates_action_rejected`, and `socrates_action_failed`, in addition to target-service audit events.
- Payload schemas are strict/bounded and reject unsafe Mermaid/HTML/script content, wrong-project refs, arbitrary service names, and secret-like keys.
- Normal mode remains manager-only for create/apply/reject. MVP equal-access mode allows active internal project members. Client JWTs and tokenized client routes are blocked.

## Part 7 Coding Requirements Extraction

Part 7 adds evidence-backed engineering requirements as a persisted internal artifact:

- `ArtifactType.engineering_requirements` stores the immutable structured payload in `ArtifactVersion.payloadJson`.
- `ProjectCodingRequirements` points to the accepted engineering artifact and optional `ProjectDiagram` main coding flowchart.
- Routes: `POST /v1/projects/:projectId/coding-requirements/generate`, `GET /current`, `GET /history`, and `GET /flowchart`.
- Generation uses current Product Brain, documents, manual/image context, responsibilities, communications, decisions/changes, and diagrams as bounded evidence. It separates facts, assumptions, and unknowns and validates citations/openTargets against the evidence pack.
- The main flowchart must be valid safe Mermaid `flowchart TD` or `flowchart LR`; when `saveFlowchart=true`, it is persisted as a `ProjectDiagram` with `diagramType=coding_flow`.
- Live Doc exposes read-only derived sections for coding requirements, main coding flowchart, module breakdown, and implementation unknowns. It does not rewrite accepted Live Doc text.
- Socrates can retrieve/cite/open `coding_requirements` for developer-facing questions. Client-safe contexts strip this internal artifact.

Coding requirements are derived engineering evidence only. They never silently mutate accepted Product Brain truth.

## Part 4 Manual Context

Part 4 adds first-class internal manual context evidence:

- `ProjectContextEntry`, `ProjectContextChunk`, and metadata-only `ProjectContextAttachment` Prisma models plus migration `0018_mvp_manual_context`.
- CRUD/reindex routes at `/v1/projects/:projectId/context`.
- Soft delete with deleted rows hidden from default list, RAG, and dashboard summaries.
- Indexing job `index_project_context_entry` that stores contextual chunks for notes, decisions, meeting notes, chat exports, manual transcripts, task/team notes, and text-only captions.
- Audit events `project_context_created`, `project_context_updated`, `project_context_deleted`, and `project_context_reindexed`.
- Dashboard `manualContext` summary with bounded counts and no full bodies.
- Socrates/RAG source type `project_context`, intent `manual_context`, citations, and open targets.
- Product Brain source-package fallback can use active manual context chunks as supporting evidence without accepting them as truth automatically.
- Generated PRD/SRS `contextIds` now also accept `context:<uuid>` for same-project active context entries.

Normal mode keeps manual-context mutations manager-only through `ProjectService.ensureProjectMemberCanManageTeamContext`. MVP mode with equal access enabled lets active internal `manager` and `dev` project members mutate and reindex manual context. Reads require active project membership. JWT workspace clients, tokenized client routes, inactive members, non-members, and wrong-project refs remain blocked.

## Part 5 Image And Screenshot Context

Part 5 extends manual context with stored context attachments:

- Migration `0019_mvp_image_context_attachments` adds typed attachment metadata, checksum, captions/descriptions, creator tracking, and enum-backed storage status.
- `POST /v1/projects/:projectId/context` accepts both JSON manual context and multipart uploads with `file`, `type`, `title`, `caption`, optional `description`, `sourceDate`, `tags`, `participants`, `linkedMemberId`, and `importance`.
- Image/chart/screenshot/WhatsApp screenshot uploads store the original file through `StorageDriver`, require a caption, and index only caption/description/manual summary plus an evidence limitation; binary image bytes are not parsed as text.
- Upload validation requires both an allowed MIME type and matching safe extension. Binary `application/octet-stream` is accepted only for text-like TXT/Markdown uploads after bounded text sniffing.
- PDF/DOCX/TXT/Markdown context uploads store the original file and use existing safe parser helpers to build context body/chunks where possible.
- Audio files are rejected in MVP mode with `audio_file_context_not_supported_in_mvp`; direct WhatsApp integration remains disabled unless a later connector part enables it.
- `GET /v1/projects/:projectId/context/:contextId/attachments/:attachmentId/signed-url` validates internal project access and attachment ownership before returning a short-lived viewer URL for S3 or the authenticated local content route path for local/dev storage.
- Socrates/RAG keeps `project_context` citations/open targets and may include optional `attachmentId`; caption-only image answers must be explicit that only user-provided caption/description is available.
- Dashboard `manualContext` remains bounded and adds image/chart/screenshot counts without bodies, captions, storage keys, or URLs.

Part 5 does not implement OCR-heavy behavior, fake AI vision summaries, raw audio/MP3 transcription, direct WhatsApp provider import, Mermaid persistence, coding-requirements extraction, Socrates action creation, rollback/history restore, or automatic Product Brain truth mutation.

## Part 6 Persisted Mermaid Diagrams

Part 6 adds first-class persisted diagram artifacts:

- Migration `0020_mvp_project_diagrams` adds `ProjectDiagram`, `LiveDocSectionDiagram`, and diagram enums.
- Internal diagram CRUD/generation routes live under `/v1/projects/:projectId/diagrams`.
- Live Doc embed/unembed routes link active diagrams to accepted Live Doc section keys without rewriting section text.
- Mermaid validation rejects unsafe content and enforces flowchart/sequence starts by diagram type.
- Socrates/RAG can retrieve and cite active diagrams as `project_diagram` evidence with valid open targets.
- Project dashboard payloads include a bounded `diagrams` summary and never include Mermaid source in dashboard cards.
- Audit events track diagram create/update/delete/generate and Live Doc embed/remove without storing full Mermaid source.

Diagrams are internal visual artifacts/evidence. They do not become accepted Product Brain truth automatically, and the backend does not render Mermaid server-side.

## Release Boundary

Dry-run and mock tests are not live launch proof. HTTP launch proof still requires a deployed API, migrated Postgres, worker, storage, AI provider, and configured provider credentials where applicable.

## Agent Context Pack Step 1

Feature 11 Step 1 adds project-scoped Agent Context Packs. Packs are derived, citation-backed, token-estimated artifacts available through `/v1/projects/:projectId/agent-context-packs`; they can be created, listed, viewed, refreshed, archived, and soft-deleted. Feature 11 Step 2 exports existing packs as copy-friendly Markdown, Claude, Codex, Cursor, AGENTS.md, JSON, GitHub issue brief, and GitHub PR brief content. Exports do not execute agents, create MCP tools, store agent runs, call GitHub APIs, mutate Product Brain or Live Doc truth, accept/reject proposals, or rewrite original PRD/SRS bytes. In `mvp-v0`, communication evidence defaults to manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams; disabled providers are filtered again at export time. See `docs/AGENT_CONTEXT_LAYER.md`.

Feature 11 Step 3 adds the `agent_runs` Prisma migration and internal project-scoped routes for manual Agent Run Memory. The backend links runs to context packs, stores optional stateless export metadata, writes audit events for mutations and status/review changes, exposes runs to Socrates as `agent_run` evidence, and adds dashboard review/follow-up pressure. Agent runs remain implementation evidence and never mutate Product Brain, Live Doc, proposals, documents, diagrams, coding requirements, or repositories.
## Feature 11 Step 5 Backend Plan

MVP Step 5 is implemented as deterministic backend review services under Agent Context. It scores context packs and reviews manually recorded agent runs for possible drift, missing requirements, MVP-mode violations, security/client-safe risks, test/docs gaps, and follow-up questions. It does not perform automatic PR diff analysis, auto-fix, auto-merge, or truth mutation.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import` or `fireflies_ai`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Slack, ClickUp, Granola, and Microsoft Teams are read-first MVP evidence providers; Gmail/Outlook/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.

## Feature 12 Step 1 Backend Plan

MVP Product Brain Agent Files are implemented as deterministic backend projections under `/v1/projects/:projectId/agent-files`. The service creates default file sets, previews generated Markdown, persists generated file versions inside Orchestra, records content hashes and source metadata, applies MVP provider gating, redacts secret-like content, and emits audit events.

Step 1 deliberately excludes GitHub writes, PR creation, commits, local CLI sync, automatic sync, MCP resources for agent files, Product Brain mutation, Live Doc mutation, and proposal acceptance/rejection.

## Feature 13 Part 1 Backend Plan

MVP implements the read-first GitHub foundation only: GitHub App installation records, repository metadata, repository-project links, optional identity-only user links, signed webhook ingestion with delivery dedupe, sync-run records, and normalized engineering evidence. MVP keeps `GITHUB_READ_ONLY_MODE=true`, rejects write flags, disables content scan and PR automation, and stores no raw GitHub tokens/private keys/webhook secrets/OAuth secrets in Prisma.

Future FDE dashboard intelligence, conflict radar, safe-to-touch scoring, rationale trace, TODO aggregation, comments, PR creation, branch creation, file writes, deploy actions, auto-merge, Product Brain mutation, Live Doc mutation, and proposal acceptance/rejection are out of scope.

## Feature 13 Part 2 Backend Plan

The MVP Engineering Evidence Index builds on the GitHub foundation instead of reimplementing it. It normalizes Part 1 GitHub evidence, Agent Run Memory, route registry metadata, and manual registry entries into project-scoped `EngineeringEvidenceItem` rows. It exposes internal foundation APIs for engineering evidence, Mock vs Real, Integration Seams, Branch & Deploy Truth, TODO/FIXME, and manual entries.

## Feature 13 Part 3 Backend Plan

The MVP FDE Readiness Intelligence layer builds on Part 1 and Part 2. It reads Engineering Evidence, accepted decisions, Agent Context/Run evidence, Product Brain/Live Doc links where available, Fireflies/manual transcript evidence, and manual registry entries to create Conflict Radar findings, Safe-to-Touch signals, Duplicate Work findings, Live Working Map signals, Rationale Trace hops, and decision engineering links.

Part 3 is internal, read-first, and MVP-safe. It excludes hidden providers by default, does not claim true IDE live presence, and does not implement the final dashboard replacement, Context Snapshot Button, GitHub writes, PR creation, comments, auto-merge, deploy actions, Product Brain mutation, Live Doc mutation, accepted decision creation, or proposal acceptance/rejection.

The MVP implementation stays read-first and internal-only by default. It does not scan broad repository contents unless future allowlisted scanning is explicitly configured, does not expose client-facing engineering evidence, does not write to GitHub, does not mutate deploy providers, does not update Product Brain or Live Doc truth, and does not accept/reject proposals.
