# Orchestra Frontend Contract

This is a backend/API handoff contract, not proof that production frontend source exists in this repository. The previous mock React/Vite frontend was removed from the active backend repo. The frontend owner must build the real app from this contract, [FRONTEND_HANDOFF.md](FRONTEND_HANDOFF.md), [API_SPEC.md](API_SPEC.md), and [api_point.md](api_point.md).

The frontend must call the Orchestra backend API for application data. Direct Supabase table reads/writes are not part of the MVP contract. Supabase RLS is configured as a backend-only hard-deny posture unless a future architecture adds reviewed, org/project-scoped RLS policies and explicit frontend contract changes.

## Socrates Retrieval Behavior

No route, SSE event, citation, or open-target wire shape changes are required for AI Layer Part 1. The backend now uses Product Brain as the retrieval spine before answering:

AI Layer Part 2 also keeps the frontend contract stable. The backend now performs provider-gated reranking, evidence-card compression, token budgeting, and cache-friendly prompt construction internally. Client-view responses remain server-filtered and must not expose internal messages, threads, raw provider refs, connector metadata, internal proposal IDs, decision internals, or unsafe open targets.

Part 4 adds no frontend wire-shape changes. It release-gates the existing Socrates and communication behavior with materialized evals that score citations, open targets, client-safe leakage, low/no-evidence behavior, and token telemetry. Frontend teams can use `evals/outputs/*.md` as CI artifacts when debugging backend quality failures.

- Current-truth questions prefer accepted Product Brain/current changes/decisions/Brain Graph before source chunks.
- Provenance questions prefer original document/message evidence before Product Brain summaries.
- `brain_graph` selected nodes and `doc_viewer` selected sections are loaded/expanded server-side and then boosted; doc-viewer selected sections do not depend on vector search hits.
- `dashboard_project` and `dashboard_general` internal questions use dashboard snapshots first.
- `client_view` retrieval excludes internal messages, proposal/change internals, decision metadata, connector metadata, provider refs, and unsafe open targets server-side.

## Backend launch-loop smoke

Frontend integration should use the Day 6 HTTP smoke report as a backend readiness artifact.

- Run `npm run smoke:backend:http` against the target API after DB/worker/storage/AI are ready.
- Read `artifacts/smoke/backend-launch-loop-http-report.md` for route coverage and proof notes.
- Accept it as launch proof only when the report says `mode=http`, `proofLevel=http`, `status=passed`, `launchLoopProven=true`, and `canBeUsedForLaunchProof=true`.
- The smoke verifies the frontend-critical surfaces: project switcher routes, member role gates, document viewer/search/provenance, Product Brain/current graph, communication timeline/review flow, Socrates SSE event names, dashboards, and client-safe tokenized views.
- Client-safe assertions confirm server-side filtering of internal communication messages, connector metadata, provider refs, raw proposal internals, and ops internals.
- Treat `smoke:backend:dry-run`, `smoke:backend:mock`, stale generic `backend-launch-loop-report.*` files, and degraded HTTP runs as diagnostics, not integration readiness.
- The frontend must not compensate for internal communication/proposal/provider fields; the HTTP smoke fails if those fields appear in client-safe responses.

## Security Headers And Rate Limits

The backend applies generic security headers through `@fastify/helmet` and returns HTTP `429` with `error.code="rate_limited"` when `@fastify/rate-limit` blocks a request. Frontend clients should show a retry/backoff message and honor the `retry-after` header/window.

Stricter server profiles protect auth signup/login/refresh, tokenized `/v1/client/:token/*` routes, provider webhooks, document upload, and Socrates SSE streaming. Do not build client-side retry loops that immediately replay failed auth, client portal, upload, or streaming requests.
## 1. Purpose

This file is the **page-wise frontend integration contract** for the current Orchestra backend.

It is not just an API list. It documents how the frontend should wire the product **screen by screen** against the **actual implemented backend**:

- route handlers in `src/modules/**/routes.ts`
- route/input schemas in `src/modules/**/schemas.ts`
- service behavior in `src/modules/**/service.ts`
- auth enforcement in `src/app/auth.ts`
- shell/page assumptions in `PROJECT_README.md` and `PAGES_AND_CONTEXT.md`
- current product docs (`feature1.md` through `feature5.md`)

Use this file when building the frontend shell, the page data layer, the Socrates panel integration, viewer navigation, communication review surfaces, and cache invalidation behavior.

## MVP Generated PRD/SRS

The MVP frontend can call `GET /v1/projects/:projectId/documents/generation-templates` and `POST /v1/projects/:projectId/documents/generate` to create basic PRD/SRS documents. Use `basic_mvp` for PRD and `basic_srs` for SRS. The response returns `documentId`, `documentVersionId`, processing `status`, and `next.viewerUrl`.

When `status=queued`, poll the normal document detail endpoint before opening viewer-dependent flows. Generated documents are source context and must be shown like uploaded PRD/SRS files, not as accepted Product Brain truth. If `next.rebuildBrainRecommended=true`, prompt the user to rebuild Product Brain or call generation with `rebuildBrain=true`.

If this file conflicts with old planning docs, **the backend code wins**.

---

## 2. Shell Assumptions

The current product assumes a shell like:

```text
[collapsed left nav] [persistent Socrates panel] [main content panel]
```

### 2.1 Left nav

Purpose:

- global navigation
- project switcher
- connector/status entry points
- route changes without discarding the whole app shell

Recommended nav items:

- Dashboard
- Project Dashboard
- Product Brain
- Brain Graph
- Live Doc
- Live Doc Viewer / Documents
- Communication Timeline
- Communication Review
- Connector Management

### 2.2 Socrates on the left

Socrates is **not** a standalone page.

It is a persistent left-side panel that:

- creates a session per project + page context
- receives page context updates on navigation
- receives selected-object updates from dashboard cards, brain nodes, document sections, and communication selections
- streams answers over SSE
- returns citations and open-targets that must open the main panel on the right

### 2.3 Main panel on the right

The main panel hosts one primary surface at a time:

- general dashboard
- project dashboard
- Product Brain overview
- Brain Graph
- Live Doc
- Live Doc Viewer
- communication timeline
- thread detail
- message detail
- communication review queue

### 2.4 Shell consequence

The frontend should not recreate Socrates state on every minor view change.

Recommended behavior:

- keep the shell mounted
- keep a Socrates session per active project + active page context
- patch session context when the right-side selection changes

---

## 3. Auth Flow

## 3.1 Backend auth routes

| Route | Purpose |
|---|---|
| `POST /v1/auth/signup` | Create org + first user |
| `POST /v1/auth/login` | Login |
| `POST /v1/auth/refresh` | Rotate access token |
| `POST /v1/auth/logout` | Revoke refresh token |
| `GET /v1/auth/me` | Load current user |

`POST /v1/auth/signup` is controlled by backend `SIGNUP_MODE`. Production deployments must hide open signup unless the backend is explicitly changed later to support a full public SaaS signup policy. Invite-only deployments return `403 signup_invite_required` for non-allowed domains; disabled deployments return `403 signup_disabled`.

The backend trims and lowercases auth emails before signup policy checks, persistence, and login lookup. Frontend may still normalize for UX, but backend canonicalization is authoritative.

## 3.2 Token model

- Access token: Bearer JWT for all authenticated routes
- Refresh token: used only via `POST /v1/auth/refresh`

Recommended frontend behavior:

1. On login/signup success:
   - store `accessToken`
   - store `refreshToken`
   - hydrate current user from response or confirm with `/v1/auth/me`
2. On any `401`:
   - call `POST /v1/auth/refresh`
   - retry original request once
3. On refresh failure:
   - clear tokens
   - redirect to login

Client share URLs returned by share-management routes are built from `CLIENT_PORTAL_BASE_URL` / `FRONTEND_BASE_URL`, not from the API host. Frontend and release owners must configure these envs to the actual client portal domain before distributing share links.

## 3.3 Auth bootstrap load order

| Step | Call | Blocking |
|---|---|---|
| 1 | local token read | yes |
| 2 | `GET /v1/auth/me` | yes |
| 3 | `GET /v1/projects` | yes for project-aware shell |
| 4 | page-specific calls | after `me` + route resolution |

## 3.4 Auth skeleton/error states

| State | UI behavior |
|---|---|
| bootstrapping | full-screen shell skeleton |
| refresh in progress | keep current UI, silent refresh |
| auth failed | redirect to login |
| forbidden | route-level 403 page or inline restricted state |

---

## 4. Route / Page Inventory

This table maps implemented backend surfaces to the frontend pages the external production frontend must build.

| Frontend page/surface | Backend support | Frontend requirement |
|---|---|---|
| Login | auth routes | build against backend auth |
| Signup | auth routes | build against backend auth |
| General Dashboard | dashboard routes | build against backend dashboard DTOs |
| Project Dashboard | dashboard + team-summary | build against backend dashboard DTOs |
| Product Brain Overview | brain + change proposals | build against backend current-truth DTOs |
| Brain Graph | brain graph route | build with backend node/edge IDs |
| Live Doc | live-doc routes + proposal-backed draft flow | build without bypassing proposal acceptance |
| Live Doc Viewer | documents/viewer/search/provenance | build with backend anchors/open targets |
| Socrates panel | session/suggestion/SSE/history | build with real SSE and backend-validated targets |
| Communication Timeline | timeline/thread/message routes | build as internal evidence surface |
| Thread detail | thread route | build as internal evidence surface |
| Message detail | message evidence route | build as internal evidence surface |
| Communication Review Queue | communication-review + insight routes | build as manager-governed review surface |
| Connector Management | connector routes + OAuth callbacks | build as manager-only connector surface |
| Client view | tokenized `/v1/client/:token/*` backend routes exist; frontend integration is separate from the internal shell | build using tokenized client-safe routes only |

Recommended route map for the external production frontend:

| Suggested path | Backing data |
|---|---|
| `/` | login/signup auth surface |
| `/dashboard` | general dashboard |
| `/projects/:projectId/dashboard` | project dashboard |
| `/projects/:projectId/brain` | current brain |
| `/projects/:projectId/flow` | graph |
| `/projects/:projectId/live-doc` | accepted live doc |
| `/projects/:projectId/memory` | documents list |
| `/projects/:projectId/docs/:documentId/view` | doc viewer |
| `/projects/:projectId/requests` | current requests/review placeholder |
| `/settings` | shell-mounted settings |

Note: the removed mock frontend route layer is not a launch artifact. The real frontend should implement the internal and client-safe surfaces from the backend contracts instead of reusing archived mock code.

---

## 5. Exact Socrates Page-Context Contract

These are the only implemented `pageContext` values:

