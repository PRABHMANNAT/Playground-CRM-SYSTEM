# Orchestra API Specification

## Socrates Retrieval Planning Note

Socrates public API routes and SSE event names are unchanged. Internally, Socrates now builds a deterministic `RetrievalPlan` before evidence retrieval. Current-truth answers route through accepted Product Brain / accepted changes / accepted decisions / Brain Graph before flat chunks. Provenance answers route through original documents/messages first. Internal dashboard questions route through dashboard snapshots first. `doc_viewer` selected sections are loaded directly with nearby sections before vector chunk retrieval. Client-view retrieval uses client-safe brain/document projections and excludes dashboard snapshots, internal communications, proposal/change internals, decision metadata, connector metadata, provider refs, and internal open-targets before citations are validated.

Part 2 keeps the public answer/citation/open-target wire shape stable. Internally, Socrates now compresses final evidence into evidence cards and validates model citations/openTargets against that final pack. Eval/debug responses may include non-secret telemetry such as rerank provider, dense/lexical/graph/link counts, evidence-card counts, token estimates, prompt version, truncation flags, and dropped citation/open-target counts.

## Part 4 Eval Gate Note

Part 4 does not change public API routes. It adds release gates around the existing API/service behavior: materialized Socrates evals validate structured answers, citations, open targets, source precedence, client-safe leakage, low-evidence behavior, and token telemetry; materialized message-intelligence evals validate false-positive resistance, proposal/decision creation, invalid-ref handling, duplicate behavior, and truth gating. Generated eval reports are local/CI artifacts under `evals/outputs/`.

## Backend launch-loop smoke

The canonical Day 6 API proof is `npm run smoke:backend:http`.

It covers the following route groups end to end:

- `GET /health`
- `/v1/auth/signup`, `/v1/auth/login`, `/v1/auth/me`
- `/v1/projects`, `/v1/projects/:projectId`, `/v1/projects/:projectId/members`
- `/v1/projects/:projectId/documents/upload`, document list/detail, viewer, search, anchor detail, and anchor provenance
- `/v1/projects/:projectId/brain/rebuild`, current brain, brain versions, and current graph
- `/v1/projects/:projectId/communications/import`, timeline, threads, messages, message classification, insights, and communication review
- change proposal list/detail and `/v1/projects/:projectId/change-proposals/:proposalId/accept`
- `/v1/projects/:projectId/socrates/sessions`, context patch, suggestions, SSE stream, and message history
- `/v1/projects/:projectId/dashboard`, dashboard refresh, team summary, and `/v1/dashboard/general`
- manager client-share creation plus tokenized `/v1/client/:token/*` safe projections

`smoke:backend:mock` validates route-shape coverage only; it does not prove API/DB integration. HTTP smoke fails on missing IDs/statuses, malformed Socrates completion payloads, missing citations/open targets when AI is expected, Product Brain versioning failure after acceptance, or client-safe internal field leakage.

## MVP release smoke

The canonical MVP proof is `npm run smoke:mvp:http` with `MVP_MODE=true`. Diagnostic commands are `npm run smoke:mvp:dry-run` and `npm run smoke:mvp:mock`; they validate the route plan and report semantics but are not launch proof.

The MVP smoke route plan covers auth, projects/team, uploaded and generated documents, manual context, image context, audio rejection, manual transcript import, Fireflies transcript readiness/import, Product Brain path, Socrates sessions/stream/actions, Mermaid diagrams, Live Doc embedding, coding requirements, responsibilities, simple calendar/events, dashboard, disabled communication providers, disabled advanced ops, client/internal denial, project scoping, and secret-free responses. See [MVP_frontend.md](MVP_frontend.md), [MVP_SMOKE.md](MVP_SMOKE.md), and [MVP_RELEASE_CHECKLIST.md](MVP_RELEASE_CHECKLIST.md).

In MVP mode the frontend should expose manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams as the communication provider profile. Slack and Microsoft Teams are conversation evidence. ClickUp is task/comment/work-status evidence: OAuth, selected task/comment/event sync, and webhook verification are implemented as read-first ingestion. Granola is read-first meeting evidence: API-key connection, credential-vault storage, folder listing, backfill/incremental note sync, `include=transcript` detail fetch, and summary/transcript normalization into provider-neutral communication evidence are implemented. Microsoft Teams uses Microsoft Graph OAuth, may require tenant admin consent, reads selected channel messages/replies, and requires selected teams/channels before sync. Granola webhooks, Teams production webhook subscription lifecycle, write actions, raw audio sync, and direct truth mutation are not implemented for MVP proof. Gmail/Outlook/WhatsApp direct providers and finance/subscription/cost/advanced calendar sync surfaces return disabled-feature errors unless their explicit MVP flags are enabled.
## 1. Purpose

This document defines the **backend API contract** for the current Orchestra product.

It should be used by:
- backend engineers
- frontend engineers
- Claude Code / Codex / other coding agents
- QA / contract-test authors

It describes the **current product**, not the old artifact-chain-first UI.

The user-facing surfaces this API must support are:
1. Dashboard
2. Product Brain
3. Live Doc Viewer + Live Doc
4. Socrates

The API may expose more internal workflows than the frontend surfaces show, but those workflows must still serve the current product.

---

## 2. API design rules

### 2.1 Versioned base path
All routes must live under:

```text
/v1
```

### 2.2 Org/project scoping is server-enforced
The frontend must never be trusted to hide unauthorized resources.

Every route must enforce:
- authenticated user
- organization scoping
- project membership / visibility
- role-specific permissions

### 2.3 Thin route handlers, strong service layer
Routes validate, authorize, and delegate.
Business logic must live in services.

### 2.4 Async work should be explicit
Long-running operations must be modeled as async jobs or task states.
Routes should return:
- accepted / queued state
- current status
- next place to poll or subscribe

### 2.5 Surface APIs and internal workflow APIs can coexist
The frontend should consume **surface-friendly** endpoints.
The backend may also expose more granular internal workflow endpoints for generation, rebuild, review, and audits.

### 2.6 Every explainable answer needs exact references
Any route that returns derived truth, AI answers, or change views must include enough target information for the frontend to open the source.

---

## 3. Common conventions

## 3.1 Authentication

### Manager/dev authenticated routes
Use bearer JWT access tokens. Authenticated guards verify the JWT signature and then rehydrate the current active `users` row before service dispatch, so stale access-token role claims cannot keep deactivated users or downgraded client users on internal routes.

```http
Authorization: Bearer <access_token>
```

### Client read-only routes
Use tokenized share links and filtered read models.

---

## 3.1.1 Security headers and rate limits

The API process registers Fastify security headers with `@fastify/helmet` and generic request limits with `@fastify/rate-limit`. Production env validation requires `SECURITY_HEADERS_ENABLED=true` and `RATE_LIMIT_ENABLED=true`.

The global limiter covers all routes. Stricter profiles protect public or abuse-prone surfaces:
- `POST /v1/auth/signup`, `POST /v1/auth/login`, and `POST /v1/auth/refresh`
- tokenized `/v1/client/:token/*`
- `/v1/webhooks/*`
- `POST /v1/projects/:projectId/documents/upload`
- `POST /v1/projects/:projectId/socrates/sessions/:sessionId/messages/stream`

Rate-limit failures return HTTP `429` with the standard error envelope and `error.code="rate_limited"`. Frontend clients should treat this as retryable after the response `retry-after` header/window.

---

## 3.2 Standard response shape

Not every route must wrap responses in an envelope, but the recommended pattern is:

```json
{
  "data": { ... },
  "meta": { ... },
  "error": null
}
```

On error:

```json
{
  "data": null,
  "meta": null,
  "error": {
    "code": "validation_error",
    "message": "Readable explanation",
    "details": { ... }
  }
}
```

---

## 3.3 IDs
Use UUIDs for all internal entity IDs.
Do not expose implementation-specific sequential IDs.

---

## 3.4 Timestamps
Use ISO-8601 UTC timestamps in all responses.

---

## 3.5 Pagination
List endpoints must support cursor or limit/offset pagination.
Preferred standard:

```http
GET /v1/projects?limit=20&cursor=...
```

Response:

```json
{
  "data": [...],
  "meta": {
    "nextCursor": "...",
    "hasMore": true
  }
}
```

---

## 4. Surface API groups

The current product should be exposed through these route groups:

1. auth
2. projects and memberships
3. documents and Product Brain
4. communications
5. changes and decisions
6. Socrates
7. dashboard
8. client views
9. realtime / streaming

---

## 5. Auth routes

## 5.1 POST /v1/auth/signup
Create user in an organization.

### Body
```json
{
  "orgName": "Arrayah Studio",
  "email": "founder@arrayah.com",
  "password": "...",
  "displayName": "Mannan"
}
```

### Notes
- Signup is policy-gated by `SIGNUP_MODE`.
- `SIGNUP_MODE=open` is allowed only outside production for local/dev SaaS-style iteration.
- `SIGNUP_MODE=invite_only` allows signup only for domains listed in `SIGNUP_ALLOWED_EMAIL_DOMAINS`.
- `SIGNUP_MODE=disabled` rejects public org creation; users/orgs must be provisioned out of band.
- Production env validation rejects `SIGNUP_MODE=open`.
- Rejections return `403 signup_disabled` or `403 signup_invite_required`.
- Auth email addresses are trimmed and lowercased before invite-domain checks, duplicate checks, persistence, and login lookup.

---

## 5.2 POST /v1/auth/login

### Body
```json
{
  "email": "founder@arrayah.com",
  "password": "..."
}
```

### Response
```json
{
  "data": {
    "accessToken": "...",
    "refreshToken": "...",
    "user": {
      "id": "uuid",
      "orgId": "uuid",
      "displayName": "Mannan",
      "globalRole": "owner",
      "workspaceRoleDefault": "manager"
    }
  }
}
```

---

## 5.3 POST /v1/auth/refresh
Refresh access token.

---

## 5.4 POST /v1/auth/logout
Revoke refresh token / current session.

---

## 5.5 GET /v1/auth/me
Return authenticated user + org context.

---

## 6. Project and membership routes

## 6.1 GET /v1/projects
List projects the user can access.

### Response shape
Include only fields needed for top-level dashboard/project switchers:
- id
- name
- slug
- status
- previewUrl presence
- latestBrainVersionAt
- unresolvedChangeCount
- docReadinessSummary
- memberCounts

---

## 6.2 POST /v1/projects
Manager-only.

### Body
```json
{
  "name": "Rental management platform",
  "description": "Client delivery project",
  "previewUrl": null
}
```

---

## 6.3 GET /v1/projects/:projectId
Project detail.

---

## 6.4 PATCH /v1/projects/:projectId
Not implemented in the current route layer. Project metadata updates remain deferred.

---

## 6.5 GET /v1/projects/:projectId/members
Project member list + headcount breakdown.

### Response should include
- member list
- project roles
- allocation_percent
- weekly_capacity_hours
- headcount summary
- role summary

Member payloads are sanitized by the backend and never include `passwordHash`, `globalRole`, refresh-token data, or workspace-default role internals.

```json
{
  "data": {
    "members": [
      {
        "id": "uuid",
        "projectId": "uuid",
        "userId": "uuid",
        "projectRole": "dev",
        "roleInProject": "Backend Engineer",
        "allocationPercent": 80,
        "weeklyCapacityHours": 32,
        "isActive": true,
        "joinedAt": "2026-01-01T00:00:00.000Z",
        "updatedAt": "2026-01-01T00:00:00.000Z",
        "user": {
          "id": "uuid",
          "email": "dev@example.com",
          "displayName": "Dev User",
          "jobTitle": "Engineer",
          "isActive": true
        }
      }
    ],
    "summary": {
      "headcount": 1,
      "roleSummary": { "dev": 1 }
    }
  },
  "meta": null,
  "error": null
}
```

---

## 6.6 POST /v1/projects/:projectId/members
Add or reactivate an existing same-org user as a project member.

### Auth
- authenticated user
- active project manager for `projectId`

### Body
```json
{
  "email": "dev@example.com",
  "projectRole": "dev",
  "roleInProject": "Backend Engineer",
  "allocationPercent": 80,
  "weeklyCapacityHours": 32
}
```

### Behavior
- target user must already exist in the same organization
- unique membership is enforced by `(projectId, userId)`
- existing inactive membership is reactivated
- response uses the same sanitized member payload as `GET /members`
- emits audit event and queues dashboard refresh

---

## 6.7 PATCH /v1/projects/:projectId/members/:memberId
Update project role, role metadata, allocation/capacity, or active state.

### Auth
- authenticated user
- active project manager for `projectId`

### Body
```json
{
  "projectRole": "dev",
  "roleInProject": "API Lead",
  "allocationPercent": 50,
  "weeklyCapacityHours": 20,
  "isActive": true
}
```

All fields are optional, but at least one field must be supplied.

### Behavior
- `memberId` must belong to `projectId`
- deactivation/reactivation uses `isActive`
- the final active project manager cannot be deactivated or demoted
- response uses the same sanitized member payload as `GET /members`
- emits audit event and queues dashboard refresh

---

## 7. Documents and Product Brain routes

