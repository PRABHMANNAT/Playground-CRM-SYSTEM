# MVP Frontend Handoff

## 1. Purpose

This is the complete frontend handoff and build contract for Orchestra MVP v0.

It targets backend branch/profile `mvp-v0`. It is written for the separate frontend team and their AI agent. The frontend source is not in this backend repository, and no frontend app source should be added here.

This document tells the frontend team what to build, what backend APIs to call, what UI surfaces to hide, what errors to handle, and what must never be synthesized client-side. The backend remains the source of truth. The frontend renders backend state, sends user intent to backend routes, and navigates backend-provided citations/open targets.

Critical frontend rules:

- Do not use full-product routes unless this document lists them as MVP-enabled.
- Do not synthesize Product Brain truth client-side.
- Use backend citations.
- Use backend openTargets.
- Use backend Socrates action IDs.
- Render Mermaid from backend `mermaidSource`.
- Hide disabled MVP features.
- Treat dry-run/mock smoke as diagnostics, not launch proof.
- Treat HTTP smoke as real staging proof only after it has passed against real deployed infrastructure.

## 2. Branch, Repo, And Source Of Truth

| Item | Rule |
|---|---|
| Backend branch/profile | `mvp-v0` |
| Full/future branch | `main` remains full/future backend branch |
| Frontend repo | Separate repo/folder owned by frontend team |
| Backend repo role | API/contracts/source-of-truth repo for MVP backend |
| Frontend source in backend repo | Do not add |
| Backend files copied into frontend | Do not copy; consume API contracts and generate/write frontend types |
| Route source of truth | `src/modules/**/routes.ts`, `src/modules/**/schemas.ts`, `docs/API_SPEC.md`, `docs/api_point.md` |
| MVP profile source | `.env.mvp.example`, `.env.mvp.staging.example`, `docs/MVP_FEATURE_FLAGS.md`, `src/lib/mvp/policy.ts` |

Backend environment note: `NODE_ENV` controls Node/runtime behavior, while `DEPLOYMENT_ENV` controls backend validation strictness. MVP staging should use `NODE_ENV=production` with `DEPLOYMENT_ENV=staging`; real production uses `NODE_ENV=production` with `DEPLOYMENT_ENV=production`. This is backend/infra-owned, but frontend staging should verify which profile it is pointing at before treating HTTP smoke or E2E results as proof.

Handoff files the frontend team should receive:

- `docs/MVP_frontend.md`
- `docs/MVP_FRONTEND_CONTRACT.md`
- `docs/API_SPEC.md`
- `docs/api_point.md`
- `docs/SOCRATES_RAG_SPEC.md`
- `docs/MVP_SMOKE.md`
- `docs/MVP_FEATURE_FLAGS.md`
- `docs/ENV_AND_DEPLOYMENT.md`
- `docs/schema.md`

## 3. MVP Product Scope For Frontend

MVP includes these frontend surfaces:

- Sign-in and optional signup if deployment enables it.
- Project list, create project, and open project.
- Equal active internal project-member access UX for `manager` and `dev` members.
- Team members and lightweight responsibilities/tasks.
- Upload PRD/SRS/reference documents.
- Generate PRD/SRS through backend document generation.
- Manual context notes, decisions, meeting notes, team notes, task notes, chat exports, and manual transcripts.
- Image/chart/screenshot/WhatsApp screenshot context with captions.
- Manual transcript/chat export import.
- Fireflies transcript readiness and import.
- Socrates Q&A.
- Citations and openTarget navigation.
- Mermaid diagram generation/rendering.
- Diagram save/list/edit/delete.
- Live Doc with embedded diagrams.
- Coding requirements extraction/current/flowchart.
- Socrates suggested actions with explicit Apply/Reject.
- Simple calendar, meetings, and deadlines.
- MVP dashboard summary.

MVP excludes or hides:

- Visible role hierarchy and complex permission editing.
- Admin/editor/viewer hierarchy.
- Complex approval workflow UI.
- Visible rollback/version restore.
- Direct Gmail/Outlook/WhatsApp integrations. Slack, ClickUp, Granola, and Microsoft Teams are read-first MVP communication evidence providers.
- Direct WhatsApp provider setup. WhatsApp screenshots/text exports are manual context/import only.
- Raw audio transcription.
- Finance, cost ledger, subscriptions, renewals, advanced project ops.
- Client portal unless explicitly enabled.
- Frontend-side truth synthesis.

## 4. MVP Feature Flags Frontend Must Respect

| Flag | MVP Value | Frontend Behavior |
|---|---:|---|
| `MVP_MODE` | `true` | Use this MVP contract and hide full-product UI. |
| `MVP_EQUAL_PROJECT_ACCESS` | `true` | Active internal `manager` and `dev` project members share MVP-safe actions. Do not show a complex hierarchy. |
| `MVP_ENABLED_COMMUNICATION_PROVIDERS` | `manual_import,fireflies_ai,slack,clickup,granola,microsoft_teams` | Show Manual Import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams. |
| `MVP_ENABLE_ADVANCED_CONNECTORS` | `false` | Hide Gmail/Outlook/WhatsApp direct setup. |
| `MVP_ENABLE_CLIENT_PORTAL` | `false` | Hide client portal UI and tokenized client share surfaces. |
| `MVP_ENABLE_AUDIO_TRANSCRIPTION` | `false` | Reject/hide audio transcript uploads before upload when possible; backend remains source of truth. |
| `MVP_ENABLE_PROJECT_FINANCE` | `false` | Hide finance/cost ledger. |
| `MVP_ENABLE_PROJECT_SUBSCRIPTIONS` | `false` | Hide subscriptions/renewals. |
| `MVP_ENABLE_CALENDAR_SYNC` | `false` | Hide Google/Outlook calendar connection/sync. Keep simple manual events. |
| `MVP_ENABLE_CALENDLY` | `false` | Hide Calendly. |
| `MVP_SIMPLE_CHANGE_APPLY` | `true` | Show simple Apply/Reject for backend Socrates actions. |
| `MVP_REQUIRE_MANAGER_APPROVAL` | `false` | Do not build a complex approval queue for MVP. |
| `MVP_SHOW_VERSION_HISTORY` | `false` | Hide version history/rollback UI. |
| `MVP_ENABLE_IMAGE_CONTEXT` | `true` | Show captioned image/chart/screenshot context uploads. |
| `MVP_ENABLE_IMAGE_VISION_SUMMARY` | `false` | Do not imply backend sees image contents beyond caption/description. |