| Page context | Use for |
|---|---|
| `dashboard_general` | org-wide dashboard |
| `dashboard_project` | project dashboard |
| `brain_overview` | Product Brain overview |
| `brain_graph` | brain graph |
| `doc_viewer` | documents / viewer / provenance-heavy reading |
| `live_doc` | accepted current-truth live doc |
| `client_view` | reserved for future filtered client mode |

Selected refs:

| `selectedRefType` | Meaning |
|---|---|
| `document` | selected document |
| `document_section` | selected section/anchor |
| `brain_node` | selected graph node |
| `change_proposal` | selected proposal |
| `decision_record` | selected decision |
| `dashboard_scope` | dashboard card/filter/project selection |
| `live_doc_section` | selected live-doc section key |

`PATCH /v1/projects/:projectId/socrates/sessions/:sessionId/context` rules:

- `selectedRefType` and `selectedRefId` must be sent together
- clearing them requires both to be `null`
- `viewerState` can be updated independently
- changing `pageContext` or `selectedRef*` invalidates cached suggestions server-side
- selected document sections and viewer anchors must resolve to the document's current `ready|partial` parsed version
- selected brain nodes must belong to the latest accepted Brain Graph; stale graph nodes are rejected

Recommended frontend behavior:

| Right-side interaction | Socrates patch |
|---|---|
| open project dashboard | `pageContext=dashboard_project`, `selectedRefType=dashboard_scope`, `selectedRefId=projectId` |
| click dashboard card | keep `pageContext`, update selected ref |
| open brain overview | `pageContext=brain_overview` |
| click brain node | `pageContext=brain_graph`, `selectedRefType=brain_node`, `selectedRefId=nodeId` |
| open live doc | `pageContext=live_doc`, `selectedRefType=null`, `selectedRefId=null` |
| click live-doc section | `pageContext=live_doc`, `selectedRefType=live_doc_section`, `selectedRefId=sectionKey` |
| open doc viewer | `pageContext=doc_viewer`, `selectedRefType=document`, `selectedRefId=documentId`, `viewerState` set |
| click doc section | `selectedRefType=document_section`, `selectedRefId=sectionId`, `viewerState.anchorId=...` |
| open thread detail | keep current page context unless you want a dedicated doc-viewer/source-reading bias |

Frontend implementation guidance:

- use a session cache key such as `${projectId}:${pageContext}`
- `dashboard_general` still uses the active accessible `projectId` when creating the session because the current backend Socrates route layer is project-scoped
- selection changes are patched from:
  - project dashboard
  - brain graph node selection
  - live doc section focus
  - document viewer section/anchor selection

---

## 6. Open-Target Handling Contract

Socrates and some communication/viewer routes return normalized open-targets.

Implemented open-target types:

| `targetType` | Frontend action |
|---|---|
| `document_section` | open doc viewer and jump to anchor/version |
| `live_doc_section` | open live doc and focus the returned `sectionKey` |
| `message` | open message detail or thread detail and scroll to message |
| `thread` | open thread detail |
| `brain_node` | open brain graph and select node |
| `change_proposal` | open proposal detail/review state |
| `decision_record` | open decision detail surface if implemented |
| `dashboard_filter` | apply filter locally on active dashboard |

Recommended handler:

```ts
switch (target.targetType) {
  case "document_section":
    navigate(`/projects/${projectId}/docs/${target.targetRef.documentId}?versionId=${target.targetRef.documentVersionId ?? ""}&anchorId=${target.targetRef.anchorId}`);
    break;
  case "live_doc_section":
    navigate(`/projects/${projectId}/live-doc?sectionKey=${target.targetRef.sectionKey}`);
    break;
  case "message":
    navigate(`/projects/${projectId}/messages/${target.targetRef.messageId}`);
    break;
  case "thread":
    navigate(`/projects/${projectId}/threads/${target.targetRef.threadId}`);
    break;
  case "brain_node":
    navigate(`/projects/${projectId}/brain/graph?nodeId=${target.targetRef.nodeId}`);
    break;
  case "change_proposal":
    navigate(`/projects/${projectId}/communication-review?proposalId=${target.targetRef.proposalId}`);
    break;
}
```

Backend guarantee:

- open-targets are validated before persistence in Socrates
- document-section targets are viewer-openable
- client-safe filtering removes internal targets when applicable
- document viewer targets default to the document's current `ready|partial` parsed version; explicit `versionId` can open a viewable historical parsed version, but Socrates citation highlights remain current-version-only
- if the current version is still `pending`, `processing`, or `failed`, the viewer returns `document_version_not_viewable` instead of showing an older parsed version as current
- client-token document view, anchor, search, and provenance calls are pinned to `shared_with_client` documents, `allowedDocumentIds` when configured, current `ready|partial` version, and matching parse revision
- provider-deleted messages are not exposed in viewer/provenance message refs

---

## 7. Citation-to-Viewer Opening Contract

For document citations:

1. Read citation / open-target from Socrates answer
2. Navigate to doc viewer with:
   - `documentId`
   - `versionId` if present
   - `anchorId` if section-level
   - `highlightCitationId` if opening from Socrates citation history
3. Call:
   - `GET /v1/projects/:projectId/documents/:documentId/view?...`
4. Use returned:
   - `selected`
   - `highlight`
   - `viewerState`

For chunk-level evidence:

- backend still resolves visible navigation at section/anchor/page level
- chunk IDs remain evidence-level, not UI-primary navigation units

For message citations:

- open thread/message detail via `messageId` or `threadId`
- use `GET /v1/projects/:projectId/messages/:messageId` for the richest evidence view

For live-doc citations:

1. Read citation / open-target from Socrates answer
2. Navigate to `/projects/:projectId/live-doc?sectionKey=...`
3. Call:
   - `GET /v1/projects/:projectId/live-doc/current`

## Part 3 Socrates Answer Contract

Socrates SSE `done` payloads now always include:

```ts
{
  assistantMessageId: string;
  answer_md: string;
  citations: Citation[];
  open_targets: OpenTarget[];
  suggested_prompts: string[];
  confidence: "high" | "medium" | "low";
  limitations: string[];
}
```

Frontend code should treat citations and open targets as already backend-safety-validated. Do not synthesize navigation targets from raw ids. In client-safe surfaces, message/thread/proposal/provider/internal decision targets are intentionally absent.
4. Focus the matching `sections[].id`
5. If the user opens history or provenance drawers:
   - `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/history`
   - `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/provenance`

---

## 8. Page-by-Page Integration Plan

## 8.1 Login / Signup

| Item | Contract |
|---|---|
| Required calls | `POST /v1/auth/login` or `POST /v1/auth/signup` |
| Optional calls | `GET /v1/auth/me` after success |
| Load order | form submit → auth success → persist tokens → load `/v1/auth/me` if needed → `GET /v1/projects` |
| Parallelizable | none before auth succeeds |
| Loading state | submit button spinner, disable duplicate submit |
| Empty state | n/a |
| Error state | inline field errors from `validation_error`; banner for `invalid_credentials` |
| Role restrictions | none |
| Cache invalidation | clear all app caches on logout |
| Mutation flow | login/signup mutates auth state only |
| Polling | none |

Frontend notes:

- Use response `user.workspaceRoleDefault` immediately for nav shaping.
- Signup returns usable tokens directly; no separate confirmation step in current backend.

## 8.2 General Dashboard

| Item | Contract |
|---|---|
| Required calls | `GET /v1/dashboard/general` |
| Optional calls | `GET /v1/projects`, `GET /v1/auth/me`, Socrates session + suggestions |
| Load order | auth ready → general dashboard → project switcher list in parallel |
| Parallelizable | dashboard + projects + Socrates session |
| Loading skeleton | 3-5 card skeletons, project list skeleton, attention list skeleton |
| Empty state | “No active projects yet” with create-project CTA for manager |
| Error state | 403 for non-managers; retry panel for transient failure |
| Role restrictions | manager only |
| Cache invalidation | invalidate after accepted changes, brain rebuilds, connector sync/import/revoke if the org summary is shown |
| Mutation flows | none on page except nav; manager-only refresh button may use `forceRefresh=true` on read route |
| Polling/refresh | no polling by default; manual refresh only or refetch on focus every ~5 min if desired |

Required data contract:

- use `summary`, `projects`, and `quickLinks`
- honor `quickLinks.projects[].dashboardPath/brainPath/documentsPath`

Socrates contract:

- create session with `pageContext=dashboard_general`
- optionally set `selectedRefType=dashboard_scope`, `selectedRefId=projectId` when a card is focused

## 8.3 Project Dashboard

| Item | Contract |
|---|---|
| Required calls | `GET /v1/projects/:projectId/dashboard`, `GET /v1/projects/:projectId/team-summary` |
| Optional calls | `GET /v1/projects/:projectId`, Socrates session/suggestions |
| Load order | project route resolved → dashboard + team summary in parallel |
| Parallelizable | dashboard + team summary + project meta + Socrates session |
| Loading skeleton | header skeleton, summary cards, team table skeleton |
| Empty state | if project exists but no docs/brain yet, use dashboard counts to explain “start by uploading docs” |
| Error state | 403 for non-members; stale snapshot fallback is server-handled |
| Role restrictions | manager + assigned dev only |
| Cache invalidation | invalidate on document upload/reprocess, accepted/rejected change, brain rebuild, connector sync/import/revoke, message insight proposal creation or ignored insight if communication counts/review pressure are shown |
| Mutation flows | `POST /v1/projects/:projectId/dashboard/refresh` manager-only; `GET ...?forceRefresh=true` is also manager-only |
| Polling/refresh | no constant polling; refetch on mutation success and optionally refetch on window focus every 5 min |

Important backend behavior:

- read path serves cached snapshots
- stale or missing snapshots rebuild inline
- if inline rebuild fails and an older snapshot exists, backend returns the older snapshot instead of hard failing

Socrates contract:

- create session with `pageContext=dashboard_project`
- selected dashboard objects should patch `selectedRefType=dashboard_scope`

## 8.4 Product Brain Overview

| Item | Contract |
|---|---|
| Required calls | `GET /v1/projects/:projectId/brain/current`, `GET /v1/projects/:projectId/change-proposals` |
| Optional calls | `GET /v1/projects/:projectId/brain/versions`, Socrates session/suggestions |
| Load order | project route resolved → brain/current + proposals in parallel |
| Parallelizable | current brain + versions + proposals + Socrates session |
| Loading skeleton | summary panel skeleton, recent changes skeleton, unresolved list skeleton |
| Empty state | “No accepted Product Brain yet” with rebuild CTA if manager and docs exist |
| Error state | show missing-brain state for 404 from graph/current separately from current brain |
| Role restrictions | manager/dev on internal route; client uses `GET /v1/client/:token/brain` only |
| Cache invalidation | invalidate after proposal accept/reject, rebuild, document processing completion |
| Mutation flows | manager-only `POST /brain/rebuild`, accept/reject/create proposal |
| Polling/refresh | after rebuild, poll `GET /brain/current` until artifact version changes or accepted payload appears |