## 7.1 POST /v1/projects/:projectId/documents/upload
Upload one document.

Manager-only. Dev and client workspace roles are denied before `DocumentService.uploadFile` runs.

### Multipart fields
- `file`
- `kind`
- `title` optional
- `visibility` optional
- `sourceLabel` optional

### Response
```json
{
  "data": {
    "documentId": "uuid",
    "documentVersionId": "uuid",
    "status": "pending"
  }
}
```

### Behavior
- persist logical document + immutable version
- enqueue parse job
- return quickly

---

## 7.2 GET /v1/projects/:projectId/documents
List documents.

### Filters
- `kind`
- `status`
- `visibility`
- `search`

### Response should include
- document id
- title
- kind
- current version id
- current parse status
- parse confidence
- uploaded by
- created/updated timestamps
- whether shared with client

---

## 7.3 GET /v1/projects/:projectId/documents/:documentId
Document metadata + current version summary.

---

## 7.4 GET /v1/projects/:projectId/documents/:documentId/view
Live Doc Viewer payload.

### Query params
- `versionId`
- `page`
- `pageSize`
- `anchorId`
- `sectionId`
- `chunkId`
- `highlightCitationId`

### Validation rules
- only one of `anchorId`, `sectionId`, or `chunkId` may be provided at a time
- if explicit `versionId` is provided for the viewer, it must point to a parsed/viewable version
- if no explicit `versionId` is provided and the current version is not yet viewable, the backend may fall back to the latest `ready|partial` version for parsed-view routes

### Response contract
```json
{
  "data": {
    "document": {
      "id": "uuid",
      "title": "Core PRD",
      "kind": "prd",
      "currentVersionId": "uuid"
    },
    "version": {
      "id": "uuid",
      "status": "ready",
      "parseConfidence": 0.94,
      "sourceLabel": "Client PRD v3"
    },
    "viewerState": {
      "documentId": "uuid",
      "documentVersionId": "uuid",
      "pageNumber": 6,
      "anchorId": "reporting_requirements"
    },
    "selected": {
      "source": "anchor",
      "documentId": "uuid",
      "documentVersionId": "uuid",
      "sectionId": "uuid",
      "anchorId": "reporting_requirements",
      "pageNumber": 6,
      "chunkId": null
    },
    "highlight": {
      "citationId": "uuid",
      "citationType": "document_section",
      "refId": "uuid",
      "sectionId": "uuid",
      "anchorId": "reporting_requirements",
      "pageNumber": 6,
      "chunkId": null,
      "citationLabel": "Core PRD · p.6 · Features > Reporting",
      "openTarget": {
        "targetType": "document_section",
        "targetRef": {
          "documentId": "uuid",
          "documentVersionId": "uuid",
          "anchorId": "reporting_requirements",
          "pageNumber": 6
        }
      }
    },
    "sections": [
      {
        "sectionId": "uuid",
        "anchorId": "reporting_requirements",
        "citationLabel": "Core PRD · p.6 · Features > Reporting",
        "pageNumber": 6,
        "headingPath": ["Features", "Reporting"],
        "orderIndex": 12,
        "text": "...",
        "changeMarkers": [
          {
            "changeProposalId": "uuid",
            "proposalType": "requirement_update",
            "status": "accepted",
            "acceptedAt": "2026-04-17T12:00:00.000Z",
            "acceptedBy": "uuid",
            "title": "Reporting frequency updated",
            "summary": "Client approved weekly reporting instead of monthly",
            "decisionRecordId": "uuid",
            "linkedBrainNodeIds": ["uuid"],
            "linkedThreadIds": ["uuid"],
            "linkedMessageRefs": [
              {
                "type": "message",
                "id": "uuid",
                "senderLabel": "Client",
                "sentAt": "2026-04-12T10:00:00.000Z",
                "threadId": "uuid"
              }
            ]
          }
        ],
        "linkedDecisionIds": ["uuid"],
        "linkedMessageRefs": [
          {
            "type": "message",
            "id": "uuid",
            "senderLabel": "Client",
            "sentAt": "2026-04-12T10:00:00.000Z",
            "threadId": "uuid"
          }
        ],
        "hasCurrentTruthOverlay": true,
        "currentTruthSummary": ["Client approved weekly reporting instead of monthly"]
      }
    ],
    "meta": {
      "page": 1,
      "pageSize": 50,
      "totalCount": 120,
      "totalPages": 3,
      "hasMore": true
    }
  }
}
```

### Requirements
- paginated for large docs
- supports opening exact anchors
- includes change/decision overlays
- must not silently fall back to an older parsed version when the current document version is `pending`, `processing`, or `failed`; the route returns `document_version_not_viewable`
- `highlightCitationId` may only highlight citations on the same current parsed version and matching parse revision
- provider-deleted communication messages are excluded from message refs in markers and provenance

---

## 7.5 GET /v1/projects/:projectId/documents/:documentId/anchors/:anchorId
Open one exact anchor/section.

This is the endpoint Socrates open-target behavior should use when opening precise locations.

The anchor lookup must be a direct indexed lookup scoped to the chosen/current version, not an in-memory scan of the current page window.
Client-token anchor and provenance routes are additionally pinned to the shared document's current `ready|partial` version and matching parse revision.

---

## 7.6 GET /v1/projects/:projectId/documents/:documentId/search?q=...
Section-first lexical search within one document version.
Internal and client-token search both scope results to the selected/current parsed version and matching parse revision.

### Response should include
- matching section ids
- anchor ids
- snippets
- page numbers
- citation labels
- open-targets back into the viewer

---

## 7.7 GET /v1/projects/:projectId/documents/:documentId/anchors/:anchorId/provenance
Click-to-source provenance bundle for one anchor.

### Response should include
- selected section identity
- nearby supporting sections
- linked chunks/evidence refs
- linked brain nodes
- linked accepted changes
- linked decision records
- linked message/thread refs where allowed
- whether current accepted truth differs from original source in that area
- open-targets for related evidence

---

## 7.8 POST /v1/projects/:projectId/documents/:documentId/reprocess
Manager-only.
Reparse/reindex a document version.

## 7.9 POST /v1/projects/:projectId/brain/rebuild
Trigger full current-truth rebuild.

### What rebuild means
- regenerate Source Package if needed, using only each document’s current `ready|partial` version and that version’s current `parseRevision`
- Socrates document retrieval uses the same current parsed source rule: document chunks must belong to the parent document's `currentVersionId`, the version must be `ready|partial`, and chunk `parseRevision` must match the version `parseRevision`.
- regenerate Clarified Brief if needed
- regenerate / recompute graph projection
- rebuild current Product Brain artifact
- do **not** mutate original documents/messages

Product Brain artifact payloads are strict backend schemas. Unknown model-generated fields in Source Package, Clarified Brief, Brain Graph, or Product Brain payloads are rejected before persistence.

### Response
Return queued/accepted status plus current latest artifact refs.

---

## 7.10 GET /v1/projects/:projectId/brain/current
Return current accepted Product Brain.

### Response should include
- current brain artifact version
- source package summary
- clarified brief summary
- graph summary
- latest accepted changes
- latest accepted decisions
- freshness metadata

---

## 7.11 GET /v1/projects/:projectId/brain/versions
Return Product Brain version history.

## 7.12 GET /v1/projects/:projectId/brain/graph/current
Return current graph payload.

### Response should include
- nodes
- edges
- risk/unresolved markers
- source section references
- changed node markers

---

## 7.13 GET /v1/projects/:projectId/brain/diff?from=:id&to=:id
Compare two Product Brain versions.

---

## 7.14 GET /v1/projects/:projectId/live-doc/current
Return the accepted live doc payload used by the editable live-doc page.

When a project has a primary PRD/SRS source, this route is PRD-backed. The first uploaded or generated PRD/SRS becomes the primary source automatically, and active internal MVP members can explicitly set it with `POST /v1/projects/:projectId/live-doc/source` under equal project access. The original uploaded/generated document bytes and parsed `DocumentSection.normalizedText` remain immutable source evidence. Accepted changes create current-layer overlays/revisions on `sectionKey = "doc:<documentSectionId>"`; pending drafts/proposals show internal markers but do not alter current truth.

### Query params
- `forceRefresh` optional boolean

### Response should include
- `projectName`
- `docType`
- `version`
  - `artifactVersionId`
  - `versionNumber`
  - `generatedAt`
- `status`
  - `accepted`
  - `review`
  - `draft`
- `sections[]`
  - `id` (stable `sectionKey`)
  - `sectionKey`
  - `anchorId`
  - `sectionLabel`
  - `type`
  - `sourceDocumentId`
  - `sourceDocumentVersionId`
  - `documentSectionId`
  - `pageNumber`
  - `headingPath`
  - `originalText`
  - `currentText`
  - `effectiveText`
  - `content`
  - `currentTruthSummary`
  - `hasCurrentTruthOverlay`
  - `hasPendingReview`
  - `pendingMarkers`
  - `overlayMarkers`
  - `citations`
  - `openTargets`
  - `provenanceOpenTarget`
  - `acceptedChangeSummaries`
  - `lastEditedAt`
  - `lastEditedBy`
  - `hasHistory`
- `comments[]`
- `recentEdits[]`

### Notes
- this is a read model compiled from the primary PRD/SRS source plus accepted Product Brain/current truth overlays
- `originalText` is immutable source text; `currentText`, `effectiveText`, and `content` are the current Live Doc layer
- frontend should render current text by default and offer a show-original-source/provenance path through `provenanceOpenTarget`
- clients are blocked
- `forceRefresh=true` triggers inline live-doc artifact regeneration

---

## 7.14A GET /v1/projects/:projectId/live-doc/source
Return the project-scoped primary PRD/SRS source for the Live Doc.

### Response includes
- `sourceStatus`: `ready | processing | missing | not_viewable`
- `documentId`
- `documentVersionId`
- `documentKind`: `prd | srs`
- `title`
- `parseStatus`
- `setAt`
- `setByUserId`

If no primary PRD/SRS is set, `sourceStatus` is `missing` and `/live-doc/current` falls back to the legacy generated artifact read model with `sourceStatus=no_primary_prd`.

---

## 7.14B POST /v1/projects/:projectId/live-doc/source
Set the primary PRD/SRS source for the Live Doc.

### Body
```json
{
  "documentId": "document-uuid"
}
```

### Behavior
- validates project access and MVP equal-access source mutation policy
- validates the document belongs to the project
- validates `Document.kind` is `prd` or `srs`
- stores a `ProjectLiveDocSource` row with source kind and current document version
- emits `live_doc_primary_source_set`
- never rewrites original document bytes or parsed source sections

---

## 7.15 PATCH /v1/projects/:projectId/live-doc/sections/:sectionKey
Create or update a review-gated live-doc draft edit.

### Body
```json
{
  "content": "Updated section text",
  "comment": "Optional review note"
}
```

### Behavior
- manager/dev only
- validates the section exists in the current accepted live doc; PRD-backed sections must resolve to a real `DocumentSection`
- never mutates original document text or accepted Product Brain truth directly
- creates or updates one active draft for `projectId + sectionKey`
- PRD-backed drafts persist source document/version/section/anchor links
- always appends a revision event
- may create/update a linked `spec_change_proposal` if impact resolution is strong enough

### Response includes
- `draft`
- `linkedProposal`
- `latestHistory`
- optional `comment`
- refreshed page `status`

---

## 7.16 GET /v1/projects/:projectId/live-doc/comments
List live-doc review comments.

### Filters
- `sectionKey`

---

## 7.17 POST /v1/projects/:projectId/live-doc/comments
Create one review comment anchored to a live-doc section or draft.

### Body
```json
{
  "sectionKey": "main-flows",
  "draftId": "uuid",
  "bodyText": "We should tighten this wording."
}
```

### Notes
- manager/dev only
- internal review comment only; not a client comment system

---

## 7.18 GET /v1/projects/:projectId/live-doc/sections/:sectionKey/history
Return append-only section revision history.

### Response should include
- section identity
- current content
- revisions newest-first
- actor attribution
- event type
- previous and next content
- linked proposal status where present

This is the backend contract for "who changed what".

---

## 7.19 GET /v1/projects/:projectId/live-doc/sections/:sectionKey/provenance
Return provenance bundle for one live-doc section.

### Response should include
- selected live-doc section identity
- supporting document sections
- linked accepted changes
- linked accepted decisions
- linked communication messages
- open targets back into source evidence

---

## 7.20 POST /v1/projects/:projectId/live-doc/diagrams/generate
Generate an on-demand Mermaid diagram from current accepted truth.

### Body
```json
{
  "kind": "flowchart"
}
```

### Notes
- manager/dev only
- supported kinds:
  - `system`
  - `usecase`
  - `flowchart`
  - `sequence`
- diagrams are ephemeral helper output and are not persisted as accepted truth

---

## 8. Communication routes

