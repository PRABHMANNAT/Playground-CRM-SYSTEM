# MVP Frontend Contract

This contract describes the `mvp-v0` runtime profile on the same Orchestra backend. It is not a separate backend repo, stripped schema, or forked migration set.

Frontend teams should use this with [MVP_frontend.md](MVP_frontend.md), [API_SPEC.md](API_SPEC.md), [api_point.md](api_point.md), [MVP_SMOKE.md](MVP_SMOKE.md), and [MVP_RELEASE_CHECKLIST.md](MVP_RELEASE_CHECKLIST.md). The frontend must use backend state, backend citations/open targets, and backend Socrates action IDs; it must not synthesize Product Brain truth, fabricate open targets, or apply Socrates actions without the explicit Apply endpoint.

The MVP frontend must use Orchestra backend API routes for application data. It must not query Supabase tables directly with anon/authenticated clients. Current Supabase RLS is intentionally backend-only and denies direct table access unless a future scoped RLS architecture is explicitly implemented and documented.

## Part 10 MVP Proof Contract

The backend now exposes diagnostic MVP smoke commands:

- `npm run smoke:mvp:dry-run`
- `npm run smoke:mvp:mock`
- `npm run smoke:mvp:http`

Dry-run and mock reports are diagnostics only. The frontend should treat only an HTTP MVP smoke report with `proofLevel=http`, `status=passed`, `launchLoopProven=true`, `canBeUsedForLaunchProof=true`, and non-zero HTTP requests as staging proof that the deployed backend loop is ready.

Frontend MVP behavior should assume the flag profile in `.env.mvp.example`: client portal, visible version-history UX, advanced providers, finance, subscriptions, costs, external calendar sync, raw audio transcription, and complex approval workflow UI are hidden unless a deployment explicitly enables those flags.

MVP frontend product surfaces are auth, project list/detail, team/responsibilities, documents, generated PRD/SRS, manual/image context, Fireflies/manual transcript import, Socrates, Socrates actions, diagrams, Live Doc, coding requirements, simple calendar, and dashboard. Hidden or disabled MVP surfaces are advanced direct providers, finance, subscriptions, costs, direct WhatsApp provider access, raw audio transcription, complex roles, and approval workflow UI beyond backend truth-gating.

## Part 9 Communication And Calendar Profile

In MVP mode the frontend should treat `manual_import`, `fireflies_ai`, `slack`, `clickup`, `granola`, and `microsoft_teams` as the visible communication provider profile. Slack and Microsoft Teams are conversation evidence and may be readiness-gated when env is missing. ClickUp is task/comment/work-status evidence; OAuth, selected task/comment/event sync, and webhook verification are available when configured, while write actions and attachment/Docs ingestion remain disabled. Granola is read-first meeting evidence: the UI can connect with an API key or managed secret reference, test readiness, list folders, configure selected folders/date range, and start polling sync; it must not present Granola OAuth, webhooks, write actions, or direct truth updates. Gmail, Outlook, and WhatsApp Business readiness/connect/sync/webhook actions are disabled unless backend flags explicitly enable them; disabled routes return `communication_provider_disabled_in_mvp`.

Microsoft Teams pilot flow: Project Settings -> Integrations -> Microsoft Teams -> Connect -> Microsoft OAuth consent -> return to Orchestra -> choose teams/channels -> start sync. Some Microsoft tenants may require admin consent for `ChannelMessage.Read.All`. Orchestra reads selected Teams channel messages and replies through Microsoft Graph, does not send or edit Teams messages, does not modify channels, and never updates Product Brain or Live Doc directly from Teams evidence.

Communication timeline/review payloads may now include `sourceSubTypes`, `proposalStatuses`, `insightStatuses`, and `providerOpenTarget` for visible providers. Frontend filters may pass `provider`, `connectorId`, `sourceSubType`, `insightStatus`, and `proposalStatus` to the backend timeline route. `providerOpenTarget` is a project-internal evidence target and must be rendered as provenance, not Product Brain truth; unavailable/deleted sources should be shown as unavailable and not opened as active evidence.