The frontend should hide disabled features, but backend enforcement is authoritative. Calls to disabled routes may return `feature_disabled` or `communication_provider_disabled_in_mvp`; handle both gracefully.

## 5. Frontend Architecture Recommendation

Recommended structure for a separate React/Vite or Next app:

```text
src/
  app/
  routes/
  pages/
  components/
  features/
    auth/
    projects/
    dashboard/
    documents/
    context/
    socrates/
    diagrams/
    live-doc/
    coding-requirements/
    responsibilities/
    communication/
    calendar/
  lib/
    api/
    auth/
    sse/
    openTargets/
    mermaid/
    errors/
  state/
  types/
  tests/
```

Recommendations:

- Use TypeScript.
- Use TanStack Query or equivalent for server state.
- Use a small Zustand/Redux store only for UI/session state.
- Centralize the API client. Do not scatter raw `fetch` across pages.
- Build one auth token/refresh module.
- Build one Socrates POST-SSE streaming abstraction.
- Build one openTarget router abstraction.
- Build one Mermaid renderer wrapper with strict security.
- Build one upload component abstraction for multipart upload and progress.
- Use error boundaries and typed toast/notification mapping.

## 6. Environment Variables For Frontend

Suggested frontend env vars:

```env
VITE_API_BASE_URL=
VITE_APP_ENV=local
VITE_ENABLE_MVP_MODE=true
VITE_ENABLE_CLIENT_PORTAL=false
VITE_ENABLE_ANALYTICS=false
VITE_SENTRY_DSN=
VITE_MERMAID_SECURITY_LEVEL=strict
```

Rules:

- `VITE_API_BASE_URL` points to the deployed/backend API base URL, for example `https://api.example.com`.
- The frontend must not store backend secrets.
- The frontend must not expose AI/provider API keys.
- Use bearer access tokens returned by backend auth.
- Store refresh token according to frontend security policy. If using localStorage, document the risk; an httpOnly cookie flow is not verified in repo.
- Signup availability is controlled by backend `SIGNUP_MODE`.

## 7. API Client Contract

Standard JSON response envelope:

```json
{
  "data": {},
  "meta": null,
  "error": null
}
```

Standard error envelope:

```json
{
  "data": null,
  "meta": null,
  "error": {
    "code": "validation_error",
    "message": "Human-readable message",
    "details": null
  }
}
```

API client requirements:

- Base URL from frontend env.
- `Accept: application/json` for JSON routes.
- `Content-Type: application/json` for JSON requests.
- Omit `Content-Type` for `FormData` multipart uploads.
- Inject `Authorization: Bearer <accessToken>` for internal routes.
- Parse envelope consistently.
- Throw typed `ApiError` with `status`, `code`, `message`, `details`.
- On `401`, try refresh once if refresh token exists; otherwise redirect to login.
- On `403 feature_disabled`, show disabled feature UI and hide future entry points.
- On `403 communication_provider_disabled_in_mvp`, show MVP provider message.
- Do not retry mutations unless explicitly idempotent.
- Support request cancellation with `AbortController`.
- Use separate streaming helper for Socrates because the stream endpoint does not return the standard JSON envelope.

Example TypeScript:

```ts
export type ApiEnvelope<T> = { data: T; meta: unknown | null; error: null };
export type ApiErrorEnvelope = {
  data: null;
  meta: unknown | null;
  error: { code: string; message: string; details: unknown | null };
};
```

## 8. Authentication UX And API

Pages:

- `/login`
- `/signup` only when deployment enables signup
- `/logout`
- Authenticated app layout

Routes:

| Method | Route | Body | Frontend Use |
|---|---|---|---|
| `POST` | `/v1/auth/signup` | `{ orgName, email, password, displayName }` | Optional signup flow if allowed. |
| `POST` | `/v1/auth/login` | `{ email, password }` | Primary login. |
| `POST` | `/v1/auth/refresh` | `{ refreshToken }` | Token refresh. |
| `POST` | `/v1/auth/logout` | `{ refreshToken }` | Logout and clear local session. |
| `GET` | `/v1/auth/me` | none | Hydrate current user. |

Login/signup response includes:

```json
{
  "accessToken": "jwt",
  "refreshToken": "jwt",
  "user": {
    "id": "user-uuid",
    "orgId": "org-uuid",
    "email": "manager@example.com",
    "displayName": "Manager",
    "globalRole": "owner",
    "workspaceRoleDefault": "manager"
  }
}
```

Frontend rules:

- Do not use fake role selection in localStorage.
- Do not mock auth in MVP staging.
- Use backend identity and project membership.
- Hide complex role hierarchy; role labels can be descriptive metadata.
- Treat client-token routes as separate and disabled unless explicitly enabled.

## 9. App Shell And Navigation

Recommended MVP nav:

- Projects
- Dashboard
- Documents / PRD
- Live Doc
- Socrates
- Context
- Team / Responsibilities
- Diagrams
- Coding Requirements
- Communication / Fireflies
- Calendar
- Settings, only for basic profile/session and not advanced connectors

Hide:

- Finance
- Subscriptions
- Cost ledger
- Slack/Gmail/Teams/Outlook/WhatsApp connectors
- Client portal
- Version history/rollback
- Approval queue beyond simple Socrates Apply/Reject

Layout:

- Left nav for project sections.
- Main workspace for current page.
- Optional right Socrates panel, available across project pages.
- Open-target drawer/router that can navigate and highlight backend evidence.

## 10. Project List And Project Creation

Pages:

- `/projects`
- `/projects/new`
- `/projects/:projectId`

Routes:

| Method | Route | Body / Query |
|---|---|---|
| `GET` | `/v1/projects` | none |
| `POST` | `/v1/projects` | `{ name, description?, previewUrl? }` |
| `GET` | `/v1/projects/:projectId` | none |
| `GET` | `/v1/projects/:projectId/members` | none |
| `POST` | `/v1/projects/:projectId/members` | `{ email, projectRole, roleInProject?, allocationPercent?, weeklyCapacityHours? }` |
| `PATCH` | `/v1/projects/:projectId/members/:memberId` | partial member fields plus `isActive?` |