The current communication layer is Build C1 + C2 + C3 + C4 + C5:
- provider-agnostic schema hardening
- manual import
- connector read models
- sync-run tracking
- message indexing
- machine-derived insight classification
- backend-controlled conservative truth policy for communication proposal eligibility
- review queues
- communication-driven proposal generation
- production-safe credential vaulting
- Slack OAuth + sync + verified webhook ingestion
- Gmail OAuth + polling/incremental sync ingestion
- Outlook OAuth + Microsoft Graph sync ingestion
- Microsoft Teams OAuth + Microsoft Graph channel/reply sync ingestion
- WhatsApp Business inbound/webhook ingestion
- Fireflies.ai completed transcript manual import, API-key GraphQL sync when configured, signed webhook delivery, and timestamped transcript segment indexing
- provider sync locking, retry/backoff, and communication-summary dashboard integration

Provider-specific Fireflies handoff: [FIREFLIES_INTEGRATION.md](FIREFLIES_INTEGRATION.md).

### Authorization rules
- manager-only:
  - connector list/detail/update/connect/revoke
  - connector readiness
  - manual import
  - connector sync
  - sync-run history
  - project job-run status
  - classify message/thread
  - ignore insights
  - create proposals from insights
- manager + assigned dev:
  - timeline
  - thread detail
  - message evidence detail
  - message insight list/detail
  - communication review read model
- client:
  - blocked from internal communication routes by default

## 8.1 GET /v1/projects/:projectId/connectors
Manager-only connector list.

### Filters
- `provider`
- `status`

### Response includes
- connector id/provider/status
- account label
- derived readiness:
  - `state`: `enabled | disabled | readiness_gated | error | revoked`
  - `canConnect`
  - `canSync`
  - non-secret `reasons`
  - non-secret `missingConfig`
  - `deferredFeatures`
- last sync state
- last error
- thread/message/sync-run counts

### Security notes
- connector list payloads never include `credentialsRef`, OAuth tokens, webhook secrets, or vault internals
- production credential-vault mode is `managed_reference`; API DTOs still never expose the managed secret reference

---

## 8.2 GET /v1/projects/:projectId/connectors/:connectorId
Manager-only connector detail.

### Response includes
- connector metadata
- sanitized config JSON
- derived readiness object
- recent sync runs
- thread/message counts

### Security notes
- `credentialsRef` is internal-only and never returned
- raw OAuth access tokens and refresh tokens are never returned
- config keys containing token/secret/credential/password/API-key/authorization/private-key/signing-key material are stripped before returning

---

## 8.2A GET /v1/projects/:projectId/connectors/readiness
Manager-only provider readiness matrix.

### Response includes
- one item for each provider:
  - `manual_import`
  - `slack`
  - `gmail`
  - `outlook`
  - `microsoft_teams`
  - `whatsapp_business`
- derived readiness object:
  - `state`: `enabled | disabled | readiness_gated | error | revoked`
  - `canConnect`
  - `canSync`
  - non-secret `reasons`
  - non-secret `missingConfig`
  - `deferredFeatures`
- existing connector id/status when a connector row already exists

### Notes
- `manual_import` is enabled without external provider credentials.
- Slack/Gmail/Microsoft/WhatsApp/Fireflies readiness depends on their documented env vars. ClickUp readiness depends on ClickUp OAuth/webhook env; missing env returns `readiness_gated`, while configured env enables read-first OAuth, sync, and webhook ingestion. Granola readiness depends on `GRANOLA_CONNECTOR_ENABLED` and `GRANOLA_API_BASE_URL`; connection uses API keys or managed secret references, not OAuth.
- Missing provider credentials do not break the rest of the product; the provider is reported as readiness-gated or disabled.
- No secret values are returned.
- In MVP mode, `manual_import`, `fireflies_ai`, `slack`, `clickup`, `granola`, and `microsoft_teams` are the default communication provider profile. Gmail, Outlook, and WhatsApp Business return `state=disabled`, `canConnect=false`, and `reasons=["disabled_in_mvp_mode"]`.

---

## 8.3 PATCH /v1/projects/:projectId/connectors/:connectorId
Manager-only connector update.

### Body
```json
{
  "accountLabel": "Client email import",
  "config": {
    "channelIds": ["C123"]
  }
}
```

### Notes
- provider cannot be changed
- C1 allows metadata/config updates only
- `config` is credential-safe metadata only; keys containing token/secret/credential/password/API-key/authorization/private-key/signing-key material or obvious OAuth/Bearer token values are rejected with `422 connector_config_contains_secret`
- provider credentials must enter only through OAuth/provider adapters and `CredentialVault`, never through this patch route

---

## 8.4 POST /v1/projects/:projectId/connectors/:provider/connect
Manager-only provider connect/init route.

### Supported providers in the current repo
- `manual_import` → creates or reuses a connected manual connector
- `slack` → starts OAuth and returns a Slack OAuth URL
- `gmail` → starts OAuth and returns a Google OAuth URL
- `outlook` → starts Microsoft OAuth and returns a Microsoft OAuth URL
- `microsoft_teams` → starts Microsoft OAuth and returns a Microsoft OAuth URL
- `whatsapp_business` → readiness-gated inbound webhook setup flow
- `fireflies_ai` → connects an env-provisioned Fireflies API-key connector when live API mode is enabled, or a manual transcript-import connector when `FIREFLIES_READINESS_MODE=manual_only`
- `clickup` → starts ClickUp OAuth and returns a ClickUp authorization URL when configured. It syncs selected task descriptions, comments, and task update events as communication evidence; it must not return fake task/comment data or expose write actions.
- `granola` → connects with a Granola API key or managed secret reference. Current official Granola docs use API keys created in the Granola desktop app under Settings -> Connectors -> API keys, not OAuth. The API key is stored only through `CredentialVault`; connector responses never return it. Folder listing uses `GET /v1/folders`, note listing uses `GET /v1/notes` with cursor/date filters and `page_size <= 30`, and note detail uses `GET /v1/notes/{note_id}?include=transcript`. Sync creates provider-neutral communication threads/messages/chunks only; evidence can become insights or pending proposals through existing policy but cannot mutate Product Brain or Live Doc directly.

Microsoft Teams frontend flow: Project Settings -> Integrations -> Microsoft Teams -> Connect -> Microsoft OAuth consent -> return to Orchestra -> choose teams/channels -> start sync. Orchestra requests Microsoft Graph read scopes including `ChannelMessage.Read.All` and `offline_access`; some tenants may require admin consent. The backend reads `GET /teams/{team-id}/channels/{channel-id}/messages`, fetches replies separately, caps `$top` at 50, follows Graph pagination where supported, and does not send Teams messages or modify Teams resources.

### Behavior
- `manual_import` returns a connected connector immediately
- `slack`, `gmail`, `outlook`, and `microsoft_teams` return `pending_auth` plus a provider OAuth URL only when provider readiness is enabled
- `whatsapp_business` returns an inbound webhook setup response only when its readiness gate is satisfied
- `fireflies_ai` never accepts raw API keys in the request body; the server stores env-provisioned API credentials through `CredentialVault` when API mode is enabled
- disabled providers return `communication_provider_not_ready` with non-secret reasons and missing config names; Fireflies `manual_only` is readiness-gated for live API sync but still connectable for manual transcript import
- in MVP mode, provider-disabled connect/sync/webhook actions return `communication_provider_disabled_in_mvp`

---

## 8.4A GET /v1/oauth/slack/callback
Unauthenticated Slack OAuth callback.

### Behavior
- verifies and consumes one-time OAuth state
- exchanges the Slack code for bot credentials
- stores credentials through `CredentialVault`
- creates or updates the Slack connector
- enqueues initial `backfill` sync

---

## 8.4B GET /v1/oauth/google/callback
Unauthenticated Google OAuth callback for Gmail.

### Behavior
- verifies and consumes one-time OAuth state
- exchanges the Google code for Gmail read-only credentials
- stores credentials through `CredentialVault`
- creates or updates the Gmail connector
- enqueues initial `backfill` sync

---

## 8.4C POST /v1/webhooks/slack
Unauthenticated Slack Events API webhook.

### Behavior
- verifies Slack request signature and timestamp
- responds immediately to `url_verification`
- dedupes webhook events by `event_id`
- enqueues webhook sync work for matching Slack connectors
- acknowledges unsupported Slack event types without ingesting fake evidence
- does not perform heavy ingestion inline

## 8.4C.1 GET /v1/projects/:projectId/connectors/:connectorId/channels
Lists provider channels/scopes for a connected connector when the provider supports discovery. Slack uses `conversations.list`; Granola uses `GET /v1/folders` and returns folder scope records with `id`, `name`, and `parent_folder_id` where available. Responses never return OAuth tokens, API keys, signing secrets, vault refs, or Authorization headers.

### Auth
Internal authenticated project member. Client-token users cannot access this internal provider surface.

### Response shape
```json
{
  "data": {
    "provider": "granola",
    "connectorId": "uuid",
    "channels": [
      { "id": "fol_123", "name": "Client calls", "isPrivate": false, "isArchived": false, "metadata": { "parentFolderId": null } }
    ]
  },
  "meta": null,
  "error": null
}
```

### Granola pilot UI contract

Project Settings -> Integrations -> Granola uses:

1. `GET /v1/projects/:projectId/connectors/readiness` to show Granola as disabled, readiness-gated, configured, connected, degraded, or error without exposing credentials.
2. `POST /v1/projects/:projectId/connectors/granola/connect` with either `{ "apiKey": "fake-or-user-entered-key", "keyType": "personal", "config": { "includeTranscript": true } }` in non-production vault modes or `{ "managedSecretRef": "orchestra/...", "keyType": "enterprise", "config": { "workspaceScope": "team_space" } }` in production managed-reference mode.
3. `GET /v1/projects/:projectId/connectors/:connectorId/channels` to list Granola folders.
4. `PATCH /v1/projects/:projectId/connectors/:connectorId` with credential-safe config such as `selectedFolderIds`, `selectedFolderNames`, `syncSince`, `includeTranscript`, `includeSummary`, `includeCalendarEvent`, `includeAttendees`, `maxBackfillDays`, and `syncBatchSize`.
5. `POST /v1/projects/:projectId/connectors/:connectorId/sync` for `manual`, `backfill`, or `incremental`, then `GET /v1/projects/:projectId/connectors/:connectorId/sync-runs`.
6. Timeline/review/Socrates/dashboard reads use existing routes with provider/source subtype filtering; Granola evidence remains internal by default and client-token users are denied internal communication routes.

---

## 8.4D GET /v1/oauth/microsoft/callback
Unauthenticated Microsoft OAuth callback shared by Outlook and Microsoft Teams.

### Behavior
- verifies and consumes one-time OAuth state
- routes callback handling from the signed state payload to either `outlook` or `microsoft_teams`
- stores credentials through `CredentialVault`
- creates or updates the connector
- enqueues initial `backfill` sync

---

## 8.4E POST /v1/webhooks/outlook
Unauthenticated Microsoft Graph notification endpoint for Outlook.

### Behavior
- returns `validationToken` immediately when Microsoft validates the subscription
- dedupes notifications through `provider_webhook_events`
- enqueues connector incremental sync

---

## 8.4F POST /v1/webhooks/teams
Unauthenticated Microsoft Graph notification endpoint for Microsoft Teams.

### Behavior
- returns `validationToken` immediately when Microsoft validates the subscription
- dedupes notifications through `provider_webhook_events`
- enqueues connector incremental sync

---

## 8.4G GET /v1/webhooks/whatsapp-business
WhatsApp Business verification challenge endpoint.

### Behavior
- validates `hub.verify_token`
- returns `hub.challenge`

---

## 8.4H POST /v1/webhooks/whatsapp-business
WhatsApp Business inbound webhook endpoint.

### Behavior
- verifies signature when `WHATSAPP_APP_SECRET` is configured
- dedupes inbound events
- normalizes inbound messages into provider-agnostic thread/message batches
- ignores status-only events as user-message evidence
- enqueues indexing/classification through the standard communication ingestion flow

---

## 8.4I POST /v1/webhooks/fireflies
Unauthenticated Fireflies.ai webhook endpoint protected by provider signature verification.

### Behavior
- verifies the `X-Hub-Signature` HMAC-SHA256 signature with `FIREFLIES_WEBHOOK_SECRET` against the raw request body
- rejects Fireflies webhook requests when the raw body is unavailable because reconstructed JSON is not a valid signature base
- accepts Fireflies V2 `meeting.transcribed` and `meeting.summarized` events, plus legacy `Transcription completed`
- dedupes processed events through `provider_webhook_events`; queued/failed event rows remain retryable so transient enqueue failures do not drop provider retries
- enqueues targeted `sync_communication_connector` work for Fireflies connectors only when API sync mode is enabled and the webhook URL explicitly scopes the event to one active Fireflies connector, for example `?connectorId=<communicationConnectorId>`
- keeps API-sync webhook event rows queued after enqueue, then marks them processed after targeted sync succeeds; already processed rows are the only final duplicates
- ignores unscoped, unknown-connector, or otherwise ambiguous delivery safely instead of importing the same transcript into unrelated projects
- does not ingest transcript bodies inline and does not log webhook secrets or raw transcript content
- ignores status/noise events that are not completed transcript evidence