Data usage:

- `currentBrain`
- `sourcePackage` and `clarifiedBrief` are internal-only and null for client role
- `recentAcceptedChanges`
- `acceptedDecisions`
- `freshness`

## 8.5 Brain Graph

| Item | Contract |
|---|---|
| Required calls | `GET /v1/projects/:projectId/brain/graph/current` |
| Optional calls | `GET /v1/projects/:projectId/brain/current`, Socrates session/suggestions |
| Load order | graph current first; if a node is preselected from route, render graph then select |
| Parallelizable | graph + brain/current + Socrates session |
| Loading skeleton | graph canvas skeleton + side panel skeleton |
| Empty state | 404 from graph route should render “Brain graph not generated yet” |
| Error state | forbidden/not-found state |
| Role restrictions | manager/dev on internal route; client uses `GET /v1/client/:token/brain/graph` only |
| Cache invalidation | invalidate after brain rebuild or accepted change application |
| Mutation flows | none on graph page itself |
| Polling/refresh | no polling; manual refresh or mutation-driven invalidation |

Socrates contract:

- `pageContext=brain_graph`
- on node click: patch `selectedRefType=brain_node`, `selectedRefId=nodeId`

## 8.6 Documents / Evidence Viewer

| Item | Contract |
|---|---|
| Required calls | `GET /v1/projects/:projectId/documents/:documentId`, `GET /v1/projects/:projectId/documents/:documentId/view` |
| Optional calls | search, anchor resolution, provenance, Socrates session/suggestions |
| Load order | document meta + viewer payload in parallel |
| Parallelizable | meta + viewer + Socrates session |
| Loading skeleton | document header skeleton, section blocks skeleton, right provenance drawer skeleton |
| Empty state | no parsed sections / parsing in progress / failed parse all need distinct states |
| Error state | invalid anchor/section/chunk, inaccessible doc, explicit unparsed version |
| Role restrictions | manager/dev only on internal routes; client uses tokenized document routes under `/v1/client/:token/documents` |
| Cache invalidation | invalidate viewer payload after proposal acceptance, doc reprocess, document upload creating new current version |
| Mutation flows | manager-only reprocess; section click only changes Socrates/viewer state |
| Polling/refresh | poll document metadata while parse status is `pending|processing`; stop on `ready|partial|failed` |

Exact viewer calls:

| Need | Call |
|---|---|
| normal open | `GET .../view` |
| open exact anchor | `GET .../anchors/:anchorId` or `GET .../view?anchorId=...` |
| open cited chunk/section | `GET .../view?highlightCitationId=...` |
| doc search | `GET .../search?q=...` |
| click-to-source drawer | `GET .../anchors/:anchorId/provenance` |

Important backend behavior:

- if no `versionId` is given and current version is not viewable, backend may fall back to latest `ready|partial`
- if explicit `versionId` is unviewable, backend fails cleanly instead of silently degrading
- `anchorId`, `sectionId`, and `chunkId` are mutually exclusive
- page selection is clamped to valid page bounds

Socrates contract:

- create session with `pageContext=doc_viewer`
- initial open: `selectedRefType=document`, `selectedRefId=documentId`
- section click: patch `selectedRefType=document_section`, `selectedRefId=sectionId`, plus `viewerState`

## 8.6A Live Doc Surface

| Item | Contract |
|---|---|
| Required calls | `GET /v1/projects/:projectId/live-doc/current` |
| Optional calls | `PATCH /v1/projects/:projectId/live-doc/sections/:sectionKey`, `GET /v1/projects/:projectId/live-doc/comments`, `POST /v1/projects/:projectId/live-doc/comments`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/history`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/provenance`, `POST /v1/projects/:projectId/live-doc/diagrams/generate`, Socrates session/suggestions |
| Load order | live-doc current first; comments can load in parallel; history/provenance lazy-load on drawer open |
| Parallelizable | current + comments + Socrates session |
| Loading skeleton | document header skeleton, section card skeletons, history drawer skeleton, comments rail skeleton |
| Empty state | `live_doc_not_ready` should render “Current truth not ready yet” rather than a generic 404 |
| Error state | 403 for client/non-member, retry state for transient diagram generation or refresh failures |
| Role restrictions | manager + assigned dev only |
| Cache invalidation | invalidate after section save, comment create, proposal accept/reject, Product Brain rebuild, accepted live-doc-linked change, and forced live-doc refresh |
| Mutation flows | inline section save creates/updates a draft and may create/update a linked proposal; comments are internal review comments; diagram generation is ephemeral |
| Polling/refresh | no constant polling; optional manual refresh using `forceRefresh=true` on `GET /current` |

Primary source contract:

- frontend uses `GET /v1/projects/:projectId/live-doc/current` as the main project document, not the immutable document viewer
- frontend may call `GET /v1/projects/:projectId/live-doc/source` to show which uploaded/generated PRD/SRS backs the page
- active internal MVP members can set a PRD/SRS source with `POST /v1/projects/:projectId/live-doc/source` and `{ "documentId": "..." }`
- PRD-backed section keys are `doc:<documentSectionId>`
- render `currentText`/`effectiveText`/`content` as the default visible text
- expose a "show original source" or provenance action using `originalText` and `provenanceOpenTarget`
- pending markers are internal review markers only; accepted markers are current-truth overlays
- do not rewrite or pretend the original PRD/SRS changed; open the immutable document viewer for provenance

Live Doc page contract:

- `GET /current` returns the entire page payload:
  - `projectName`
  - `docType`
  - `sourceStatus`
  - `source`
  - `version`
  - `status`
  - `sections[]`
  - `comments[]`
  - `recentEdits[]`
- section ids are stable `sectionKey` strings, not UUIDs
- PRD-backed sections also include `sourceDocumentId`, `sourceDocumentVersionId`, `documentSectionId`, `originalText`, `currentText`, `effectiveText`, `pendingMarkers`, `overlayMarkers`, `citations`, `openTargets`, and `provenanceOpenTarget`
- `sections[].content` reflects the accepted/current Live Doc layer; pending drafts/proposals show as markers and do not become current truth until accepted
- `sections[].lastEditedAt`, `lastEditedBy`, `hasPendingDraft`, and `hasHistory` should drive badges/history buttons in the UI

Inline save contract:

1. User edits one section
2. Frontend sends `PATCH /v1/projects/:projectId/live-doc/sections/:sectionKey`
3. Backend returns:
   - `draft`
   - `linkedProposal`
   - `latestHistory`
   - optional `comment`
   - refreshed `status`
4. Frontend invalidates:
   - `["live-doc", projectId]`
   - `["live-doc-comments", projectId]`
   - `["live-doc-history", projectId, sectionKey]`
   - proposals/review queue if `linkedProposal` is present

History drawer contract:

- `GET /sections/:sectionKey/history` returns current section identity plus ordered revisions newest-first
- each revision includes actor attribution, event type, timestamp, previous content, next content, change summary, and linked proposal status
- this is the backend contract for “who changed what”

Comments rail contract:

- `GET /comments?sectionKey=...` for section-scoped comments
- `POST /comments` to add a review comment anchored to a section or draft
- comments are internal review comments, not client comments

Diagram contract:

- `POST /diagrams/generate` returns:
  - `kind`
  - `mermaid`
  - `generatedFromArtifactVersionId`
  - `citations`
  - `openTargets`
- diagrams should be rendered as ephemeral helper output, not as persisted accepted truth

Socrates contract:

- create session with `pageContext=live_doc`
- on section click: patch `selectedRefType=live_doc_section`, `selectedRefId=sectionKey`
- citations of type `live_doc_section` should reopen this page and focus the matching section

## 8.7 Socrates Panel

| Item | Contract |
|---|---|
| Required calls | `POST /sessions`, `GET /suggestions`, `POST /messages/stream`, `GET /messages` |
| Optional calls | `PATCH /context` on right-panel interaction |
| Load order | create session on page mount or project+page switch, then load suggestions and history |
| Parallelizable | suggestions + history after session exists |
| Loading skeleton | empty chat shell + suggestion chip skeletons |
| Empty state | no messages yet, just suggestions |
| Error state | SSE error event, auth/forbidden, AI provider unavailable |
| Role restrictions | manager/dev on implemented routes |
| Cache invalidation | suggestions are server-invalidated on context changes and accepted artifact changes |
| Mutation flows | send user message via stream route; patch context on selection changes |
| Polling/refresh | none; streaming is push-based |

Recommended frontend flow:

1. create session once per project/page context
2. fetch history
3. fetch suggestions
4. on user submit, open SSE stream
5. append tokens into placeholder assistant message
6. on `done`, replace message metadata/citations/open-targets

### Streaming UX contract

Actual SSE events:

| Event | Meaning |
|---|---|
| `message_created` | user and placeholder assistant messages persisted |
| `delta` | validated final answer markdown emitted before `done` |
| `done` | final answer payload with citations/open-targets |
| `error` | stream failed; assistant message marked failed |

Frontend behavior:

- show optimistic user bubble only after `message_created`
- stream assistant content from `delta`
- only finalize citations/open-targets from `done`
- if `error` arrives, show retry CTA and keep failed assistant bubble distinct

## 8.8 Communication Timeline

| Item | Contract |
|---|---|
| Required calls | `GET /v1/projects/:projectId/communications/timeline` |
| Optional calls | `GET /threads`, `GET /connectors`, Socrates session if embedded |
| Load order | timeline first; connectors panel optional in parallel |
| Parallelizable | timeline + connectors |
| Loading skeleton | thread row list skeleton |
| Empty state | “No communication evidence yet” with import/connect CTA for manager |
| Error state | forbidden/not-found |
| Role restrictions | manager + assigned dev; client blocked |
| Cache invalidation | invalidate after import, connector sync success, webhook ingestion if surfaced, manual classify actions, ignore/create-proposal actions |
| Mutation flows | manual import and sync should refetch timeline and connector status |
| Polling/refresh | no background polling by default; after sync/import, poll sync-runs or just refetch timeline after mutation completion |

Filter contract:

- provider
- insight type
- proposal / open decision / blocker booleans
- date range
- search
- cursor pagination

Fireflies.ai frontend rules:

- Full provider handoff: [FIREFLIES_INTEGRATION.md](FIREFLIES_INTEGRATION.md).
- `provider="fireflies_ai"` means the row is meeting transcript evidence, not accepted truth.
- Internal manager/dev views may show transcript-derived thread/message rows, exact timestamped chunks, and Socrates message open targets returned by the backend.
- Transcript segment open targets remain `targetType="message"` targets with `threadId`, `messageId`, and `highlightChunkId`; the frontend must render only backend-returned targets.
- Client-safe views must not show raw Fireflies transcript chunks, speaker names/emails, provider transcript ids, provider URLs, recording URLs, connector metadata, raw proposals, or internal decision refs.
- Fireflies summaries and action items are AI-generated metadata only. The frontend must not present them as final decisions unless the backend returns an accepted proposal/current Product Brain state.
- Fireflies webhook and live sync status are connector-admin concerns, not browser launch proof.

## 8.9 Thread Detail

| Item | Contract |
|---|---|
| Required calls | `GET /v1/projects/:projectId/threads/:threadId` |
| Optional calls | `POST /threads/:threadId/classify`, Socrates session if embedded |
| Load order | thread detail first |
| Parallelizable | thread detail + optional Socrates session |
| Loading skeleton | thread header + message list skeleton |
| Empty state | only if thread exists but has zero messages, which should be rare |
| Error state | 403/404 |
| Role restrictions | manager + assigned dev |
| Cache invalidation | invalidate after classify, after proposal creation from linked insights, after connector sync that updates same thread |
| Mutation flows | manager-only thread classify |
| Polling/refresh | none normally; manual refresh after sync/import |

Use returned:

- `thread`
- `connector`
- `messages`
- `insights`
- `linkedChanges`
- `linkedDecisions`
- `openTargets`
- `viewerState`

## 8.10 Message Detail

| Item | Contract |
|---|---|
| Required calls | `GET /v1/projects/:projectId/messages/:messageId` |
| Optional calls | `POST /messages/:messageId/classify` |
| Load order | message detail first |
| Parallelizable | message detail + optional related thread prefetch |
| Loading skeleton | message header + evidence panel skeleton |
| Empty state | none |
| Error state | 403/404 |
| Role restrictions | manager + assigned dev |
| Cache invalidation | invalidate after classify, after proposal creation, after connector sync edits/revisions |
| Mutation flows | manager-only classify |
| Polling/refresh | none; manual refresh after classification if needed |

Use returned:

- connector summary
- thread summary and thread open-target
- message body
- revisions
- attachments
- chunks
- insights
- linked documents / changes / decisions

## 8.11 Communication Review Queue

| Item | Contract |
|---|---|
| Required calls | `GET /v1/projects/:projectId/communication-review` |
| Optional calls | `GET /message-insights`, `GET /message-insights/:insightId` |
| Load order | review queue summary first; detail call on drawer/panel open |
| Parallelizable | review queue + insights list |
| Loading skeleton | queue cards skeleton |
| Empty state | “No pending important communication insights” |
| Error state | 403/404 |
| Role restrictions | manager/dev read, manager-only mutate |
| Cache invalidation | invalidate after ignore, create-proposal, classify, proposal accept/reject, connector sync that ingests new intelligence |
| Mutation flows | ignore insight, create proposal, classify message/thread |
| Polling/refresh | manual refresh only or light refetch on focus |

Review queue is a manager-facing governance surface, not accepted truth. The backend controls proposal eligibility through a conservative truth policy: the frontend must not infer truth status from `shouldCreateProposal`, and must treat insights/proposals as review-state until a manager accepts the proposal.

## 8.12 Client View

Current backend status:

- `client_view` page context exists in Socrates schema and docs
- client-safe filtering logic exists in several services
- tokenized client routes are implemented for bootstrap, project summary, brain, graph, document list/viewer/anchor/search/provenance

Frontend rule:

- build the client portal against the tokenized `/v1/client/:token/*` routes
- do not call internal project routes from the client portal

---

## 9. Required Backend Calls by Surface

| Surface | Required | Optional |
|---|---|---|
| Auth shell | `/v1/auth/me`, `/v1/projects` | `/v1/auth/refresh` on demand |
| General dashboard | `/v1/dashboard/general` | Socrates session/suggestions |
| Project dashboard | `/projects/:id/dashboard`, `/projects/:id/team-summary` | `/projects/:id` |
| Brain overview | `/projects/:id/brain/current`, `/projects/:id/change-proposals` | `/brain/versions` |
| Brain graph | `/projects/:id/brain/graph/current` | `/brain/current` |
| Live doc | `/projects/:id/live-doc/current` | `/live-doc/comments`, `/live-doc/sections/:sectionKey/history`, `/live-doc/sections/:sectionKey/provenance` |
| Documents list | `/projects/:id/documents` | none |
| Doc viewer | `/projects/:id/documents/:documentId`, `/view` | `/search`, `/anchors/:anchorId`, `/provenance` |
| Thread detail | `/projects/:id/threads/:threadId` | classify |
| Message detail | `/projects/:id/messages/:messageId` | classify |
| Communication timeline | `/projects/:id/communications/timeline` | `/connectors` |
| Review queue | `/projects/:id/communication-review` | `/message-insights`, insight detail |
| Connector mgmt | `/projects/:id/connectors` | readiness, detail, sync-runs, job-runs |
| Audit visibility | `/projects/:id/audit-events` | manager-only redacted audit history |

Connector payloads are intentionally credential-safe. The frontend must never expect `credentialsRef`, OAuth access tokens, refresh tokens, webhook secrets, provider request secrets, or vault metadata in connector list/detail/update/revoke/readiness responses.

Connector update `config` is metadata-only. Do not send tokens, API keys, authorization headers, private/signing keys, secrets, credential refs, passwords, OAuth query strings, or Bearer token values in `PATCH /v1/projects/:projectId/connectors/:connectorId`; the backend rejects those payloads with `422 connector_config_contains_secret`.

Timeline filters for linked proposals, open decisions, blocker insights, and insight type are backend-resolved against a bounded candidate window before pagination. The frontend should treat `meta.nextCursor` as opaque and should not try to re-filter raw thread pages client-side to compensate for sparse matches.

Connector list/detail/readiness responses include a derived `readiness` object:

```typescript
type ProviderReadiness = {
  state: "enabled" | "disabled" | "readiness_gated" | "error" | "revoked";
  canConnect: boolean;
  canSync: boolean;
  reasons: string[];
  missingConfig: string[];
  deferredFeatures: string[];
};
```

Use `GET /v1/projects/:projectId/connectors/readiness` for the manager setup matrix. It includes every provider, including providers with no connector row yet. Manual import is the pilot fallback and should render as available without external provider credentials.

Manager-only job visibility is available at `GET /v1/projects/:projectId/job-runs?status=&jobType=&limit=`. Render it as operational status only: job type, status, attempt count, timestamps, and last error. Do not expect payload bodies or credential/debug material.

Manager-only audit visibility is available at `GET /v1/projects/:projectId/audit-events?eventType=&entityType=&actorUserId=&from=&to=&cursor=&limit=`. Render it as a redacted operational/history feed for truth acceptance, client-share lifecycle, transcript import, connector revocation/sync, and retention/admin review. Do not expect raw tokens, credential refs, raw transcript text, webhook secrets, or provider credentials.

---

## 10. Dashboard Refresh Behavior After Accepted Changes

Backend behavior already implemented:

- proposal acceptance enqueues dashboard refresh
- proposal rejection enqueues dashboard refresh
- document upload enqueues dashboard refresh
- connector import/revoke/sync success and sync failure flows enqueue dashboard refresh

Frontend contract:

After a manager accepts a proposal:

1. optimistically disable accept button
2. await `POST /change-proposals/:proposalId/accept`
3. invalidate:
   - project dashboard
   - general dashboard
   - brain/current
   - brain/versions
   - doc viewer for affected docs if open
   - communication review queue
4. if user is on project dashboard, refetch immediately
5. if user is on general dashboard, refetch immediately if same org shell is open

Do not poll dashboard continuously. Use mutation-driven invalidation.

---

## 11. Communication Timeline Refresh Behavior

Refresh these queries after:

| Event | Invalidate/refetch |
|---|---|
| manual import success | connectors, sync-runs if shown, timeline, threads, review queue |
| connector connect success | connectors |
| connector readiness changes | connectors, readiness panel |
| connector revoke success | connectors, readiness, project dashboard |
| sync triggered | connectors detail, sync-runs, job-runs |
| sync completed | timeline, threads, message detail if open, review queue, project dashboard, job-runs |
| sync failed | connectors detail, sync-runs, job-runs, project dashboard |
| classify message/thread | review queue, message/thread detail |
| ignore insight | review queue, insight lists |
| create proposal from insight | review queue, proposals list, thread/message detail |

Recommended pattern:

- no websocket dependency
- mutation success → targeted invalidation
- optional short polling on sync-run list while a sync is `queued|running`
- optional short polling on job-runs while a relevant job is `pending|running`

---

## 12. File Upload UX Contract

Actual backend behavior:

- upload is manager-only
- supports:
  - multipart file upload
  - pasted-text JSON upload
- returns immediately with pending version
- parsing/indexing happens async

Frontend upload flow:

1. submit upload
2. receive `{ documentId, documentVersionId, status }`
3. navigate to documents list or doc detail shell
4. poll `GET /v1/projects/:projectId/documents/:documentId`
5. stop polling on `ready`, `partial`, or `failed`
6. if `ready|partial`, enable open-in-viewer CTA
7. if `failed`, show reprocess CTA for managers

Recommended polling:

- every 2 seconds for first 20 seconds
- then every 5 seconds until terminal state
- stop after terminal state or route unmount

Upload form fields:

| Field | Required |
|---|---|
| `file` or `pastedText` | yes |
| `kind` | yes |
| `title` | yes |
| `visibility` | optional, defaults server-side |
| `sourceLabel` | optional |

---

## 12A. Document List + Upload Frontend Contract

**Status**: Backend routes are implemented. Production frontend source is not included in this repo and must be built externally from this contract.

### Required frontend API functions

| Function | Backend route |
|---|---|
| `listDocuments(projectId)` | `GET /v1/projects/:projectId/documents` |
| `getDocument(projectId, documentId)` | `GET /v1/projects/:projectId/documents/:documentId` |
| `uploadDocument(projectId, formData)` | `POST /v1/projects/:projectId/documents/upload` multipart |
| `reprocessDocument(projectId, documentId)` | `POST /v1/projects/:projectId/documents/:documentId/reprocess` manager-only |
| `rebuildBrain(projectId)` | `POST /v1/projects/:projectId/brain/rebuild` manager-only |

The frontend must send multipart uploads without overriding the browser-generated `Content-Type` boundary. The UI type for documents must match the backend `DocumentItem` shape from `docs/API_SPEC.md` and `docs/schema.md`.

### Backend document kind enum mapping