`projectRole` values: `manager`, `dev`, `client`.

UX:

- Show project cards with name, status, preview URL if present, and last activity if returned.
- Empty state should offer create project.
- After create, navigate to `/projects/:projectId/dashboard`.
- Project switch changes active server-state scope and Socrates session context.

## 11. Equal Project Access UX

In MVP mode with equal access enabled, active internal `manager` and `dev` project members can use selected MVP-safe mutation routes. The frontend should not show a complex manager/dev hierarchy.

Rules:

- Show role/responsibility labels as descriptive metadata only.
- Backend enforces membership and client restrictions.
- Non-members cannot access projects.
- `workspaceRoleDefault=client` users remain blocked from internal routes.

Handle errors:

| Error Code | Frontend Behavior |
|---|---|
| `project_access_denied` | Show no-access state and link back to projects. |
| `feature_disabled` | Hide or disable the feature and explain it is off in MVP. |
| `client_internal_access_forbidden` | Redirect away from internal UI; do not expose raw data. |
| `manager_access_required` | Show permission message only if route is intentionally manager-only. |

## 12. Team Members And Responsibilities Page

Pages:

- `/projects/:projectId/team`
- `/projects/:projectId/responsibilities`

Routes:

| Method | Route |
|---|---|
| `GET` | `/v1/projects/:projectId/members` |
| `POST` | `/v1/projects/:projectId/members` |
| `PATCH` | `/v1/projects/:projectId/members/:memberId` |
| `GET` | `/v1/projects/:projectId/responsibilities` |
| `POST` | `/v1/projects/:projectId/responsibilities` |
| `GET` | `/v1/projects/:projectId/responsibilities/:responsibilityId` |
| `PATCH` | `/v1/projects/:projectId/responsibilities/:responsibilityId` |
| `DELETE` | `/v1/projects/:projectId/responsibilities/:responsibilityId` |

Responsibility enums:

- `area`: `frontend`, `backend`, `api`, `ai`, `design`, `qa`, `docs`, `devops`, `product`, `other`
- `status`: `open`, `in_progress`, `done`, `blocked`
- `source`: `manual`, `socrates`

Create body:

```json
{
  "memberId": "member-uuid",
  "assigneeName": null,
  "title": "Own frontend onboarding",
  "description": "Build onboarding screens.",
  "area": "frontend",
  "status": "open",
  "source": "manual"
}
```

At least one of `memberId` or `assigneeName` is required. Build a simple list/table with filters for status, area, member, and search. Do not build a full task board.

## 13. Document Upload / PRD-SRS Upload

Pages:

- `/projects/:projectId/documents`
- `/projects/:projectId/documents/upload`

Routes:

| Method | Route | Notes |
|---|---|---|
| `POST` | `/v1/projects/:projectId/documents/upload` | JSON pasted text or multipart upload. |
| `GET` | `/v1/projects/:projectId/documents` | List, supports `page`, `pageSize`. |
| `GET` | `/v1/projects/:projectId/documents/:documentId` | Detail. |
| `GET` | `/v1/projects/:projectId/documents/:documentId/view` | Viewer payload. |
| `GET` | `/v1/projects/:projectId/documents/:documentId/anchors/:anchorId` | Exact section/anchor. |
| `GET` | `/v1/projects/:projectId/documents/:documentId/search` | `q`, optional `versionId`, `limit`. |
| `GET` | `/v1/projects/:projectId/documents/:documentId/anchors/:anchorId/provenance` | Provenance drawer. |
| `POST` | `/v1/projects/:projectId/documents/:documentId/reprocess` | Reprocess document. |

Document kind values: `prd`, `srs`, `meeting_note`, `call_note`, `reference`, `internal_note`, `other`.

Multipart fields:

- `file`
- `kind`
- `title`
- `visibility`: `internal` or `shared_with_client`
- `sourceLabel`

JSON pasted text body:

```json
{
  "kind": "prd",
  "title": "Marketplace MVP PRD",
  "visibility": "internal",
  "sourceLabel": "pasted_prd",
  "pastedText": "..."
}
```

Rules:

- Do not parse PDFs/DOCX in the frontend.
- Send file/text to backend.
- Show queued/processing/ready/partial/failed states from backend.
- Poll boundedly after upload/reprocess.
- Navigate to viewer when document is ready or show processing state if queued.

## 14. Generate PRD/SRS Page

Routes:

| Method | Route |
|---|---|
| `GET` | `/v1/projects/:projectId/documents/generation-templates` |
| `POST` | `/v1/projects/:projectId/documents/generate` |

Generation body:

```json
{
  "kind": "prd",
  "template": "basic_mvp",
  "prompt": "Build a rental management MVP for landlords and tenants.",
  "contextIds": ["document:document-uuid", "responsibility:responsibility-uuid", "context:context-uuid"],
  "tone": "plain",
  "includeCodingHints": true,
  "title": "Rental Management MVP PRD",
  "rebuildBrain": false
}
```

Values:

- `kind`: `prd` or `srs`
- PRD template: `basic_mvp`
- SRS template: `basic_srs`
- `tone`: `plain`
- `contextIds`: up to 12 typed refs

Response includes `documentId`, `documentVersionId`, `status`, `title`, `kind`, and `next` with viewer URL and brain rebuild recommendation.

UX:

- User enters idea/prompt.
- User selects PRD or SRS.
- Frontend sends backend request.
- On success, navigate to viewer or show generated document card.
- Generated documents are source evidence, not automatically accepted Product Brain truth.

## 15. Product Brain / Brain Status

Routes:

| Method | Route |
|---|---|
| `POST` | `/v1/projects/:projectId/brain/rebuild` |
| `GET` | `/v1/projects/:projectId/brain/current` |
| `GET` | `/v1/projects/:projectId/brain/graph/current` |
| `GET` | `/v1/projects/:projectId/brain/versions` |

`/brain/versions` returns `feature_disabled` in MVP when `MVP_SHOW_VERSION_HISTORY=false`.

Frontend rules:

- Product Brain is backend-derived current truth.
- Do not synthesize brain nodes client-side.
- Show accepted decisions, unknowns, risks, modules, and evidence refs if returned.
- Use backend openTargets.
- Show rebuild action only to active internal users and handle queued/processing states.

## 16. Manual Context Page

Routes:

| Method | Route |
|---|---|
| `POST` | `/v1/projects/:projectId/context` |
| `GET` | `/v1/projects/:projectId/context` |
| `GET` | `/v1/projects/:projectId/context/:contextId` |
| `PATCH` | `/v1/projects/:projectId/context/:contextId` |
| `DELETE` | `/v1/projects/:projectId/context/:contextId` |
| `POST` | `/v1/projects/:projectId/context/:contextId/reindex` |

Context types:

`manual_note`, `decision_note`, `team_note`, `task_note`, `chat_export`, `manual_transcript`, `meeting_note`, `chart_caption`, `screenshot_caption`, `generated_prd`, `generated_srs`, `other`

User-created JSON cannot use reserved `generated_prd` or `generated_srs`.

Create body:

```json
{
  "type": "decision_note",
  "title": "KYC onboarding decision",
  "body": "Client PM said onboarding must support KYC before payment setup.",
  "sourceDate": "2026-05-01T00:00:00.000Z",
  "participants": ["Client PM", "Internal PM"],
  "tags": ["kyc", "onboarding"],
  "linkedMemberId": "member-uuid",
  "importance": "high",
  "attachments": []
}
```

Manual context is evidence, not accepted truth. Show filters for type, tag, importance, member, and search. Render body as text or sanitized markdown, never trusted HTML.

## 17. Image / Chart / Screenshot Context Upload

Route:

```text
POST /v1/projects/:projectId/context
Content-Type: multipart/form-data
```

Multipart fields:

- `file`: required
- `type`: `chart_image`, `chart_caption`, `screenshot`, `screenshot_caption`, `chat_screenshot`, `whatsapp_screenshot`, `chat_export`, `manual_transcript`, `meeting_note`, `other`
- `title`
- `caption`
- `description`
- `sourceDate`
- `participants`
- `tags`
- `linkedMemberId`
- `importance`: `normal` or `high`

Attachment routes:

- `GET /v1/projects/:projectId/context/:contextId/attachments/:attachmentId/signed-url`
- `GET /v1/projects/:projectId/context/:contextId/attachments/:attachmentId/content`

Rules:

- Caption is required for image/chart/screenshot/WhatsApp screenshot uploads.
- Supported image MIME defaults: `image/png`, `image/jpeg`, `image/webp`.
- Supported file-context defaults: PDF, DOCX, TXT, Markdown.
- Audio files are rejected with `audio_file_context_not_supported_in_mvp`.
- Unsupported files return `unsupported_context_file_type`.
- Do not OCR locally unless a future contract explicitly adds it.
- UI copy should say: "Socrates can use the caption/description, not hidden image text."

## 18. Communication / Fireflies / Manual Import Page

Pages:

- `/projects/:projectId/communication`
- `/projects/:projectId/fireflies`
- `/projects/:projectId/import-transcript`

MVP provider rules:

- Enabled: `manual_import`, `fireflies_ai`, `slack`, `clickup`, `granola`, `microsoft_teams`
- Hidden/disabled: `gmail`, `outlook`, `whatsapp_business`

Core routes:

| Method | Route |
|---|---|
| `GET` | `/v1/projects/:projectId/connectors` |
| `GET` | `/v1/projects/:projectId/connectors/readiness` |
| `GET` | `/v1/projects/:projectId/connectors/:connectorId` |
| `POST` | `/v1/projects/:projectId/connectors/:provider/connect` |
| `POST` | `/v1/projects/:projectId/connectors/:connectorId/sync` |
| `POST` | `/v1/projects/:projectId/connectors/:connectorId/revoke` |
| `GET` | `/v1/projects/:projectId/connectors/:connectorId/sync-runs` |
| `POST` | `/v1/projects/:projectId/communications/import` |
| `GET` | `/v1/projects/:projectId/communications/timeline` |
| `GET` | `/v1/projects/:projectId/threads` |
| `GET` | `/v1/projects/:projectId/threads/:threadId` |
| `GET` | `/v1/projects/:projectId/messages/:messageId` |

Manual import body:

```json
{
  "provider": "manual_import",
  "accountLabel": "Manual import",
  "thread": {
    "providerThreadId": "manual-thread-1",
    "subject": "Client onboarding discussion",
    "participants": [{ "label": "Client PM", "email": "pm@example.com" }],
    "startedAt": "2026-05-01T00:00:00.000Z"
  },
  "messages": [
    {
      "providerMessageId": "manual-message-1",
      "senderLabel": "Client PM",
      "sentAt": "2026-05-01T00:01:00.000Z",
      "bodyText": "KYC must happen before payment setup.",
      "messageType": "note",
      "attachments": []
    }
  ]
}
```

Fireflies import body uses `provider: "fireflies_ai"`, `meeting`, optional `summary`, `actionItems`, and `segments[]` with `speakerName`, `startMs`, `endMs`, `text`.

Frontend rules:

- Show Manual Import, Fireflies, Slack, ClickUp, and Granola.
- Do not show disabled providers as setup CTAs.
- Fireflies live API may be readiness-gated; manual transcript import remains fallback.
- Communication evidence is not automatically Product Brain truth.

## 19. Socrates Chat / Copilot Panel

Routes:

| Method | Route |
|---|---|
| `POST` | `/v1/projects/:projectId/socrates/sessions` |
| `PATCH` | `/v1/projects/:projectId/socrates/sessions/:sessionId/context` |
| `GET` | `/v1/projects/:projectId/socrates/sessions/:sessionId/suggestions` |
| `POST` | `/v1/projects/:projectId/socrates/sessions/:sessionId/messages/stream` |
| `GET` | `/v1/projects/:projectId/socrates/sessions/:sessionId/messages` |

Create session body:

```json
{
  "pageContext": "doc_viewer",
  "selectedRefType": "document_section",
  "selectedRefId": "section-id-or-anchor",
  "viewerState": {
    "documentId": "document-uuid",
    "documentVersionId": "version-uuid",
    "pageNumber": 2,
    "anchorId": "section-anchor",
    "sectionKey": "requirements"
  }
}
```

