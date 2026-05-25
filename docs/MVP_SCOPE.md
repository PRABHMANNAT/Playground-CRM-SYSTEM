# MVP Scope

`mvp-v0` is a same-repo backend branch/profile, not a stripped backend or a copied repo. It keeps the full TypeScript/Fastify codebase, Prisma schema, migrations, role fields, Product Brain versioning, truth-gating internals, audit records, communication evidence, and future-ready modules.

MVP behavior is opt-in through runtime flags. With `MVP_MODE=true` and `MVP_EQUAL_PROJECT_ACCESS=true`, active internal project members with project role `manager` or `dev` can use selected MVP-safe project mutation paths equally. Normal mode keeps the existing manager/dev/client authorization model.

## Included In Part 1

- Central MVP feature flags in `src/config/env.ts`.
- Central policy helpers in `src/lib/mvp/policy.ts`.
- Equal active-internal-member access for selected existing MVP-safe actions.
- Provider gating that keeps `manual_import`, `fireflies_ai`, `slack`, `clickup`, `granola`, and `microsoft_teams` visible while disabling Gmail, Outlook, and WhatsApp providers in MVP mode by default.
- Feature-visibility gates for finance, subscriptions, external calendar sync, client portal exposure, audio transcription, Calendly, and version history.
- Documentation and tests for normal-mode compatibility and MVP behavior.

## Explicitly Not Included In Part 1

- New PRD/SRS generation flow.
- New manual context model beyond Part 4.
- Image/chart/screenshot context model beyond the Part 5 stored captioned-context path.
- Mermaid diagram persistence.
- Coding requirements extraction.
- MVP smoke script.
- New calendar or Calendly integration.

The remaining deferred items are full MVP launch smoke coverage and new external calendar/Calendly integration.

## MVP Part 9 Communication And Calendar Profile

Part 9 makes the MVP runtime profile explicit:

- `manual_import`, `fireflies_ai`, `slack`, `clickup`, `granola`, and `microsoft_teams` are the default MVP communication provider profile.
- Direct Gmail, Outlook, and WhatsApp Business connect/sync/webhook ingestion returns `communication_provider_disabled_in_mvp` in MVP mode unless explicitly enabled. Slack and Microsoft Teams are intentionally allowed as conversation evidence; ClickUp is intentionally allowed as task/comment/work-status evidence with read-first OAuth, selected sync, and webhook verification when configured; Granola is intentionally allowed as read-first meeting evidence with API-key connection, folder scoping, polling sync, and no webhooks or write actions. All remain read-first and truth-gated.
- Microsoft Teams uses Microsoft Graph OAuth, may require tenant admin consent, reads selected Teams channel messages and replies, and requires selected teams/channels before sync. Orchestra does not send Teams messages, edit Teams messages, modify Teams channels, or treat Teams evidence as accepted Product Brain/Live Doc truth.
- Manual transcripts, manual chat exports, and WhatsApp text exports remain manual evidence through communication import or project context; WhatsApp screenshots remain manual image context.
- Fireflies manual transcript import is launch-ready. Fireflies live API sync and webhooks remain readiness-gated by `FIREFLIES_*` configuration and are not live-provider launch proof unless the dedicated live smoke proves them.
- Simple manual calendar/meeting/deadline display remains available. External Google/Outlook calendar sync is disabled unless `MVP_ENABLE_CALENDAR_SYNC=true`.
- Finance, subscription, cost-entry, renewal, and recurring meeting-series routes are hidden or disabled by default in MVP mode.
- Dashboard MVP payloads expose bounded communication/calendar summaries and omit finance/subscription/cost details when their flags are off.

## Feature 13 Part 4 FDE Readiness Dashboard

Part 4 makes the canonical project dashboard route, `GET /v1/projects/:projectId/dashboard`, readiness-first in `mvp-v0`. The response uses `dashboardKind=fde_readiness`, keeps old MVP operational stats under `operationalSummary`, and exposes MVP-safe readiness sections for Mock vs Real, Integration Seams, Conflict Radar, Safe-to-Touch, Live Working Map, Rationale Trace/Decision Log, Duplicate Work, Branch & Deploy Truth, Agent Activity, TODO/FIXME, and Context Snapshot suggestions.