### Notes
- This route is not a frontend route.
- `FIREFLIES_READINESS_MODE=webhook` verifies and records provider event delivery but does not fetch transcripts because Fireflies webhook payloads are not treated as source evidence inline.
- A valid webhook proves only event delivery. Launch proof still requires the normal backend HTTP smoke contract, and Fireflies live sync requires configured API credentials.
- Provider-specific Fireflies smoke is available through `npm run smoke:connectors:fireflies:*`; dry-run/mock/shallow HTTP modes are diagnostics only, and only HTTP mode with the full-proof checklist exercised and `canBeUsedForFirefliesLaunchProof=true` proves live provider behavior.

---

## 8.5 POST /v1/projects/:projectId/connectors/:connectorId/sync
Manager-only sync trigger.

### Body
```json
{
  "syncType": "manual"
}
```

### Response
```json
{
  "data": {
    "connectorId": "uuid",
    "syncRunId": "uuid",
    "queued": true
  }
}
```

### Notes
- `manual_import` sync is a no-op/provider-summary path
- `slack` supports:
  - OAuth-based connect
  - manual/incremental backfill sync
  - channel listing and selected-channel config
  - thread reply sync through Slack `conversations.replies`
  - channel-scoped deterministic provider ids (`channelId:ts`) to avoid cross-channel collisions
  - edit revision preservation through communication message revisions
  - delete events marked unavailable rather than source deletion
  - verified webhook-triggered sync
  - read-only behavior; no Slack write scopes or write actions are exposed by default
- `gmail` supports:
  - OAuth-based connect
  - manual/incremental polling sync
  - watch/webhook delivery is intentionally deferred in the current repo
- `outlook` supports:
  - OAuth-based connect
  - manual/incremental Microsoft Graph sync
  - provider-ready webhook callback handling
- `microsoft_teams` supports:
  - OAuth-based connect
  - manual/incremental Microsoft Graph sync for configured teams/channels
  - provider-ready webhook callback handling
- `whatsapp_business` supports:
  - readiness-gated inbound webhook ingestion
  - safe no-op manual sync summary because it is webhook-first
- repeated syncs are idempotent at the evidence layer and must not duplicate messages

---

## 8.6 POST /v1/projects/:projectId/connectors/:connectorId/revoke
Manager-only revoke route.

### Behavior
- sets connector status to `revoked`
- clears live usability without deleting historical threads/messages/chunks

---

## 8.7 GET /v1/projects/:projectId/connectors/:connectorId/sync-runs
Manager-only sync run history.

### Filters
- `limit`

---

## 8.7A GET /v1/projects/:projectId/job-runs
Manager-only project job-run visibility.

### Filters
- `status`: `pending | running | completed | failed | dead`
- `jobType`
- `limit`

### Response includes
- `id`
- `jobType`
- `status`
- `attemptCount`
- `scheduledAt`
- `startedAt`
- `finishedAt`
- `lastError`
- `createdAt`
- `updatedAt`

### Security notes
- only job runs whose `payloadJson.projectId` matches the route project are returned
- job payload bodies, provider credentials, raw tokens, and vault internals are never returned

## 8.8 GET /v1/projects/:projectId/audit-events
Manager-only project audit visibility.

Query:
- `eventType`
- `entityType`
- `actorUserId`
- `from`
- `to`
- `cursor`
- `limit` default `50`, max `100`

Returns redacted audit event rows with actor summary, event/entity metadata, created timestamp, and safe payload. Payload fields matching token/secret/password/credential/API-key/authorization/private-key/signing-key/raw-body/transcript patterns are redacted before response. Dev and client users cannot call this route.
- clients and devs are blocked

---

## 8.8 POST /v1/projects/:projectId/communications/import
Manager-only communication import route.

### Purpose
Imports normalized communication evidence without requiring an external provider API. It supports the existing `manual_import` shape and the Fireflies.ai completed-transcript shape.

### Body
```json
{
  "provider": "manual_import",
  "accountLabel": "Demo import",
  "thread": {
    "providerThreadId": "thread-reporting-001",
    "subject": "Reporting requirement discussion",
    "participants": [
      {
        "label": "Client",
        "externalRef": "client@example.com",
        "email": "client@example.com"
      }
    ],
    "startedAt": "2026-04-19T10:00:00.000Z",
    "threadUrl": null,
    "rawMetadata": {}
  },
  "messages": [
    {
      "providerMessageId": "msg-001",
      "senderLabel": "Client",
      "senderExternalRef": "client@example.com",
      "senderEmail": "client@example.com",
      "sentAt": "2026-04-19T10:01:00.000Z",
      "bodyText": "Can we add weekly reporting for managers?",
      "bodyHtml": null,
      "messageType": "user",
      "providerPermalink": null,
      "replyToProviderMessageId": null,
      "rawMetadata": {},
      "attachments": []
    }
  ]
}
```

### Fireflies.ai completed transcript body
```json
{
  "provider": "fireflies_ai",
  "accountLabel": "Fireflies transcript import",
  "meeting": {
    "providerTranscriptId": "ff_transcript_123",
    "title": "Client Kickoff Call",
    "startedAt": "2026-05-12T10:00:00.000Z",
    "endedAt": "2026-05-12T11:00:00.000Z",
    "durationSeconds": 3600,
    "participants": [
      {
        "name": "Sarah Client",
        "email": "sarah@example.com",
        "role": "client"
      }
    ],
    "sourceUrl": "https://app.fireflies.ai/view/...",
    "recordingUrl": "https://...",
    "calendarEventId": "calendar-event-id"
  },
  "summary": "AI-generated Fireflies summary. Stored as not-truth metadata only.",
  "actionItems": [
    {
      "text": "Confirm weekly reporting cadence.",
      "assignee": "Sarah Client"
    }
  ],
  "segments": [
    {
      "speakerName": "Sarah Client",
      "speakerEmail": "sarah@example.com",
      "startMs": 724000,
      "endMs": 741000,
      "text": "Let's change reporting from monthly to weekly."
    }
  ]
}
```

### Fireflies normalization
- one `CommunicationThread` is created per transcript using provider thread id `fireflies:transcript:<providerTranscriptId>`
- one full transcript `CommunicationMessage` is created using provider message id `fireflies:transcript:<providerTranscriptId>:full`
- each transcript segment becomes a timestamped `communication_message_chunk` during indexing with speaker, timestamp, transcript id, and meeting-title metadata
- Fireflies summary/action items are stored under `rawMetadataJson.fireflies.aiGenerated` with `notTruth=true`; they are never accepted Product Brain truth by themselves
- provider/recording URLs are suppressed by default unless explicitly allowed with Fireflies env flags, and client-safe routes must never expose them
- import is idempotent by connector, provider thread id, and provider message id; changed transcript body creates a message revision

### Behavior
- creates or reuses the project's connector for the requested provider (`manual_import` or `fireflies_ai`)
- upserts one or more normalized threads; multi-thread provider batches must put `providerThreadId` on each message so messages attach to the correct thread
- upserts messages idempotently by `(connectorId, providerMessageId)`
- creates `communication_message_revisions` when body changes
- stores attachment metadata idempotently
- attachments without provider ids receive deterministic generated ids derived from message and attachment metadata
- queues or runs message indexing depending on job mode
- emits `communication_manual_imported`

---

## 8.9 GET /v1/projects/:projectId/communications/timeline
Manager/dev-only project communication timeline.

### Filters
- `provider`
- `insightType`
- `hasChangeProposal`
- `hasOpenDecision`
- `hasBlocker`
- `dateFrom`
- `dateTo`
- `search`
- `cursor`
- `limit`

### Response includes
- thread summary items
- latest message excerpt
- change proposal counts
- thread open-targets
- attention hints when linked proposals exist

Filtered timelines remain cursor-paginated and project-scoped. Filters that depend on secondary evidence (`insightType`, `hasChangeProposal`, `hasOpenDecision`, `hasBlocker`) scan a bounded candidate window beyond the requested page size before returning the page, so sparse matches are not hidden by unrelated recent threads.

---

## 8.10 GET /v1/projects/:projectId/threads
Manager/dev-only thread list.

### Filters
- `provider`
- `updatedSince`
- `search`
- `cursor`
- `limit`

---

## 8.11 GET /v1/projects/:projectId/threads/:threadId
Manager/dev-only thread detail.

### Response includes
- connector metadata
- thread metadata
- messages ordered ascending by `sentAt`
- thread insights
- linked change proposals
- linked decisions
- document open-targets
- Socrates-compatible `viewerState`

---

## 8.12 GET /v1/projects/:projectId/messages/:messageId
Manager/dev-only message evidence route.

### Response includes
- connector summary
- thread summary
- message body + provider metadata
- revisions
- attachments
- chunk metadata
- message insights
- linked proposals and decisions
- linked document targets
- open-targets for thread, message, and documents

### Notes
- This is the internal evidence route used by Live Doc Viewer provenance paths and Socrates citations/open-target validation.
- Client-safe viewer payloads must not expose raw message bodies or direct message routes until a later explicit shareability model exists.

---

## 8.13 GET /v1/projects/:projectId/message-insights
Manager/dev-only insight list.

### Filters
- `status`
- `insightType`
- `threadId`
- `messageId`
- `provider`
- `minConfidence`
- `hasProposal`
- `cursor`
- `limit`

### Response includes
- insight summary
- confidence
- source message/thread labels
- affected section/node ids
- open targets for message/thread

---

## 8.14 GET /v1/projects/:projectId/message-insights/:insightId
Manager/dev-only insight detail.

### Response includes
- summary + confidence
- evidence payload
- old/new understanding
- impact summary
- uncertainty
- linked generated proposal/decision ids

---

## 8.15 POST /v1/projects/:projectId/message-insights/:insightId/ignore
Manager-only.

### Behavior
- marks the insight as `ignored`
- refreshes dashboard snapshots so review pressure drops
- does not change accepted truth

---

## 8.16 POST /v1/projects/:projectId/message-insights/:insightId/create-proposal
Manager-only.

### Behavior
- validates the insight is truth-affecting under backend policy
- requires validated affected document-section and brain-node refs; no-ref global decision candidates are not proposal-eligible in the current implementation
- dedupes against existing open/accepted proposals by source message, affected refs, and decision statement
- creates or links a `spec_change_proposal`
- may also create/open a `decision_record`
- does not accept truth automatically

---

## 8.17 POST /v1/projects/:projectId/messages/:messageId/classify
Manager-only/debug route.

### Behavior
- builds a targeted product-aware context pack
- classifies the message into an insight
- persists the insight
- may enqueue proposal generation if thresholds are met

---

## 8.18 POST /v1/projects/:projectId/threads/:threadId/classify
Manager-only/debug route.

### Behavior
- classifies the thread state as a whole
- persists a `thread_insight`
- may enqueue proposal generation if thresholds are met

---

## 8.19 GET /v1/projects/:projectId/communication-review
Manager/dev-only review read model.

### Response includes
- pending important insights
- generated proposals in `needs_review`
- generated open decision candidates
- source labels
- confidence
- open targets

### Notes
- this is a review surface, not accepted truth
- manager acceptance still uses the existing change-proposal accept route

---

## 9. Changes and decisions routes

## 9.1 GET /v1/projects/:projectId/change-proposals
List change proposals.

### Filters
- status
- proposalType
- affectedNodeId
- affectedSectionId
- sourceProvider

---

## 9.2 GET /v1/projects/:projectId/change-proposals/:proposalId
Return one change proposal with full provenance.

### Must include
- old understanding
- new understanding
- linked messages
- linked sections
- linked brain nodes
- review/acceptance metadata

---

## 9.3 POST /v1/projects/:projectId/change-proposals/:proposalId/accept
Manager-only.

### Behavior
- mark proposal accepted
- create new Product Brain version
- update graph if required
- attach markers to affected sections
- refresh dashboard freshness/change pressure

---

## 9.4 POST /v1/projects/:projectId/change-proposals/:proposalId/reject
Manager-only.
Reject proposal without mutating current truth.

---

## 9.5 Standalone decision routes

Standalone decision routes are **not implemented in the current route layer** and are deferred:

- `GET /v1/projects/:projectId/decisions`
- `GET /v1/projects/:projectId/decisions/:decisionId`
- `POST /v1/projects/:projectId/decisions/:decisionId/accept`

Accepted decisions may still appear as linked/provenance/current-truth data inside Product Brain, dashboards, viewer, Live Doc, Socrates, communication review, and change-proposal DTOs. Frontend implementations should use those active surfaces until a standalone decision route group is added.

---

## 10. Socrates routes

## 10.1 POST /v1/projects/:projectId/socrates/sessions
Create a Socrates session.

### Body
```json
{
  "pageContext": "brain_overview",
  "selectedRef": {
    "type": "brain_node",
    "id": "uuid"
  }
}
```

### Response
```json
{
  "data": {
    "sessionId": "uuid",
    "pageContext": "brain_overview",
    "selectedRef": {
      "type": "brain_node",
      "id": "uuid"
    }
  }
}
```

---

## 10.2 PATCH /v1/projects/:projectId/socrates/sessions/:sessionId/context
Update page context or selected object.