| Backend `kind` | UI Label | Tab |
|---|---|---|
| `prd` | PRD | SOURCE DOCS |
| `srs` | SRS | SOURCE DOCS |
| `meeting_note` | MEETING NOTE | NOTES |
| `call_note` | CALL NOTE | NOTES |
| `reference` | REFERENCE | OTHER |
| `internal_note` | INTERNAL NOTE | OTHER |
| `other` | OTHER | OTHER |

### Document parse status rendering

| `parseStatus` | UI dot | CTA behavior |
|---|---|---|
| `null` | gray | no CTA |
| `pending` | pulsing orange | "Queued for processing…" |
| `processing` | pulsing orange | "Parsing document…" |
| `ready` | dark | OPEN VIEWER + REBUILD BRAIN (manager) |
| `partial` | solid orange | OPEN VIEWER + REBUILD BRAIN (manager) |
| `failed` | red | RETRY PARSE (manager) / error text (dev) |

### Upload flow (real)

1. Manager clicks UPLOAD FAB (hidden from dev/client)
2. Selects file + document kind
3. `POST /v1/projects/:projectId/documents/upload` via `FormData` (no Content-Type header — browser sets multipart boundary)
4. Optimistic row inserted with `pending` status immediately
5. Real document record fetched once after upload to replace optimistic row
6. Background polling interval (3s) updates all non-terminal docs
7. Polling stops automatically when all docs reach `ready|partial|failed` (interval body becomes a no-op)
8. On `ready|partial`: OPEN VIEWER CTA appears (navigates to `/projects/:projectId/docs/:documentId/view`)
9. On manager `ready|partial`: REBUILD BRAIN CTA calls `POST /v1/projects/:projectId/brain/rebuild`
10. On `failed` + manager: RETRY PARSE calls `POST /v1/projects/:projectId/documents/:documentId/reprocess`

### Cache invalidation after upload

After upload succeeds, the following are immediately or eventually refreshed:
- Document list (refetch after upload + polling)
- Dashboard: dashboard freshness reflects doc processing state (backend tracks `documents.readinessState`)
- Brain: rebuild brain CTA allows manager to trigger new brain version from each document’s current `ready|partial` parsed version; historical ready versions are still inspectable but are not current source inputs
- Viewer: not opened during upload; CTA only activates after `ready|partial`

### Upload multipart field names

| Field | Required | Default |
|---|---|---|
| `file` | yes (for file upload) | — |
| `kind` | yes | `"other"` |
| `title` | recommended | filename (backend fallback) |
| `visibility` | no | `"internal"` |
| `sourceLabel` | no | — |

### Role restrictions (enforced backend + frontend)

| Role | Upload | Rebuild Brain | Reprocess | View docs |
|---|---|---|---|---|
| manager | ✅ | ✅ | ✅ | ✅ |
| dev | ❌ (FAB hidden) | ❌ | ❌ | ✅ |
| client | ❌ (blocked at shell level) | ❌ | ❌ | ❌ |

---

## 13. Suggested Frontend Data-Layer Organization

Recommended domain folders:

```text
src/
  app/
    shell/
    router/
    auth/
  features/
    auth/
    projects/
    dashboard/
    brain/
    documents/
    socrates/
    communications/
    connectors/
    changes/
  lib/
    api/
    query/
    sse/
    open-targets/
```

Recommended API-client split:

| Module | Responsibility |
|---|---|
| `lib/api/auth.ts` | login/signup/refresh/me |
| `lib/api/projects.ts` | projects + members |
| `lib/api/dashboard.ts` | dashboard reads/refresh |
| `lib/api/brain.ts` | brain overview/graph/versions |
| `lib/api/documents.ts` | docs list, viewer, search, provenance, upload |
| `lib/api/socrates.ts` | sessions, suggestions, history, SSE stream |
| `lib/api/communications.ts` | timeline, threads, messages, review, insights |
| `lib/api/connectors.ts` | connectors, sync, revoke, OAuth start |
| `lib/api/changeProposals.ts` | list/get/create/accept/reject |

Current shell integration state:

- auth bootstrap happens in `AuthProvider`
- project bootstrap and active-project resolution happen in `AppShellProvider`
- Socrates session reuse and patching happen in `SocratesProvider`
- the shell mounts only after:
  1. auth bootstrap resolves
  2. `/v1/auth/me` succeeds
  3. `/v1/projects` resolves

Current shell bootstrap states:

- `bootstrapping_auth`
- `bootstrapping_projects`
- `ready`
- `no_projects`
- `unauthenticated`
- `fatal_error`

---

## 14. Suggested Query Keys / Cache Keys

If using React Query or TanStack Query:

```ts
["auth", "me"]
["projects"]
["project", projectId]
["project-members", projectId]

["dashboard", "general", { forceRefresh }]
["dashboard", "project", projectId, { forceRefresh }]
["dashboard", "team-summary", projectId]

["brain", "current", projectId]
["brain", "versions", projectId]
["brain", "graph", projectId]
["live-doc", projectId, { forceRefresh }]
["live-doc-comments", projectId, { sectionKey }]
["live-doc-history", projectId, sectionKey]
["live-doc-provenance", projectId, sectionKey]

["documents", projectId, { page, pageSize }]
["document", projectId, documentId]
["document-view", projectId, documentId, { versionId, page, pageSize, anchorId, sectionId, chunkId, highlightCitationId }]
["document-anchor", projectId, documentId, anchorId, { versionId, highlightCitationId }]
["document-search", projectId, documentId, { q, versionId, limit }]
["document-provenance", projectId, documentId, anchorId, { versionId }]

["change-proposals", projectId]
["change-proposal", projectId, proposalId]

["socrates-session", projectId, pageContext]
["socrates-suggestions", projectId, sessionId]
["socrates-history", projectId, sessionId]

["communications", "timeline", projectId, filters]
["communications", "threads", projectId, filters]
["communications", "thread", projectId, threadId]
["communications", "message", projectId, messageId]
["communications", "review", projectId]
["communications", "insights", projectId, filters]
["communications", "insight", projectId, insightId]

["connectors", projectId, filters]
["connector", projectId, connectorId]
["connector-sync-runs", projectId, connectorId, { limit }]
```

Do not collapse viewer/search/provenance into one key. They have different invalidation behavior.

---

## 15. Loading, Empty, and Error-State Principles

Use distinct states, not one generic spinner.

| Surface | Loading | Empty | Error |
|---|---|---|---|
| Dashboard | card/list skeletons | no projects / no activity | retry panel |
| Brain | summary skeleton | no accepted brain | rebuild CTA or missing-state |
| Viewer | section skeletons | no parsed sections | parse failed / bad anchor |
| Timeline | thread-row skeletons | no communications | forbidden/not found |
| Review | queue skeletons | nothing needs review | retry panel |
| Socrates | left-panel skeleton | no history yet | SSE failure bubble |

---

## 16. Known Caveats and Partials

| Area | Current state |
|---|---|
| Client routes | implemented for tokenized client-safe projections |
| Project membership mutation routes | implemented: `POST /v1/projects/:projectId/members`, `PATCH /v1/projects/:projectId/members/:memberId` |
| Project patch route | not implemented |
| Decision list/detail routes | documented in some older docs, not exposed in current route layer |
| Gmail push/watch | deferred |
| Outbound communication send/reply | deferred |
| Optional project event SSE | not implemented |
| Client Portal (Feature 6) | **implemented** — see Section 19 |

Drift found during this pass:

- older docs mentioned missing member mutation routes; backend now implements add/update/reactivate/deactivate membership flows
- actual implemented page contexts are the six values in `src/modules/socrates/schemas.ts`
- client token routes now exist (Feature 6)
- Document list + upload backend routes are implemented; production frontend source is external and must implement Section 12A.

Phase 5 implementation drift corrected:
- Backend document `kind` enum is `prd|srs|meeting_note|call_note|reference|internal_note|other`; the frontend must use this enum and must not reuse old mock document types.
- Document upload must use real multipart requests and backend polling; mock document rows are not an acceptable production path.
- The previous mock frontend source was removed from the active backend repo to avoid stale integration.

---

## 17. Recommended Frontend Build Order

1. Auth shell
2. Project switcher and route guard layer
3. Project dashboard
4. General dashboard
5. Documents list + upload
6. Live Doc surface
7. Live Doc Viewer
8. Product Brain overview
9. Brain Graph
10. Socrates panel integration across dashboard/brain/doc-viewer/live-doc
11. Communication timeline
12. Thread detail + message detail
13. Communication review queue
14. Connector management
15. Client Portal share manager (manager surface — see Section 19)
16. Client Portal public view (token-gated surface — see Section 19)

Why this order:

- dashboard/documents/brain give the right-side surfaces first
- Socrates becomes more useful once those surfaces exist
- communication review and connector management depend on the earlier shell, auth, and project-scoped state

---

---

## 19. Client Portal (Feature 6)

### 19.1 Overview

Feature 6 provides two separate surfaces:

1. **Manager share management** — authenticated routes behind `requireManager` to create/update/revoke tokenized share links
2. **Public client view** — unauthenticated token-gated routes the client loads in a browser

The client never receives a JWT. Access is entirely via an opaque bearer token in the URL path.

---

### 19.2 Manager surface load order

On a "Share Links" management page for the project:

```
GET /v1/projects/:projectId/client-shares
→ display list of shares (name, tokenPrefix, status, expiresAt, lastAccessedAt)
```

**Create share:**
```
POST /v1/projects/:projectId/client-shares
Body: { name, expiresAt?, configJson? }
Response: { share: ShareObject, rawToken: string }  ← rawToken shown ONCE, copy to clipboard
```

**Rotate token (if compromised):**
```
POST /v1/projects/:projectId/client-shares/:shareId/rotate
Response: { share: ShareObject, rawToken: string }  ← new rawToken shown ONCE
```

**Update config (change which docs are visible, toggle flags):**
```
PATCH /v1/projects/:projectId/client-shares/:shareId
Body: { name?, expiresAt?, configJson? }
```

**Revoke:**
```
POST /v1/projects/:projectId/client-shares/:shareId/revoke
```

**Share object shape** (no `tokenHash` ever returned to frontend):
```typescript
{
  id: string,
  projectId: string,
  orgId: string,
  name: string,
  tokenPrefix: string,    // e.g. "cs_xKzW4p" — display only
  status: "active" | "revoked" | "expired",
  expiresAt: string | null,
  revokedAt: string | null,
  createdBy: string,
  createdAt: string,
  lastAccessedAt: string | null,
  configJson: ClientShareConfig | null
}
```

---

### 19.3 Public client view load order

The client receives a URL like `https://app.example.com/client/{rawToken}`.