This dashboard is read-first. It does not write GitHub, create PRs, comment, auto-merge, trigger deploys, mutate Product Brain, mutate Live Doc, accept/reject proposals, create accepted decisions, or claim true IDE live presence. Context Snapshot is powered by Agent Context Packs and does not execute external agents. Slack, ClickUp, Granola, and Microsoft Teams are read-first evidence providers in MVP; Gmail/Outlook/WhatsApp evidence remains excluded by default.

## Included Through Part 8 On `mvp-v0`

- Part 2: lightweight `ProjectResponsibility` rows for team ownership/task context, dashboard summaries, audit events, and Socrates `project_responsibility` evidence.
- Part 3: generated PRD/SRS documents persisted through immutable `Document`/`DocumentVersion` flow and normal parse/chunk/embed/Product Brain rebuild paths.
- PRD-backed Live Doc: uploaded/generated PRD/SRS can become the primary Live Doc source; `/live-doc/current` renders current overlays over immutable source sections and the document viewer remains provenance.
- Part 4: internal manual context entries (`ProjectContextEntry`) with dedicated chunks, metadata-only attachments, soft delete, audit/change tracking, Socrates `project_context` evidence, dashboard `manualContext` summary, and generated-document `context:<uuid>` refs.
- Part 5: multipart context uploads for charts, screenshots, WhatsApp screenshots, and PDF/DOCX/TXT/Markdown context files. Image bytes are stored safely but only caption/description/manual summary is indexed; audio transcription, OCR-heavy behavior, direct WhatsApp integration, and fake vision summaries remain out of scope.
- Part 6: persisted Mermaid diagrams as internal `ProjectDiagram` artifacts with Live Doc section embedding, Socrates `project_diagram` citations/open targets, safe Mermaid validation, and dashboard diagram summaries.
- Part 7: persisted engineering requirements extraction as `ArtifactType.engineering_requirements` plus `ProjectCodingRequirements`, with evidence-backed structured output, a validated Mermaid main coding flowchart, Live Doc derived sections, Socrates `coding_requirements` citations/open targets, dashboard engineering summary, audit events, and history/current/flowchart routes.
- Part 8: persisted `SocratesAction` proposals with explicit Apply/Reject routes, strict action payload schemas, safe domain-service execution, audit events, and no auto-apply from chat output.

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

## MVP Part 8 Socrates Action Contract

Internal project routes:

- `POST /v1/projects/:projectId/socrates/sessions/:sessionId/actions`
- `GET /v1/projects/:projectId/socrates/actions`
- `GET /v1/projects/:projectId/socrates/actions/:actionId`
- `POST /v1/projects/:projectId/socrates/actions/:actionId/apply`
- `POST /v1/projects/:projectId/socrates/actions/:actionId/reject`

Supported actions are PRD/SRS generation, context note creation, diagram create/generate, Live Doc diagram embed, coding requirements generation, responsibility/task create/update, and manual calendar meeting creation.

Socrates answers may include persisted `suggested_actions[]` with `actionId`, but these are proposals only. Backend state changes only after Apply revalidates the payload and references and calls the existing target service. Reject records user intent without target mutation.

Normal mode keeps persisted action create/apply/reject manager-only. MVP equal-access mode allows active internal project members. Client JWTs, tokenized client routes, inactive members, non-members, and wrong-project refs remain blocked.

Action audit events are `socrates_action_created`, `socrates_action_applied`, `socrates_action_rejected`, and `socrates_action_failed`; domain services also emit their own audit events. Actions never silently mutate accepted Product Brain truth.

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

## Agent Context Pack Step 1