### Body
```json
{
  "pageContext": "doc_viewer",
  "selectedRef": {
    "type": "document_section",
    "id": "uuid"
  },
  "viewerState": {
    "documentId": "uuid",
    "documentVersionId": "uuid",
    "pageNumber": 6,
    "anchorId": "reporting_requirements"
  }
}
```

---

## 10.3 GET /v1/projects/:projectId/socrates/sessions/:sessionId/suggestions
Return page-aware prompt suggestions.

### Response
```json
{
  "data": {
    "pageContext": "doc_viewer",
    "suggestions": [
      "When was this feature first mentioned?",
      "Show me accepted changes affecting this section",
      "Summarize this module for engineering"
    ]
  }
}
```

---

## 10.4 POST /v1/projects/:projectId/socrates/sessions/:sessionId/messages/stream
Primary Socrates answer route.

### Body
```json
{
  "content": "When was this feature first mentioned?"
}
```

### Transport
- SSE emits `message_created`, a validated answer `delta`, then `done`; provider token text is buffered until schema/citation/open-target validation
- final persisted assistant message should be queryable afterward

### Final answer contract
```json
{
  "answer_md": "The reporting feature first appears in the PRD and was later modified in Slack on April 10.",
  "citations": [
    {
      "type": "document_section",
      "refId": "uuid",
      "label": "PRD — Reporting Requirements",
      "pageNumber": 6
    },
    {
      "type": "message",
      "refId": "uuid",
      "label": "Slack message from Jack"
    }
  ],
  "open_targets": [
    {
      "targetType": "document_section",
      "targetRef": {
        "documentId": "uuid",
        "anchorId": "reporting_requirements"
      }
    }
  ],
  "suggested_prompts": [
    "Show me all accepted changes affecting reporting",
    "Summarize the current reporting flow for engineering"
  ],
  "confidence": "high",
  "limitations": []
}
```

### Part 3 validation rules
- `confidence` is required and must be `"high"`, `"medium"`, or `"low"`.
- `limitations` is required and is an array; use `[]` when no evidence gap remains.
- Unknown fields are rejected at the answer, citation, and open-target object levels before persistence.
- Citations and open targets are persisted only after backend validation against the final evidence cards, project ownership, deletion/staleness, and requester visibility.
- Document citations/open-targets must resolve to the current `ready|partial` document version with matching parse revision; stale ready versions are rejected even if the row still exists.
- Brain-node selected refs, citations, and open-targets must belong to the latest accepted Brain Graph for the project.
- Low-evidence answers include: `I could not find enough project evidence to answer this confidently.`
- Client-safe contexts never return message/thread/proposal/provider/internal decision targets.

---

## 10.5 GET /v1/projects/:projectId/socrates/sessions/:sessionId/messages
Return session history.

---

## 11. Dashboard routes

## 11.1 GET /v1/dashboard/general
Return org-wide dashboard snapshot.

### Must include
- active projects summary
- active project list
- total team headcount
- role breakdown
- project/member distribution
- projects needing attention
- recent change/decision pressure
- optional `forceRefresh=true` query for manager-triggered inline rebuild

---

## 11.2 GET /v1/projects/:projectId/dashboard
Return project dashboard snapshot.

### Must include
- project summary
- member list summary
- role breakdown
- document readiness
- latest brain version summary
- accepted/pending change pressure
- quick navigation references
- optional `forceRefresh=true` query for manager-triggered inline rebuild of the project snapshot

### Current implementation notes
- manager and assigned dev only
- assigned devs may read project dashboards, but explicit `forceRefresh=true` is manager-only
- clients do not have a public dashboard route yet
- stale or missing snapshots rebuild inline
- if inline rebuild fails and an older snapshot exists, the older snapshot is returned instead of failing hard
- if inline rebuild fails and no older snapshot exists, the service returns controlled `dashboard_snapshot_unavailable`

---

## 11.3 GET /v1/projects/:projectId/team-summary
Return project-level team read model.

This supports dashboard cards and secondary views without loading full brain/doc data.

---

## 11.4 POST /v1/projects/:projectId/dashboard/refresh
Manager-only internal/admin route to force refresh snapshot.

### Response
- `queued`
- `scope`
- `snapshotId`
- `computedAt`

---

## 12. Client view routes

All public client route `:token` params must match generated share-token shape before service lookup: `cs_` plus 43 URL-safe base64url characters. Malformed token paths are rejected at the route boundary before HMAC lookup, share lookup, or client-safe projection work.

## 12.1 GET /v1/client/:token/bootstrap
Read-only filtered bootstrap payload for the tokenized client portal.

---

## 12.2 GET /v1/client/:token/project-summary
Read-only filtered project summary.

---

## 12.3 GET /v1/client/:token/brain
Read-only filtered Product Brain / flowchart.

---

## 12.4 GET /v1/client/:token/brain/graph
Read-only filtered Brain Graph.

Client-safe graph nodes are included only when linked to sections in `shared_with_client` documents allowed by the share's `allowedDocumentIds` config. Those sections must belong to each document's current `ready|partial` version and matching parse revision; historical shared versions do not make a brain node client-visible.

---

## 12.5 GET /v1/client/:token/documents
List documents explicitly shared with the client token.

---

## 12.6 GET /v1/client/:token/documents/:documentId/view
Client-safe document view.

### Must enforce
- only explicitly shared documents/sections
- no internal-only change metadata
- no internal-only decision metadata

---

## 12.7 GET /v1/client/:token/documents/:documentId/anchors/:anchorId
Client-safe document anchor lookup.

---

## 12.8 GET /v1/client/:token/documents/:documentId/search
Client-safe document search scoped to shared documents/sections.

Results include section identity, anchor/page metadata, excerpt text, and a backend-built `document_section` `openTarget` with `documentId`, current `documentVersionId`, `anchorId`, and `pageNumber` when known. The frontend must use the returned target instead of inventing navigation from raw ids.

---

## 12.9 GET /v1/client/:token/documents/:documentId/anchors/:anchorId/provenance
Client-safe provenance for a shared document anchor.

---

## 13. Realtime and streaming

## 13.1 SSE /v1/projects/:projectId/socrates/sessions/:sessionId/messages/stream
Token stream for Socrates.

---

## 13.2 Optional SSE /v1/projects/:projectId/events
Project-scoped server-sent events for:
- document processing state
- dashboard snapshot invalidation
- connector sync completion or failure
- change acceptance notifications
- suggestion cache invalidation

### Note
This is optional but strongly recommended.
Do not make product correctness depend on it.

---

## 14. Internal lifecycle/workflow APIs (optional but recommended)

These are useful for backend-admin tooling and for keeping workflow steps explicit.
They do not need to be surfaced directly in the main frontend.

Recommended internal groups:
- source package generation endpoints
- clarified brief generation endpoints
- graph regeneration endpoints
- proposal review/audit endpoints
- snapshot repair endpoints
- connector replay/backfill endpoints

---

## 15. Endpoint-to-surface mapping

## 15.1 Dashboard surface depends on
- `/v1/dashboard/general`
- `/v1/projects/:projectId/dashboard`
- `/v1/projects/:projectId/team-summary`
- `/v1/projects`

## 15.2 Product Brain surface depends on
- `/v1/projects/:projectId/brain/current`
- `/v1/projects/:projectId/brain/graph/current`
- `/v1/projects/:projectId/brain/versions`
- `/v1/projects/:projectId/change-proposals`
- accepted decision data embedded in Product Brain/change-proposal/dashboard/viewer/Live Doc/Socrates DTOs

## 15.3 Live Doc Viewer depends on
- `/v1/projects/:projectId/documents/:documentId/view`
- `/v1/projects/:projectId/documents/:documentId/anchors/:anchorId`
- `/v1/projects/:projectId/messages/:messageId`
- `/v1/projects/:projectId/change-proposals/:proposalId`

## 15.3A Live Doc depends on
- `/v1/projects/:projectId/live-doc/current`
- `/v1/projects/:projectId/live-doc/sections/:sectionKey`
- `/v1/projects/:projectId/live-doc/comments`
- `/v1/projects/:projectId/live-doc/sections/:sectionKey/history`
- `/v1/projects/:projectId/live-doc/sections/:sectionKey/provenance`
- `/v1/projects/:projectId/live-doc/diagrams/generate`

## 15.4 Socrates depends on
- `/v1/projects/:projectId/socrates/sessions`
- `/v1/projects/:projectId/socrates/sessions/:sessionId/context`
- `/v1/projects/:projectId/socrates/sessions/:sessionId/suggestions`
- `/v1/projects/:projectId/socrates/sessions/:sessionId/messages/stream`
- `/v1/projects/:projectId/socrates/sessions/:sessionId/messages`

## 15.5 Project Ops (Feature 7) depends on
- `/v1/calendar`
- `/v1/projects/:projectId/meetings`
- `/v1/projects/:projectId/meetings/:meetingId`
- `/v1/projects/:projectId/deadlines`
- `/v1/projects/:projectId/deadlines/:deadlineId`
- `/v1/projects/:projectId/financials`
- `/v1/projects/:projectId/subscriptions`
- `/v1/projects/:projectId/subscriptions/:subscriptionId`

Project Ops F7 is manual-first. See Feature 8 section below for automation and integrations.

In MVP mode, simple calendar/meeting/deadline display remains available. Finance and subscription routes return `feature_disabled` when `MVP_ENABLE_PROJECT_FINANCE=false` or `MVP_ENABLE_PROJECT_SUBSCRIPTIONS=false`.

Validation/behavior rules:

- `GET /v1/calendar` accepts either `month=YYYY-MM` or `from` + `to`
- explicit `from/to` windows must be chronological and are capped
- `PATCH` / `PUT` update payloads must contain at least one field
- meeting end times must be after start times even on partial updates
- project dashboard summaries include overdue open deadlines so missed critical dates remain visible

## 15.6 Project Ops Automation + Integrations (Feature 8)

Feature 8 extends Feature 7 with automation and external integrations.

In MVP mode, recurring meeting-series and external calendar connection/sync routes return `feature_disabled` unless explicitly enabled by the runtime profile. Cost, financial breakdown, renewal, and ops-summary surfaces are also disabled when finance/subscription flags are off.

### Recurring event series
- `GET    /v1/projects/:projectId/meeting-series` — list all series
- `POST   /v1/projects/:projectId/meeting-series` — create series (manager)
- `GET    /v1/projects/:projectId/meeting-series/:seriesId` — get series
- `PATCH  /v1/projects/:projectId/meeting-series/:seriesId` — update series / pause / end (manager)
- `DELETE /v1/projects/:projectId/meeting-series/:seriesId` — delete series, detach occurrences (manager)

Series fields: `title`, `eventType`, `timezone`, `frequency` (daily/weekly/monthly/yearly), `interval` (≥1), `byWeekday` (array of day codes), `dayOfMonth`, `startDate`, `endDate`, `maxOccurrences`, `status` (active/paused/ended).

Occurrences are materialized into `ProjectEvent` rows (90-day forward window, max 200 per pass). Updating recurrence rules prunes and re-materializes future generated occurrences.

### Calendar connections (read-only import)
- `GET    /v1/projects/:projectId/calendar-connections`
- `GET    /v1/projects/:projectId/calendar-connections/:connectionId`
- `POST   /v1/projects/:projectId/calendar-connections/:provider/connect` — initiate OAuth (manager)
- `POST   /v1/projects/:projectId/calendar-connections/:connectionId/sync` — trigger manual sync (manager)
- `POST   /v1/projects/:projectId/calendar-connections/:connectionId/revoke` — revoke (manager)
- `GET    /v1/projects/:projectId/calendar-connections/:connectionId/sync-runs`
- `GET    /v1/oauth/google-calendar/callback` — OAuth callback (no auth required; state is HMAC-signed)
- `GET    /v1/oauth/outlook-calendar/callback` — OAuth callback

Providers: `google_calendar`, `outlook_calendar`.
Imported events are normalized into `ProjectEvent` rows with `source=imported` and `externalCalendarRef` for idempotency. No write-back. Sync uses provider cursors for incremental updates.

### Cost entries
- `GET    /v1/projects/:projectId/cost-entries?from=&to=&category=&limit=&cursor=`
- `POST   /v1/projects/:projectId/cost-entries` (manager)
- `GET    /v1/projects/:projectId/cost-entries/:entryId`
- `PATCH  /v1/projects/:projectId/cost-entries/:entryId` (manager)
- `DELETE /v1/projects/:projectId/cost-entries/:entryId` (manager)

Categories: `infrastructure`, `software`, `contractor`, `tools`, `cloud`, `communication`, `design`, `misc`.
Amount: non-negative decimal(12,2). Currency: 3-letter uppercase ISO. Cursor pagination via base64url-encoded `occurredAt`.

### Financial breakdown
- `GET    /v1/projects/:projectId/financials/breakdown?groupBy=month` — monthly buckets (`YYYY-MM`)
- `GET    /v1/projects/:projectId/financials/breakdown?groupBy=category` — category buckets

Response: `{ projectId, currency, groupBy, series: [{ bucket, amount }] }`

### Renewals and ops summary
- `GET    /v1/projects/:projectId/subscriptions/renewals?windowDays=30`

Response: `{ subscriptionId, name, provider, renewsAt, daysUntilRenewal, cost, currency, billingType, status }`