Stream body:

```json
{ "content": "What does this PRD say we need to build first?" }
```

The stream endpoint is POST SSE and does not follow the standard JSON envelope. It sends events:

- `message_created`
- `delta`
- `done`
- `error`

Frontend behavior:

- Create or reuse a session per project/page.
- Patch session context when selected item changes.
- Render streamed deltas.
- On `done`, render answer, citations, openTargets, suggested prompts, suggested actions, confidence, and limitations.
- Do not invent citations or targets.
- Low-evidence answers should be shown honestly with limitations.
- Support cancel/retry with `AbortController`.

## 20. Citations And Open Targets

Citation types:

`live_doc_section`, `document_section`, `document_chunk`, `message`, `brain_node`, `product_brain`, `change_proposal`, `decision_record`, `dashboard_snapshot`, `project_responsibility`, `project_context`, `project_diagram`, `coding_requirements`

Open target types and frontend routes:

| targetType | targetRef Shape | Frontend Action |
|---|---|---|
| `live_doc_section` | `{ sectionKey, diagramId? }` | Open Live Doc and scroll to section. |
| `document_section` | `{ documentId?, documentVersionId?, anchorId, pageNumber? }` | Open document viewer, pass anchor/highlight. |
| `message` | `{ messageId, threadId?, highlightChunkId? }` | Open communication message/thread drawer. |
| `thread` | `{ threadId }` | Open communication thread. |
| `brain_node` | `{ nodeId, artifactVersionId? }` | Open Product Brain graph/detail. |
| `change_proposal` | `{ proposalId }` | Hide in MVP unless explicitly surfaced; otherwise show source unavailable/unsupported. |
| `decision_record` | `{ decisionId }` | Open decision/provenance drawer if built. |
| `dashboard_filter` | `{ filter, value? }` | Open dashboard with filter. |
| `project_responsibility` | `{ projectId, responsibilityId }` | Open responsibility detail. |
| `project_context` | `{ projectId, contextId, contextChunkId?, attachmentId? }` | Open context detail or attachment. |
| `project_diagram` | `{ projectId, diagramId }` | Open diagram page/modal. |
| `coding_requirements` | `{ projectId, codingRequirementsId, artifactVersionId }` | Open coding requirements page. |
| `project_event` | `{ projectId, eventId }` | Open calendar event/meeting/deadline detail. |

Rules:

- Backend validates targets.
- Frontend routes targets.
- Frontend must not fabricate targets.
- If target is unknown, show "Unsupported source target".
- If target is missing/deleted, show "Source no longer available".

## 21. Live Doc Page

Page:

- `/projects/:projectId/live-doc`

The MVP Live Doc is PRD/SRS-backed. The frontend should treat `/v1/projects/:projectId/live-doc/current` as the main project document. Uploaded or generated PRD/SRS documents remain immutable source evidence in the document viewer, while the Live Doc renders the current layer through `currentText`/`effectiveText` over `originalText`.

Routes:

| Method | Route |
|---|---|
| `GET` | `/v1/projects/:projectId/live-doc/current?forceRefresh=false` |
| `GET` | `/v1/projects/:projectId/live-doc/source` |
| `POST` | `/v1/projects/:projectId/live-doc/source` |
| `PATCH` | `/v1/projects/:projectId/live-doc/sections/:sectionKey` |
| `GET` | `/v1/projects/:projectId/live-doc/comments` |
| `POST` | `/v1/projects/:projectId/live-doc/comments` |
| `GET` | `/v1/projects/:projectId/live-doc/sections/:sectionKey/history` |
| `GET` | `/v1/projects/:projectId/live-doc/sections/:sectionKey/provenance` |
| `POST` | `/v1/projects/:projectId/live-doc/diagrams/generate` |
| `POST` | `/v1/projects/:projectId/live-doc/sections/:sectionKey/diagrams/:diagramId/embed` |
| `DELETE` | `/v1/projects/:projectId/live-doc/sections/:sectionKey/diagrams/:diagramId` |

`history` is disabled in MVP when `MVP_SHOW_VERSION_HISTORY=false`.

Rules:

- Live Doc displays backend state.
- Do not rewrite original docs client-side.
- Render `currentText` by default and provide a provenance/show-original path through `originalText` and `provenanceOpenTarget`.
- Pending markers are internal review only and must not be shown as accepted truth.
- Accepted overlay markers are current-truth overlays linked back to source evidence.
- Render embedded diagrams from backend `mermaidSource`.
- Show provenance drawer from backend route.

## 22. Document Viewer

Page:

- `/projects/:projectId/documents/:documentId`

Viewer query supports:

- `versionId`
- `page`
- `pageSize`
- `anchorId`
- `sectionId`
- `chunkId`
- `highlightCitationId`

Frontend behavior:

- Render parsed text sections from backend viewer payload.
- Scroll to `anchorId`, `sectionId`, or `chunkId` from openTarget.
- Highlight cited section/chunk.
- Show parse status.
- Show processing/failed states.
- Show provenance drawer via anchor provenance route.
- Do not make raw PDF the primary MVP surface unless backend provides a signed source URL in a safe payload.

## 23. Mermaid Diagrams Page

Pages:

- `/projects/:projectId/diagrams`
- `/projects/:projectId/diagrams/:diagramId`

Routes:

| Method | Route |
|---|---|
| `POST` | `/v1/projects/:projectId/diagrams/generate` |
| `POST` | `/v1/projects/:projectId/diagrams` |
| `GET` | `/v1/projects/:projectId/diagrams` |
| `GET` | `/v1/projects/:projectId/diagrams/:diagramId` |
| `PATCH` | `/v1/projects/:projectId/diagrams/:diagramId` |
| `DELETE` | `/v1/projects/:projectId/diagrams/:diagramId` |
| `POST` | `/v1/projects/:projectId/live-doc/sections/:sectionKey/diagrams/:diagramId/embed` |
| `DELETE` | `/v1/projects/:projectId/live-doc/sections/:sectionKey/diagrams/:diagramId` |

Diagram types:

`flowchart`, `coding_flow`, `requirement_flow`, `system_process`, `sequence`, `module_dependency`, `architecture`

Sources:

`user_created`, `socrates_generated`