Feature 11 Step 1 adds project-scoped Agent Context Packs. Packs are derived, citation-backed, token-estimated artifacts available through `/v1/projects/:projectId/agent-context-packs`; they can be created, listed, viewed, refreshed, archived, and soft-deleted. Feature 11 Step 2 exports existing packs as copy-friendly Markdown, Claude, Codex, Cursor, AGENTS.md, JSON, GitHub issue brief, and GitHub PR brief content. Exports do not execute agents, create MCP tools, store agent runs, call GitHub APIs, mutate Product Brain or Live Doc truth, accept/reject proposals, or rewrite original PRD/SRS bytes. In `mvp-v0`, communication evidence defaults to manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams; disabled providers are filtered again at export time. Granola supports API-key connection, readiness, folder scoping, and read-first note/summary/transcript sync into provider-neutral communication evidence. Microsoft Teams supports Microsoft OAuth, selected team/channel scope, and read-first channel/reply sync into provider-neutral communication evidence. See `docs/AGENT_CONTEXT_LAYER.md`.

Feature 11 Step 3 adds manual Agent Run Memory in MVP mode. Active internal project members can record what an external agent did with a context pack/export, link branch/commit/PR metadata, files/modules touched, tests/docs/risks/follow-ups, and mark the run reviewed, accepted, rejected, needs follow-up, or failed. It remains manual: no Claude/Codex/Cursor execution, no GitHub PR ingestion, no repo scanning, no MCP, no drift detection, and no Product Brain or Live Doc truth mutation.
## Feature 11 Step 5 Scope

MVP includes context-pack quality scoring and manual agent-run quality/drift review. It may flag missing requirements, hallucinated assumptions, unsupported scope expansion, MVP-mode violations, security/client-safe risks, test gaps, docs gaps, and follow-up questions from manually recorded agent evidence.

MVP does not include automatic PR diff analysis, repo scanning, auto-fix, auto-merge, autonomous coding, direct Claude/Codex/Cursor execution, client-facing quality review, Product Brain mutation, Live Doc mutation, accepted-decision creation, or proposal acceptance/rejection through Step 5.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import` or `fireflies_ai`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Slack, ClickUp, Granola, and Microsoft Teams are read-first MVP evidence providers; Gmail/Outlook/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.

## Feature 12 Step 1 Scope

MVP includes Product Brain Agent Files foundation: project-scoped default file sets, deterministic Markdown preview, generated file-version persistence inside Orchestra, citations/openTargets, limitations, warnings, content hashes, branch/profile metadata, and additive database tables.

MVP does not write generated files to GitHub or the local repo, open PRs, create commits, create a CLI, auto-sync, expose agent files through MCP, mutate Product Brain, mutate Live Doc, or accept/reject proposals. Manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams are allowed by default; Gmail/Outlook/WhatsApp evidence is excluded unless MVP flags explicitly enable it.

## Feature 13 Part 1 Scope

MVP includes the read-first GitHub Integration Foundation: GitHub App installation metadata, repository/project mapping, optional identity-only GitHub user linking, signed webhook ingestion, dedupe, safe backfill sync runs, and normalized engineering evidence for future FDE Readiness Dashboard work. Backfill covers bounded repository metadata, branches, PRs, PR changed files, commits, commit changed files, PR reviews, and PR review comments without repo mutation or unbounded source-content storage.

## Feature 13 Part 2 Scope

MVP includes the read-first Engineering Evidence Index foundation: provider-neutral evidence items, refresh runs, manual registry entries, Mock vs Real foundation, Integration Seams foundation, Branch & Deploy Truth foundation, TODO/FIXME foundation, and Agent Run evidence normalization. Engineering evidence is evidence, not Product Brain truth. Part 2 does not implement final FDE dashboard intelligence, Conflict Radar, Safe-to-Touch, Rationale Trace, GitHub writes, PR creation, comments, auto-merge, broad repo scanning, Product Brain mutation, Live Doc mutation, or proposal acceptance/rejection.

MVP does not implement client-facing GitHub integration, GitHub PR creation, comments, review requests, branch creation, file writes, repo mutation, broad content scanning, auto-merge, Product Brain mutation, Live Doc mutation, accepted-decision creation, or proposal acceptance/rejection through GitHub data.