- `GET    /v1/projects/:projectId/ops-summary`

Response: `{ projectId, upcomingRecurringMeetingsCount, upcomingImportedMeetingsCount, upcomingDeadlinesCount, urgentRenewalsCount, financials: { currency, budgetAmount, spentAmount, remainingAmount, ledgerTotal }, spendTrend: [{ bucket, amount }] }`

### Feature 8 validation rules
- series `interval` ≥ 1; `startDate` required; `endDate` must be after `startDate` if provided
- occurrence generation bounded: 90-day window, max 200 per pass
- OAuth state is HMAC-SHA256 signed, TTL 15 minutes, nonce and signature comparisons fail closed on malformed lengths before timing-safe comparison
- calendar sync is idempotent: deduplication by `externalCalendarRef`
- cost entry amount ≥ 0, ≤ 2 decimal places, currency must match `/^[A-Z]{3}$/`
- client role blocked from all Feature 8 routes
- manager required for all mutations; dev is read-only

---

## 16. Final API rule

If an endpoint returns derived understanding without enough provenance for the frontend to open the evidence, the endpoint is incomplete.
# Part 5 AI Ops Notes

Public Socrates route paths, SSE event names, citation shapes, and open-target shapes remain stable. A degraded Socrates answer still uses the normal `done` payload schema and may be returned after successful retrieval when generation is unavailable. AI ops telemetry is internal/redacted and appears in eval/debug/smoke reports, not as a required frontend payload field. Limit errors use stable codes such as `socrates_rate_limited`, `socrates_project_rate_limited`, `socrates_stream_limit_exceeded`, `socrates_cost_budget_exceeded`, `socrates_generation_timeout`, and `socrates_evidence_budget_exceeded`.

## MVP Runtime API Profile

`mvp-v0` uses the same API surface with opt-in runtime flags. `MVP_MODE=true` does not create a second backend, remove routes, or fork the schema. It changes selected route authorization and feature visibility through `src/lib/mvp/policy.ts`.

In MVP mode with equal access enabled, active internal `manager` and `dev` project members can use selected MVP-safe mutation routes that remain manager-only in normal mode. Client-token routes stay separate. Disabled provider operations return `communication_provider_disabled_in_mvp`; disabled advanced feature routes return `feature_disabled`.

Part 3 adds generated PRD/SRS endpoints. Manual context, persisted diagrams, coding requirements, and the Socrates action apply layer are implemented on `mvp-v0`. MVP smoke dry-run/mock/preflight are diagnostics/readiness checks; real launch proof requires HTTP smoke against deployed infrastructure.

## MVP Part 2 Responsibilities API

Part 2 adds lightweight internal responsibility context. It is not a full task-management product and does not alter Product Brain truth by itself.

Routes:

- `GET /v1/projects/:projectId/responsibilities`
- `POST /v1/projects/:projectId/responsibilities`
- `GET /v1/projects/:projectId/responsibilities/:responsibilityId`
- `PATCH /v1/projects/:projectId/responsibilities/:responsibilityId`
- `DELETE /v1/projects/:projectId/responsibilities/:responsibilityId`

List query supports `status`, `area`, `memberId`, `q`, `page`, and `pageSize`.

Create body requires `title`, `area`, and at least one of `memberId` or `assigneeName`. PATCH cannot clear both `memberId` and `assigneeName`. Optional fields are `description`, `status`, and `source`. `source` is `manual | socrates`; `socrates` is used when the Part 8 Socrates action layer applies responsibility/task actions.

Response DTO:

```json
{
  "id": "uuid",
  "projectId": "uuid",
  "memberId": "uuid-or-null",
  "assigneeName": "manual label or null",
  "title": "Own frontend",
  "description": "Optional bounded text",
  "area": "frontend",
  "status": "open",
  "source": "manual",
  "assignee": {
    "memberId": "uuid",
    "userId": "uuid",
    "displayName": "Sara",
    "email": "sara@example.com",
    "roleInProject": "Frontend"
  },
  "createdByUserId": "uuid",
  "updatedByUserId": "uuid",
  "createdAt": "ISO datetime",
  "updatedAt": "ISO datetime"
}
```

Normal mode preserves manager-only mutations. MVP mode with `MVP_EQUAL_PROJECT_ACCESS=true` allows active internal `manager` and `dev` project members to mutate responsibility context. JWT workspace clients, project-role clients, inactive members, non-members, wrong-project users, and tokenized client-share routes remain blocked.

Dashboard project payloads include `responsibilities` with active/blocked counts, `byArea`, `byStatus`, member highlights, and `quickLinks.responsibilitiesPath`. Socrates can cite `project_responsibility` evidence and return a `project_responsibility` open target, but responsibilities remain team context and are not accepted Product Brain truth.

## MVP Part 3 Generated PRD/SRS API

Part 3 persists generated PRD/SRS output as normal source documents. It does not leave generated content only in Socrates chat state.

Routes:

- `GET /v1/projects/:projectId/documents/generation-templates`
- `POST /v1/projects/:projectId/documents/generate`

Templates:

- `basic_mvp` with `kind=prd`
- `basic_srs` with `kind=srs`

Generate request:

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

Rules:

- `template` must match `kind`; mismatches return validation errors.
- `prompt` is trimmed and bounded.
- `contextIds` supports typed `document:<uuid>`, `responsibility:<uuid>`, and `context:<uuid>` refs in the same project. Deleted or wrong-project manual context refs are rejected with `invalid_generation_context_ref`.
- Unknown, untyped, or cross-project context refs return `invalid_generation_context_ref`.
- `title` is trimmed, bounded, and sanitized before persistence, response, and audit payloads.
- Generated content is sanitized markdown with required PRD/SRS sections; HTML/script and Mermaid are not persisted.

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

Auth: normal mode mirrors source upload behavior and remains manager-only. MVP mode with `MVP_EQUAL_PROJECT_ACCESS=true` allows active internal `manager` and `dev` project members. JWT workspace clients, project-role clients, inactive members, non-members, wrong-project users, and tokenized client-share routes remain blocked.

Persistence: generated output is stored through `DocumentService.uploadFile` as `Document.kind=prd|srs`, `visibility=internal`, `mimeType=text/markdown`, and `sourceLabel=generated_by_socrates`. The existing parse/chunk/embed worker chain makes it available to document viewer/search, Socrates retrieval, Product Brain source package generation, and Live Doc after normal rebuild/refresh. Generated documents are source evidence, not accepted current truth by themselves.

## MVP Part 4 Manual Context API