The frontend must embed the raw token in every API call as a path segment — never as a header or cookie.
The raw token must remain the backend-generated shape `cs_` plus 43 URL-safe base64url characters; malformed token paths are rejected before client-share lookup.

**Step 1 — Bootstrap** (on first load, before rendering anything):
```
GET /v1/client/:token/bootstrap
Response: {
  projectId, projectName, orgId,
  config: ClientShareConfig,
  share: { id, name, tokenPrefix, expiresAt }
}
```

If bootstrap returns `404 NOT_FOUND`, the token is invalid/revoked/expired — show an error page.

**Step 2 — Project summary** (lightweight dashboard replacement):
```
GET /v1/client/:token/project-summary
Response: {
  projectId, name, description, status,
  brainVersion: { id, createdAt } | null,
  documentCount: number,
  lastUpdated: string | null
}
```

**Step 3 — Conditional surface loads** (based on config flags):

```
if (config.showBrain):
  GET /v1/client/:token/brain

if (config.showGraph):
  GET /v1/client/:token/brain/graph

if (config.showDocuments):
  GET /v1/client/:token/documents
```

**Brain response shape** (client-safe projection):
```typescript
{
  summary: {
    productPurpose: string,
    targetUsers: string,
    coreProblem: string,
    keyOutcomes: string[],
    coreAssumptions: string[],
    majorRisks: string[],
    currentStatus: string
  },
  version: { id: string, createdAt: string }
}
```

**Graph response shape**:
```typescript
{
  nodes: Array<{ id, label, type, description? }>,
  edges: Array<{ id, sourceId, targetId, type }>,
  hiddenInternalNodeCount: number
}
```
Note: `source_cluster` nodes are always excluded. `hiddenInternalNodeCount` can be displayed as "X internal nodes hidden."
Client graph nodes are additionally limited to brain nodes supported by the share's allowed `shared_with_client` documents, and only from those documents' current `ready|partial` parsed versions with matching parse revisions. Historical shared versions and shared documents omitted by `allowedDocumentIds` do not make nodes visible.

**Document list shape**:
```typescript
{
  documents: Array<{
    id, name, mimeType, createdAt, updatedAt,
    currentVersion: { id, status, pageCount?, wordCount? }
  }>,
  total: number
}
```

**Step 4 — Document viewer** (when client opens a document):
```
GET /v1/client/:token/documents/:documentId/view
Response: full viewer payload with sections; each section has acceptedChangeSummaries: string[]
```
Sections with accepted changes will have `markers` array with `{ sectionId, proposalId: null, summary: string }`.
Note: `proposalId` is stripped — the client sees summaries only, never internal IDs.

**Step 5 — Section anchor** (when client navigates to a section):
```
GET /v1/client/:token/documents/:documentId/anchors/:anchorId
```

**Step 6 — Search within a document**:
```
GET /v1/client/:token/documents/:documentId/search?q=:query
```
Each search result includes an `openTarget` of type `document_section` with `documentId`, current `documentVersionId`, `anchorId`, and `pageNumber` when available. Use that backend-built target to open the viewer; do not reconstruct targets from raw ids.

**Step 7 — Provenance** (if `showAcceptedChangeSummaries` is true and client wants to understand a change):
```
GET /v1/client/:token/documents/:documentId/anchors/:anchorId/provenance
Response: {
  summary: string,
  acceptedAt: string,
  affectedSections: Array<{ sectionId, heading }>,
  affectedNodes: Array<{ nodeKey, label }>
}
```

---

### 19.4 Error states

| HTTP status | Meaning |
|-------------|---------|
| 404 | Token invalid, revoked, expired, or document not shared — all are 404 (no leakage) |
| 403 | Config flag disabled (e.g. `showBrain: false`) |
| 500 | Server error — retry |

---

### 19.5 Client share config flags

```typescript
type ClientShareConfig = {
  showBrain: boolean           // default true
  showGraph: boolean           // default true
  showDocuments: boolean       // default true
  enableSocrates: boolean      // default false — client-safe Socrates routes not yet registered
  allowedDocumentIds: string[]         // [] = all shared_with_client docs
  showAcceptedChangeSummaries: boolean // default true
  showCommunicationEvidence: boolean   // default false
}
```

---

### 19.6 Frontend routing recommendation

```text
/client/:token               → ClientPortalShell (loads bootstrap, renders nav)
/client/:token/summary       → ClientSummaryPage (`GET /v1/client/:token/project-summary`)
/client/:token/brain         → ClientBrainPage (guarded by config.showBrain)
/client/:token/graph         → ClientGraphPage (guarded by config.showGraph; `GET /v1/client/:token/brain/graph`)
/client/:token/documents     → ClientDocumentListPage (guarded by config.showDocuments)
/client/:token/documents/:id → ClientDocumentViewerPage (`GET /v1/client/:token/documents/:id/view`)
```

The shell must:
- call bootstrap on mount
- store `config` in context
- gate route rendering on config flags
- handle 404 at any level with a uniform "link expired or invalid" page

---

## 18. Implementation References Used

Primary code sources:

- `src/app/build-app.ts`
- `src/app/auth.ts`
- `src/modules/auth/routes.ts`
- `src/modules/projects/routes.ts`
- `src/modules/documents/routes.ts`
- `src/modules/brain/routes.ts`
- `src/modules/changes/routes.ts`
- `src/modules/socrates/routes.ts`
- `src/modules/dashboard/routes.ts`
- `src/modules/communications/communications.routes.ts`
- `src/modules/socrates/schemas.ts`
- `src/modules/documents/schemas.ts`
- `src/modules/dashboard/schemas.ts`
- `src/modules/communications/schemas.ts`
- `src/modules/socrates/service.ts`
- `src/modules/documents/service.ts`
- `src/modules/dashboard/service.ts`
- `src/modules/project-ops/routes.ts`
- `src/modules/project-ops/service.ts`
- `src/modules/project-ops/schemas.ts`
- `src/modules/changes/service.ts`
- `src/modules/communications/timeline.service.ts`
- `src/modules/client-view/client-view.routes.ts`
- `src/modules/client-view/client-view.service.ts`
- `src/modules/client-view/client-shares.service.ts`
- `src/modules/client-view/client-view.projections.ts`
- `src/modules/client-view/client-view.schemas.ts`
- `src/modules/client-view/client-share-token.ts`

Primary docs cross-checked:

- `api_point.md`
- `schema.md`
- `PROJECT_README.md`
- `feature1.md`
- `feature2.md`
- `feature3.md`
- `feature4.md`
- `feature5.md`
- `feature6.md`
- `feature7.md`
- `feature5.md`
- `COMMUNICATION_CONNECTORS_RUNBOOK.md`
- `API_SPEC.md`
- `PAGES_AND_CONTEXT.md`
- `ROLE_CAPABILITIES.md`

---

## 19. Feature 7 dashboard integration notes

Feature 7 extends dashboard-facing payloads with minimal operational slices:

- general dashboard:
  - `summary.meetings`
  - `summary.deadlines`
- project dashboard:
  - `meetings`
  - `deadlines`
  - `financials`
  - `subscriptions`

Direct CRUD routes also exist for manager-facing internal tooling:

- `/v1/projects/:projectId/meetings`
- `/v1/projects/:projectId/deadlines`
- `/v1/projects/:projectId/financials`
- `/v1/projects/:projectId/subscriptions`
- `/v1/calendar`

These are internal only. Client routes must not surface meetings, internal deadlines, financial summary, or subscriptions.

Contract notes:

- grouped calendar reads accept either `month` or explicit `from/to`
- explicit date windows are bounded server-side
- update routes reject empty payloads
- project dashboard deadline summaries may include overdue open deadlines, not only future ones

---

## 20. Feature 8 Project Ops Automation frontend contract

Feature 8 adds 21 new API routes. All return `{ data, meta: null, error: null }` envelope.

### Recurring event series

`GET /v1/projects/:projectId/meeting-series` → `EventSeriesItem[]`

```typescript
type EventSeriesItem = {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  eventType: string;
  timezone: string;
  isAllDay: boolean;
  frequency: "daily" | "weekly" | "monthly" | "yearly";
  interval: number;
  byWeekday: string[] | null;        // ["MO","WE","FR"]
  dayOfMonth: number | null;
  startDate: string;                  // ISO datetime
  endDate: string | null;
  maxOccurrences: number | null;
  status: "active" | "paused" | "ended";
  nextOccurrenceAt: string | null;    // ISO datetime
  source: string;
  createdAt: string;
  updatedAt: string;
};
```

`POST /v1/projects/:projectId/meeting-series` body:
```typescript
{ title, eventType, timezone, frequency, interval?, byWeekday?, dayOfMonth?,
  startDate, endDate?, maxOccurrences?, isAllDay?, description? }
```

`PATCH /v1/projects/:projectId/meeting-series/:seriesId` — partial update, at least one field.
`DELETE /v1/projects/:projectId/meeting-series/:seriesId` → `{ ok: true }`

### Calendar connections

`GET /v1/projects/:projectId/calendar-connections` → `CalendarConnectionItem[]`

```typescript
type CalendarConnectionItem = {
  id: string;
  projectId: string;
  provider: "google_calendar" | "outlook_calendar";
  accountLabel: string;
  status: "pending_auth" | "connected" | "syncing" | "error" | "revoked";
  lastSyncedAt: string | null;
  lastError: string | null;
  createdAt: string;
};
```

`POST /v1/projects/:projectId/calendar-connections/:provider/connect`
→ `{ connectionId, authUrl }` — redirect user to `authUrl` to complete OAuth.

After OAuth callback, connection moves to `connected` and a backfill sync is enqueued automatically.

`POST /v1/projects/:projectId/calendar-connections/:connectionId/sync` → `{ syncRunId, status: "queued" }`
`POST /v1/projects/:projectId/calendar-connections/:connectionId/revoke` → `{ ok: true }`
`GET /v1/projects/:projectId/calendar-connections/:connectionId/sync-runs` → `CalendarSyncRunItem[]`

```typescript
type CalendarSyncRunItem = {
  id: string;
  connectionId: string;
  provider: string;
  syncType: "manual" | "backfill" | "incremental";
  status: "queued" | "running" | "completed" | "partial" | "failed";
  summaryJson: { eventsImported: number; eventsUpdated: number } | null;
  errorMessage: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
};
```

### Cost entries

`GET /v1/projects/:projectId/cost-entries` → `{ items: CostEntryItem[], nextCursor: string | null }`

Query: `from`, `to`, `category`, `limit` (1–100, default 50), `cursor` (base64url).

```typescript
type CostEntryItem = {
  id: string;
  projectId: string;
  category: "infrastructure" | "software" | "contractor" | "tools" |
            "cloud" | "communication" | "design" | "misc";
  title: string;
  description: string | null;
  amount: number;
  currency: string;       // 3-letter ISO e.g. "USD"
  occurredAt: string;     // ISO datetime
  source: string;         // "manual"
  createdAt: string;
  updatedAt: string;
};
```

