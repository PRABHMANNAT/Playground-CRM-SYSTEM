# MVP Scope

`mvp-v0` is a same-repo backend branch/profile, not a stripped backend or a copied repo. It keeps the full TypeScript/Fastify codebase, Prisma schema, migrations, role fields, Product Brain versioning, truth-gating internals, audit records, communication evidence, and future-ready modules.

MVP behavior is opt-in through runtime flags. With `MVP_MODE=true` and `MVP_EQUAL_PROJECT_ACCESS=true`, active internal project members with project role `manager` or `dev` can use selected MVP-safe project mutation paths equally. Normal mode keeps the existing manager/dev/client authorization model.

## Included In Part 1

- Central MVP feature flags in `src/config/env.ts`.
- Central policy helpers in `src/lib/mvp/policy.ts`.
- Equal active-internal-member access for selected existing MVP-safe actions.
- Provider gating that keeps `manual_import` and `fireflies_ai` visible while disabling direct Slack, Gmail, Outlook, Microsoft Teams, and WhatsApp providers in MVP mode by default.
- Feature-visibility gates for finance, subscriptions, external calendar sync, client portal exposure, audio transcription, Calendly, and version history.
- Documentation and tests for normal-mode compatibility and MVP behavior.

## Explicitly Not Included In Part 1

- New PRD/SRS generation flow.
- New manual context model beyond Part 4.
- Image/chart/screenshot context model beyond the Part 5 stored captioned-context path.
- Mermaid diagram persistence.
- Coding requirements extraction.
- Socrates action layer.
- MVP smoke script.
- New calendar or Calendly integration.

These remain later MVP steps. The Part 1 branch only adds the runtime profile and policy foundation.

## Included Through Part 7 On `mvp-v0`

- Part 2: lightweight `ProjectResponsibility` rows for team ownership/task context, dashboard summaries, audit events, and Socrates `project_responsibility` evidence.
- Part 3: generated PRD/SRS documents persisted through immutable `Document`/`DocumentVersion` flow and normal parse/chunk/embed/Product Brain rebuild paths.
- Part 4: internal manual context entries (`ProjectContextEntry`) with dedicated chunks, metadata-only attachments, soft delete, audit/change tracking, Socrates `project_context` evidence, dashboard `manualContext` summary, and generated-document `context:<uuid>` refs.
- Part 5: multipart context uploads for charts, screenshots, WhatsApp screenshots, and PDF/DOCX/TXT/Markdown context files. Image bytes are stored safely but only caption/description/manual summary is indexed; audio transcription, OCR-heavy behavior, direct WhatsApp integration, and fake vision summaries remain out of scope.
- Part 6: persisted Mermaid diagrams as internal `ProjectDiagram` artifacts with Live Doc section embedding, Socrates `project_diagram` citations/open targets, safe Mermaid validation, and dashboard diagram summaries.
- Part 7: persisted engineering requirements extraction as `ArtifactType.engineering_requirements` plus `ProjectCodingRequirements`, with evidence-backed structured output, a validated Mermaid main coding flowchart, Live Doc derived sections, Socrates `coding_requirements` citations/open targets, dashboard engineering summary, audit events, and history/current/flowchart routes.

Manual/image context, persisted diagrams, and coding requirements remain source evidence/artifacts only. They do not automatically mutate accepted Product Brain or Live Doc truth.

## MVP Part 7 Coding Requirements Contract

Internal project routes:

- `POST /v1/projects/:projectId/coding-requirements/generate`
- `GET /v1/projects/:projectId/coding-requirements/current`
- `GET /v1/projects/:projectId/coding-requirements/history`
- `GET /v1/projects/:projectId/coding-requirements/flowchart`

Generation request fields: optional `prompt`, `focus` (`full_project`, `frontend`, `backend`, `api`, `ai`, `data_model`, `integrations`, `testing`, `deployment`), required `includeMermaid=true`, `saveFlowchart`, and up to 20 same-project `sourceRefs`.

Output includes summary, modules, global requirements, integration points, assumptions, unknowns, suggested build order, safe Mermaid `flowchart TD|LR`, citations/openTargets, generated timestamp, and evidence summary. The backend validates Mermaid and drops hallucinated citations/openTargets not present in the evidence pack.

When `saveFlowchart=true`, the main coding flowchart is persisted as `ProjectDiagram.diagramType=coding_flow`. Live Doc current payload may include read-only derived sections `coding_requirements`, `main_coding_flowchart`, `module_breakdown`, and `implementation_unknowns`.

Normal mode keeps manager-only generation. MVP equal-access mode allows active internal project members. Client JWTs and tokenized client routes cannot access coding requirements.

## MVP Part 6 Diagram Contract

Persisted diagrams are internal project routes:

- `POST /v1/projects/:projectId/diagrams/generate`
- `POST /v1/projects/:projectId/diagrams`
- `GET /v1/projects/:projectId/diagrams`
- `GET /v1/projects/:projectId/diagrams/:diagramId`
- `PATCH /v1/projects/:projectId/diagrams/:diagramId`
- `DELETE /v1/projects/:projectId/diagrams/:diagramId`
- `POST /v1/projects/:projectId/live-doc/sections/:sectionKey/diagrams/:diagramId/embed`
- `DELETE /v1/projects/:projectId/live-doc/sections/:sectionKey/diagrams/:diagramId`

Supported types are `flowchart`, `coding_flow`, `requirement_flow`, `system_process`, `sequence`, `module_dependency`, and `architecture`. Unsafe Mermaid is rejected. The backend stores Mermaid source and the frontend renders it. Part 6 does not implement server-side Mermaid rendering, image export, PDF export, collaboration editing, rollback/version restore, coding extraction, or Socrates action application.

## Safety Boundaries

- Client-token routes remain separate and do not gain internal project access.
- JWT users with `workspaceRoleDefault=client` remain blocked from internal routes.
- Project-role `client`, inactive members, non-members, wrong-org users, and wrong-project users remain blocked.
- Client-safe projections remain filtered and must not expose internal communication, connector, proposal, or provider metadata.
- Fireflies.ai remains communication evidence, not Product Brain truth.