Part 4 adds first-class internal manual context evidence. Part 5 extends it with stored image/chart/screenshot and context-file attachments. Manual/image context supports Socrates/RAG, generated PRD/SRS context refs, Product Brain source-package evidence, Live Doc provenance support through the normal Product Brain/Live Doc path, and bounded dashboard summaries. It is not accepted Product Brain truth by itself.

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
  "linkedMemberId": "project-member-uuid",
  "importance": "high",
  "attachments": []
}
```

Types: `manual_note`, `decision_note`, `team_note`, `task_note`, `chat_export`, `manual_transcript`, `meeting_note`, `chart_caption`, `screenshot_caption`, and `other`. `generated_prd` and `generated_srs` are reserved.

Multipart `POST /v1/projects/:projectId/context` accepts fields `file`, `type`, `title`, `caption`, `description`, `sourceDate`, `tags`, `participants`, `linkedMemberId`, and `importance`. Upload type aliases map `chart_image -> chart_caption`, `screenshot -> screenshot_caption`, `chat_screenshot -> screenshot_caption` with chat metadata, and `whatsapp_screenshot -> screenshot_caption` with WhatsApp screenshot metadata. Image/chart/screenshot uploads require `caption`; binary image bytes are stored but are not parsed as text. The indexed body uses caption, optional description, attachment metadata, and the limitation sentence: `This image was not parsed as text. Socrates only has the user-provided caption/description unless vision summary is enabled.`

Default supported image MIME types: `image/png`, `image/jpeg`, `image/webp`, and the filename extension must also be `.png`, `.jpg`, `.jpeg`, or `.webp`. Default supported context file MIME types: `application/pdf` with `.pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document` with `.docx`, and `text/plain`/`text/markdown` with `.txt`, `.md`, or `.markdown`. `application/octet-stream` is accepted only for text-like `.txt`/`.md`/`.markdown` files after a bounded text sniff; binary octet-stream files are rejected. Audio MIME types and audio extensions return `audio_file_context_not_supported_in_mvp`; unsupported file types return `unsupported_context_file_type`.

List query supports `type`, `importance`, `linkedMemberId`, `q`, `tag`, `page`, `pageSize`, and `includeDeleted`. Deleted rows are hidden by default. `includeDeleted=true` requires manage-context permission.

Manual context DTO fields: `{ id, projectId, type, title, body, sourceDate, participants, tags, linkedMemberId, linkedMember, importance, source, status, createdByUserId, updatedByUserId, createdAt, updatedAt, deletedAt, attachments, chunksSummary }`. Attachment DTOs expose safe metadata (`id`, `attachmentKind`, `originalFilename`, `safeFilename`, `mimeType`, `fileSize`, `checksumSha256`, `caption`, `description`, `storageStatus`, metadata, and open target) and do not expose raw `storageKey`. DTOs do not expose password hashes, provider credentials, audit internals, raw signed URLs, or raw embedding vectors.

The signed-url route validates internal auth, project membership, active context, and attachment ownership before returning `{ attachmentId, contextId, url, expiresInSeconds, mimeType, originalFilename }`. S3 storage returns a short-lived signed URL. Local/dev storage returns the authenticated internal `content` route path instead of a raw filesystem path. The content route performs the same project/context/attachment validation and returns the stored file bytes with safe response headers.

Reindex returns `{ ok: true, contextId, status: "queued" }` and enqueues `index_project_context_entry`. Create/update/delete/reindex emit `project_context_created`, `project_context_updated`, `project_context_deleted`, and `project_context_reindexed` audit events with body hash/body length, not full body. Stored multipart attachments also emit `project_context_attachment_uploaded` with attachment id/kind, MIME type, file size, checksum, caption/description lengths, actor, and project; audit never stores image bytes, raw signed URLs, storage credentials, or raw storage keys.

Project dashboard payloads include `manualContext` with total/high/decision/transcript counts, image/chart/screenshot counts, latest timestamp, team/task note counts, and `quickLinks.contextPath`. No manual context body, caption, description, storage key, or signed URL is included in dashboard summaries.

Socrates can cite `project_context` and return `project_context` open targets with optional `attachmentId`. For caption-only image evidence, Socrates should state: `I only have the user-provided caption/description for this screenshot.` Manual/image context is internal only and client-safe contexts/tokenized client routes do not expose it.

Audit: `generated_document_created` records document/version ids, kind, template, title, prompt hash/length, context ref count, rebuild status, actor, project, and timestamp. Full prompts and raw context are not stored in audit payloads.

## MVP Part 6 Persisted Mermaid Diagrams API

Part 6 adds persisted internal diagram artifacts. Diagrams are evidence/visual artifacts only; creating, generating, or embedding a diagram does not mutate accepted Product Brain truth or accepted Live Doc content.

Routes:

- `POST /v1/projects/:projectId/diagrams/generate`
- `POST /v1/projects/:projectId/diagrams`
- `GET /v1/projects/:projectId/diagrams`
- `GET /v1/projects/:projectId/diagrams/:diagramId`
- `PATCH /v1/projects/:projectId/diagrams/:diagramId`
- `DELETE /v1/projects/:projectId/diagrams/:diagramId`
- `POST /v1/projects/:projectId/live-doc/sections/:sectionKey/diagrams/:diagramId/embed`
- `DELETE /v1/projects/:projectId/live-doc/sections/:sectionKey/diagrams/:diagramId`

Create body:

```json
{
  "title": "Onboarding flow",
  "description": "Flowchart for the onboarding process.",
  "diagramType": "flowchart",
  "mermaidSource": "flowchart TD\n  A[Start] --> B[Done]",
  "linkedDocumentSectionIds": [],
  "linkedBrainNodeIds": [],
  "linkedContextEntryIds": [],
  "linkedArtifactVersionId": null
}
```

Generate body:

```json
{
  "diagramType": "flowchart",
  "prompt": "Generate the onboarding flow",
  "sourceRefs": [{ "type": "project_context", "id": "context-uuid" }],
  "save": false
}
```

`save=false` returns `{ proposed, validation, next: { canSave: true } }` and does not persist. `save=true` validates and persists the result with `source=socrates_generated`.

`sourceRefs` accepts up to 20 validated same-project references. Because the MVP diagram model stores only one `linkedArtifactVersionId`, generation rejects requests containing more than one `artifact_version` ref with `invalid_diagram_reference` instead of silently dropping provenance.

Supported `diagramType` values: `flowchart`, `coding_flow`, `requirement_flow`, `system_process`, `sequence`, `module_dependency`, and `architecture`. Flow-style diagrams must start with `flowchart` or `graph`; sequence diagrams must start with `sequenceDiagram`. The backend rejects empty/oversized Mermaid, HTML/script/embed/SVG/image tags, event handlers, unsafe URL protocols, and Mermaid init/config directives. The backend stores Mermaid source only; the frontend renders Mermaid safely.

Live Doc `GET /v1/projects/:projectId/live-doc/current` includes `section.diagrams[]` for active embedded diagrams sorted by `sortOrder`. Deleted or unembedded diagrams are omitted. Socrates can cite diagrams with citation type `project_diagram` and open target `{ "targetType": "project_diagram", "targetRef": { "projectId": "project-uuid", "diagramId": "diagram-uuid" } }`.

Auth: internal routes use internal auth. Normal mode keeps manager-only persisted diagram mutation/embed behavior. MVP mode with `MVP_EQUAL_PROJECT_ACCESS=true` allows active internal project members. Client JWT users and tokenized client-share routes cannot access internal diagrams.

## MVP Part 7 Coding Requirements API

Part 7 adds persisted, evidence-backed engineering requirements for developer-facing questions such as “What needs to be coded?” and “Generate the main coding flowchart.” Coding requirements are derived internal artifacts, not accepted Product Brain truth.

Routes:

- `POST /v1/projects/:projectId/coding-requirements/generate`
- `GET /v1/projects/:projectId/coding-requirements/current`
- `GET /v1/projects/:projectId/coding-requirements/history`
- `GET /v1/projects/:projectId/coding-requirements/flowchart`

Generate body:

```json
{
  "prompt": "Focus on backend implementation order.",
  "focus": "backend",
  "includeMermaid": true,
  "saveFlowchart": true,
  "sourceRefs": [
    { "type": "project_context", "id": "context-uuid" },
    { "type": "project_diagram", "id": "diagram-uuid" }
  ]
}
```

Supported `focus` values: `full_project`, `frontend`, `backend`, `api`, `ai`, `data_model`, `integrations`, `testing`, and `deployment`. Supported `sourceRefs` are `document`, `document_section`, `brain_node`, `project_context`, `project_responsibility`, `project_diagram`, and selected `artifact_version` refs. References are same-project validated; unsupported artifact versions return `invalid_coding_requirements_source_ref`.

`includeMermaid` is required to be `true` in Part 7 because the main coding flowchart is part of the persisted artifact. `saveFlowchart=false` skips creating the linked `ProjectDiagram`, but the payload still includes validated safe Mermaid for frontend rendering.

Response shape:

```json
{
  "id": "coding-requirements-uuid",
  "artifactVersionId": "artifact-version-uuid",
  "mermaidDiagramId": "diagram-uuid-or-null",
  "payload": {
    "summary": "...",
    "modules": [
      {
        "name": "Authentication",
        "purpose": "...",
        "requirements": ["..."],
        "apis": ["..."],
        "dataModels": ["..."],
        "dependencies": [],
        "risks": [],
        "suggestedBuildOrder": 1,
        "assumptions": [],
        "unknowns": [],
        "citations": [],
        "openTargets": []
      }
    ],
    "globalRequirements": [],
    "integrationPoints": [],
    "assumptions": [],
    "unknowns": [],
    "suggestedBuildOrder": [],
    "mermaid": "flowchart TD\n  auth[Authentication] --> dashboard[Dashboard]",
    "citations": [],
    "openTargets": [],
    "generatedAt": "2026-05-19T00:00:00.000Z",
    "evidenceSummary": {
      "sourceCounts": { "product_brain": 1 },
      "lowEvidence": false,
      "limitations": []
    }
  },
  "next": {
    "flowchartPath": "/v1/projects/project-uuid/coding-requirements/flowchart",
    "liveDocRecommendedSections": ["coding_requirements", "main_coding_flowchart", "module_breakdown", "implementation_unknowns"]
  }
}
```

The payload is persisted as an accepted `ArtifactVersion` with `artifactType=engineering_requirements`, and `ProjectCodingRequirements` points to the current artifact. Previous accepted engineering-requirements artifacts are superseded but remain in history. If `saveFlowchart=true`, the backend creates a `ProjectDiagram` with `diagramType=coding_flow`, `source=socrates_generated`, and `linkedArtifactVersionId` set to the engineering artifact.

Mermaid must be a safe `flowchart TD` or `flowchart LR`. Unsafe Mermaid/HTML/script content is rejected. Generated citations/openTargets are kept only if they refer to the evidence pack and resolve to project-scoped backend objects. Low-evidence projects return explicit unknowns/limitations instead of invented coding plans or tech stacks.

Socrates citation type: `coding_requirements`.

Open target:

```json
{
  "targetType": "coding_requirements",
  "targetRef": {
    "projectId": "project-uuid",
    "codingRequirementsId": "coding-requirements-uuid",
    "artifactVersionId": "artifact-version-uuid"
  }
}
```

Auth: reads use active internal project membership. Generation is manager-only in normal mode and MVP equal-access for active internal project members when enabled. Client JWTs and tokenized client-share routes cannot access coding requirements.

## MVP Part 8 Socrates Action Apply API

Part 8 adds persisted backend action proposals. Socrates may suggest actions, but nothing mutates until an authenticated internal user calls `apply`. The frontend must apply/reject by `actionId`; it must not execute raw model payloads.

Routes:

- `POST /v1/projects/:projectId/socrates/sessions/:sessionId/actions`
- `GET /v1/projects/:projectId/socrates/actions`
- `GET /v1/projects/:projectId/socrates/actions/:actionId`
- `POST /v1/projects/:projectId/socrates/actions/:actionId/apply`
- `POST /v1/projects/:projectId/socrates/actions/:actionId/reject`

Action types: `generate_prd`, `generate_srs`, `create_context_note`, `create_diagram`, `embed_diagram_in_live_doc`, `generate_coding_requirements`, `create_responsibility`, `assign_task`, `update_team_member_responsibility`, and `create_calendar_event`.

Statuses: `proposed`, `applying`, `applied`, `rejected`, and `failed`. `applying` is a transient backend status while a confirmed action is executing; clients should not retry the same action while it is applying.

Create request:

```json
{
  "actionType": "assign_task",
  "label": "Assign backend authentication to Ali",
  "payload": {
    "assigneeName": "Ali",
    "taskTitle": "Build authentication",
    "taskDescription": "Implement login endpoints",
    "area": "backend",
    "status": "open"
  },
  "proposedByMessageId": "assistant-message-uuid"
}
```

DTO:

```json
{
  "id": "action-uuid",
  "projectId": "project-uuid",
  "sessionId": "session-uuid",
  "proposedByMessageId": "message-uuid-or-null",
  "actionType": "assign_task",
  "label": "Assign backend authentication to Ali",
  "payload": {},
  "status": "proposed",
  "result": null,
  "failureReason": null,
  "createdByUserId": "user-uuid",
  "appliedByUserId": null,
  "rejectedByUserId": null,
  "createdAt": "2026-05-19T00:00:00.000Z",
  "appliedAt": null,
  "rejectedAt": null,
  "updatedAt": "2026-05-19T00:00:00.000Z",
  "openTargets": []
}
```

Socrates stream `done` payloads may include:

```json
{
  "suggested_actions": [
    {
      "actionId": "action-uuid",
      "type": "assign_task",
      "label": "Assign backend authentication to Ali",
      "payload": {},
      "status": "proposed",
      "confidence": "high",
      "requiresConfirmation": true
    }
  ]
}
```

Execution map:

- PRD/SRS actions call the document generation service and persist normal immutable generated documents.
- Context actions call the manual context service.
- Diagram actions call the persisted diagram service; saved Mermaid is validated with the Part 6 Mermaid rules.
- Live Doc embed actions call the diagram embed service.
- Coding requirements actions call the Part 7 coding requirements service.
- Responsibility/task actions call the responsibility service with `source=socrates`.
- Calendar event actions create an internal Project Ops meeting/event through the MVP-aware helper. External calendar write-back remains outside Part 8; Socrates provenance is tracked by the action row and audit events.

Safety rules:

- Action routes are internal only and use the standard envelope. Client JWTs, tokenized client-share routes, inactive members, non-members, and wrong-project refs are blocked.
- Reads use active project membership. Create/apply/reject are manager-only in normal mode and MVP equal-access for active internal members when enabled.
- Payload schemas are strict, bounded, action-specific, and reject unknown service/method names, unsafe Mermaid/HTML/script content, wrong-project refs, and secret-like keys such as `token`, `secret`, `password`, `credential`, and `apiKey`.
- Applying an already applied action returns the stored applied result without duplicating side effects. Concurrent Apply calls are serialized per action. Applying rejected/failed actions returns `409`. Domain failures store `status=failed` plus a bounded failure reason.
- Action `result` contains only bounded entity IDs, open targets, and safe summaries; it must not include generated document bodies, context bodies, Mermaid source, hidden prompts, provider metadata, or credentials.
- Audit events are `socrates_action_created`, `socrates_action_applied`, `socrates_action_rejected`, and `socrates_action_failed`. Target services still emit their own domain audit events. Audit payloads include IDs/counts/statuses, not raw hidden prompts or credentials.

## Agent Context Pack Step 1

Feature 11 Step 1 adds project-scoped Agent Context Packs. Packs are derived, citation-backed, token-estimated artifacts available through `/v1/projects/:projectId/agent-context-packs`; they can be created, listed, viewed, refreshed, archived, and soft-deleted. Feature 11 Step 2 adds export routes for existing packs: `GET /v1/projects/:projectId/agent-context-packs/:packId/export-formats`, `POST /v1/projects/:projectId/agent-context-packs/:packId/exports/preview`, and `POST /v1/projects/:projectId/agent-context-packs/:packId/exports`. Supported formats are Markdown, Claude prompt, Codex prompt, Cursor context, AGENTS.md content, JSON, GitHub issue brief, and GitHub PR brief. Exports are copy-only outputs; they do not execute agents, call GitHub APIs, create MCP tools, store agent runs, mutate Product Brain or Live Doc truth, accept/reject proposals, or rewrite original PRD/SRS bytes. In `mvp-v0`, communication evidence defaults to manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams; disabled provider evidence is filtered again at export time. See `docs/AGENT_CONTEXT_LAYER.md`.

Feature 11 Step 3 adds manual Agent Run Memory routes: `POST /v1/projects/:projectId/agent-runs`, `GET /v1/projects/:projectId/agent-runs`, `GET /v1/projects/:projectId/agent-runs/:runId`, `PATCH /v1/projects/:projectId/agent-runs/:runId`, `POST /v1/projects/:projectId/agent-runs/:runId/status`, `POST /v1/projects/:projectId/agent-runs/:runId/review`, `POST /v1/projects/:projectId/agent-runs/:runId/archive`, and `DELETE /v1/projects/:projectId/agent-runs/:runId`. Agent runs store manually recorded external-agent work, context pack linkage, optional export metadata, branch/commit/PR metadata, files/modules touched, tests/docs/risks/follow-ups, and human review state. `PATCH` updates metadata only; lifecycle changes go through `/status` or `/review` so terminal states record reviewer metadata and audit events. They are implementation evidence, not accepted Product Brain truth, and they do not execute agents, ingest PRs, scan repos, mutate Product Brain or Live Doc truth, or accept/reject proposals.

Feature 11 Step 4 adds read-first MVP Orchestra MCP routes: `GET /v1/mcp/readiness`, `GET /v1/mcp/tokens`, `POST /v1/mcp/tokens`, `POST /v1/mcp/tokens/:tokenId/revoke`, and `POST /v1/mcp`. MCP is disabled unless `MCP_ENABLED=true`. Tokens are hashed, revocable, scoped to explicit projects, and never listed with their raw secret. `POST /v1/mcp` supports JSON-RPC style `initialize`, `resources/list`, `resources/read`, `tools/list`, `tools/call`, `prompts/list`, and `prompts/get`. In MVP, MCP is local/team/internal only and read-only by default; manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams evidence are allowed by the MVP provider profile, while Gmail/Outlook/WhatsApp evidence is excluded unless `MVP_ENABLED_COMMUNICATION_PROVIDERS` explicitly enables those providers. The only controlled write is `orchestra.record_agent_run`, gated by both `MCP_ALLOW_CONTROLLED_WRITES=true` and token permission, and it can create Agent Run Memory evidence only. MCP cannot expose client MCP in MVP, execute agents, mutate Product Brain or Live Doc truth, accept/reject proposals, create accepted decisions, expose connector credentials, ingest GitHub PRs, scan repos, or perform drift detection.
## MVP Agent Quality and Drift Detection

Feature 11 Step 5 adds internal MVP routes:

- `POST /v1/projects/:projectId/agent-context-packs/:packId/quality-reports`
- `POST /v1/projects/:projectId/agent-context-packs/:packId/quality-reports/refresh`
- `GET /v1/projects/:projectId/agent-context-packs/:packId/quality-reports/latest`
- `GET /v1/projects/:projectId/agent-context-packs/:packId/quality-reports`
- `POST /v1/projects/:projectId/agent-runs/:runId/quality-reviews`
- `POST /v1/projects/:projectId/agent-runs/:runId/quality-reviews/refresh`
- `GET /v1/projects/:projectId/agent-runs/:runId/quality-reviews/latest`
- `GET /v1/projects/:projectId/agent-runs/:runId/quality-reviews`
- `GET /v1/projects/:projectId/agent-quality-reviews/pressure`
- `GET /v1/projects/:projectId/agent-quality-reviews/:reviewId`
- `GET /v1/projects/:projectId/agent-quality-reviews/:reviewId/findings`
- `POST /v1/projects/:projectId/agent-quality-reviews/:reviewId/archive`

## Feature 12 Step 1-2: Product Brain Agent Files

Feature 12 Step 1 adds internal MVP project-scoped Product Brain Agent File routes:

- `GET /v1/projects/:projectId/agent-files`
- `POST /v1/projects/:projectId/agent-files/file-sets`
- `GET /v1/projects/:projectId/agent-files/default`
- `POST /v1/projects/:projectId/agent-files/default/preview`
- `POST /v1/projects/:projectId/agent-files/default/generate`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId`
- `POST /v1/projects/:projectId/agent-files/file-sets/:fileSetId/preview`
- `POST /v1/projects/:projectId/agent-files/file-sets/:fileSetId/generate`
- `POST /v1/projects/:projectId/agent-files/file-sets/:fileSetId/refresh`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/staleness`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/diff`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/download`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/manifest`
- `POST /v1/projects/:projectId/agent-files/file-sets/:fileSetId/conflicts`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/files/:fileId/latest`
- `POST /v1/projects/:projectId/agent-files/file-sets/:fileSetId/sync-runs`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/sync-runs`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/sync-runs/:syncRunId`
- `PATCH /v1/projects/:projectId/agent-files/file-sets/:fileSetId/sync-runs/:syncRunId`
- `POST /v1/projects/:projectId/agent-files/file-sets/:fileSetId/archive`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/files/:fileId`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/files/:fileId/versions`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/files/:fileId/versions/:versionId`