Project dashboard communication summaries include `providerPressure[]` for visible providers with connector, sync, insight, blocker/action, pending-proposal, and health counts. The frontend must label these as operational/review pressure. Dashboard pressure cannot accept/reject proposals, mutate Product Brain, mutate Live Doc, or imply hidden providers are enabled.

Manual transcripts and chat exports use `/v1/projects/:projectId/communications/import` with `provider="manual_import"` or project context when they are general context. Fireflies completed transcript import uses the same communication import route with `provider="fireflies_ai"`. Granola synced summaries/transcript segments appear as internal communication evidence only after backend sync; pending proposals are not truth and accepted proposals still use the existing accepted-change flow. WhatsApp screenshots are manual image context and WhatsApp text exports are manual chat/context imports, not direct WhatsApp provider ingestion.

Simple calendar display remains available through `/v1/calendar` and project meetings/deadlines routes. External calendar connections/sync are disabled unless `MVP_ENABLE_CALENDAR_SYNC=true`; finance, subscription, cost, renewal, and recurring meeting-series surfaces are disabled by default in MVP mode. Dashboard project payloads include bounded `communication` and `calendar` summaries and omit `financials`/`subscriptions` when their flags are off.

## Part 3 Generated PRD/SRS

Part 3 lets internal project members generate a basic PRD or SRS and persist it as a normal source document.

## Feature 13 Part 3 FDE Readiness Intelligence

`mvp-v0` exposes MVP-safe internal readiness intelligence under `/v1/projects/:projectId/fde-readiness/*`. The frontend can render Conflict Radar, Safe-to-Touch, Duplicate Work, Live Working Map, Rationale Trace, and decision engineering link data from these routes. Every panel should show confidence, severity/status, citations/openTargets, warnings, limitations, and the read-only/no-truth-mutation notice.

MVP behavior is intentionally conservative:

- `unknown` is valid when evidence is insufficient.
- Low-confidence rationale trace hops are possible related rationale, not confirmed cause.
- Live Working Map is evidence freshness, not true IDE live presence.
- Hidden providers remain excluded by default.
- GitHub writes, PR creation, comments, auto-merge, deploy actions, Product Brain mutation, Live Doc mutation, and proposal acceptance/rejection are not available.

Routes:

- `GET /v1/projects/:projectId/documents/generation-templates`
- `POST /v1/projects/:projectId/documents/generate`

Generate body:

```json
{
  "kind": "prd",
  "template": "basic_mvp",
  "prompt": "Build a rental management MVP for landlords and tenants",
  "contextIds": ["document:document-uuid", "responsibility:responsibility-uuid", "context:context-uuid"],
  "tone": "plain",
  "includeCodingHints": true,
  "title": "Rental Management MVP PRD",
  "rebuildBrain": false
}
```

Typed context refs supported after Part 4 are `document:<uuid>`, `responsibility:<uuid>`, and `context:<uuid>`. Untyped refs are rejected. Generated titles are trimmed, bounded, and sanitized before they are returned or persisted. Generated documents are internal by default, use `sourceLabel=generated_by_socrates`, and appear in document list/viewer immediately with processing status `queued` until parse/chunk/embed jobs finish.

Response:

```json
{
  "documentId": "document-uuid",
  "documentVersionId": "version-uuid",
  "status": "queued",
  "title": "Rental Management MVP PRD",
  "kind": "prd",
  "next": {
    "viewerUrl": "/v1/projects/project-uuid/documents/document-uuid/view",
    "rebuildBrainRecommended": true,
    "brainRebuildQueued": false
  }
}
```

Generated PRD/SRS content is project source context, not accepted Product Brain truth by itself. Frontend should show the returned next step and recommend Product Brain rebuild when `rebuildBrainRecommended=true`.