Frontend rules:

- Render Mermaid with strict security.
- Never use `dangerouslySetInnerHTML` for Mermaid source.
- Backend rejects unsafe Mermaid, but frontend still treats source as untrusted text.
- Show backend validation errors.
- Save/edit/delete diagrams through backend routes.
- Embed diagrams only through backend embed route.

## 24. Coding Requirements Page

Route summary:

| Method | Route |
|---|---|
| `POST` | `/v1/projects/:projectId/coding-requirements/generate` |
| `GET` | `/v1/projects/:projectId/coding-requirements/current` |
| `GET` | `/v1/projects/:projectId/coding-requirements/history` |
| `GET` | `/v1/projects/:projectId/coding-requirements/flowchart` |

Generate body:

```json
{
  "prompt": "Focus on the frontend and API work needed for onboarding.",
  "focus": "full_project",
  "includeMermaid": true,
  "saveFlowchart": true,
  "sourceRefs": [{ "type": "document", "id": "document-uuid" }]
}
```

Focus values:

`full_project`, `frontend`, `backend`, `api`, `ai`, `data_model`, `integrations`, `testing`, `deployment`

Payload includes:

- `summary`
- `modules[]`
- `globalRequirements[]`
- `integrationPoints[]`
- `assumptions[]`
- `unknowns[]`
- `suggestedBuildOrder[]`
- `mermaid`
- `citations[]`
- `openTargets[]`
- `generatedAt`
- `evidenceSummary`

Frontend:

- Show Generate button.
- Render current requirements.
- Show module cards.
- Show build order timeline.
- Render unknowns and limitations.
- Render flowchart with Mermaid wrapper.
- Hide history when `MVP_SHOW_VERSION_HISTORY=false`.

## 25. Socrates Actions / Apply-Reject UX

Routes:

| Method | Route |
|---|---|
| `POST` | `/v1/projects/:projectId/socrates/sessions/:sessionId/actions` |
| `GET` | `/v1/projects/:projectId/socrates/actions` |
| `GET` | `/v1/projects/:projectId/socrates/actions/:actionId` |
| `POST` | `/v1/projects/:projectId/socrates/actions/:actionId/apply` |
| `POST` | `/v1/projects/:projectId/socrates/actions/:actionId/reject` |

Action types:

`generate_prd`, `generate_srs`, `create_context_note`, `create_diagram`, `embed_diagram_in_live_doc`, `generate_coding_requirements`, `create_responsibility`, `assign_task`, `update_team_member_responsibility`, `create_calendar_event`

Statuses:

`proposed`, `applying`, `applied`, `rejected`, `failed`

Reject body:

```json
{ "reason": "Not the right task owner." }
```

Frontend rules:

- Socrates answer may return `suggested_actions[]`.
- Show Apply/Reject affordances only.
- Use backend `actionId`.
- Do not execute raw `payload`.
- After apply, refresh affected pages.
- Disable buttons after apply/reject.
- Show failed reason/status from backend.

## 26. Simple Calendar Page

Pages:

- `/projects/:projectId/calendar`

MVP-enabled simple routes:

| Method | Route |
|---|---|
| `GET` | `/v1/calendar?projectId=:projectId&from=:iso&to=:iso` |
| `GET` | `/v1/projects/:projectId/meetings` |
| `POST` | `/v1/projects/:projectId/meetings` |
| `GET` | `/v1/projects/:projectId/meetings/:meetingId` |
| `PATCH` | `/v1/projects/:projectId/meetings/:meetingId` |
| `DELETE` | `/v1/projects/:projectId/meetings/:meetingId` |
| `GET` | `/v1/projects/:projectId/deadlines` |
| `POST` | `/v1/projects/:projectId/deadlines` |
| `GET` | `/v1/projects/:projectId/deadlines/:deadlineId` |
| `PATCH` | `/v1/projects/:projectId/deadlines/:deadlineId` |
| `DELETE` | `/v1/projects/:projectId/deadlines/:deadlineId` |

Meeting `eventType`: `standup`, `review`, `client`, `meeting`, `milestone`, `demo`, `other`

Deadline `status`: `on_track`, `at_risk`, `critical`, `completed`

Hide in MVP:

- `/calendar-connections`
- Google/Outlook sync
- recurring meeting-series
- finance/cost/subscription/renewal routes
- Calendly

## 27. Dashboard Page

Pages:

- `/dashboard`
- `/projects/:projectId/dashboard`

Routes:

| Method | Route |
|---|---|
| `GET` | `/v1/dashboard/general?forceRefresh=false` |
| `GET` | `/v1/projects/:projectId/dashboard?forceRefresh=false` |
| `GET` | `/v1/projects/:projectId/team-summary` |
| `POST` | `/v1/projects/:projectId/dashboard/refresh` |

Frontend:

- Treat dashboard as read model only.
- Do not mutate truth from dashboard.
- Show project summary, team summary, document readiness, Product Brain freshness, context summary, diagrams summary, engineering/coding summary, communication summary, simple calendar summary, responsibilities summary, and quick links when returned.
- Hide finance/subscription/cost details in MVP.
- Use quick links to navigate to pages/openTargets.

## 28. Disabled / Hidden Full-Product Features

Hide in MVP:

- Slack connector.
- Gmail connector.
- Outlook connector.
- Microsoft Teams connector.
- WhatsApp Business direct connector.
- Advanced approval workflow.
- Client portal.
- Finance.
- Subscriptions.
- Cost ledger.
- Advanced calendar sync.
- Calendly.
- Raw audio transcription.
- Rollback/version restore.
- Complex role/permission UI.

Backend code may still exist behind flags. Do not show these features. If a route returns `feature_disabled` or `communication_provider_disabled_in_mvp`, show a concise disabled-in-MVP message.

## 29. Error Handling Contract