The default MVP file set contains exactly seven Markdown projections: `AGENTS.md`, `ORCHESTRA_CONTEXT.md`, `docs/orchestra/PRODUCT_BRAIN.md`, `docs/orchestra/CODING_REQUIREMENTS.md`, `docs/orchestra/OPEN_QUESTIONS.md`, `docs/orchestra/AGENT_MEMORY.md`, and `docs/orchestra/DRIFT_AND_REVIEW.md`.

Preview returns all seven generated files with content hashes, citations/openTargets, limitations, warnings, stale-reason metadata, Product Brain/Live Doc version metadata, and `noRepoWrite: true`. Generate and refresh persist file versions inside Orchestra only. Step 2 staleness/diff/download/manifest/latest/conflict/sync-run APIs provide safe sync metadata and a JSON download bundle; they do not write to GitHub, commit files, open PRs, create a CLI binary, mutate Product Brain, mutate Live Doc, or accept/reject proposals. In MVP mode, manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams are allowed by default; Gmail/Outlook/WhatsApp evidence is excluded unless `MVP_ENABLED_COMMUNICATION_PROVIDERS` explicitly enables it.

Step 3 adds MVP-safe quality, drift, release-gate, GitHub readiness, and gated PR sync contract APIs:

- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/github-readiness`
- `POST /v1/projects/:projectId/agent-files/file-sets/:fileSetId/sync/github-pr`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/quality`
- `POST /v1/projects/:projectId/agent-files/file-sets/:fileSetId/quality/refresh`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/drift`
- `POST /v1/projects/:projectId/agent-files/file-sets/:fileSetId/drift/refresh`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/release-gate`
- `POST /v1/projects/:projectId/agent-files/file-sets/:fileSetId/release-gate/check`

`POST /sync/github-pr` accepts `{ dryRun, baseBranch, syncBranch, selectedFileIds, title, body, force }`. MVP PR sync is disabled or readiness-gated by default, never auto-merges, never writes code files, never pushes directly to protected branches, and filters disabled providers from file content, PR body, quality/drift reports, dashboard signals, and MCP output.

Responses include scores, score labels, recommendations, findings, matched/missing requirements, hallucinated assumptions, MVP-mode violations, risks, test/docs gaps, open questions, carry-forward notes, citations, openTargets, limitations, and warnings. The review-pressure endpoint also returns bounded counts for MVP-mode violations, test gaps, and docs gaps so dashboard cards can show operational pressure without loading full report bodies. All routes require active internal project membership and preserve MVP equal-access policy.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import` or `fireflies_ai`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Slack, ClickUp, Granola, and Microsoft Teams are read-first MVP evidence providers; Gmail/Outlook/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.

## Feature 13 GitHub Integration Foundation

GitHub routes are internal `/v1` routes for readiness, install URL/callback, installation/repository listing, project repository links, backfill, sync-run listing, user-link status/start/callback/revoke, and `POST /v1/webhooks/github`. They require authenticated non-client access except the signed webhook endpoint, enforce project/org scoping, and expose read-only status/warnings. Installation callbacks and repository linking verify GitHub App installation/repository metadata outside test mode before persistence. User identity callbacks accept direct GitHub IDs only in test mode; production user linking requires OAuth code exchange. Webhooks verify `X-Hub-Signature-256`, dedupe by delivery ID/event/installation, and also dedupe invalid-signature deliveries before processing. Backfill is read-only and pulls bounded repository metadata, branches, PRs, PR changed files, commits, commit changed files, PR reviews, and PR review comments into normalized engineering evidence. The contract intentionally excludes GitHub PR creation, comments, review requests, file writes, branch writes, deploy actions, auto-merge, Product Brain mutation, Live Doc mutation, accepted decisions, and proposal accept/reject actions.

## Feature 13 Part 2 Engineering Evidence Index

MVP Feature 13 Part 2 adds read-first internal APIs:

- `GET /v1/projects/:projectId/engineering-evidence`
- `GET /v1/projects/:projectId/engineering-evidence/:evidenceId`
- `POST /v1/projects/:projectId/engineering-evidence/refresh`
- `GET /v1/projects/:projectId/engineering-evidence/sources`
- `POST /v1/projects/:projectId/engineering-evidence/manual`
- `GET /v1/projects/:projectId/mock-real-registry`
- `POST /v1/projects/:projectId/mock-real-registry/refresh`
- `POST /v1/projects/:projectId/mock-real-registry/manual`
- `GET /v1/projects/:projectId/integration-seams`
- `POST /v1/projects/:projectId/integration-seams/refresh`
- `POST /v1/projects/:projectId/integration-seams/manual`
- `GET /v1/projects/:projectId/branch-deploy-truth`
- `POST /v1/projects/:projectId/branch-deploy-truth/refresh`
- `POST /v1/projects/:projectId/branch-deploy-truth/manual`
- `GET /v1/projects/:projectId/todo-fixme`
- `POST /v1/projects/:projectId/todo-fixme/refresh`

The refresh flow normalizes Part 1 GitHub evidence, Agent Run Memory, backend route registry evidence, and manual entries into provider-neutral engineering evidence. Foundation views expose Mock vs Real, Integration Seams, Branch & Deploy Truth, and TODO/FIXME inputs for future FDE screens. Responses include read-only/no-truth-mutation warnings, limitations, confidence, citations/openTargets, and source counts where available.

These routes are internal project routes and block client-token users. In `mvp-v0`, active internal project members may read safe evidence according to the MVP access profile, while setup/manual/refresh paths remain authenticated internal operations. Part 2 does not implement full Conflict Radar, Safe-to-Touch, Rationale Trace, final dashboard intelligence, GitHub writes, PR creation, comments, auto-merge, broad repo scanning, Product Brain mutation, Live Doc mutation, proposal acceptance/rejection, or accepted decisions.

## Feature 13 Part 3 FDE Readiness Intelligence

MVP Feature 13 Part 3 adds read-first internal APIs:

- `GET /v1/projects/:projectId/fde-readiness/conflicts`
- `POST /v1/projects/:projectId/fde-readiness/conflicts/refresh`
- `GET /v1/projects/:projectId/fde-readiness/safe-to-touch`
- `GET /v1/projects/:projectId/fde-readiness/safe-to-touch/file?filePath=...`
- `POST /v1/projects/:projectId/fde-readiness/safe-to-touch/refresh`
- `GET /v1/projects/:projectId/fde-readiness/duplicates`
- `POST /v1/projects/:projectId/fde-readiness/duplicates/refresh`
- `GET /v1/projects/:projectId/fde-readiness/live-working-map`
- `POST /v1/projects/:projectId/fde-readiness/live-working-map/refresh`
- `GET /v1/projects/:projectId/fde-readiness/rationale-traces`
- `POST /v1/projects/:projectId/fde-readiness/rationale-traces`
- `GET /v1/projects/:projectId/fde-readiness/rationale-traces/:traceId`
- `GET /v1/projects/:projectId/fde-readiness/decision-links`
- `POST /v1/projects/:projectId/fde-readiness/decision-links`
- `POST /v1/projects/:projectId/fde-readiness/refresh`

Responses include `projectId`, generated/refreshed timestamps, items, status, severity/confidence, evidence counts, citations/openTargets, limitations, warnings, and the read-only/no-truth-mutation notice. Conflict findings cover overlap, route collision, drift/TODO, branch/deploy mismatch, and agent overlap when backed by engineering evidence. Safe-to-Touch returns `green`, `yellow`, `red`, or `unknown`; `unknown` is required when evidence is insufficient. Rationale traces preserve hop confidence labels and may return partial/low-confidence traces rather than overclaiming.

These routes are internal project routes and block client-token users. In `mvp-v0`, Slack and ClickUp are allowed evidence providers by default; Gmail, Outlook, Teams, and WhatsApp are excluded unless a future MVP flag explicitly enables them. Part 3 does not implement the final full dashboard replacement, Context Snapshot Button, GitHub writes, PR creation, comments, auto-merge, deploy actions, true IDE presence, Product Brain mutation, Live Doc mutation, proposal acceptance/rejection, or accepted decision creation.

## Feature 13 Part 4 Main FDE Readiness Dashboard

The canonical project dashboard route is now readiness-first:

- `GET /v1/projects/:projectId/dashboard`

The response declares `dashboardKind: "fde_readiness"` and places `readinessSummary` before `operationalSummary` in the backend builder contract. Existing dashboard stats remain available under `operationalSummary` and are also retained in legacy top-level fields during the compatibility window. The readiness payload includes Mock vs Real Registry, Integration Seams, Conflict Radar, Safe-to-Touch Map, Live Working Map, Rationale Trace/Decision Log, blocked/waiting graph, Duplicate Work, Branch & Deploy Truth, Agent Activity, TODO/FIXME, Context Snapshot suggestions, citations, openTargets, limitations, and read-only warnings.

Supporting routes:

- `GET /v1/projects/:projectId/dashboard/readiness`
- `GET /v1/projects/:projectId/dashboard/mock-real`
- `GET /v1/projects/:projectId/dashboard/seams`
- `GET /v1/projects/:projectId/dashboard/conflicts`
- `GET /v1/projects/:projectId/dashboard/files/:filePath/safe-to-touch`
- `POST /v1/projects/:projectId/dashboard/context-snapshot`
- `GET /v1/projects/:projectId/dashboard/rationale-trace`
- `GET /v1/projects/:projectId/dashboard/branch-deploy-truth`
- `GET /v1/projects/:projectId/dashboard/agent-activity`
- `POST /v1/projects/:projectId/dashboard/refresh`

Context Snapshot is a dashboard-triggered Agent Context Pack. It accepts `targetType`, `targetRef`, optional `taskPrompt`, `audience`, `detailLevel`, branch/profile context, related-evidence preference, and client-safe/internal mode. It creates derived context only; it does not execute external agents, write files, write GitHub, mutate Product Brain, mutate Live Doc, or accept/reject proposals.

In `mvp-v0`, the dashboard is internal and MVP-safe. Manual import, Fireflies, Slack, ClickUp, and Granola evidence are allowed by default, GitHub evidence remains read-only engineering evidence when enabled, and hidden providers are excluded without leaking provider details. MCP readiness tools are read-only where MCP is enabled. Product Brain Agent Files may include Engineering Readiness projection lines, but generated files remain projections rather than Product Brain truth. Part 4 stores no raw GitHub tokens, private keys, webhook secrets, OAuth secrets, MCP tokens, provider credentials, or full unbounded repository contents.

## Beta API Surface

The mvp-beta-beta branch exposes Project Memory, Socrates document-memory ask, and VS Code connector APIs only. Provider, communication, dashboard, Live Doc mutation, GitHub/FDE, agent, MCP product, finance, calendar, and client portal routes return feature_disabled_in_beta when ORCHESTRA_PROFILE=mvp_beta.

VS Code connector endpoints:
- POST /v1/projects/:projectId/editor-connectors/vscode/pairings
- GET /v1/projects/:projectId/editor-connectors/vscode/status
- POST /v1/editor-connectors/vscode/exchange
- POST /v1/editor-connectors/vscode/socrates/ask
- POST /v1/projects/:projectId/editor-connectors/vscode/revoke

Socrates beta endpoint:
- POST /v1/projects/:projectId/socrates/beta/ask

Project Memory uses the existing /v1/projects/:projectId/documents routes with beta PDF/DOCX-only upload restrictions.