Generated and uploaded PRD/SRS documents now participate in the PRD-backed Live Doc source model. If no primary Live Doc source exists, a generated PRD/SRS can become the primary source automatically; `makePrimaryLiveDoc=true` can force the generated PRD/SRS to become the source. The frontend should use `/v1/projects/:projectId/live-doc/current` as the main project document and keep `/documents/:documentId/view` as immutable provenance. PRD-backed sections use `sectionKey = doc:<documentSectionId>` and expose `originalText`, `currentText`, `effectiveText`, pending internal markers, accepted overlay markers, citations, and open targets.

## Part 4 Manual Context

Part 4 adds internal manual context entries for notes, decisions, chat exports, manual transcripts, meeting notes, team/task notes, and text captions. Part 5 extends the same context route with stored image/chart/screenshot attachments. Manual and image context are evidence, not accepted Product Brain truth, and they do not implement OCR-heavy parsing, audio transcription, direct WhatsApp integration, Mermaid persistence, coding extraction, or Socrates action creation.

Routes:

- `GET /v1/projects/:projectId/context`
- `POST /v1/projects/:projectId/context`
- `GET /v1/projects/:projectId/context/:contextId`
- `PATCH /v1/projects/:projectId/context/:contextId`
- `DELETE /v1/projects/:projectId/context/:contextId`
- `POST /v1/projects/:projectId/context/:contextId/reindex`
- `GET /v1/projects/:projectId/context/:contextId/attachments/:attachmentId/signed-url`
- `GET /v1/projects/:projectId/context/:contextId/attachments/:attachmentId/content`

Create body:

```json
{
  "type": "decision_note",
  "title": "KYC onboarding decision",
  "body": "Client PM said onboarding must support KYC before payment setup.",
  "sourceDate": "2026-05-01T00:00:00.000Z",
  "participants": ["Client PM", "Internal PM"],
  "tags": ["kyc", "onboarding"],
  "linkedMemberId": "optional-project-member-uuid",
  "importance": "high",
  "attachments": []
}
```

Allowed `type` values are `manual_note`, `decision_note`, `team_note`, `task_note`, `chat_export`, `manual_transcript`, `meeting_note`, `chart_caption`, `screenshot_caption`, and `other`. `generated_prd` and `generated_srs` are reserved; generated documents remain `Document`/`DocumentVersion`.

The frontend must render `body` as text or sanitized markdown, never trusted HTML. `<script` is rejected by the backend. JSON `attachments` remain metadata-only references; multipart uploads are the only Part 5 path that stores an original file.

Multipart upload uses the same `POST /v1/projects/:projectId/context` route with `Content-Type: multipart/form-data`.

Fields:

- `file`: required file part.
- `type`: `chart_image`, `screenshot`, `chat_screenshot`, `whatsapp_screenshot`, `chat_export`, `manual_transcript`, `meeting_note`, `other`, or direct `chart_caption`/`screenshot_caption`.
- `title`: required, 2-200 chars.
- `caption`: required for image/chart/screenshot/WhatsApp screenshot uploads.
- `description`: optional.
- `sourceDate`, `tags`, `participants`, `linkedMemberId`, `importance`: same meaning as JSON context.

Supported image MIME types default to `image/png`, `image/jpeg`, and `image/webp`, and the filename extension must also be `.png`, `.jpg`, `.jpeg`, or `.webp`. Supported file-context uploads default to PDF (`.pdf`), DOCX (`.docx`), TXT (`.txt`), and Markdown (`.md`/`.markdown`) with matching MIME and extension. Binary `application/octet-stream` is accepted only for text-like TXT/Markdown after a bounded text sniff. Audio files (`audio/*`, `.mp3`, `.wav`, `.m4a`, etc.) return `audio_file_context_not_supported_in_mvp`; unsupported files return `unsupported_context_file_type`.

Image body/indexing behavior:

```text
Title: Onboarding KYC Chart
Type: chart_caption
Caption: Chart showing onboarding funnel drop-off at KYC.
Description: Optional user-provided summary.
Evidence limitation: This image was not parsed as text. Socrates only has the user-provided caption/description unless vision summary is enabled.
```