`POST /v1/projects/:projectId/cost-entries` body:
```typescript
{ category, title, description?, amount, currency, occurredAt }
```

`PATCH /v1/projects/:projectId/cost-entries/:entryId` — partial, at least one field.
`DELETE /v1/projects/:projectId/cost-entries/:entryId` → `{ ok: true }`

### Financial breakdown

`GET /v1/projects/:projectId/financials/breakdown?groupBy=month`
`GET /v1/projects/:projectId/financials/breakdown?groupBy=category`

```typescript
type FinancialBreakdown = {
  projectId: string;
  currency: string;
  groupBy: "month" | "category";
  series: Array<{ bucket: string; amount: number }>;
  // month buckets: "2026-01", "2026-02", ...
  // category buckets: "cloud", "tools", ...
};
```

### Renewals

`GET /v1/projects/:projectId/subscriptions/renewals?windowDays=30`

```typescript
type RenewalItem = {
  subscriptionId: string;
  name: string;
  provider: string | null;
  renewsAt: string;               // ISO datetime
  daysUntilRenewal: number;
  cost: number;
  currency: string;
  billingType: string;
  status: string;
};
```

### Ops summary

`GET /v1/projects/:projectId/ops-summary`

```typescript
type OpsSummary = {
  projectId: string;
  upcomingRecurringMeetingsCount: number;
  upcomingImportedMeetingsCount: number;
  upcomingDeadlinesCount: number;
  urgentRenewalsCount: number;
  financials: {
    currency: string;
    budgetAmount: number | null;
    spentAmount: number;
    remainingAmount: number | null;
    ledgerTotal: number;
  };
  spendTrend: Array<{ bucket: string; amount: number }>;  // last 6 months YYYY-MM
};
```

### Feature 8 auth rules
- client role: blocked from all Feature 8 routes (403)
- dev role: read-only (GET routes only)
- manager role: full CRUD + OAuth initiation

### Feature 8 error codes
- `project_ops_access_forbidden` (403) — client attempted access
- `manager_access_required` (403) — dev/client attempted mutation
- `event_series_not_found` (404)
- `calendar_connection_not_found` (404)
- `cost_entry_not_found` (404)
- `cost_entry_invalid_amount` (400)
- `cost_entry_invalid_currency` (400)
- `cost_entry_invalid_category` (400)
- `oauth_state_invalid` (400) — HMAC signature mismatch or TTL expired
- `calendar_provider_not_configured` (400) — env credentials missing

## Socrates production-hardening contract

No frontend route migration is required for the Socrates/RAG hardening pass. Existing project-scoped Socrates routes and SSE event names remain stable:

- `message_created`
- `delta`
- `done`
- `error`

The frontend should treat citations and open-targets returned by Socrates as backend-validated only. Unsafe or unresolvable citations/open-targets are dropped server-side. `document_chunk` evidence can still open parent `document_section` targets when that section is project-scoped and client-safe for the current context.

The backend now has configurable Socrates budgets (`SOCRATES_MAX_CONTEXT_TOKENS`, `SOCRATES_MAX_HISTORY_TURNS`, `SOCRATES_RETRIEVAL_TOP_K`, `SOCRATES_RERANK_TOP_K`, `SOCRATES_MAX_CITATIONS`, `SOCRATES_MAX_OUTPUT_TOKENS`). These are backend runtime controls only and do not change frontend DTOs.
# Part 5 AI Ops Contract

No frontend wire-shape change is required for Part 5. Socrates SSE event names and final answer schema remain stable. When generation is unavailable after retrieval, the backend can still emit a low-confidence degraded `done` payload using the same schema with backend-validated citations/open targets. The backend enforces citation/open-target caps and drops invalid targets before returning them; the frontend should render only returned citations/open targets and should not attempt to reconstruct hidden internal telemetry.

## MVP Runtime Frontend Contract

The MVP frontend should consume [MVP_SCOPE.md](MVP_SCOPE.md) and [MVP_FEATURE_FLAGS.md](MVP_FEATURE_FLAGS.md) before rendering navigation. `mvp-v0` is not a stripped backend: the frontend hides advanced UX while the backend keeps the full schema, route code, role data, audit, versioning, and truth-gating.

When `MVP_MODE=true`, do not show role hierarchy or approval complexity as primary UX. When `MVP_EQUAL_PROJECT_ACCESS=true`, active internal project members can share selected MVP-safe actions. Continue using internal JWT routes only for authenticated internal users, and tokenized `/v1/client/:token/*` routes only for client portal experiences.

Manual import, Fireflies.ai, Slack, ClickUp, Granola, and Microsoft Teams are MVP communication sources. Do not render disabled direct Gmail/Outlook/WhatsApp connectors unless the provider is explicitly enabled by backend readiness. In MVP mode, disabled provider connect/sync/webhook actions return `communication_provider_disabled_in_mvp`; Granola exposes API-key connection, folder scoping, backfill/incremental note sync, summary evidence, and transcript-segment evidence. Microsoft Teams exposes Microsoft OAuth, selected teams/channels, and read-first Graph channel message/reply sync. Granola webhooks, Teams production webhook subscription lifecycle, writes, raw audio sync, and direct truth mutation remain unsupported.

Part 9 calendar/ops profile: simple `/v1/calendar`, meetings, and deadlines remain available; external calendar connections/sync, recurring meeting-series, finance, subscriptions, cost ledger, and renewal surfaces are disabled by default and may return `feature_disabled`. Dashboard project payloads include bounded `communication` and `calendar` summaries and omit `financials`/`subscriptions` when their MVP flags are off.

## MVP Part 2 Team Responsibility Contract

Use [MVP_FRONTEND_CONTRACT.md](MVP_FRONTEND_CONTRACT.md) for the focused MVP route contract.

Part 2 adds internal lightweight responsibilities:

- CRUD: `/v1/projects/:projectId/responsibilities`
- Dashboard: project dashboard payloads include a bounded `responsibilities` summary
- Socrates: responsibility questions may return `project_responsibility` citations/open targets
- Audit: create/update/delete emit responsibility audit events

Render this as simple ownership/task context for MVP setup. Do not expose it as a full task board, do not imply rollback/history restore, and do not treat responsibility rows as Product Brain truth. Normal mode remains manager-only for mutations; MVP equal-access mode permits active internal `manager`/`dev` project members.

## MVP Part 4 Manual Context Contract

Manual context routes are internal project routes:

- `GET /v1/projects/:projectId/context`
- `POST /v1/projects/:projectId/context`
- `GET /v1/projects/:projectId/context/:contextId`
- `PATCH /v1/projects/:projectId/context/:contextId`
- `DELETE /v1/projects/:projectId/context/:contextId`
- `POST /v1/projects/:projectId/context/:contextId/reindex`
- `GET /v1/projects/:projectId/context/:contextId/attachments/:attachmentId/signed-url`
- `GET /v1/projects/:projectId/context/:contextId/attachments/:attachmentId/content`

Use JSON requests for notes, decisions, chat exports, manual transcripts, meeting notes, team/task notes, and text captions. Part 5 also allows multipart `POST /context` with a `file` part for chart images, screenshots, WhatsApp screenshots, and PDF/DOCX/TXT/Markdown context files. Image/chart/screenshot uploads require `caption`; description is optional. Uploads must pass backend MIME plus extension validation, and binary `application/octet-stream` is accepted only for text-like TXT/Markdown after backend sniffing. Audio files are rejected with `audio_file_context_not_supported_in_mvp`. Do not implement OCR-heavy behavior, direct WhatsApp provider ingestion, Mermaid persistence, coding extraction, or Socrates action creation on the frontend for this part.

Render `body` as text or sanitized markdown only. The backend rejects `<script`, but the frontend must still not trust context body HTML.

Attachment DTOs expose safe metadata only and no raw storage key or raw local filesystem path. Use the signed-url route only for internal member viewers after the context detail response includes an attachment id; local/dev storage returns the authenticated content route path, and S3 returns a short-lived signed URL.

Project dashboard responses include `manualContext` summary counts, optional image/chart/screenshot counts, and `quickLinks.contextPath`; they do not include full context bodies, captions, storage keys, or signed URLs. Socrates answers may return `project_context` citations/open targets:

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

Manual/image context is internal source evidence and is not accepted Product Brain truth automatically. Deleted context is hidden from default list/RAG/dashboard responses. Tokenized client-share routes must not expose manual/image context. For caption-only image evidence, Socrates should state that only the user-provided caption/description is available.
## Persisted Diagrams

Internal project frontends can use persisted Mermaid diagrams through `/v1/projects/:projectId/diagrams` and Live Doc embed routes. The backend returns Mermaid source; the frontend is responsible for safe Mermaid rendering and must not treat Mermaid as trusted HTML.

Live Doc current section DTOs may include `diagrams[]` with `id`, `title`, `description`, `diagramType`, `mermaidSource`, `source`, `embeddedAt`, and `sortOrder`. Deleted diagrams are omitted. Dashboard payloads include only bounded diagram counts and quick links, never Mermaid source.

Diagrams are internal visual artifacts/evidence. They do not automatically update accepted Product Brain or Live Doc truth.

## MVP Part 7 Coding Requirements Contract

The frontend can use internal coding requirements routes for developer-facing MVP pages:

- `POST /v1/projects/:projectId/coding-requirements/generate`
- `GET /v1/projects/:projectId/coding-requirements/current`
- `GET /v1/projects/:projectId/coding-requirements/history`
- `GET /v1/projects/:projectId/coding-requirements/flowchart`

The current payload is persisted as `engineering_requirements` artifact data and linked by `ProjectCodingRequirements`. Treat it as derived engineering evidence, not accepted Product Brain truth. It includes modules, APIs, data models, dependencies, risks, build order, assumptions, unknowns, citations/openTargets, and a safe Mermaid `flowchart TD|LR`.

When a flowchart is saved, it is a normal `ProjectDiagram` with `diagramType=coding_flow`. The frontend renders Mermaid; the backend does not render diagrams server-side.

Live Doc current responses may include derived read-only sections for `coding_requirements`, `main_coding_flowchart`, `module_breakdown`, and `implementation_unknowns`. Dashboard project payloads include only bounded `engineering` summary fields and quick links, never full requirements or Mermaid source. Client-safe surfaces must not expose `coding_requirements` citations or targets.

### Socrates Apply/Reject Actions

The MVP frontend can render backend-persisted Socrates action proposals from the stream `done.suggested_actions[]` array. Each item includes `actionId`, `type`, `label`, safe backend-validated `payload`, `status`, optional `confidence`, and `requiresConfirmation: true`.