| Error | Frontend Handling |
|---|---|
| `401` / unauthenticated | Refresh once, then redirect to login. |
| token expired | Refresh token path; clear session if refresh fails. |
| `project_access_denied` | No-access page, return to projects. |
| `manager_access_required` | Permission message; hide action if not MVP equal-access. |
| `client_internal_access_forbidden` | Redirect away from internal route. |
| `feature_disabled` | Hide/disable feature and show MVP-disabled message. |
| `communication_provider_disabled_in_mvp` | Say only Manual Import, Fireflies, Slack, ClickUp, and Granola are available. |
| `unsupported_context_file_type` | Show accepted file types. |
| `audio_file_context_not_supported_in_mvp` | Say audio transcription is not in MVP. |
| `validation_error` | Show field errors if details are available. |
| upload too large / `413` | Show max file-size guidance. |
| provider not ready | Show readiness-gated state and manual import fallback. |
| worker/job queued | Show processing and bounded polling. |
| AI provider unavailable | Show degraded/try-later state and preserve evidence. |
| Socrates degraded response | Show limitations and confidence. |
| openTarget not found | Show source unavailable message. |

## 30. Loading, Polling, And Background Jobs

Poll boundedly for:

- Document parse/chunk/embed status.
- Product Brain generation.
- Generated PRD/SRS processing.
- Context reindex.
- Communication import/indexing.
- Fireflies sync.
- Coding requirements generation.
- Dashboard refresh.

Rules:

- Use backend statuses.
- Do not spin forever.
- Use exponential or fixed bounded polling.
- Offer manual refresh.
- Surface worker/degraded flags when backend reports them.

## 31. File Upload UX

Documents:

- Accept PRD/SRS/reference docs through backend upload.
- Show upload progress.
- Show parse status.
- Show reprocess action if available.

Context images:

- Require caption.
- Show preview.
- Reject obvious audio files before upload, but still handle backend rejection.
- Show "caption is what Socrates can use" copy.

Manual transcripts:

- Support paste or supported text file upload.
- Let user choose `manual_transcript`, `chat_export`, or `meeting_note`.
- Distinguish Fireflies transcript import from generic manual notes.

## 32. State Management Model

Server state:

- Current user.
- Projects.
- Members.
- Responsibilities.
- Documents.
- Context entries/attachments.
- Diagrams.
- Coding requirements.
- Dashboard.
- Live Doc.
- Communication readiness/timeline.
- Calendar meetings/deadlines.
- Socrates messages/actions.

UI state:

- Selected project.
- Selected `pageContext`.
- Selected ref.
- Open target drawer.
- Upload progress.
- Active Socrates session.
- Streaming state.
- Highlighted citation/target.

Do not store backend truth in localStorage except session/token metadata as appropriate.

## 33. TypeScript Types

Recommended frontend types:

- `ApiEnvelope<T>`
- `ApiErrorEnvelope`
- `User`
- `Project`
- `ProjectMember`
- `Responsibility`
- `Document`
- `DocumentVersion`
- `ViewerSection`
- `ProjectContextEntry`
- `ProjectContextAttachment`
- `CommunicationProviderReadiness`
- `SocratesSession`
- `SocratesMessage`
- `SocratesAnswer`
- `Citation`
- `OpenTarget`
- `SocratesAction`
- `ProjectDiagram`
- `LiveDocPayload`
- `CodingRequirementsPayload`
- `CalendarEvent`
- `DashboardPayload`

Source files for exact shapes:

- `src/modules/**/schemas.ts`
- `src/modules/**/routes.ts`
- `docs/API_SPEC.md`
- `docs/schema.md`

Where service response DTOs are built in service files rather than Zod schemas, use API responses from staging or backend-provided fixtures to lock frontend types.

## 34. Page Context Values For Socrates

Exact backend `pageContext` values:

- `dashboard_general`
- `dashboard_project`
- `brain_overview`
- `brain_graph`
- `doc_viewer`
- `live_doc`
- `coding_requirements`
- `client_view`

Exact selected ref types:

- `document`
- `document_section`
- `live_doc_section`
- `brain_node`
- `change_proposal`
- `decision_record`
- `dashboard_scope`
- `project_diagram`
- `coding_requirements`

Use the closest available backend value. For pages without a dedicated value, use `dashboard_project` for project-level dashboard/context/team/calendar questions or `live_doc`/`doc_viewer` when focused there. Not verified in repo - frontend team must confirm with backend owner if additional page contexts are needed.

## 35. OpenTarget Router Implementation

```ts
function handleOpenTarget(target: OpenTarget) {
  switch (target.targetType) {
    case "document_section":
      navigate(`/projects/${projectId}/documents/${target.targetRef.documentId}`, {
        state: { anchorId: target.targetRef.anchorId, pageNumber: target.targetRef.pageNumber }
      });
      highlight(target.targetRef.anchorId);
      break;
    case "project_context":
      navigate(`/projects/${target.targetRef.projectId}/context`);
      openContextDrawer(target.targetRef.contextId, target.targetRef.attachmentId);
      break;
    case "project_responsibility":
      navigate(`/projects/${target.targetRef.projectId}/responsibilities`);
      openResponsibilityDrawer(target.targetRef.responsibilityId);
      break;
    case "project_diagram":
      navigate(`/projects/${target.targetRef.projectId}/diagrams/${target.targetRef.diagramId}`);
      break;
    case "live_doc_section":
      navigate(`/projects/${projectId}/live-doc`);
      scrollToSection(target.targetRef.sectionKey);
      break;
    case "coding_requirements":
      navigate(`/projects/${target.targetRef.projectId}/coding-requirements`);
      break;
    case "message":
      navigate(`/projects/${projectId}/communication`);
      openMessageDrawer(target.targetRef.messageId, target.targetRef.threadId);
      break;
    case "thread":
      navigate(`/projects/${projectId}/communication`);
      openThreadDrawer(target.targetRef.threadId);
      break;
    case "brain_node":
      navigate(`/projects/${projectId}/brain`);
      focusBrainNode(target.targetRef.nodeId);
      break;
    case "project_event":
      navigate(`/projects/${target.targetRef.projectId}/calendar`);
      openEventDrawer(target.targetRef.eventId);
      break;
    default:
      showToast("Unsupported source target");
  }
}
```

Fallback:

- Unknown type: show unsupported target message.
- Missing/deleted target: show source unavailable.
- Log diagnostic metadata without crashing.

## 36. Socrates SSE Implementation Detail

The backend uses POST streaming:

```text
POST /v1/projects/:projectId/socrates/sessions/:sessionId/messages/stream
Authorization: Bearer <token>
Content-Type: application/json
Accept: text/event-stream
```