The original file is stored internally and the DTO exposes safe attachment metadata only: attachment id, kind, original/safe filename, MIME type, file size, checksum, caption, description, storage status, created time, and open-target metadata. Normal context DTOs never expose raw `storageKey` or raw local filesystem paths. Use the signed-url route only after internal auth/project access validation when the viewer needs the original file; S3 returns a short-lived signed URL, while local/dev storage returns the authenticated `content` route path.

WhatsApp screenshot uploads are manual image context (`screenshot_caption` with metadata subtype), not direct WhatsApp ingestion. WhatsApp text exports should be uploaded as `chat_export` TXT/Markdown context. The backend does not create WhatsApp provider threads/messages from screenshots.

Soft delete returns `{ ok: true, deletedId }`, hides entries from normal list/RAG/dashboard results, and removes chunks. `includeDeleted=true` is manager/manage-context only.

## Part 2 Team And Responsibilities

Part 2 adds lightweight project responsibility context for MVP team setup. It is not Jira, Linear, a sprint board, or rollback/history restore.

Routes:

- `GET /v1/projects/:projectId/responsibilities`
- `POST /v1/projects/:projectId/responsibilities`
- `GET /v1/projects/:projectId/responsibilities/:responsibilityId`
- `PATCH /v1/projects/:projectId/responsibilities/:responsibilityId`
- `DELETE /v1/projects/:projectId/responsibilities/:responsibilityId`

Create body:

```json
{
  "memberId": "optional-project-member-uuid",
  "assigneeName": "optional manual assignee label",
  "title": "Own frontend onboarding",
  "description": "Build the MVP onboarding screens.",
  "area": "frontend",
  "status": "open",
  "source": "manual"
}
```

At least one of `memberId` or `assigneeName` is required. PATCH requests cannot clear both fields. `source=socrates` is reserved for future Socrates-created suggestions; Part 2 does not add Socrates action creation.

Response DTOs expose only safe fields: responsibility IDs, project/member IDs, assignee display data, title, description, area, status, source, created/updated actor IDs, and timestamps. They do not expose passwords, connector credentials, provider refs, audit internals, or client-token state.

## Dashboard

Project dashboard payloads include a bounded `responsibilities` block with active/blocked counts, counts by area/status, top member highlights, and `quickLinks.responsibilitiesPath`.

Project dashboard payloads also include a bounded `manualContext` block:

```json
{
  "totalCount": 3,
  "highImportanceCount": 1,
  "decisionNoteCount": 1,
  "manualTranscriptCount": 1,
  "imageContextCount": 1,
  "chartContextCount": 1,
  "screenshotContextCount": 0,
  "latestContextAt": "2026-05-04T00:00:00.000Z",
  "teamNoteCount": 1,
  "taskNoteCount": 0,
  "quickLinks": { "contextPath": "/projects/project-uuid/context" }
}
```

No full manual context bodies are returned in dashboard summaries.

The frontend should render this as a simple team/responsibility summary, not a task-management board.

## Socrates

Socrates can use responsibilities as internal project evidence for questions like “Who owns frontend?”, “What is Sara working on?”, and “Which tasks are blocked?”.

Citation/open-target type:

```json
{
  "targetType": "project_responsibility",
  "targetRef": {
    "projectId": "project-uuid",
    "responsibilityId": "responsibility-uuid"
  }
}
```

Responsibilities are team context only. They do not become Product Brain truth, proposals, or accepted requirements automatically.

Socrates can use manual context as internal evidence for questions like “What did we manually record about onboarding?”, “What decisions have we added manually?”, “Who said the KYC decision?”, and “What manual transcript mentioned authentication?”.

Manual context citation/open-target type:

```json
{
  "targetType": "project_context",
  "targetRef": {
    "projectId": "project-uuid",
    "contextId": "context-uuid",
    "contextChunkId": "optional-context-chunk-uuid",
    "attachmentId": "optional-context-attachment-uuid"
  }
}
```

Manual and image context are internal only. They are not exposed through tokenized client-share routes and are stripped from client-safe Socrates contexts. When Socrates uses caption-only image evidence, the answer should surface the limitation: “I only have the user-provided caption/description for this screenshot.”