Use these internal routes:

- `POST /v1/projects/:projectId/socrates/sessions/:sessionId/actions`
- `GET /v1/projects/:projectId/socrates/actions`
- `GET /v1/projects/:projectId/socrates/actions/:actionId`
- `POST /v1/projects/:projectId/socrates/actions/:actionId/apply`
- `POST /v1/projects/:projectId/socrates/actions/:actionId/reject`

Do not execute raw model suggestions in the frontend. Apply/reject always uses `actionId`, and the backend performs schema validation, project scoping, domain-service mutation, audit, and dashboard/suggestion refresh. Suggested actions are not applied automatically.

Supported action types: PRD/SRS generation, manual context note creation, diagram create/generate, Live Doc diagram embed, coding requirements generation, responsibility/task create/update, and manual calendar meeting creation. Client-safe/tokenized client surfaces must not expose Socrates actions.

## Agent Context Pack Step 1

Feature 11 Step 1 adds project-scoped Agent Context Packs. Packs are derived, citation-backed, token-estimated artifacts available through `/v1/projects/:projectId/agent-context-packs`; they can be created, listed, viewed, refreshed, archived, and soft-deleted. Feature 11 Step 2 adds copy-friendly export routes for existing packs: list formats, preview an export, and generate an export. Supported formats are Markdown, Claude prompt, Codex prompt, Cursor context, AGENTS.md content, JSON, GitHub issue brief, and GitHub PR brief. The frontend should render `content`/`copyText`, suggested filename, token estimate, warnings, limitations, citations, and open targets. Client-safe export is readiness-gated unless the backend returns support for it. Exports do not execute agents, write files, call GitHub APIs, mutate Product Brain or Live Doc truth, accept/reject proposals, or rewrite original PRD/SRS bytes. In `mvp-v0`, manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams are the default communication evidence sources; Gmail/Outlook/WhatsApp evidence is filtered unless MVP flags explicitly allow it. See `docs/AGENT_CONTEXT_LAYER.md`.

## MVP MCP Setup Contract

Feature 11 Step 4 adds internal MVP MCP setup surfaces. The frontend/admin UI can show MCP readiness from `GET /v1/mcp/readiness`, list tokens with `GET /v1/mcp/tokens`, create a scoped token with `POST /v1/mcp/tokens`, and revoke one with `POST /v1/mcp/tokens/:tokenId/revoke`.

Token creation returns the raw `mcp_...` secret only once. Token lists show prefix, mode, status, project IDs, allowed tools, read-only flag, controlled-write flag, expiration, last-used time, and revocation time; they never include the raw token or token hash. MVP MCP is local/team/internal only, so the frontend must not expose client MCP setup.

The MCP protocol endpoint is `POST /v1/mcp` and is intended for MCP clients, not normal browser polling. Frontend copy must say MCP is read-only by default, applies MVP provider gating, and cannot mutate Product Brain, Live Doc, proposals, accepted decisions, GitHub, or repository files.
## MVP Agent Quality and Drift UI Contract

The frontend can show context-pack quality scores, warnings, recommended fixes, readiness-to-export, invalid citation/open-target warnings, disabled-provider warnings, and redaction/freshness limitations. Agent-run review views should show recommendation, matched/missing requirements, drift findings, hallucinated assumptions, unsupported MVP scope expansion, security/client-safe risks, test/docs gaps, open questions, carry-forward notes, severity/confidence badges, citations/openTargets, refresh/archive controls, and Socrates links.

Project dashboard payloads and `/agent-quality-reviews/pressure` expose bounded review-pressure counts for possible drift, needs follow-up, high/critical findings, context packs needing improvement, MVP-mode violations, test gaps, and docs gaps. Treat these as operational review signals only.

## Product Brain Agent Files Contract

Feature 12 Step 1 lets the frontend show MVP-safe generated Markdown file sets for coding agents. Step 2 adds staleness, refresh, diff, download bundle, local CLI sync contracts, generated/manual zone status, conflicts, and MCP read status. The default file set has exactly seven files: `AGENTS.md`, `ORCHESTRA_CONTEXT.md`, `docs/orchestra/PRODUCT_BRAIN.md`, `docs/orchestra/CODING_REQUIREMENTS.md`, `docs/orchestra/OPEN_QUESTIONS.md`, `docs/orchestra/AGENT_MEMORY.md`, and `docs/orchestra/DRIFT_AND_REVIEW.md`.

Use `POST /v1/projects/:projectId/agent-files/default/preview` for a non-persistent preview and `POST /v1/projects/:projectId/agent-files/default/generate` to persist generated versions inside Orchestra. Render file path, title, status, content hash, generated metadata, citations, openTargets, limitations, warnings, stale reasons, and generated Markdown content when included.

Step 2 routes: `POST /file-sets/:fileSetId/refresh`, `GET /staleness`, `GET /diff`, `GET /download`, `GET /manifest`, `GET /files/:fileId/latest`, `POST /conflicts`, and sync-run create/list/get/update. The download response is a JSON bundle, not a GitHub PR. UI copy must say Step 2 does not write to GitHub, open PRs, create commits, create a local CLI binary, overwrite repository files from the backend, auto-merge, mutate Product Brain, mutate Live Doc, or accept/reject proposals. Generated files are derived projections and must be labeled as not source truth. In MVP mode, manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams are allowed by default; Gmail/Outlook/WhatsApp provider evidence must not be shown unless flags explicitly enable it.

Review output must be labeled as evidence/review aid. It does not accept an agent run, mutate Product Brain, mutate Live Doc, or accept/reject proposals.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import` or `fireflies_ai`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Slack, ClickUp, Granola, and Microsoft Teams are read-first MVP evidence providers; Gmail/Outlook/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.

## Feature 13 GitHub Setup Contract

Frontend setup screens can use `/v1/github/readiness`, `/v1/github/install-url`, `/v1/github/installations`, `/v1/github/installations/:installationId/repositories`, `/v1/projects/:projectId/github`, `/v1/projects/:projectId/github/repositories/link`, `/v1/projects/:projectId/github/backfill`, `/v1/projects/:projectId/github/sync-runs`, and `/v1/github/user-link*` routes. Responses expose readiness, read-only mode, write-action-disabled status, installation/repo metadata, repository-project links, sync runs, webhook status summaries, warnings, and limitations.

The UI must label GitHub data as engineering evidence, not Product Brain truth. MVP screens must not expose client-facing GitHub integration, write automation, PR creation, comments, merge actions, repo mutation, or hidden-provider details.

## MVP Engineering Evidence Index Contract

Frontend FDE setup/readiness screens can use these internal read-first routes:

- `GET /v1/projects/:projectId/engineering-evidence`
- `GET /v1/projects/:projectId/engineering-evidence/sources`
- `POST /v1/projects/:projectId/engineering-evidence/refresh`
- `GET /v1/projects/:projectId/mock-real-registry`
- `GET /v1/projects/:projectId/integration-seams`
- `GET /v1/projects/:projectId/branch-deploy-truth`
- `GET /v1/projects/:projectId/todo-fixme`
- Manual registry POST routes under `/manual`

Render source counts, status, confidence, severity, citations/openTargets, warnings, and limitations. Copy must say engineering evidence is evidence, not Product Brain truth, and Part 2 is not full Conflict Radar, Safe-to-Touch, Rationale Trace, final dashboard intelligence, GitHub write automation, PR creation, comments, auto-merge, Product Brain mutation, Live Doc mutation, or proposal acceptance/rejection. If no frontend source is connected, seam status should be shown as `unknown` with explicit low-confidence limitations. Deployment truth must not claim staging or production without deployment evidence.

## MVP FDE Readiness Intelligence Contract

Future FDE readiness screens can use internal Part 3 routes under `/v1/projects/:projectId/fde-readiness/*` for:

- Conflict Radar findings.
- Safe-to-Touch file/module/route statuses.
- Duplicate work findings.
- Live Working Map activity signals.
- Rationale traces and trace hops.
- Decision engineering links.

Render all severity, confidence, reasons, suggested actions, citations/openTargets, warnings, and limitations. Show `unknown` when evidence is insufficient. Label low-confidence rationale traces as possible related rationale, not confirmed cause. The Live Working Map is near-real-time evidence from PRs, branches, commits, agent runs, context packs, manual entries, and refreshes; it is not VS Code/Cursor/IDE live presence.

The UI must continue to say Part 3 does not implement the final full dashboard replacement, Context Snapshot Button, GitHub writes, PR creation, comments, auto-merge, deploy actions, Product Brain mutation, Live Doc mutation, proposal acceptance/rejection, or accepted decision creation. MVP screens must not surface hidden provider details from Gmail, Outlook, or WhatsApp unless an MVP flag explicitly enables them.

## MVP FDE Readiness Main Dashboard Contract

Feature 13 Part 4 makes `GET /v1/projects/:projectId/dashboard` the canonical FDE readiness dashboard route. This is not `/dashboard-v2` and not a separate engineering dashboard. The response declares `dashboardKind=fde_readiness`, makes `readinessSummary` primary, and preserves old dashboard stats under `operationalSummary` for compatibility.

The frontend can render screenshot-style sections from these payload keys: `mockVsRealRegistry`, `integrationSeams`, `conflictRadar`, `safeToTouchMap`, `liveWorkingMap`, `rationaleTraces`, `decisionLog`, `blockedWaitingGraph`, `duplicateWork`, `branchDeployTruth`, `agentActivity`, `todoFixme`, and `contextSnapshotSuggestions`. Top cards come from `readinessSummary.realCoverage`, `openSeams`, `blockingConflicts`, `decisionsToday`, `unsafeToTouchFiles`, `agentRunsNeedingReview`, `staleAgentContext`, and `deployTruth`.

Supporting routes are available for focused panels: `/dashboard/readiness`, `/dashboard/mock-real`, `/dashboard/seams`, `/dashboard/conflicts`, `/dashboard/files/:filePath/safe-to-touch`, `/dashboard/context-snapshot`, `/dashboard/rationale-trace`, `/dashboard/branch-deploy-truth`, and `/dashboard/agent-activity`.

Context Snapshot posts create a derived Agent Context Pack or return a safe dependency error. The frontend must not describe this as sending work to Claude, Codex, Cursor, GitHub, or a deployment system. Socrates readiness answers, MCP readiness reads, and generated Product Brain Agent Files must label readiness findings as evidence/warnings, not accepted Product Brain truth.

MVP provider gating remains server-side. Gmail/Outlook/WhatsApp evidence must not appear in readiness dashboard sections, citations/openTargets, limitations, Socrates readiness answers, MCP output, or generated agent-file readiness content unless a backend flag explicitly enables the provider.