Do not use browser `EventSource` unless backend adds a GET stream route. Use `fetch` with a readable stream.

Client flow:

1. Create or reuse session.
2. Send POST stream request with `{ content }`.
3. Read chunks from `response.body`.
4. Parse SSE frames.
5. On `message_created`, store user/assistant IDs if present.
6. On `delta`, append answer text.
7. On `done`, replace provisional answer with validated payload containing citations, open targets, actions, confidence, limitations.
8. On `error`, show failure and keep prior history.
9. Use `AbortController` for cancel.

The frontend must not render citations/actions as final until `done`.

## 37. Mermaid Rendering Requirements

Frontend must:

- Use a Mermaid renderer library.
- Set strict security mode, for example `securityLevel: "strict"`.
- Render backend `mermaidSource` or coding requirements `mermaid`.
- Treat Mermaid source as untrusted text.
- Never execute HTML/script.
- Never use `dangerouslySetInnerHTML` for Mermaid source.
- Handle invalid Mermaid gracefully.
- Show backend validation errors.
- Do not generate diagram truth client-side.

## 38. Accessibility And UX Quality

Requirements:

- Keyboard navigation for nav, dialogs, drawers, citations, and action buttons.
- Visible loading, empty, error, processing, and degraded states.
- Readable typography for document and Live Doc text.
- Accessible buttons/forms with labels.
- ARIA labels for Mermaid diagrams and open-target links.
- Responsive layout for laptop/tablet/mobile basics.
- Focus management in modals/drawers.
- No flashing or layout jumping during SSE.
- Error messages should be specific and non-technical where possible.

## 39. Frontend Testing Plan

Unit tests:

- API client envelope parsing.
- Auth store/token refresh.
- OpenTarget router.
- Mermaid wrapper rejects unsafe rendering path.
- Error code mapping.
- Feature-flag hiding.
- Socrates SSE parser.

Integration tests:

- Login.
- Project create.
- Document upload.
- Context create.
- Image upload validation.
- Socrates streaming mock.
- Apply/reject Socrates action.
- Diagram embed.
- Coding requirements page.

E2E tests:

- Full MVP happy path.
- Non-member denied.
- Disabled features hidden.
- Audio upload rejected.
- OpenTarget navigation.
- Citation highlight.
- Fireflies readiness/manual import page.
- Dashboard route.

Mocks must mirror backend DTOs. Do not let mocks become product truth.

## 40. Frontend Build Order

1. API client and auth.
2. Project shell/nav.
3. Project dashboard.
4. Document upload/list/viewer.
5. Socrates panel with streaming.
6. Citations/openTarget router.
7. Manual context.
8. Image/chart context.
9. Responsibilities/team.
10. Diagrams and Mermaid.
11. Live Doc and diagram embedding.
12. Coding requirements.
13. Communication/manual import/Fireflies.
14. Simple calendar.
15. Smoke/E2E polish.
16. Disabled feature hiding.
17. Staging integration.

## 41. Frontend Acceptance Checklist

- [ ] Login works.
- [ ] Project list works.
- [ ] Create project works.
- [ ] Add member works.
- [ ] Equal access UX implemented.
- [ ] Upload PRD works.
- [ ] Generate PRD/SRS works.
- [ ] Viewer opens generated/uploaded docs.
- [ ] Manual context CRUD works.
- [ ] Image context upload with caption works.
- [ ] Audio rejected.
- [ ] Fireflies readiness/manual import works.
- [ ] Socrates stream works.
- [ ] Citations render.
- [ ] OpenTargets navigate.
- [ ] Actions apply/reject.
- [ ] Mermaid diagrams render safely.
- [ ] Diagrams embed into Live Doc.
- [ ] Coding requirements render.
- [ ] Responsibilities/tasks render.
- [ ] Simple calendar renders.
- [ ] Dashboard renders.
- [ ] Disabled features hidden.
- [ ] `feature_disabled` handled.
- [ ] Client/internal leakage not exposed.
- [ ] Staging HTTP smoke can be run after DB/API ready.

## 42. MVP Smoke And Frontend Verification

Backend commands:

- `npm run smoke:mvp:dry-run`: diagnostic only.
- `npm run smoke:mvp:mock`: mock diagnostic only.
- `npm run smoke:http:preflight`: readiness check only.
- `npm run smoke:backend:http`: backend HTTP proof when real infra exists.
- `npm run smoke:mvp:http`: MVP HTTP proof when real infra exists.

Frontend should verify against staging:

- API base URL points to deployed MVP backend.
- Login with staging smoke user.
- Project create/open.
- Document upload/generation/viewer.
- Context/image/manual transcript import.
- Socrates streaming/citations/openTargets/actions.
- Diagrams/Live Doc/coding requirements.
- Simple calendar/dashboard.
- Disabled features remain hidden.

Frontend must not mark launch-ready until backend HTTP smoke passes and frontend E2E against staging passes.

## 43. Handoff Package For Frontend Team

Receive:

- `docs/MVP_frontend.md`
- `docs/MVP_FRONTEND_CONTRACT.md`
- `docs/API_SPEC.md`
- `docs/api_point.md`
- `docs/SOCRATES_RAG_SPEC.md`
- `docs/MVP_SMOKE.md`
- `docs/MVP_FEATURE_FLAGS.md`
- `docs/ENV_AND_DEPLOYMENT.md`
- `docs/schema.md`
- Backend branch: `mvp-v0`
- API base URL from backend/infra team.
- Staging credentials from backend/DB team.
- Smoke status from backend team.

## 44. What Frontend Team Must Return

The frontend team must return:

1. Frontend repo URL/branch.
2. API base URL used.
3. Auth flow proof.
4. Page-by-page integration proof.
5. Socrates streaming proof.
6. OpenTarget navigation proof.
7. Mermaid rendering proof.
8. File upload proof.
9. Socrates action apply/reject proof.
10. Disabled feature hiding proof.
11. Frontend E2E test report.
12. Known issues.
13. Screenshots/video of MVP happy path.
14. Confirmation they did not use full-product-only routes.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import` or `fireflies_ai`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Slack, ClickUp, Granola, and Microsoft Teams are read-first MVP evidence providers; Gmail/Outlook/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.