## Auth

Normal mode keeps manager-only responsibility and manual-context mutations. In MVP mode with `MVP_EQUAL_PROJECT_ACCESS=true`, active internal `manager` and `dev` project members can create/update/delete responsibility and manual-context rows. JWT workspace clients, project-role clients, inactive members, non-members, wrong-project users, and tokenized client-share routes remain blocked.

## Persisted Mermaid Diagrams

Part 6 exposes internal persisted diagram artifacts for Mermaid source. The frontend renders Mermaid; the backend never renders Mermaid server-side.

Routes:

- `POST /v1/projects/:projectId/diagrams/generate`
- `POST /v1/projects/:projectId/diagrams`
- `GET /v1/projects/:projectId/diagrams`
- `GET /v1/projects/:projectId/diagrams/:diagramId`
- `PATCH /v1/projects/:projectId/diagrams/:diagramId`
- `DELETE /v1/projects/:projectId/diagrams/:diagramId`
- `POST /v1/projects/:projectId/live-doc/sections/:sectionKey/diagrams/:diagramId/embed`
- `DELETE /v1/projects/:projectId/live-doc/sections/:sectionKey/diagrams/:diagramId`

Diagram DTOs include `id`, `projectId`, `title`, `description`, `diagramType`, `mermaidSource`, `source`, `status`, linked ids, created/updated actor ids, timestamps, and `embeddedInLiveDoc`. Live Doc sections include:

```json
{
  "diagrams": [
    {
      "id": "diagram-uuid",
      "title": "Onboarding flow",
      "description": "Flowchart for onboarding.",
      "diagramType": "flowchart",
      "mermaidSource": "flowchart TD\n  A --> B",
      "source": "user_created",
      "embeddedAt": "2026-05-19T00:00:00.000Z",
      "sortOrder": 0
    }
  ]
}
```

Mermaid validation is conservative: flow-style diagrams must start with `flowchart` or `graph`; sequence diagrams must start with `sequenceDiagram`; HTML/script/embed/SVG/image tags, event handlers, unsafe URL protocols, and Mermaid init/config directives are rejected. Diagrams are internal evidence/artifacts, not accepted Product Brain truth by themselves.

Project dashboard payloads include a bounded `diagrams` summary with `totalCount`, `embeddedCount`, `byType`, `latestDiagramAt`, and `quickLinks.diagramsPath`. Dashboard summaries never include Mermaid source.

## Coding Requirements

Part 7 exposes internal coding requirements routes:

- `POST /v1/projects/:projectId/coding-requirements/generate`
- `GET /v1/projects/:projectId/coding-requirements/current`
- `GET /v1/projects/:projectId/coding-requirements/history`
- `GET /v1/projects/:projectId/coding-requirements/flowchart`

Render coding requirements as an engineering artifact, not Product Brain truth. The payload includes summary, modules, APIs, data models, dependencies, risks, build order, assumptions, unknowns, citations/openTargets, and a safe Mermaid `flowchart TD|LR`.

When `saveFlowchart=true`, the backend persists a `ProjectDiagram` with `diagramType=coding_flow`; the frontend renders Mermaid from backend source and must not trust it as HTML. The backend does not render Mermaid server-side.

Live Doc current payload may include read-only derived sections: `coding_requirements`, `main_coding_flowchart`, `module_breakdown`, and `implementation_unknowns`. These sections do not rewrite accepted Live Doc text.

Project dashboard payloads include bounded `engineering` summary counts and quick links only; they do not include the full payload or Mermaid source. Socrates may return `coding_requirements` citations/openTargets for developer-facing questions. Client-safe/tokenized client surfaces must not expose them.

## Socrates Actions

Part 8 exposes internal Apply/Reject routes for backend-persisted Socrates action proposals:

- `POST /v1/projects/:projectId/socrates/sessions/:sessionId/actions`
- `GET /v1/projects/:projectId/socrates/actions`
- `GET /v1/projects/:projectId/socrates/actions/:actionId`
- `POST /v1/projects/:projectId/socrates/actions/:actionId/apply`
- `POST /v1/projects/:projectId/socrates/actions/:actionId/reject`

Socrates stream `done` payloads may include `suggested_actions[]` with `{ actionId, type, label, payload, status: "proposed", confidence, requiresConfirmation: true }`. The frontend must render these as confirmation affordances only. It must call the apply/reject endpoints using `actionId`; it must not execute raw model payloads or treat suggestions as already applied.

Supported action types are `generate_prd`, `generate_srs`, `create_context_note`, `create_diagram`, `embed_diagram_in_live_doc`, `generate_coding_requirements`, `create_responsibility`, `assign_task`, `update_team_member_responsibility`, and `create_calendar_event`.

Action statuses are `proposed`, `applying`, `applied`, `rejected`, and `failed`. `applying` is a transient backend execution state; the frontend should disable duplicate Apply attempts while it is present. Reapplying an already applied action returns the stored result without duplicating side effects, and concurrent Apply calls are blocked by the backend. Applying rejected/failed actions returns a conflict. Failed actions include `failureReason`.

Action payloads are backend-validated, strict, bounded, project-scoped, and reject unsafe Mermaid/HTML/script content plus secret-like keys. Action results expose only safe IDs/open targets/summaries, not generated content, Mermaid source, prompts, provider metadata, or credentials. Normal mode keeps manager-only apply/reject behavior; MVP equal-access mode allows active internal project members. Client JWTs and tokenized client routes cannot create, view, apply, or reject actions.

## Agent Context Pack Step 1

Feature 11 Step 1 adds project-scoped Agent Context Packs. Packs are derived, citation-backed, token-estimated artifacts available through `/v1/projects/:projectId/agent-context-packs`; they can be created, listed, viewed, refreshed, archived, and soft-deleted. Feature 11 Step 2 adds copy-friendly export routes for existing packs: list formats, preview an export, and generate an export. Supported formats are Markdown, Claude prompt, Codex prompt, Cursor context, AGENTS.md content, JSON, GitHub issue brief, and GitHub PR brief. The frontend should render `content`/`copyText`, suggested filename, token estimate, warnings, limitations, citations, and open targets. Client-safe export is readiness-gated unless the backend returns support for it. Exports do not execute agents, write files, call GitHub APIs, mutate Product Brain or Live Doc truth, accept/reject proposals, or rewrite original PRD/SRS bytes. In `mvp-v0`, manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams are the default communication evidence sources; Gmail/Outlook/WhatsApp evidence is filtered unless MVP flags explicitly allow it. Granola connect UI should show API-key instructions and must never display a stored key after submission. Teams connect UI should show Microsoft OAuth/admin-consent requirements and selected team/channel scoping. See `docs/AGENT_CONTEXT_LAYER.md`.

Feature 12 Step 3 adds MVP-safe agent-file status surfaces. The frontend can render quality score/label, drift findings, release-gate status, GitHub readiness blockers, and optional dry-run PR plan from `/quality`, `/drift`, `/release-gate`, `/github-readiness`, and `/sync/github-pr`. MVP UI copy must say GitHub PR sync is disabled or readiness-gated by default, only generated Markdown files are eligible, no code files are written, no auto-merge occurs, and generated files/reports/PRs are projections or operational metadata rather than Product Brain truth.

Feature 11 Step 3 adds the MVP Agent Runs surface contract. The frontend can create manual runs from a context pack/export, list/filter by provider/status/task type/review state/branch/PR/follow-up, view full run details, update prompt/output summaries and engineering links, record tests/docs/risks/follow-ups, review the run, and archive or soft-delete it. Lifecycle transitions must use `/status` or `/review`; `PATCH` is for metadata edits only. Dashboard payloads include `agentRuns` for recent runs and review/follow-up pressure. Socrates uses `agent_run` citations/open targets for internal agent-memory answers. UI copy must label runs as implementation evidence, not accepted Product Brain truth.
## Agent Quality and Drift Surface

MVP frontend can build Step 5 from the Agent Context routes. Required views are a quality score panel for context packs, an agent-run review detail, a review finding list, and dashboard/review pressure cards. MVP must label all findings as review evidence and must not expose Gmail/Outlook/WhatsApp evidence unless feature flags explicitly enable those providers.

Project dashboard payloads and `/agent-quality-reviews/pressure` expose bounded review-pressure counts: possible drift, needs follow-up, high/critical findings, context packs needing improvement, MVP-mode violations, test gaps, and docs gaps. These are review signals, not accepted Product Brain truth.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import` or `fireflies_ai`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Slack, ClickUp, Granola, and Microsoft Teams are read-first MVP evidence providers; Gmail/Outlook/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.

## MVP Product Brain Agent Files Contract

Feature 12 Step 1 adds MVP-safe generated Markdown file sets. The frontend can list file sets, preview the default file set, generate file versions inside Orchestra, inspect individual files, and list/get file versions. The default file set always includes `AGENTS.md`, `ORCHESTRA_CONTEXT.md`, `docs/orchestra/PRODUCT_BRAIN.md`, `docs/orchestra/CODING_REQUIREMENTS.md`, `docs/orchestra/OPEN_QUESTIONS.md`, `docs/orchestra/AGENT_MEMORY.md`, and `docs/orchestra/DRIFT_AND_REVIEW.md`.

The frontend must label these files as derived projections, not Product Brain truth. Step 1 does not write to GitHub, open PRs, create commits, create a CLI, auto-sync, expose MCP resources, mutate Product Brain, mutate Live Doc, or accept/reject proposals. Manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams are allowed by default; Gmail/Outlook/WhatsApp evidence is excluded unless MVP flags explicitly enable it.

## MVP GitHub Integration Contract

The frontend can later build MVP-safe setup/status screens from `/v1/github/readiness`, `/v1/github/install-url`, `/v1/github/installations`, `/v1/github/installations/:installationId/repositories`, `/v1/projects/:projectId/github`, `/v1/projects/:projectId/github/repositories/link`, `/v1/projects/:projectId/github/backfill`, `/v1/projects/:projectId/github/sync-runs`, and `/v1/github/user-link*`. Show read-only/no-write warnings. Do not expose client GitHub views, PR creation, comments, auto-merge, repo mutation, Product Brain mutation, Live Doc mutation, or proposal accept/reject controls.

Outside test mode, installation setup and repository linking can fail until GitHub App credentials are configured because the backend verifies installation/repository metadata with GitHub before persistence. Production user linking uses OAuth code exchange; direct GitHub user IDs/logins are not accepted from the frontend.

Backfill status may report counts for repositories, branches, PRs, PR changed files, commits, commit changed files, PR reviews, and PR review comments. These are engineering-evidence counts, not readiness scores or Product Brain truth.
## Feature 13 Part 4 FDE Readiness Dashboard

The MVP project dashboard route `GET /v1/projects/:projectId/dashboard` is readiness-first and returns `dashboardKind=fde_readiness`. Existing MVP operational stats remain under `operationalSummary`; frontend code should treat `readinessSummary` and the readiness sections as the primary dashboard content.

MVP supporting routes are internal-only: `/dashboard/readiness`, `/dashboard/mock-real`, `/dashboard/seams`, `/dashboard/conflicts`, `/dashboard/files/:filePath/safe-to-touch`, `/dashboard/context-snapshot`, `/dashboard/rationale-trace`, `/dashboard/branch-deploy-truth`, and `/dashboard/agent-activity`.

Context Snapshot creates a derived Agent Context Pack or returns a safe dependency error. It does not execute external agents, write GitHub, auto-merge, deploy, mutate Product Brain, mutate Live Doc, or accept/reject proposals. Hidden providers stay excluded from dashboard payloads, Socrates readiness answers, MCP output, Product Brain Agent Files, citations, openTargets, and limitations unless a future MVP flag explicitly enables them.
