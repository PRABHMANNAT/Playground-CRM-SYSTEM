# Orchestra — Frontend Integration API Reference

> **Source of truth**: This document was built from the actual route files, Zod schemas, and service types in the codebase. Where docs and code disagreed, code wins. Known doc drift is called out explicitly in [Section 10](#10-known-implementation-caveats).

---

## Table of Contents

1. [Backend Overview](#1-backend-overview)
2. [Role and Auth Summary](#2-role-and-auth-summary)
3. [Global Integration Conventions](#3-global-integration-conventions)
4. [Route Groups](#4-route-groups)
   - [4.1 Health / Metrics](#41-health--metrics)
   - [4.2 Auth](#42-auth)
   - [4.3 Projects and Membership](#43-projects-and-membership)
   - [4.4 Documents / Live Doc Viewer](#44-documents--live-doc-viewer)
   - [4.5 Product Brain](#45-product-brain)
   - [4.6 Change Proposals](#46-change-proposals)
   - [4.7 Socrates](#47-socrates)
   - [4.8 Dashboard](#48-dashboard)
   - [4.9 Communication Connectors](#49-communication-connectors)
   - [4.10 Communication Evidence and Intelligence](#410-communication-evidence-and-intelligence)
   - [4.11 OAuth Callbacks (public)](#411-oauth-callbacks-public)
   - [4.12 Webhooks (public)](#412-webhooks-public)
   - [4.13 Project Ops](#413-project-ops)
5. [SSE / Streaming Contract](#5-sse--streaming-contract)
6. [Open-Target and Citation Contract](#6-open-target-and-citation-contract)
7. [Page-to-Endpoint Mapping](#7-page-to-endpoint-mapping)
8. [Enum Reference](#8-enum-reference)
9. [Standard Response and Error Envelopes](#9-standard-response-and-error-envelopes)
10. [Known Implementation Caveats](#10-known-implementation-caveats)
11. [Suggested Frontend Integration Order](#11-suggested-frontend-integration-order)

---

## 1. Backend Overview

MVP release proof is documented in [MVP_SMOKE.md](MVP_SMOKE.md). `smoke:mvp:dry-run` and `smoke:mvp:mock` are diagnostics; `smoke:mvp:http` is the staging MVP proof only when it executes real deployed API calls and passes all required semantic assertions. The MVP route groups are the same `/v1` backend routes with `MVP_MODE=true` policy behavior.

### Product surfaces

| Surface | Description |
|---|---|
| **Dashboard** | Org-wide and project-level awareness (brain freshness, change pressure, team workload, communication summary) |
| **Product Brain** | Versioned current-truth engine — brain graph + product brain artifact |
| **Live Doc Viewer** | Evidence-first doc reading with change markers, citation highlights, and message-source links |
| **Socrates** | Page-aware citation-first copilot (SSE streaming, citations, open-targets) |
| **Communication layer** | Provider-agnostic normalized messages, connector management, insight classification, proposal generation |
| **Project Ops extension** | Manual-first meetings, deadlines, project financial summary, and subscriptions |

### Base URL

All API routes are versioned under `/v1`.

```
https://your-host/v1/...
```

Non-versioned utility routes:
- `GET /health` — liveness probe (public)
- `GET /metrics` — Prometheus metrics (optional token auth)

### Auth model

JWT Bearer tokens, verified on every authenticated route via `@fastify/jwt`, then revalidated against the current active `users` row before service dispatch. Stale access-token role claims do not override current database roles.

### Response convention

Every route (except SSE and webhooks) returns:

```json
{
  "data": { ... },
  "meta": { ... } or null,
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
    "message": "Validation error",
    "details": { ... }
  }
}
```

### Security headers and rate limits

The backend sends generic HTTP hardening headers via `@fastify/helmet` and applies `@fastify/rate-limit` globally. Production requires both `SECURITY_HEADERS_ENABLED=true` and `RATE_LIMIT_ENABLED=true`.

Higher-risk public routes use stricter profiles:
- auth signup/login/refresh: `AUTH_RATE_LIMIT_*`
- tokenized client portal: `CLIENT_RATE_LIMIT_*`
- provider webhooks: `WEBHOOK_RATE_LIMIT_*`
- document upload: `UPLOAD_RATE_LIMIT_*`
- Socrates SSE stream: `SOCRATES_STREAM_RATE_LIMIT_*`

When a limit is exceeded, the API returns HTTP `429` with `error.code="rate_limited"`. Frontend clients should surface a retry message and honor the `retry-after` header/window instead of retrying immediately.

### ID convention

All entity IDs are **UUID v4** strings.

### Timestamp convention

All timestamps are **ISO 8601 UTC** strings (`2026-04-21T12:00:00.000Z`).

### Pagination

Two patterns are used:

| Pattern | Used by |
|---|---|
| **Offset-based** (`page` + `pageSize`) | Documents, search results |
| **Cursor-based** (`cursor` + `limit`) | Communications timeline, threads, message insights |

Details in [Section 3](#3-global-integration-conventions).

---

## 2. Role and Auth Summary

### Role families

| Role | Who | Authority |
|---|---|---|
| `manager` | PM, CEO, CTO, managers | Full project control, truth governance, connector management |
| `dev` | Engineers, technical contributors | Broad read, no truth-write authority |
| `client` | External stakeholders | Filtered read-only through tokenized client portal routes |

The role is stored as `workspaceRoleDefault` in the JWT payload, but the backend authorizes with the current active database user on every authenticated request.

### JWT payload shape

```json
{
  "userId": "uuid",
  "orgId": "uuid",
  "workspaceRoleDefault": "manager" | "dev" | "client",
  "globalRole": "owner" | "admin" | "member"
}
```

### Route-level auth requirements summary

| Route group | Manager | Dev | Client |
|---|---|---|---|
| `/v1/auth/*` | Public / self | Public / self | Public / self |
| `GET /v1/projects` | Yes | Yes | No |
| `POST /v1/projects` | Yes | No | No |
| `GET /v1/projects/:id/members` | Yes | Yes (project member) | No |
| `POST/PATCH /v1/projects/:id/members*` | Yes (project manager) | No | No |
| `/v1/projects/:id/documents/*` | Yes | Yes (project member) | No internal access; use tokenized client routes |
| `POST .../reprocess` | Yes | No | No |
| `/v1/projects/:id/brain/*` | Yes | Yes (read) | No |
| `POST .../brain/rebuild` | Yes | No | No |
| `GET /v1/projects/:id/change-proposals` | Yes | Yes | No |
| `POST/accept/reject change-proposals` | Yes | No | No |
| `/v1/projects/:id/socrates/*` | Yes | Yes | No |
| `GET /v1/dashboard/general` | Yes | No | No |
| `GET /v1/projects/:id/dashboard` | Yes | Yes (assigned project member, no force refresh) | No |
| `POST .../dashboard/refresh` | Yes | No | No |
| `GET /v1/projects/:id/connectors*` | Yes | Yes (read) | No |
| connector update/connect/sync/revoke | Yes | No | No |
| `GET /v1/projects/:id/audit-events` | Yes | No | No |
| `/v1/projects/:id/communications/import` | Yes | No | No |
| `GET /v1/projects/:id/message-insights*` | Yes | Yes | No |
| message insight ignore/create-proposal/classify | Yes | No | No |
| `/v1/projects/:id/threads/*` | Yes | Yes | No |
| `/v1/projects/:id/client-shares*` | Yes | No | No |
| `/v1/client/:token/*` | Tokenized projection only | Tokenized projection only | Tokenized projection only |

Internal product route groups use `internalAuthGuard`: authenticated users with `workspaceRoleDefault="client"` are rejected before service dispatch with `403 client_internal_access_forbidden`. Client-facing access is only through tokenized `/v1/client/:token/*` projections.
| `/v1/projects/:id/messages/*` | Yes | Yes | No |
| `/v1/oauth/*` | Public | Public | Public |
| `/v1/webhooks/*` | Public | Public | Public |

---

## 3. Global Integration Conventions

### Auth header

```
Authorization: Bearer <accessToken>
```

Send on every authenticated request. Token is verified with `@fastify/jwt`.

### Content-Type

- JSON requests: `Content-Type: application/json`
- File uploads: `Content-Type: multipart/form-data` (let the browser set boundary)
- SSE stream: Accept `text/event-stream` on the client

### Standard JSON request headers

```
Authorization: Bearer <accessToken>
Content-Type: application/json
Accept: application/json
```

### Offset pagination (Documents)

**Query params:**

| Param | Type | Default | Max |
|---|---|---|---|
| `page` | integer ≥ 1 | 1 | — |
| `pageSize` | integer ≥ 1 | 25 | 200 |

**Response meta:**

```json
{
  "page": 1,
  "pageSize": 25,
  "totalCount": 120,
  "totalPages": 5,
  "hasMore": true
}
```

### Cursor pagination (Communications)

**Query params:**

| Param | Type | Default | Max |
|---|---|---|---|
| `cursor` | opaque string | — | — |
| `limit` | integer ≥ 1 | 25 | 100 |

**Response meta:**

```json
{
  "hasMore": true,
  "nextCursor": "eyJpZCI6Inh4eCJ9"
}
```

Pass `nextCursor` as the `cursor` param on the next request. When `hasMore` is `false`, you are at the end.

### Error envelope

```json
{
  "data": null,
  "meta": null,
  "error": {
    "code": "validation_error",
    "message": "Validation error",
    "details": {
      "formErrors": [],
      "fieldErrors": {
        "email": ["Invalid email"]
      }
    }
  }
}
```

**Known error codes:**

| Code | HTTP | Meaning |
|---|---|---|
| `validation_error` | 400 | Zod schema failure — `details` contains flattened Zod errors |
| `user_exists` | 409 | Signup with existing email |
| `invalid_credentials` | 401 | Login failed |
| `forbidden` | 403 | Role/permission denied |
| `internal_error` | 500 | Unhandled exception |
| AppError with custom code | varies | Service-level errors |

### File upload

- Route: `POST /v1/projects/:projectId/documents/upload`
- Max file size: controlled by `MAX_FILE_SIZE_BYTES` (default **100 MB**, enforced by `@fastify/multipart`)
- Accepts both `multipart/form-data` (file) and `application/json` (pasted text)
- Returns immediately with `status: "pending"` — parsing is async

### SSE streaming

- Route: `POST /v1/projects/:projectId/socrates/sessions/:sessionId/messages/stream`
- Does NOT follow the standard JSON envelope
- Response is `text/event-stream`
- See [Section 5](#5-sse--streaming-contract) for full details

---

## 4. Route Groups

---

### 4.1 Health / Metrics

---

#### `GET /health`

**Purpose:** Liveness probe.

**Auth:** Public, but gated by backend `SIGNUP_MODE`.

**Response:**

```json
{
  "ok": true,
  "timestamp": "2026-04-21T12:00:00.000Z"
}
```

---

#### `GET /metrics`

**Purpose:** Prometheus metrics endpoint.

**Auth:** Public in local/test only when `METRICS_TOKEN` is unset. Production env validation requires a strong `METRICS_TOKEN`; callers must send `x-metrics-token: <token>`.

**Response:** `text/plain; version=0.0.4` (Prometheus format)

**Error cases:**
- `403 Forbidden` if token is configured and missing/wrong

---

### 4.2 Auth

All auth routes are prefixed `/v1/auth/`.

---

#### `POST /v1/auth/signup`

**Purpose:** Register a new user and organization.

**Auth:** Public

**Request body:**

```json
{
  "orgName": "Acme Corp",
  "email": "pm@acme.com",
  "password": "minimum8chars",
  "displayName": "Alice"
}
```

| Field | Type | Rules |
|---|---|---|
| `orgName` | string | min 2 chars |
| `email` | string | valid email |
| `password` | string | min 8 chars |
| `displayName` | string | min 2 chars |

**Response:**

```json
{
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "user": {
      "id": "uuid",
      "orgId": "uuid",
      "email": "pm@acme.com",
      "displayName": "Alice",
      "globalRole": "owner",
      "workspaceRoleDefault": "manager"
    }
  },
  "meta": null,
  "error": null
}
```

**Error cases:**
- `400 validation_error` — invalid fields
- `403 signup_disabled` — public signup is disabled
- `403 signup_invite_required` — `SIGNUP_MODE=invite_only` and email domain is not allowed
- `409 user_exists` — email already registered

Backend canonicalizes signup/login email addresses with trim + lowercase before policy checks and lookup.

**Frontend integration notes:**
- Store both tokens. Use `accessToken` for API calls, `refreshToken` for token renewal.
- On signup, redirect to project creation or dashboard.
- Production must not assume open public signup. Hide or disable the signup form unless deployment policy sets `SIGNUP_MODE=open`; for invite-only deployments, show approved-domain/invitation messaging on `signup_invite_required`.

---

#### `POST /v1/auth/login`

**Purpose:** Authenticate and get tokens.

**Auth:** Public

**Request body:**

```json
{
  "email": "pm@acme.com",
  "password": "minimum8chars"
}
```

**Response:** Same shape as signup.

**Error cases:**
- `400 validation_error`
- `401 invalid_credentials`

---

#### `POST /v1/auth/refresh`

**Purpose:** Refresh access token using refresh token.

**Auth:** Public

**Request body:**

```json
{
  "refreshToken": "eyJ..."
}
```

**Response:**

```json
{
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  },
  "meta": null,
  "error": null
}
```

**Frontend integration notes:**
- Call this when you receive a `401` on any authenticated route.
- On success, replace stored tokens and retry the original request.

---

#### `POST /v1/auth/logout`

**Purpose:** Invalidate refresh token.

**Auth:** Bearer token required

**Request body:**

```json
{
  "refreshToken": "eyJ..."
}
```

**Response:**

```json
{
  "data": { "ok": true },
  "meta": null,
  "error": null
}
```

---

#### `GET /v1/auth/me`

**Purpose:** Get the current authenticated user's profile.

**Auth:** Bearer token required

**Response:**

```json
{
  "data": {
    "id": "uuid",
    "orgId": "uuid",
    "email": "pm@acme.com",
    "displayName": "Alice",
    "globalRole": "owner",
    "workspaceRoleDefault": "manager"
  },
  "meta": null,
  "error": null
}
```

---

### 4.3 Projects and Membership

---

#### `POST /v1/projects`

**Purpose:** Create a new project in the authenticated user's org.

**Auth:** Bearer token, **manager only**

**Request body:**

```json
{
  "name": "Client Portal v2",
  "description": "Rebuild of the client portal",
  "previewUrl": "https://preview.example.com"
}
```

| Field | Type | Rules |
|---|---|---|
| `name` | string | min 2 chars, required |
| `description` | string | optional, nullable |
| `previewUrl` | string (URL) | optional, nullable |

**Response:**

```json
{
  "data": {
    "id": "uuid",
    "orgId": "uuid",
    "name": "Client Portal v2",
    "slug": "client-portal-v2",
    "description": "...",
    "previewUrl": null,
    "status": "active",
    "createdAt": "2026-04-21T12:00:00.000Z"
  },
  "meta": null,
  "error": null
}
```

**Error cases:**
- `403 forbidden` — not a manager

---

#### `GET /v1/projects`

**Purpose:** List all projects the user has access to within their org.

**Auth:** Bearer token

**Response:**

```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Client Portal v2",
      "slug": "client-portal-v2",
      "status": "active",
      ...
    }
  ],
  "meta": null,
  "error": null
}
```

---

#### `GET /v1/projects/:projectId`

**Purpose:** Get a single project's details.

**Auth:** Bearer token, manager/dev project member

**Path params:**

| Param | Type |
|---|---|
| `projectId` | UUID |

**Response:** Single project object (same shape as list item).

**Error cases:**
- `403 forbidden` — not a project member
- `404` — project not found

---

#### `GET /v1/projects/:projectId/members`

**Purpose:** List all members of a project.

**Auth:** Bearer token, manager/dev project member

**Path params:**

| Param | Type |
|---|---|
| `projectId` | UUID |

**Response:**

```json
{
  "data": {
    "members": [
      {
        "id": "uuid",
        "projectId": "uuid",
        "userId": "uuid",
        "projectRole": "manager",
        "roleInProject": "Product Manager",
        "allocationPercent": 100,
        "weeklyCapacityHours": 40,
        "isActive": true,
        "joinedAt": "2026-01-01T00:00:00.000Z",
        "updatedAt": "2026-01-01T00:00:00.000Z",
        "user": {
          "id": "uuid",
          "email": "alice@example.com",
          "displayName": "Alice",
          "jobTitle": "Product Manager",
          "isActive": true
        }
      }
    ],
    "summary": {
      "headcount": 1,
      "roleSummary": { "manager": 1 }
    }
  },
  "meta": null,
  "error": null
}
```

**Frontend integration notes:**
- Use this to build the team panel on the project dashboard.
- `projectRole` is `"manager"` | `"dev"` | `"client"`.
- User sub-objects are backend-sanitized; `passwordHash`, `globalRole`, `workspaceRoleDefault`, refresh-token data, and other internal auth fields are never returned.

#### `POST /v1/projects/:projectId/members`

**Purpose:** Add or reactivate an existing same-org user as a project member.

**Auth:** Bearer token, active project manager for `projectId`

**Request:**

```json
{
  "email": "dev@example.com",
  "projectRole": "dev",
  "roleInProject": "Backend Engineer",
  "allocationPercent": 80,
  "weeklyCapacityHours": 32
}
```

**Behavior:**
- user must already exist in the same org
- membership is upserted by `(projectId, userId)`
- inactive membership is reactivated
- response returns the sanitized member payload shown in `GET /members`
- dashboard refresh is queued

---

#### `PATCH /v1/projects/:projectId/members/:memberId`

**Purpose:** Update project role, active state, role label, allocation, or weekly capacity.

**Auth:** Bearer token, active project manager for `projectId`

**Request:**

```json
{
  "projectRole": "dev",
  "roleInProject": "API Lead",
  "allocationPercent": 50,
  "weeklyCapacityHours": 20,
  "isActive": true
}
```

**Behavior:**
- at least one field is required
- `memberId` must belong to `projectId`
- final active project manager cannot be deactivated or demoted
- response returns the sanitized member payload shown in `GET /members`
- dashboard refresh is queued

---

### 4.4 Documents / Live Doc Viewer

---

#### `POST /v1/projects/:projectId/documents/upload`

**Purpose:** Upload a document file or paste raw text for parsing and ingestion.

**Auth:** Bearer token

**Path params:**

| Param | Type |
|---|---|
| `projectId` | UUID |

**Option A — File upload (multipart/form-data):**

| Form field | Type | Default | Notes |
|---|---|---|---|
| `file` | binary | — | Required. Max `MAX_FILE_SIZE_BYTES` (default 100 MB) |
| `kind` | string | `"other"` | See enum below |
| `title` | string | filename | Min 2 chars if provided |
| `visibility` | string | `"internal"` | `"internal"` or `"shared_with_client"` |
| `sourceLabel` | string | — | Optional label |

**Option B — Pasted text (application/json):**

```json
{
  "kind": "prd",
  "title": "Client Portal PRD",
  "visibility": "internal",
  "sourceLabel": "Google Docs export",
  "pastedText": "# Feature Overview\n..."
}
```

**Document `kind` enum:**

`"prd"` | `"srs"` | `"meeting_note"` | `"call_note"` | `"reference"` | `"internal_note"` | `"other"`

**Response (immediate — parsing is async):**

```json
{
  "data": {
    "documentId": "uuid",
    "documentVersionId": "uuid",
    "status": "pending"
  },
  "meta": null,
  "error": null
}
```

**Document status lifecycle:** `pending` → `processing` → `ready` | `partial` | `failed`

**Error cases:**
- `400 validation_error` — missing file or invalid metadata
- `403 forbidden` — not a project member

**Frontend integration notes:**
- Upload returns immediately. Poll `GET /v1/projects/:projectId/documents/:documentId` to watch `status` until `"ready"` or `"failed"`.
- For the pasted text case, send `Content-Type: application/json`.
- The file upload case requires multipart — let the browser construct the boundary.

---

#### `GET /v1/projects/:projectId/documents`

**Purpose:** List all documents in a project.

**Auth:** Bearer token, manager/dev project member

**Path params:** `projectId` (UUID)

**Query params:**

| Param | Type | Default | Max |
|---|---|---|---|
| `page` | integer | 1 | — |
| `pageSize` | integer | 25 | 200 |

**Response:**

```json
{
  "data": [
    {
      "id": "uuid",
      "title": "Client Portal PRD",
      "kind": "prd",
      "visibility": "internal",
      "status": "ready",
      "currentVersionId": "uuid",
      "processedAt": "2026-04-21T12:00:00.000Z",
      "createdAt": "2026-04-21T10:00:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 25,
    "totalCount": 8,
    "totalPages": 1,
    "hasMore": false
  },
  "error": null
}
```

---

#### `GET /v1/projects/:projectId/documents/:documentId`

**Purpose:** Get a single document's metadata.

**Auth:** Bearer token, manager/dev project member. Client project roles and tokenized client routes cannot access internal communication evidence.

**Path params:** `projectId` (UUID), `documentId` (UUID)

**Response:** Single document object (same shape as list item with full fields).

---

#### `GET /v1/projects/:projectId/documents/:documentId/view`

**Purpose:** Get the full viewer payload — paginated sections, change markers, citation highlights, message refs, and current-truth overlays for a document version.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID), `documentId` (UUID)

**Query params:**

| Param | Type | Notes |
|---|---|---|
| `versionId` | UUID | Optional. Defaults to current version |
| `page` | integer | Optional. Page number for section pagination |
| `pageSize` | integer | Optional. Sections per page, max 200 |
| `anchorId` | string | Optional. Jump to specific anchor |
| `sectionId` | UUID | Optional. Jump to specific section |
| `chunkId` | UUID | Optional. Jump to specific chunk |
| `highlightCitationId` | UUID | Optional. Highlight a specific citation |

> **Constraint:** `anchorId`, `sectionId`, and `chunkId` are mutually exclusive — provide at most one.
> Default opens require the document's current version to be `ready` or `partial`. If the current version is `pending`, `processing`, or `failed`, the backend returns `409 document_version_not_viewable` instead of falling back to an older parsed version.
> `highlightCitationId` must resolve to the same current parsed version and matching parse revision.

**Response:**

```json
{
  "data": {
    "document": {
      "id": "uuid",
      "title": "Client Portal PRD",
      "kind": "prd",
      "visibility": "internal",
      "updatedAt": "2026-04-21T12:00:00.000Z"
    },
    "version": {
      "id": "uuid",
      "versionNumber": 1,
      "status": "ready",
      "processedAt": "2026-04-21T12:00:00.000Z"
    },
    "sections": [
      {
        "sectionId": "uuid",
        "anchorId": "auth-requirements",
        "citationLabel": "§ 2.1",
        "pageNumber": 3,
        "headingPath": ["Authentication", "Requirements"],
        "orderIndex": 5,
        "text": "The system must support...",
        "changeMarkers": [
          {
            "changeProposalId": "uuid",
            "proposalType": "requirement_change",
            "status": "accepted",
            "acceptedAt": "2026-04-21T12:00:00.000Z",
            "acceptedBy": "uuid",
            "title": "Add SSO requirement",
            "summary": "SSO must be supported via SAML 2.0",
            "decisionRecordId": null,
            "linkedBrainNodeIds": ["uuid"],
            "linkedThreadIds": ["uuid"],
            "linkedMessageRefs": [
              {
                "type": "message",
                "id": "uuid",
                "senderLabel": "Alice",
                "sentAt": "2026-04-20T09:00:00.000Z",
                "threadId": "uuid"
              }
            ]
          }
        ],
        "linkedDecisionIds": ["uuid"],
        "linkedMessageRefs": [],
        "hasCurrentTruthOverlay": true,
        "currentTruthSummary": ["SSO is now required per accepted change"]
      }
    ],
    "selected": {
      "source": "anchor",
      "documentId": "uuid",
      "documentVersionId": "uuid",
      "sectionId": "uuid",
      "anchorId": "auth-requirements",
      "pageNumber": 3,
      "chunkId": null
    },
    "highlight": {
      "citationId": "uuid",
      "citationType": "document_section",
      "refId": "uuid",
      "sectionId": "uuid",
      "anchorId": "auth-requirements",
      "pageNumber": 3,
      "chunkId": null,
      "citationLabel": "§ 2.1",
      "openTarget": {
        "targetType": "document_section",
        "targetRef": {
          "documentId": "uuid",
          "documentVersionId": "uuid",
          "anchorId": "auth-requirements",
          "pageNumber": 3
        }
      }
    },
    "meta": {
      "page": 1,
      "pageSize": 25,
      "totalCount": 42,
      "totalPages": 2,
      "hasMore": true
    }
  },
  "meta": null,
  "error": null
}
```

**Role filtering:**
- `linkedMessageRefs` inside `changeMarkers` are filtered for clients (not returned when a client-safe projection is used in future)
- `currentTruthSummary` and `hasCurrentTruthOverlay` are always present for manager/dev

**Frontend integration notes:**
- On initial load, call without jump params to get the first page of sections.
- When a user clicks a section in the doc, use `sectionId` or `anchorId` to scroll to it and pass those params to get the target context.
- When Socrates returns a `document_section` open-target, use `anchorId` from the target ref as the `anchorId` query param.
- When Socrates returns a citation with `highlightCitationId`, pass it as `highlightCitationId` to illuminate the cited chunk.
- Poll document status from `GET .../documents/:documentId` before opening the viewer — don't open a `pending`, `processing`, or `failed` doc.
- Provider-deleted messages are excluded from `linkedMessageRefs`.

**Related surfaces:** `doc_viewer`

---

#### `GET /v1/projects/:projectId/documents/:documentId/anchors/:anchorId`

**Purpose:** Get the open-target bundle for a specific anchor — use this when navigating directly to a section from a citation or open-target link.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID), `documentId` (UUID), `anchorId` (string, min 1)

**Query params:**

| Param | Type | Notes |
|---|---|---|
| `versionId` | UUID | Optional |
| `highlightCitationId` | UUID | Optional |

**Response:**

```json
{
  "data": {
    "section": { ... },
    "changeMarkers": [...],
    "linkedMessageRefs": [...],
    "openTarget": {
      "targetType": "document_section",
      "targetRef": {
        "documentId": "uuid",
        "documentVersionId": "uuid",
        "anchorId": "auth-requirements",
        "pageNumber": 3
      }
    }
  },
  "meta": null,
  "error": null
}
```

**Frontend integration notes:**
- Use this to resolve a Socrates `document_section` open-target before navigating — it gives the resolved section data and scroll position.

---

#### `GET /v1/projects/:projectId/documents/:documentId/search`

**Purpose:** Full-text search within a document's sections.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID), `documentId` (UUID)

**Query params:**

| Param | Type | Default | Max |
|---|---|---|---|
| `q` | string (min 1, trimmed) | — | — |
| `versionId` | UUID | current version | — |
| `limit` | integer | 20 | 50 |

**Response:**

```json
{
  "data": [
    {
      "sectionId": "uuid",
      "anchorId": "auth-requirements",
      "citationLabel": "§ 2.1",
      "headingPath": ["Authentication", "Requirements"],
      "pageNumber": 3,
      "excerpt": "...The system must support SSO via...",
      "score": 0.92,
      "openTarget": {
        "targetType": "document_section",
        "targetRef": {
          "documentId": "uuid",
          "documentVersionId": "uuid",
          "anchorId": "auth-requirements",
          "pageNumber": 3
        }
      }
    }
  ],
  "meta": {
    "query": "SSO",
    "limit": 20,
    "count": 3
  },
  "error": null
}
```

**Frontend integration notes:**
- Use for in-document search UI. Results include a backend-built `document_section` `openTarget`; pass that target to the viewer instead of inventing navigation from raw ids.

---

#### `GET /v1/projects/:projectId/documents/:documentId/anchors/:anchorId/provenance`

**Purpose:** Get the full provenance bundle for an anchor — source messages, accepted changes, decisions, and brain-node links for a specific section.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID), `documentId` (UUID), `anchorId` (string)

**Query params:** `versionId?` (UUID), `highlightCitationId?` (UUID)

**Response:** Provenance bundle with `changeMarkers`, `linkedMessageRefs`, `linkedDecisionIds`, and `brainNodeLinks` for the anchor.

**Frontend integration notes:**
- Call this when a user clicks a section in the viewer and wants to see "where did this come from?"
- This is the backend for the "Mannan feature" — text click → source evidence panel.

**Related surfaces:** `doc_viewer`

---

#### `POST /v1/projects/:projectId/documents/:documentId/reprocess`

**Purpose:** Re-trigger parsing and ingestion for a document (e.g., after a parse failure).

**Auth:** Bearer token, **manager only**

**Path params:** `projectId` (UUID), `documentId` (UUID)

**Request body:** None

**Response:**

```json
{
  "data": {
    "documentVersionId": "uuid",
    "status": "processing"
  },
  "meta": null,
  "error": null
}
```

**Error cases:**
- `403 forbidden` — not a manager

---

### 4.5 Product Brain

---

#### `POST /v1/projects/:projectId/brain/rebuild`

**Purpose:** Trigger a full rebuild of the Product Brain (Source Package → Clarified Brief → Brain Graph → Product Brain).

**Auth:** Bearer token, **manager only**

**Path params:** `projectId` (UUID)

**Request body:** None

**Response:**

```json
{
  "data": {
    "jobId": "...",
    "status": "queued"
  },
  "meta": null,
  "error": null
}
```

**Error cases:**
- `403 forbidden` — not a manager

**Frontend integration notes:**
- Rebuild is async. After triggering, poll `GET .../brain/current` until `status` changes.
- Trigger a dashboard refresh after rebuild completes.

---

#### `GET /v1/projects/:projectId/brain/current`

**Purpose:** Get the current accepted Product Brain artifact with summary, key flows, constraints, and decisions.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID)

**Response:**

```json
{
  "data": {
    "id": "uuid",
    "projectId": "uuid",
    "artifactType": "product_brain",
    "status": "accepted",
    "versionNumber": 3,
    "acceptedAt": "2026-04-21T12:00:00.000Z",
    "acceptedBy": "uuid",
    "content": {
      "summary": "A client portal for...",
      "keyFlows": [...],
      "constraints": [...],
      "integrations": [...],
      "unresolvedAreas": [...],
      "acceptedChangesSummary": [...],
      "decisionsSummary": [...]
    },
    "sourceVersionIds": ["uuid"]
  },
  "meta": null,
  "error": null
}
```

**Frontend integration notes:**
- Use this for the `brain_overview` page.
- `versionNumber` increments on every accepted change proposal.
- If `status` is not `"accepted"`, a rebuild may be in progress.

**Related surfaces:** `brain_overview`

---

#### `GET /v1/projects/:projectId/brain/versions`

**Purpose:** Get the version history of Product Brain artifacts.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID)

**Response:**

```json
{
  "data": [
    {
      "id": "uuid",
      "versionNumber": 3,
      "status": "accepted",
      "acceptedAt": "2026-04-21T12:00:00.000Z",
      "acceptedBy": "uuid"
    },
    {
      "id": "uuid",
      "versionNumber": 2,
      "status": "superseded",
      "acceptedAt": "2026-04-10T10:00:00.000Z",
      "acceptedBy": "uuid"
    }
  ],
  "meta": null,
  "error": null
}
```

**Frontend integration notes:**
- Use for the version history panel in brain overview.
- Only one version will have `status: "accepted"` at any time.

---

#### `GET /v1/projects/:projectId/brain/graph/current`

**Purpose:** Get the current Brain Graph — nodes, edges, categories, and critical paths.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID)

**Response:**

```json
{
  "data": {
    "id": "uuid",
    "versionNumber": 3,
    "nodes": [
      {
        "id": "uuid",
        "nodeKey": "auth-module",
        "label": "Authentication",
        "nodeType": "module",
        "status": "active",
        "priority": "high",
        "description": "Handles user auth and SSO",
        "linkedDocumentSectionIds": ["uuid"],
        "linkedMessageIds": []
      }
    ],
    "edges": [
      {
        "id": "uuid",
        "sourceNodeId": "uuid",
        "targetNodeId": "uuid",
        "edgeType": "depends_on",
        "label": null
      }
    ],
    "criticalPaths": [["uuid", "uuid", "uuid"]],
    "categories": ["module", "flow", "constraint"]
  },
  "meta": null,
  "error": null
}
```

**Node types:** `"module"` | `"flow"` | `"constraint"` | `"integration"` | `"decision"` | `"unknown"` | `"source_cluster"`

**Node status:** `"active"` | `"unresolved"` | `"changed"` | `"deprecated"`

**Node priority:** `"high"` | `"medium"` | `"low"` | `null`

**Edge types:** `"depends_on"` | `"relates_to"` | `"changed_by"` | `"supported_by"` | `"references"`

**Frontend integration notes:**
- Use `nodes` and `edges` to render the graph canvas.
- `status: "changed"` or `"unresolved"` nodes should be visually highlighted.
- `linkedDocumentSectionIds` lets you build "open source doc" actions from a node.
- When user selects a node, pass `selectedRefType: "brain_node"` + `selectedRefId: nodeId` to Socrates context patch.

**Related surfaces:** `brain_graph`

---

### 4.6 Change Proposals

---

#### `GET /v1/projects/:projectId/change-proposals`

**Purpose:** List all change proposals for a project.

**Auth:** Bearer token, **manager or dev**

**Path params:** `projectId` (UUID)

**Response:**

```json
{
  "data": [
    {
      "id": "uuid",
      "projectId": "uuid",
      "title": "Add SSO requirement",
      "summary": "SSO must be supported via SAML 2.0",
      "proposalType": "requirement_change",
      "status": "needs_review",
      "sourceMessageCount": 1,
      "acceptedBy": null,
      "acceptedAt": null,
      "rejectedBy": null,
      "rejectedAt": null,
      "acceptedBrainVersionId": null,
      "createdAt": "2026-04-21T12:00:00.000Z",
      "links": [
        {
          "linkType": "document_section",
          "linkRefId": "uuid",
          "relationship": "affected"
        },
        {
          "linkType": "brain_node",
          "linkRefId": "uuid",
          "relationship": "affected"
        },
        {
          "linkType": "message",
          "linkRefId": "uuid",
          "relationship": "source"
        }
      ]
    }
  ],
  "meta": null,
  "error": null
}
```

**Proposal status values:** `"needs_review"` | `"accepted"` | `"rejected"` | `"superseded"`

**Proposal type values:** `"requirement_change"` | `"decision_change"` | `"clarification"` | `"contradiction_resolution"`

**Error cases:**
- `403 forbidden` — client role

---

#### `POST /v1/projects/:projectId/change-proposals`

**Purpose:** Manually create a change proposal.

**Auth:** Bearer token, **manager only**

**Path params:** `projectId` (UUID)

**Request body:**

```json
{
  "title": "Add SSO requirement",
  "summary": "SSO must be supported via SAML 2.0",
  "proposalType": "requirement_change",
  "oldUnderstanding": { "auth": "username/password only" },
  "newUnderstanding": { "auth": "username/password + SAML 2.0 SSO" },
  "impactSummary": { "effort": "medium" },
  "affectedDocumentSectionIds": ["uuid"],
  "affectedBrainNodeIds": ["uuid"],
  "communicationMessageIds": ["uuid"],
  "externalEvidenceRefs": []
}
```

**Validation constraints:**
- `affectedDocumentSectionIds` — **must have at least one** UUID
- `affectedBrainNodeIds` — **must have at least one** UUID
- At least one of `communicationMessageIds` (non-empty) or `externalEvidenceRefs` (non-empty) is required

**Response:** Created proposal object (same shape as list item).

**Error cases:**
- `400 validation_error` — missing sections/nodes/evidence
- `403 forbidden` — not a manager

---

#### `GET /v1/projects/:projectId/change-proposals/:proposalId`

**Purpose:** Get a single change proposal with all its links.

**Auth:** Bearer token, **manager or dev**

**Path params:** `projectId` (UUID), `proposalId` (UUID)

---

#### `POST /v1/projects/:projectId/change-proposals/:proposalId/accept`

**Purpose:** Accept a change proposal — triggers brain version increment and truth update.

**Auth:** Bearer token, **manager only**

**Path params:** `projectId` (UUID), `proposalId` (UUID)

**Request body:** None

**Response:** Updated proposal with `status: "accepted"`, `acceptedBy`, `acceptedAt`, and `acceptedBrainVersionId` set.

**What this triggers:**
- Creates new Product Brain artifact version (v+1)
- Supersedes old accepted brain version
- Propagates accepted truth into Product Brain, Doc Viewer markers, and Socrates retrieval
- Invalidates dashboard snapshot

**Error cases:**
- `403 forbidden` — not a manager
- `404` — proposal not found
- Business logic errors — proposal already accepted/rejected, missing provenance links

**Frontend integration notes:**
- After accepting, call `GET .../brain/current` and `GET .../projects/:id/dashboard` with `forceRefresh=true` to show updated state.
- The doc viewer will now show the accepted change as a marker on the affected section.

---

#### `POST /v1/projects/:projectId/change-proposals/:proposalId/reject`

**Purpose:** Reject a change proposal.

**Auth:** Bearer token, **manager only**

**Path params:** `projectId` (UUID), `proposalId` (UUID)

**Request body:** None

**Response:** Updated proposal with `status: "rejected"`.

---

### 4.7 Socrates

Socrates routes use session-based context. Create a session per page mount. Update context as the user navigates.

---

#### `POST /v1/projects/:projectId/socrates/sessions`

**Purpose:** Create a new Socrates session for a user in a project, scoped to the current page.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID)

**Request body:**

```json
{
  "pageContext": "doc_viewer",
  "selectedRefType": "document_section",
  "selectedRefId": "uuid",
  "viewerState": {
    "documentId": "uuid",
    "documentVersionId": "uuid",
    "pageNumber": 3,
    "anchorId": "auth-requirements",
    "scrollHint": "visible"
  }
}
```

| Field | Type | Required | Notes |
|---|---|---|---|
| `pageContext` | enum | Yes | See page context enum below |
| `selectedRefType` | enum | Only with `selectedRefId` | Must be paired |
| `selectedRefId` | UUID | Only with `selectedRefType` | Must be paired |
| `viewerState` | object | No | Only used in `doc_viewer` context |

**`pageContext` enum:** `"dashboard_general"` | `"dashboard_project"` | `"brain_overview"` | `"brain_graph"` | `"doc_viewer"` | `"live_doc"` | `"client_view"`

**`selectedRefType` enum:** `"document"` | `"document_section"` | `"live_doc_section"` | `"brain_node"` | `"change_proposal"` | `"decision_record"` | `"dashboard_scope"`

**Validation:** `selectedRefType` and `selectedRefId` must **both be provided or both omitted**.

**Response:**

```json
{
  "data": {
    "id": "uuid",
    "projectId": "uuid",
    "userId": "uuid",
    "pageContext": "doc_viewer",
    "selectedRefType": "document_section",
    "selectedRefId": "uuid",
    "viewerState": { ... },
    "createdAt": "2026-04-21T12:00:00.000Z",
    "updatedAt": "2026-04-21T12:00:00.000Z"
  },
  "meta": null,
  "error": null
}
```

**Frontend integration notes:**
- Create a session when the page mounts. Store the `id`.
- Do NOT create a new session on every navigation — patch the context instead.
- On page unmount, you can abandon the session (no explicit delete route).

---

#### `PATCH /v1/projects/:projectId/socrates/sessions/:sessionId/context`

**Purpose:** Update the session's page context, selected ref, or viewer state when the user navigates.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID), `sessionId` (UUID)

**Request body (all fields optional):**

```json
{
  "pageContext": "brain_graph",
  "selectedRefType": "brain_node",
  "selectedRefId": "uuid",
  "viewerState": null
}
```

**Clearing selection:** Pass both `selectedRefType: null` and `selectedRefId: null` together.

**Validation:**
- If either `selectedRefType` or `selectedRefId` is present, both must be present (or both must be `null`).
- You cannot set one to `null` while setting the other to a value.

**Response:** Updated session object.

**Frontend integration notes:**
- Call this every time the user changes page context, clicks a brain node, clicks a document section, or opens a change proposal.
- This is what makes Socrates context-aware — don't skip it.

---

#### `GET /v1/projects/:projectId/socrates/sessions/:sessionId/suggestions`

**Purpose:** Get contextual prompt suggestions for the current session context.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID), `sessionId` (UUID)

**Response:**

```json
{
  "data": {
    "suggestions": [
      "When was this feature first mentioned?",
      "Show accepted changes affecting this section.",
      "Summarize this module for engineering."
    ],
    "pageContext": "doc_viewer",
    "generatedAt": "2026-04-21T12:00:00.000Z"
  },
  "meta": null,
  "error": null
}
```

**Frontend integration notes:**
- Fetch suggestions after `patchContext`. Display as clickable chips.
- Max 5 suggestions are returned.
- Refresh suggestions after context changes.

---

#### `POST /v1/projects/:projectId/socrates/sessions/:sessionId/messages/stream`

**Purpose:** Send a user message and stream the Socrates answer as SSE.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID), `sessionId` (UUID)

**Request body:**

```json
{
  "content": "What are the authentication requirements?"
}
```

| Field | Type | Rules |
|---|---|---|
| `content` | string | min 1, max 8000 chars |

**Response:** **SSE stream** — see [Section 5](#5-sse--streaming-contract) for the full contract.

**This endpoint does NOT return the standard JSON envelope.**

---

#### `GET /v1/projects/:projectId/socrates/sessions/:sessionId/messages`

**Purpose:** Get the full message history for a session.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID), `sessionId` (UUID)

**Response:**

```json
{
  "data": [
    {
      "id": "uuid",
      "role": "user",
      "content": "What are the authentication requirements?",
      "createdAt": "2026-04-21T12:01:00.000Z",
      "citations": [],
      "openTargets": []
    },
    {
      "id": "uuid",
      "role": "assistant",
      "content": "Based on [§ 2.1], the system must support...",
      "createdAt": "2026-04-21T12:01:05.000Z",
      "citations": [
        {
          "type": "document_section",
          "refId": "uuid",
          "label": "§ 2.1",
          "pageNumber": 3,
          "confidence": 0.95
        }
      ],
      "openTargets": [
        {
          "targetType": "document_section",
          "targetRef": {
            "documentId": "uuid",
            "documentVersionId": "uuid",
            "anchorId": "auth-requirements",
            "pageNumber": 3
          }
        }
      ]
    }
  ],
  "meta": null,
  "error": null
}
```

**Frontend integration notes:**
- Load message history when opening a session panel.
- Render `citations` as inline footnote chips.
- Render `openTargets` as clickable navigation buttons ("Open in Doc Viewer", "Open in Brain Graph", etc.).

---

### 4.8 Dashboard

---

#### `GET /v1/dashboard/general`

**Purpose:** Get the org-wide general dashboard — all projects, team headcount, change pressure, brain freshness, and communication summary.

**Auth:** Bearer token, **manager only**

**Query params:**

| Param | Type | Default | Notes |
|---|---|---|---|
| `forceRefresh` | boolean | `false` | Bypass snapshot cache (max 5 min stale); manager-only |

**Response:**

```json
{
  "data": {
    "scope": "general",
    "organization": {
      "id": "uuid",
      "name": "Acme Corp",
      "slug": "acme-corp"
    },
    "computedAt": "2026-04-21T12:00:00.000Z",
    "summary": {
      "activeProjectCount": 4,
      "orgHeadcount": 12,
      "orgRoleBreakdown": { "manager": 2, "dev": 10 },
      "projectMemberDistribution": [
        { "projectId": "uuid", "name": "Client Portal v2", "memberCount": 5 }
      ],
      "overloadedMembers": [...],
      "overloadedCount": 1,
      "watchCount": 2,
      "projectsNeedingAttention": [...],
      "changePressure": {
        "pendingCount": 3,
        "recentAcceptedCount": 5,
        "openDecisionCount": 2
      },
      "brainFreshness": {
        "current": 3,
        "processing": 0,
        "stale": 1,
        "blocked": 0
      },
      "communication": {
        "connectedProviderCount": 2,
        "needsReviewCount": 4,
        "blockerCount": 1,
        "contradictionCount": 0,
        "lastSyncedAt": "2026-04-21T11:00:00.000Z"
      }
    },
    "projects": [
      {
        "projectId": "uuid",
        "name": "Client Portal v2",
        "slug": "client-portal-v2",
        "status": "active",
        "team": {
          "headcount": 5,
          "roleBreakdown": { "manager": 1, "dev": 4 }
        },
        "workload": {
          "label": "healthy",
          "overloadedCount": 0,
          "watchCount": 0
        },
        "documents": {
          "readinessState": "ready",
          "totalCount": 3,
          "processingCount": 0,
          "failedCount": 0
        },
        "brain": {
          "freshnessState": "current",
          "latestVersionId": "uuid",
          "latestVersionNumber": 3,
          "acceptedAt": "2026-04-21T12:00:00.000Z",
          "latestAcceptedChangeAt": "2026-04-21T11:00:00.000Z",
          "latestAcceptedDecisionAt": null
        },
        "changes": {
          "pendingCount": 1,
          "acceptedRecentCount": 2,
          "latestAcceptedAt": "2026-04-21T11:00:00.000Z",
          "pendingSummaries": [...],
          "recentAccepted": [...]
        },
        "decisions": {
          "openCount": 0,
          "latestAcceptedAt": null,
          "openItems": []
        },
        "communication": {
          "connectedProviders": ["slack", "gmail"],
          "providerCount": 2,
          "lastSyncedAt": "2026-04-21T11:00:00.000Z",
          "insightCount": 8,
          "needsReviewCount": 3,
          "blockerCount": 0,
          "contradictionCount": 0,
          "connectorStatuses": [...]
        },
        "attention": {
          "score": 12,
          "label": "watch",
          "reasons": ["1 pending proposal", "stale brain"]
        },
        "movementLabel": "steady",
        "quickLinks": {
          "dashboardPath": "/projects/uuid/dashboard",
          "brainPath": "/projects/uuid/brain",
          "documentsPath": "/projects/uuid/docs",
          "docViewerPath": "/projects/uuid/docs/uuid",
          "docViewerState": { "pageContext": "doc_viewer", "selectedRefType": "document", "selectedRefId": "uuid" },
          "brainViewerState": { "pageContext": "brain_overview", "selectedRefType": "dashboard_scope", "selectedRefId": "uuid" }
        }
      }
    ],
    "quickLinks": {
      "projects": [
        {
          "projectId": "uuid",
          "name": "Client Portal v2",
          "dashboardPath": "/projects/uuid/dashboard",
          "brainPath": "/projects/uuid/brain",
          "documentsPath": "/projects/uuid/docs"
        }
      ]
    }
  },
  "meta": null,
  "error": null
}
```

**Brain `freshnessState` values:** `"current"` | `"processing"` | `"stale"` | `"blocked"`

- `"current"` — brain accepted after (or at the same time as) the latest accepted change (within 14-day window)
- `"stale"` — latest accepted change is newer than brain acceptance, or brain is more than 14 days old
- `"processing"` — a rebuild is in progress
- `"blocked"` — no documents processed yet

**Frontend integration notes:**
- Snapshot is cached for 5 minutes. Managers may use `forceRefresh=true` after significant actions (accept proposal, upload doc); assigned devs use the normal read path and server stale-on-read rebuild.
- Use `attention.label` to triage which projects to show first.
- `quickLinks.docViewerState` can be used directly to initialise a Socrates session when navigating to a project.

**Related surfaces:** `dashboard_general`

---

#### `GET /v1/projects/:projectId/dashboard`

**Purpose:** Get the project-specific dashboard.

**Auth:** Bearer token, project member (manager or assigned dev). `forceRefresh=true` is manager-only.

**Path params:** `projectId` (UUID)

**Query params:** `forceRefresh?` (boolean, default `false`)

**Response:**

```json
{
  "data": {
    "scope": "project",
    "computedAt": "2026-04-21T12:00:00.000Z",
    "project": {
      "id": "uuid",
      "orgId": "uuid",
      "name": "Client Portal v2",
      "slug": "client-portal-v2",
      "status": "active",
      "description": "...",
      "previewUrl": null,
      "memberCount": 5,
      "documentCount": 3
    },
    "teamSummary": {
      "headcount": 5,
      "roleBreakdown": { "manager": 1, "dev": 4 },
      "members": [
        {
          "membershipId": "uuid",
          "userId": "uuid",
          "displayName": "Alice",
          "projectRole": "manager",
          "roleInProject": "Product Manager",
          "allocationPercent": 100,
          "weeklyCapacityHours": 40,
          "workloadLabel": "normal"
        }
      ],
      "workload": {
        "label": "healthy",
        "overloadedCount": 0,
        "watchCount": 0,
        "unknownCount": 1
      }
    },
    "documents": {
      "totalCount": 3,
      "readinessState": "ready",
      "counts": {
        "pending": 0,
        "processing": 0,
        "ready": 3,
        "partial": 0,
        "failed": 0
      },
      "latestProcessedAt": "2026-04-21T10:00:00.000Z",
      "documents": [
        {
          "documentId": "uuid",
          "title": "Client Portal PRD",
          "currentVersionId": "uuid",
          "status": "ready",
          "processedAt": "2026-04-21T10:00:00.000Z"
        }
      ]
    },
    "brain": {
      "freshnessState": "current",
      "latestVersionId": "uuid",
      "latestVersionNumber": 3,
      "acceptedAt": "2026-04-21T12:00:00.000Z",
      "latestAcceptedChangeAt": "2026-04-21T11:00:00.000Z",
      "latestAcceptedDecisionAt": null
    },
    "changes": {
      "pendingCount": 1,
      "acceptedRecentCount": 2,
      "latestAcceptedAt": "2026-04-21T11:00:00.000Z",
      "pendingSummaries": [
        { "proposalId": "uuid", "title": "Add SSO requirement", "summary": "..." }
      ],
      "recentAccepted": [
        { "proposalId": "uuid", "title": "Add SSO requirement", "summary": "...", "acceptedAt": "2026-04-21T11:00:00.000Z" }
      ]
    },
    "decisions": {
      "openCount": 0,
      "latestAcceptedAt": null,
      "openItems": []
    },
    "communication": {
      "connectedProviders": ["slack"],
      "providerCount": 1,
      "lastSyncedAt": "2026-04-21T11:00:00.000Z",
      "insightCount": 5,
      "needsReviewCount": 2,
      "blockerCount": 0,
      "contradictionCount": 0,
      "connectorStatuses": [
        {
          "connectorId": "uuid",
          "provider": "slack",
          "status": "connected",
          "lastSyncedAt": "2026-04-21T11:00:00.000Z",
          "lastError": null
        }
      ]
    },
    "attention": {
      "score": 8,
      "label": "watch",
      "reasons": ["1 pending proposal"]
    },
    "quickLinks": {
      "dashboardPath": "/projects/uuid/dashboard",
      "brainPath": "/projects/uuid/brain",
      "documentsPath": "/projects/uuid/docs",
      "docViewerPath": "/projects/uuid/docs/uuid",
      "docViewerState": null,
      "brainViewerState": { "pageContext": "brain_overview", "selectedRefType": "dashboard_scope", "selectedRefId": "uuid" }
    },
    "recentActivity": {
      "latestAcceptedChangeAt": "2026-04-21T11:00:00.000Z",
      "latestDecisionAt": null,
      "latestDocumentProcessedAt": "2026-04-21T10:00:00.000Z"
    }
  },
  "meta": null,
  "error": null
}
```

**Related surfaces:** `dashboard_project`

---

#### `GET /v1/projects/:projectId/team-summary`

**Purpose:** Get just the team composition summary (headcount, role breakdown, workload).

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID)

**Response:** `teamSummary` object (same shape as in project dashboard).

---

#### `POST /v1/projects/:projectId/dashboard/refresh`

**Purpose:** Force-invalidate and rebuild the project dashboard snapshot.

**Auth:** Bearer token, **manager only**

**Path params:** `projectId` (UUID)

**Request body:** None

**Response:**

```json
{
  "data": { "queued": false, "scope": "project", "snapshotId": "uuid", "computedAt": "2026-04-21T12:05:00.000Z" },
  "meta": null,
  "error": null
}
```

**Frontend integration notes:**
- Use this sparingly. Explicit forced refresh is manager-only; assigned devs should use normal reads and server stale-on-read rebuild.
- Useful after bulk imports, connector sync, or proposal acceptance.

---

### 4.9 Communication Connectors

---

#### `GET /v1/projects/:projectId/connectors`

**Purpose:** List all communication connectors for a project.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID)

**Query params:**

| Param | Type | Notes |
|---|---|---|
| `provider` | enum | Optional. Filter by provider |
| `status` | enum | Optional. Filter by status |

**Provider enum:** `"manual_import"` | `"slack"` | `"gmail"` | `"outlook"` | `"microsoft_teams"` | `"whatsapp_business"` | `"fireflies_ai"` | `"clickup"` | `"granola"`

**Status enum:** `"pending_auth"` | `"connected"` | `"syncing"` | `"error"` | `"revoked"`

**Response:**

```json
{
  "data": [
    {
      "id": "uuid",
      "projectId": "uuid",
      "provider": "slack",
      "status": "connected",
      "accountLabel": "Acme Slack workspace",
      "lastSyncedAt": "2026-04-21T11:00:00.000Z",
      "lastError": null,
      "config": {}
    }
  ],
  "meta": null,
  "error": null
}
```

---

#### `GET /v1/projects/:projectId/connectors/:connectorId`

**Purpose:** Get a single connector's details.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID), `connectorId` (UUID)

---

#### `PATCH /v1/projects/:projectId/connectors/:connectorId`

**Purpose:** Update connector label or config.

**Auth:** Bearer token, project manager

**Request body:**

```json
{
  "accountLabel": "Updated label",
  "config": { "includeBotMessages": false }
}
```

| Field | Type | Notes |
|---|---|---|
| `accountLabel` | string (1–200 chars) | Optional |
| `config` | Record<string, unknown> | Optional. Provider-specific config |

`config` is metadata-only. Payloads containing token/secret/credential/password/API-key/authorization/private-key/signing-key fields, OAuth token query strings, or Bearer token values are rejected with `422 connector_config_contains_secret` before persistence.

**Response:** Updated connector object.

---

#### `GET /v1/projects/:projectId/connectors/:connectorId/channels`

**Purpose:** List provider channels for a connected connector when the provider supports channel discovery. Slack uses `conversations.list`, paginates cursors, respects selected public/private-channel config, and returns only non-secret channel metadata.

**Auth:** Bearer token, internal project member. Client share tokens cannot access connector/channel data.

**Response:**

```json
{
  "data": {
    "provider": "slack",
    "connectorId": "uuid",
    "channels": [
      { "id": "C123", "name": "client-delivery", "isPrivate": false, "isArchived": false }
    ]
  },
  "meta": null,
  "error": null
}
```

---

#### `POST /v1/projects/:projectId/connectors/:provider/connect`

**Purpose:** Initiate OAuth connection for a provider. Returns an OAuth URL to redirect the user to.

**Auth:** Bearer token, project manager

**Path params:** `projectId` (UUID), `provider` (provider enum value)

**Request body:** None

**Response:**

```json
{
  "data": {
    "oauthUrl": "https://slack.com/oauth/v2/authorize?client_id=...&state=...",
    "connectorId": "uuid"
  },
  "meta": null,
  "error": null
}
```

**Frontend integration notes:**
- Redirect the browser to `oauthUrl` after receiving this response.
- The OAuth callback (`/v1/oauth/slack/callback` etc.) will be called by the provider after authorization.
- Store `connectorId` to poll status after the OAuth flow completes.
- After redirect completes, poll `GET .../connectors/:connectorId` until `status === "connected"`.

**Providers and their OAuth callback routes:**

| Provider | Callback route |
|---|---|
| `slack` | `GET /v1/oauth/slack/callback` |
| `gmail` | `GET /v1/oauth/google/callback` |
| `outlook` | `GET /v1/oauth/microsoft/callback` |
| `microsoft_teams` | `GET /v1/oauth/microsoft/callback` |

`whatsapp_business` and `manual_import` do not use OAuth.

---

#### `POST /v1/projects/:projectId/connectors/:connectorId/sync`

**Purpose:** Trigger a manual sync for a connector.

**Auth:** Bearer token, project manager

**Path params:** `projectId` (UUID), `connectorId` (UUID)

**Request body:**

```json
{
  "syncType": "manual"
}
```

**`syncType` enum:** `"manual"` | `"webhook"` | `"backfill"` | `"incremental"` — defaults to `"manual"`

**Response:**

```json
{
  "data": {
    "syncRunId": "uuid",
    "status": "queued"
  },
  "meta": null,
  "error": null
}
```

**Frontend integration notes:**
- Sync is async. Poll `GET .../connectors/:connectorId/sync-runs` to watch progress.

---

#### `POST /v1/projects/:projectId/connectors/:connectorId/revoke`

**Purpose:** Revoke a connector — disconnects the OAuth token and marks it revoked.

**Auth:** Bearer token, project manager

**Path params:** `projectId` (UUID), `connectorId` (UUID)

**Request body:** None

**Response:** Updated connector with `status: "revoked"`.

---

#### `GET /v1/projects/:projectId/connectors/:connectorId/sync-runs`

**Purpose:** Get sync run history for a connector.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID), `connectorId` (UUID)

**Query params:**

| Param | Type | Default | Max |
|---|---|---|---|
| `limit` | integer | 25 | 100 |

**Response:**

```json
{
  "data": [
    {
      "id": "uuid",
      "connectorId": "uuid",
      "syncType": "backfill",
      "status": "completed",
      "startedAt": "2026-04-21T11:00:00.000Z",
      "completedAt": "2026-04-21T11:05:00.000Z",
      "messageCount": 142,
      "errorMessage": null
    }
  ],
  "meta": null,
  "error": null
}
```

---

#### `GET /v1/projects/:projectId/audit-events`

**Purpose:** Manager-only audit visibility for accepted truth changes, client-share lifecycle, transcript imports, connector revokes/syncs, and operational investigations.

**Auth:** Bearer token, project manager

**Query params:** `eventType`, `entityType`, `actorUserId`, `from`, `to`, `cursor`, `limit`.

**Response:** cursor-paginated audit events with actor summary and redacted payload. Payloads never include raw tokens, credential refs, provider credentials, raw transcript text, raw request bodies, or webhook secrets.

---

### 4.10 Communication Evidence and Intelligence

---

#### `POST /v1/projects/:projectId/communications/import`

**Purpose:** Import communication evidence from a normalized manual payload or a completed Fireflies.ai transcript payload.

**Auth:** Bearer token, project manager

**Path params:** `projectId` (UUID)

**Request body:**

```json
{
  "accountLabel": "Client call notes",
  "thread": {
    "providerThreadId": "call-2026-04-20",
    "subject": "Weekly sync — April 20",
    "participants": [
      { "label": "Alice", "externalRef": "alice@acme.com", "email": "alice@acme.com" },
      { "label": "Bob (Client)", "externalRef": null, "email": "bob@client.com" }
    ],
    "startedAt": "2026-04-20T09:00:00.000Z",
    "threadUrl": "https://meet.google.com/xyz",
    "rawMetadata": {}
  },
  "messages": [
    {
      "providerMessageId": "msg-001",
      "senderLabel": "Alice",
      "senderExternalRef": "alice@acme.com",
      "senderEmail": "alice@acme.com",
      "sentAt": "2026-04-20T09:05:00.000Z",
      "bodyText": "Bob confirmed SSO via SAML 2.0 is required for the portal.",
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

**Fireflies.ai transcript request body:**

```json
{
  "provider": "fireflies_ai",
  "accountLabel": "Fireflies",
  "meeting": {
    "providerTranscriptId": "ff_transcript_123",
    "title": "Client Kickoff Call",
    "startedAt": "2026-05-12T10:00:00.000Z",
    "endedAt": "2026-05-12T11:00:00.000Z",
    "durationSeconds": 3600,
    "participants": [
      { "name": "Sarah Client", "email": "sarah@example.com", "role": "client" }
    ],
    "sourceUrl": "https://app.fireflies.ai/view/...",
    "recordingUrl": "https://...",
    "calendarEventId": "calendar-event-id"
  },
  "summary": "Stored as AI-generated not-truth metadata only.",
  "actionItems": [{ "text": "Confirm weekly reporting cadence.", "assignee": "Sarah Client" }],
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

**`messageType` enum:** `"user"` | `"system"` | `"bot"` | `"file_share"` | `"note"` | `"other"`

**Attachment shape:**

```json
{
  "providerAttachmentId": "att-001",
  "filename": "spec.pdf",
  "mimeType": "application/pdf",
  "fileSize": 204800,
  "providerUrl": "https://...",
  "rawMetadata": {}
}
```

**Response:**

```json
{
  "data": {
    "threadId": "uuid",
    "messageCount": 1,
    "connectorId": "uuid"
  },
  "meta": null,
  "error": null
}
```

**Frontend integration notes:**
- Full provider handoff: [FIREFLIES_INTEGRATION.md](FIREFLIES_INTEGRATION.md).
- Use `manual_import` for paste-in call notes, meeting transcripts, or any communication not from a connected provider.
- Use `fireflies_ai` when importing completed Fireflies transcripts with timestamped speaker segments.
- After import, the indexing and classification jobs run automatically.
- Upserts by provider thread id and provider message id are idempotent.
- Normalized multi-thread provider batches must include `providerThreadId` on each message so the backend can attach each message to the correct thread; single-thread payloads may omit it.
- Fireflies summaries/action items are evidence metadata only, not Product Brain truth.
- Fireflies raw transcript chunks, speaker identities, provider transcript ids, provider URLs, and recording URLs must not be shown in client-safe views.

---

#### `GET /v1/projects/:projectId/communications/timeline`

**Purpose:** Get a chronological timeline of communication threads/messages with insight filtering.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID)

**Query params:**

| Param | Type | Notes |
|---|---|---|
| `provider` | enum | Filter by provider |
| `insightType` | enum | Filter threads/messages containing this insight type |
| `hasChangeProposal` | `"true"` / `"false"` | Filter to items with linked proposals |
| `hasOpenDecision` | `"true"` / `"false"` | Filter to items with open decisions |
| `hasBlocker` | `"true"` / `"false"` | Filter to items with blocker insights |
| `dateFrom` | ISO-8601 datetime | Start of date range |
| `dateTo` | ISO-8601 datetime | End of date range |
| `search` | string (trimmed, min 1) | Full-text search in message bodies |
| `cursor` | string | Cursor for pagination |
| `limit` | integer (1–100) | Default 25 |

Secondary evidence filters (`insightType`, `hasChangeProposal`, `hasOpenDecision`, `hasBlocker`) are resolved backend-side against a bounded candidate window before the page is returned. Treat `nextCursor` as opaque and do not re-filter raw thread pages in the client.

**Response:**

```json
{
  "data": [
    {
      "threadId": "uuid",
      "subject": "Weekly sync — April 20",
      "provider": "manual_import",
      "participantCount": 2,
      "messageCount": 5,
      "lastMessageAt": "2026-04-20T10:00:00.000Z",
      "insightSummary": {
        "hasBlocker": false,
        "hasRequirementChange": true,
        "hasDecision": false,
        "proposalCount": 1
      }
    }
  ],
  "meta": {
    "hasMore": false,
    "nextCursor": null
  },
  "error": null
}
```

**Related surfaces:** `communication timeline`

---

#### `GET /v1/projects/:projectId/threads`

**Purpose:** List communication threads with optional filtering.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID)

**Query params:**

| Param | Type | Notes |
|---|---|---|
| `provider` | enum | Filter by provider |
| `updatedSince` | ISO-8601 datetime | Only threads updated after this time |
| `search` | string (trimmed, min 1) | Search thread subject/participants |
| `cursor` | string | Cursor for pagination |
| `limit` | integer (1–100) | Default 25 |

**Response:** Paginated list of thread summaries with `meta.hasMore` and `meta.nextCursor`.

---

#### `GET /v1/projects/:projectId/threads/:threadId`

**Purpose:** Get a single thread with all its messages.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID), `threadId` (UUID)

**Response:**

```json
{
  "data": {
    "id": "uuid",
    "projectId": "uuid",
    "provider": "slack",
    "subject": "Weekly sync",
    "participants": [...],
    "startedAt": "2026-04-20T09:00:00.000Z",
    "lastMessageAt": "2026-04-20T10:00:00.000Z",
    "messages": [
      {
        "id": "uuid",
        "senderLabel": "Alice",
        "sentAt": "2026-04-20T09:05:00.000Z",
        "bodyText": "Bob confirmed SSO is required.",
        "messageType": "user",
        "isDeletedByProvider": false,
        "attachments": [],
        "insights": [
          {
            "insightId": "uuid",
            "insightType": "requirement_change",
            "status": "converted_to_proposal",
            "confidence": 0.9,
            "generatedProposalId": "uuid"
          }
        ]
      }
    ]
  },
  "meta": null,
  "error": null
}
```

---

#### `GET /v1/projects/:projectId/messages/:messageId`

**Purpose:** Get a single message with its insights and attachment metadata.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID), `messageId` (UUID)

**Response:** Single message object (same shape as messages inside thread detail).

---

#### `GET /v1/projects/:projectId/message-insights`

**Purpose:** List message insights with filtering — use this to build the review queue.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID)

**Query params:**

| Param | Type | Notes |
|---|---|---|
| `status` | enum | Filter by insight status |
| `insightType` | enum | Filter by insight type |
| `threadId` | UUID | Filter to insights from a specific thread |
| `messageId` | UUID | Filter to insights on a specific message |
| `provider` | enum | Filter by message provider |
| `minConfidence` | float (0–1) | Minimum confidence threshold |
| `hasProposal` | `"true"` / `"false"` | Filter to insights with/without linked proposals |
| `cursor` | string | Cursor for pagination |
| `limit` | integer (1–100) | Default 25 |

**`insightType` enum:** `"info"` | `"clarification"` | `"decision"` | `"requirement_change"` | `"contradiction"` | `"blocker"` | `"action_needed"` | `"risk"` | `"approval"`

**`status` enum:** `"detected"` | `"ignored"` | `"converted_to_proposal"` | `"converted_to_decision"` | `"superseded"`

**Response:**

```json
{
  "data": [
    {
      "id": "uuid",
      "messageId": "uuid",
      "threadId": "uuid",
      "projectId": "uuid",
      "insightType": "requirement_change",
      "status": "detected",
      "confidence": 0.88,
      "summary": "Client confirmed SSO via SAML 2.0 is required.",
      "affectedRefsJson": {
        "documentSectionIds": ["uuid"],
        "brainNodeIds": ["uuid"]
      },
      "shouldCreateProposal": true,
      "generatedProposalId": null,
      "createdAt": "2026-04-21T12:00:00.000Z"
    }
  ],
  "meta": {
    "hasMore": false,
    "nextCursor": null
  },
  "error": null
}
```

**Related surfaces:** `review queue`

---

#### `GET /v1/projects/:projectId/message-insights/:insightId`

**Purpose:** Get a single insight's full detail.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID), `insightId` (UUID)

---

#### `POST /v1/projects/:projectId/message-insights/:insightId/ignore`

**Purpose:** Mark an insight as ignored (won't appear in review queue).

**Auth:** Bearer token, project manager

**Path params:** `projectId` (UUID), `insightId` (UUID)

**Request body:** None

**Response:** Updated insight with `status: "ignored"`.

---

#### `POST /v1/projects/:projectId/message-insights/:insightId/create-proposal`

**Purpose:** Manually trigger proposal generation from an insight.

**Auth:** Bearer token, project manager

**Path params:** `projectId` (UUID), `insightId` (UUID)

**Request body:** None

**Response:**

```json
{
  "data": {
    "proposalId": "uuid",
    "status": "needs_review"
  },
  "meta": null,
  "error": null
}
```

**Frontend integration notes:**
- Use this in the review queue when a manager wants to escalate an insight to a formal proposal.
- After calling, navigate to the change proposals list or show the proposal inline.

---

#### `GET /v1/projects/:projectId/communication-review`

**Purpose:** Get the communication review queue — all detected insights needing manager attention.

**Auth:** Bearer token, project member

**Path params:** `projectId` (UUID)

**Response:**

```json
{
  "data": {
    "items": [
      {
        "insightId": "uuid",
        "insightType": "requirement_change",
        "confidence": 0.88,
        "summary": "Client confirmed SSO via SAML 2.0 is required.",
        "messageId": "uuid",
        "threadId": "uuid",
        "provider": "slack",
        "sentAt": "2026-04-20T09:05:00.000Z",
        "senderLabel": "Alice",
        "affectedSectionLabels": ["§ 2.1 Authentication Requirements"],
        "proposalId": null
      }
    ],
    "counts": {
      "total": 3,
      "requirementChanges": 1,
      "blockers": 1,
      "decisions": 1
    }
  },
  "meta": null,
  "error": null
}
```

**Related surfaces:** `review queue`

---

#### `POST /v1/projects/:projectId/messages/:messageId/classify`

**Purpose:** Manually trigger insight classification for a message.

**Auth:** Bearer token, project manager

**Path params:** `projectId` (UUID), `messageId` (UUID)

**Request body:** None

**Response:** Classification result — insight object or `null` if no insight was generated.

---

#### `POST /v1/projects/:projectId/threads/:threadId/classify`

**Purpose:** Manually trigger thread-level insight classification.

**Auth:** Bearer token, project manager

**Path params:** `projectId` (UUID), `threadId` (UUID)

**Request body:** None

**Response:** Thread insight result.

---

### 4.11 OAuth Callbacks (public)

These routes are called by OAuth providers after the user authorizes the connection. They are **public** (no auth header). The frontend should NOT call these directly — they are redirect targets.

---

#### `GET /v1/oauth/slack/callback`

**Purpose:** Handle Slack OAuth callback, exchange code for token, store credentials, bootstrap connector, enqueue initial sync.

**Auth:** Public (called by Slack)

**Query params:** `code?`, `state?`, `error?` (set by Slack)

---

#### `GET /v1/oauth/google/callback`

**Purpose:** Handle Gmail OAuth callback.

**Auth:** Public (called by Google)

**Query params:** Same as above (set by Google)

---

#### `GET /v1/oauth/microsoft/callback`

**Purpose:** Handle both Outlook and Microsoft Teams OAuth callbacks (provider determined from signed state).

**Auth:** Public (called by Microsoft)

**Query params:** `code?`, `state?`, `error?`

---

### 4.12 Webhooks (public)

These routes receive incoming events from communication providers. They are **public** but use provider-specific signature verification internally.

Body size limit: **1 MB** for all webhook endpoints.

---

#### `POST /v1/webhooks/slack`

**Purpose:** Receive Slack event payloads (signature verified via `X-Slack-Signature` header).

Slack Events API handling verifies the raw request body, rejects missing/invalid/stale signatures, returns `url_verification` challenges, dedupes provider event IDs, ignores unsupported event types safely, and enqueues read-only communication ingestion for configured channels. Slack message IDs are stored as `channelId:ts` to avoid cross-channel collisions. Slack write actions are not exposed.

---

#### `POST /v1/webhooks/outlook`

**Purpose:** Receive Outlook subscription notifications.

**Query params:** `validationToken?` (used during subscription validation)

---

#### `POST /v1/webhooks/teams`

**Purpose:** Receive Microsoft Teams event notifications.

**Query params:** `validationToken?`

---

#### `GET /v1/webhooks/whatsapp-business`

**Purpose:** Respond to Meta's webhook challenge during WhatsApp Business webhook registration.

**Query params:** `hub.mode?`, `hub.verify_token?`, `hub.challenge?`

---

#### `POST /v1/webhooks/whatsapp-business`

**Purpose:** Receive WhatsApp Business inbound messages (signature verified via `X-Hub-Signature-256` when `WHATSAPP_APP_SECRET` is configured).

---

#### `POST /v1/webhooks/fireflies`

**Purpose:** Receive Fireflies.ai completed-transcript webhook notifications.

**Auth:** Public route with Fireflies `X-Hub-Signature` HMAC-SHA256 verification using `FIREFLIES_WEBHOOK_SECRET` and the raw request body. Missing raw body is rejected.

**Behavior:** Accepts completed transcript event types, dedupes provider events, enqueues targeted Fireflies connector sync only when API mode is also enabled and the webhook URL explicitly scopes the event to one active connector with `?connectorId=<communicationConnectorId>`, and never ingests raw transcript bodies inline. `FIREFLIES_READINESS_MODE=webhook` alone verifies delivery but does not fetch transcript detail.

**Frontend note:** This is not a browser route and is not launch proof by itself.

**Provider smoke:** `npm run smoke:connectors:fireflies:dry-run` and `npm run smoke:connectors:fireflies:mock` are diagnostics. `npm run smoke:connectors:fireflies:http` is live provider proof only when the report exercises the full-proof checklist and sets `canBeUsedForFirefliesLaunchProof=true`.

---

## 5. SSE / Streaming Contract

### Route

```
POST /v1/projects/:projectId/socrates/sessions/:sessionId/messages/stream
```

### Request

```json
{
  "content": "What are the authentication requirements?"
}
```

`Content-Type: application/json`, max 8000 chars.

### Response headers

```
Content-Type: text/event-stream
Cache-Control: no-cache
Connection: keep-alive
```

### Event stream format

Each event follows the standard SSE format:

```
event: <event-name>
data: <JSON payload>

```

(Note the blank line between events.)

### Event types

#### `message_created`

Emitted immediately when the message record is created in the database.

```
event: message_created
data: {"messageId":"uuid","sessionId":"uuid","role":"assistant","createdAt":"2026-04-21T12:01:00.000Z"}
```

#### `delta`

Emitted for each text chunk as the model streams its response. Append these to the displayed text.

```
event: delta
data: {"delta":"The system must support "}
```

```
event: delta
data: {"delta":"SSO via SAML 2.0."}
```

#### `done`

Emitted once when streaming is complete. Contains the full persisted message with citations and open-targets.

```
event: done
data: {
  "messageId": "uuid",
  "content": "The system must support SSO via SAML 2.0, as confirmed in [§ 2.1].",
  "citations": [
    {
      "type": "document_section",
      "refId": "uuid",
      "label": "§ 2.1",
      "pageNumber": 3,
      "confidence": 0.95
    }
  ],
  "openTargets": [
    {
      "targetType": "document_section",
      "targetRef": {
        "documentId": "uuid",
        "documentVersionId": "uuid",
        "anchorId": "auth-requirements",
        "pageNumber": 3
      }
    }
  ],
  "suggestedPrompts": [
    "Show accepted changes for this section.",
    "Which brain nodes are linked to auth?"
  ]
}
```

#### `error`

Emitted if the stream fails mid-generation.

```
event: error
data: {"code":"internal_error","message":"Generation failed"}
```

### Frontend integration guide

1. **Open the stream** with `fetch` using `method: "POST"`, `body: JSON.stringify({ content })`, and read `response.body` as a `ReadableStream`.
2. **Parse SSE manually** — split on `\n\n`, extract `event:` and `data:` lines, parse `data` as JSON.
3. **On `message_created`**: Show the assistant message bubble in a loading state.
4. **On `delta`**: Append delta text to the message bubble. Render markdown incrementally.
5. **On `done`**: Replace the streamed text with the final persisted content. Render `citations` as clickable footnote chips. Render `openTargets` as action buttons.
6. **On `error`**: Show an error state in the message bubble.
7. **Cancellation**: Close the `ReadableStream` reader to abort. The backend will detect the closed connection and stop generation.
8. **Reconnect**: Do NOT auto-reconnect SSE. Each stream is a single message generation.

### Citation rendering

| `type` | What to show | How to navigate |
|---|---|---|
| `document_section` | `[§ 2.1]` chip | Open doc viewer at `anchorId` |
| `document_chunk` | `[§ 2.1 ¶3]` chip | Open doc viewer with `chunkId` |
| `message` | `[Alice, Apr 20]` chip | Open communication thread |
| `brain_node` | `[Auth Module]` chip | Navigate to brain graph node |
| `product_brain` | `[Product Brain v3]` chip | Open brain overview |
| `change_proposal` | `[Proposal #42]` chip | Open change proposals list |
| `decision_record` | `[Decision: SSO]` chip | Show decision detail |
| `dashboard_snapshot` | `[Dashboard, Apr 21]` chip | Open dashboard |

---

## 6. Open-Target and Citation Contract

Every Socrates answer (`done` SSE event and message history) may include `openTargets`. These tell the frontend where to navigate when a user clicks.

### Open-target types

#### `document_section`

Navigate the Live Doc Viewer to the specified anchor.

```json
{
  "targetType": "document_section",
  "targetRef": {
    "documentId": "uuid",
    "documentVersionId": "uuid",
    "anchorId": "auth-requirements",
    "pageNumber": 3
  }
}
```

**Frontend action:** Route to `/projects/:projectId/docs/:documentId?anchorId=auth-requirements&versionId=...`

#### `message`

Navigate to a specific communication message.

```json
{
  "targetType": "message",
  "targetRef": {
    "messageId": "uuid",
    "threadId": "uuid"
  }
}
```

**Frontend action:** Open thread detail at `/projects/:projectId/threads/:threadId` and scroll to `messageId`.

#### `thread`

Navigate to a communication thread.

```json
{
  "targetType": "thread",
  "targetRef": {
    "threadId": "uuid"
  }
}
```

#### `brain_node`

Navigate to the Brain Graph and highlight the node.

```json
{
  "targetType": "brain_node",
  "targetRef": {
    "nodeId": "uuid",
    "artifactVersionId": "uuid"
  }
}
```

**Frontend action:** Route to brain graph, pan/select node `nodeId`. Pass `nodeId` as `selectedRefId` in Socrates context.

#### `change_proposal`

Navigate to a change proposal.

```json
{
  "targetType": "change_proposal",
  "targetRef": {
    "proposalId": "uuid"
  }
}
```

#### `decision_record`

Navigate to a decision record.

```json
{
  "targetType": "decision_record",
  "targetRef": {
    "decisionId": "uuid"
  }
}
```

#### `dashboard_filter`

Apply a filter on the current dashboard.

```json
{
  "targetType": "dashboard_filter",
  "targetRef": {
    "filter": "status",
    "value": "stale"
  }
}
```

**Frontend action:** Apply the named filter on the active dashboard surface.

### Role restrictions

- Internal message targets and change proposal targets must not be surfaced to client-role users.
- In a future `client_view` Socrates mode, the backend will filter `openTargets` to only shared/client-safe targets.

---

## 7. Page-to-Endpoint Mapping

### Dashboard — General (`/dashboard`)

```
GET  /v1/auth/me                                         (load user)
GET  /v1/projects                                         (project list for nav)
GET  /v1/dashboard/general?forceRefresh=false            (main data)
POST /v1/projects/:projectId/socrates/sessions            (Socrates — pageContext: "dashboard_general")
GET  /v1/projects/:projectId/socrates/sessions/:id/suggestions
POST /v1/projects/:projectId/socrates/sessions/:id/messages/stream
```

### Dashboard — Project (`/projects/:projectId/dashboard`)

```
GET  /v1/projects/:projectId                              (project header)
GET  /v1/projects/:projectId/dashboard?forceRefresh=false (main data)
GET  /v1/projects/:projectId/team-summary                 (team panel)
POST /v1/projects/:projectId/socrates/sessions            (Socrates — pageContext: "dashboard_project")
GET  /v1/projects/:projectId/socrates/sessions/:id/suggestions
POST /v1/projects/:projectId/socrates/sessions/:id/messages/stream
PATCH /v1/projects/:projectId/socrates/sessions/:id/context  (on card select)
```

### Product Brain — Overview (`/projects/:projectId/brain`)

```
GET  /v1/projects/:projectId/brain/current               (main brain artifact)
GET  /v1/projects/:projectId/brain/versions              (version history panel)
GET  /v1/projects/:projectId/change-proposals            (pending changes panel)
POST /v1/projects/:projectId/socrates/sessions            (Socrates — pageContext: "brain_overview")
GET  /v1/projects/:projectId/socrates/sessions/:id/suggestions
POST /v1/projects/:projectId/socrates/sessions/:id/messages/stream
PATCH /v1/projects/:projectId/socrates/sessions/:id/context  (on change/decision select)
POST /v1/projects/:projectId/brain/rebuild               (manager: trigger rebuild)
POST /v1/projects/:projectId/change-proposals/:id/accept (manager: accept proposal)
POST /v1/projects/:projectId/change-proposals/:id/reject (manager: reject proposal)
```

### Product Brain — Graph (`/projects/:projectId/brain/graph` or sub-panel)

```
GET  /v1/projects/:projectId/brain/graph/current         (graph nodes + edges)
POST /v1/projects/:projectId/socrates/sessions            (Socrates — pageContext: "brain_graph")
PATCH /v1/projects/:projectId/socrates/sessions/:id/context  (on node select: selectedRefType: "brain_node")
GET  /v1/projects/:projectId/socrates/sessions/:id/suggestions
POST /v1/projects/:projectId/socrates/sessions/:id/messages/stream
```

### Live Doc Viewer (`/projects/:projectId/docs/:documentId`)

```
GET  /v1/projects/:projectId/documents/:documentId        (document metadata)
GET  /v1/projects/:projectId/documents/:documentId/view   (sections, markers, overlays)
GET  /v1/projects/:projectId/documents/:documentId/view?anchorId=...  (jump to section)
GET  /v1/projects/:projectId/documents/:documentId/search?q=...       (in-doc search)
GET  /v1/projects/:projectId/documents/:documentId/anchors/:anchorId  (open-target resolution)
GET  /v1/projects/:projectId/documents/:documentId/anchors/:anchorId/provenance  (source panel)
POST /v1/projects/:projectId/socrates/sessions            (Socrates — pageContext: "doc_viewer")
PATCH /v1/projects/:projectId/socrates/sessions/:id/context  (on section click)
GET  /v1/projects/:projectId/socrates/sessions/:id/suggestions
POST /v1/projects/:projectId/socrates/sessions/:id/messages/stream
POST /v1/projects/:projectId/documents/:documentId/reprocess  (manager: fix failed parse)
```

### Communication Timeline

```
GET  /v1/projects/:projectId/communications/timeline      (timeline with filters)
GET  /v1/projects/:projectId/threads                      (thread list)
GET  /v1/projects/:projectId/threads/:threadId            (thread detail with messages)
GET  /v1/projects/:projectId/messages/:messageId          (single message)
POST /v1/projects/:projectId/communications/import        (manual import)
GET  /v1/projects/:projectId/connectors                   (connector status panel)
```

### Communication Review Queue

```
GET  /v1/projects/:projectId/communication-review         (review queue)
GET  /v1/projects/:projectId/message-insights             (insights list with filters)
GET  /v1/projects/:projectId/message-insights/:insightId  (insight detail)
POST /v1/projects/:projectId/message-insights/:insightId/ignore
POST /v1/projects/:projectId/message-insights/:insightId/create-proposal
POST /v1/projects/:projectId/messages/:messageId/classify (manual reclassify)
POST /v1/projects/:projectId/threads/:threadId/classify   (manual thread classify)
```

### Connector Management

```
GET  /v1/projects/:projectId/connectors                   (list)
GET  /v1/projects/:projectId/connectors/:connectorId      (detail)
PATCH /v1/projects/:projectId/connectors/:connectorId     (update label/config)
POST /v1/projects/:projectId/connectors/:provider/connect (start OAuth)
POST /v1/projects/:projectId/connectors/:connectorId/sync (trigger sync)
POST /v1/projects/:projectId/connectors/:connectorId/revoke
GET  /v1/projects/:projectId/connectors/:connectorId/sync-runs
```

### Document Upload Panel

```
GET  /v1/projects/:projectId/documents                    (existing docs list)
POST /v1/projects/:projectId/documents/upload             (upload file or paste)
GET  /v1/projects/:projectId/documents/:documentId        (poll status)
```

### Client View

```
GET /v1/client/:token/bootstrap
GET /v1/client/:token/project-summary
GET /v1/client/:token/brain
GET /v1/client/:token/brain/graph
GET /v1/client/:token/documents
GET /v1/client/:token/documents/:documentId/view
GET /v1/client/:token/documents/:documentId/anchors/:anchorId
GET /v1/client/:token/documents/:documentId/search
GET /v1/client/:token/documents/:documentId/anchors/:anchorId/provenance
```

---

## 8. Enum Reference

### Document

| Enum | Values |
|---|---|
| `kind` | `"prd"` \| `"srs"` \| `"meeting_note"` \| `"call_note"` \| `"reference"` \| `"internal_note"` \| `"other"` |
| `visibility` | `"internal"` \| `"shared_with_client"` |
| `status` | `"pending"` \| `"processing"` \| `"ready"` \| `"partial"` \| `"failed"` |

### Brain

| Enum | Values |
|---|---|
| `nodeType` | `"module"` \| `"flow"` \| `"constraint"` \| `"integration"` \| `"decision"` \| `"unknown"` \| `"source_cluster"` |
| `nodeStatus` | `"active"` \| `"unresolved"` \| `"changed"` \| `"deprecated"` |
| `nodePriority` | `"high"` \| `"medium"` \| `"low"` (nullable) |
| `edgeType` | `"depends_on"` \| `"relates_to"` \| `"changed_by"` \| `"supported_by"` \| `"references"` |
| `artifactStatus` | `"accepted"` \| `"superseded"` \| `"processing"` |
| `freshnessState` | `"current"` \| `"processing"` \| `"stale"` \| `"blocked"` |

### Change Proposals

| Enum | Values |
|---|---|
| `proposalType` | `"requirement_change"` \| `"decision_change"` \| `"clarification"` \| `"contradiction_resolution"` |
| `proposalStatus` | `"needs_review"` \| `"accepted"` \| `"rejected"` \| `"superseded"` |

### Communication

| Enum | Values |
|---|---|
| `provider` | `"manual_import"` \| `"slack"` \| `"gmail"` \| `"outlook"` \| `"microsoft_teams"` \| `"whatsapp_business"` \| `"fireflies_ai"` \| `"clickup"` \| `"granola"` |
| `connectorStatus` | `"pending_auth"` \| `"connected"` \| `"syncing"` \| `"error"` \| `"revoked"` |
| `syncType` | `"manual"` \| `"webhook"` \| `"backfill"` \| `"incremental"` |
| `syncStatus` | `"queued"` \| `"running"` \| `"completed"` \| `"partial"` \| `"failed"` |
| `messageType` | `"user"` \| `"system"` \| `"bot"` \| `"file_share"` \| `"note"` \| `"other"` |
| `insightType` | `"info"` \| `"clarification"` \| `"decision"` \| `"requirement_change"` \| `"contradiction"` \| `"blocker"` \| `"action_needed"` \| `"risk"` \| `"approval"` |
| `insightStatus` | `"detected"` \| `"ignored"` \| `"converted_to_proposal"` \| `"converted_to_decision"` \| `"superseded"` |

### Socrates

| Enum | Values |
|---|---|
| `pageContext` | `"dashboard_general"` \| `"dashboard_project"` \| `"brain_overview"` \| `"brain_graph"` \| `"doc_viewer"` \| `"live_doc"` \| `"client_view"` |
| `selectedRefType` | `"document"` \| `"document_section"` \| `"live_doc_section"` \| `"brain_node"` \| `"change_proposal"` \| `"decision_record"` \| `"dashboard_scope"` |
| `citationType` | `"live_doc_section"` \| `"document_section"` \| `"document_chunk"` \| `"message"` \| `"brain_node"` \| `"product_brain"` \| `"change_proposal"` \| `"decision_record"` \| `"dashboard_snapshot"` |
| `openTargetType` | `"live_doc_section"` \| `"document_section"` \| `"message"` \| `"thread"` \| `"brain_node"` \| `"change_proposal"` \| `"decision_record"` \| `"dashboard_filter"` |

### Auth / Roles

| Enum | Values |
|---|---|
| `workspaceRoleDefault` | `"manager"` \| `"dev"` \| `"client"` |
| `globalRole` | `"owner"` \| `"admin"` \| `"member"` |
| `projectRole` | `"manager"` \| `"dev"` \| `"client"` |

### Dashboard

| Enum | Values |
|---|---|
| `workloadLabel` | `"normal"` \| `"watch"` \| `"overloaded"` \| `"unknown"` |
| `attentionLabel` | `"healthy"` \| `"watch"` \| `"attention"` |
| `documentReadinessState` | `"empty"` \| `"ready"` \| `"processing"` \| `"watch"` \| `"blocked"` |
| `movementLabel` | `"fast"` \| `"steady"` \| `"slow"` |

---

## 9. Standard Response and Error Envelopes

### Success

```json
{
  "data": <payload>,
  "meta": <pagination or null>,
  "error": null
}
```

### Error

```json
{
  "data": null,
  "meta": null,
  "error": {
    "code": "validation_error",
    "message": "Validation error",
    "details": {
      "formErrors": [],
      "fieldErrors": {
        "email": ["Invalid email address"]
      }
    }
  }
}
```

### HTTP status codes used

| Code | Meaning |
|---|---|
| 200 | Success |
| 400 | Validation failure |
| 401 | Auth required or invalid token |
| 403 | Role/permission denied |
| 404 | Resource not found |
| 409 | Conflict (e.g., user already exists) |
| 500 | Internal server error |

### SSE response (Socrates stream only)

Does NOT follow the envelope. See [Section 5](#5-sse--streaming-contract).

### Webhooks

Webhooks return provider-specific responses (e.g., `{ "challenge": "..." }` for WhatsApp). Do not apply the standard envelope assumption.

---

## 10. Known Implementation Caveats

### Routes documented in docs but NOT implemented in code

| Route | Doc reference | Status |
|---|---|---|
| `PATCH /v1/projects/:projectId` | `ROLE_CAPABILITIES.md` | **Not implemented** |

### Communication provider readiness

| Provider | Status | Notes |
|---|---|---|
| `manual_import` | Full | Fully live |
| `fireflies_ai` | Manual import + gated live API/webhook | Completed transcript import is live; GraphQL sync/webhook require `FIREFLIES_*` env readiness |
| `slack` | Full | OAuth + sync + webhooks |
| `clickup` | Read-first evidence | OAuth + selected task/comment/event sync + webhook registration/verification; write actions disabled and fake task/comment data is forbidden |
| `gmail` | Polling only | Push/watch webhook delivery deferred |
| `outlook` | Full | OAuth + sync + webhooks |
| `microsoft_teams` | MVP-visible read-first | OAuth + selected channel/reply sync; production webhook subscription lifecycle is not launch-proof unless separately configured and smoke-tested |
| `whatsapp_business` | Inbound only | Readiness-gated via `WHATSAPP_READINESS_MODE` env var; outbound send/reply not implemented |

### Deferred communication features

- Gmail push/watch webhook ingestion
- Outbound send/reply for any provider
- WhatsApp media download (ephemeral URLs are not fetched)
- Outlook/Teams subscription renewal lifecycle automation
- Provider-side OAuth revoke (local revoke marks the connector but does not call the provider API)
- Attachment extraction and OCR

### Client-safe surface

- Tokenized client routes (`/v1/client/:token/*`) are implemented in `src/modules/client-view/client-view.routes.ts`.
- Internal JWT routes block `workspaceRoleDefault="client"` at the shared route guard before service dispatch.
- `client_view` page context remains reserved for a future client-safe Socrates mode; current Socrates routes are internal manager/dev routes only.
- Client-facing frontend work must use the tokenized routes, not the internal app shell routes.

### Dashboard snapshot caching

- Snapshots are cached for **5 minutes** (`SNAPSHOT_STALE_MS = 5 * 60 * 1000`).
- Use `forceRefresh=true` only after significant events (proposal accept, document upload, connector sync).
- The project dashboard snapshot is invalidated automatically after connector import, revoke, sync success/failure, and proposal acceptance.

### Brain freshness thresholds

- Brain is considered **stale** if its `acceptedAt` is more than **14 days** ago, OR if the latest accepted change is newer than the brain's `acceptedAt`.
- `freshnessState: "blocked"` means no documents have been processed successfully yet.

### Change proposal validation

- Creating a proposal requires **at least one** `affectedDocumentSectionIds`, **at least one** `affectedBrainNodeIds`, AND **at least one of** `communicationMessageIds` or `externalEvidenceRefs`.
- Accepting a proposal requires the same provenance links to exist in the database — auto-generated proposals from the communication layer always satisfy this.

### Async jobs

All of the following are async and return immediately with a `"pending"` or `"queued"` status. Poll to confirm completion:

| Action | What to poll |
|---|---|
| Document upload | `GET .../documents/:documentId` → `status: "ready"` |
| Brain rebuild | `GET .../brain/current` → `status: "accepted"` |
| Connector sync | `GET .../connectors/:connectorId/sync-runs` → `status: "completed"` |

---

## 11. Suggested Frontend Integration Order

Build the frontend surfaces in this order to ensure you always have working dependencies before building consumers.

### Phase 1 — Auth and navigation shell

1. `POST /v1/auth/signup` — create the first user
2. `POST /v1/auth/login` — get tokens
3. `GET /v1/auth/me` — validate token, load user profile
4. `POST /v1/auth/refresh` — wire up token refresh interceptor
5. `GET /v1/projects` — populate project switcher
6. `POST /v1/projects` — new project creation flow

### Phase 2 — Project dashboard and team

7. `GET /v1/projects/:projectId` — project header/meta
8. `GET /v1/projects/:projectId/members` — team panel
9. `GET /v1/projects/:projectId/dashboard` — project dashboard surface
10. `GET /v1/dashboard/general` — org-wide overview (manager-gated)

### Phase 3 — Document upload and viewer

11. `POST /v1/projects/:projectId/documents/upload` — upload PRD/SRS
12. `GET /v1/projects/:projectId/documents` — documents list
13. `GET /v1/projects/:projectId/documents/:documentId` — poll parsing status
14. `GET /v1/projects/:projectId/documents/:documentId/view` — Live Doc Viewer
15. `GET .../search` — in-document search
16. `GET .../anchors/:anchorId/provenance` — source evidence panel

### Phase 4 — Product Brain

17. `GET /v1/projects/:projectId/brain/current` — brain overview surface
18. `GET /v1/projects/:projectId/brain/versions` — version history
19. `GET /v1/projects/:projectId/brain/graph/current` — graph canvas
20. `POST /v1/projects/:projectId/brain/rebuild` — manager rebuild action

### Phase 5 — Change proposals

21. `GET /v1/projects/:projectId/change-proposals` — proposal list/review queue
22. `GET .../change-proposals/:proposalId` — proposal detail
23. `POST .../change-proposals/:proposalId/accept` — accept (triggers brain version)
24. `POST .../change-proposals/:proposalId/reject`
25. `POST /v1/projects/:projectId/change-proposals` — manual proposal creation

### Phase 6 — Socrates

26. `POST /v1/projects/:projectId/socrates/sessions` — create session on page mount
27. `PATCH .../sessions/:sessionId/context` — update on every navigation/selection
28. `GET .../sessions/:sessionId/suggestions` — load suggestion chips
29. `POST .../sessions/:sessionId/messages/stream` — SSE message streaming
30. `GET .../sessions/:sessionId/messages` — load history on panel open

### Phase 7 — Communication timeline and review

31. `POST /v1/projects/:projectId/communications/import` — manual import
32. `GET /v1/projects/:projectId/communications/timeline` — timeline view
33. `GET /v1/projects/:projectId/threads` — thread list
34. `GET /v1/projects/:projectId/threads/:threadId` — thread detail
35. `GET /v1/projects/:projectId/message-insights` — insights review queue
36. `POST .../message-insights/:insightId/ignore` — ignore action
37. `POST .../message-insights/:insightId/create-proposal` — escalate to proposal
38. `GET /v1/projects/:projectId/communication-review` — review queue summary

### Phase 8 — Connector management

39. `GET /v1/projects/:projectId/connectors` — connector status list
40. `POST /v1/projects/:projectId/connectors/:provider/connect` — OAuth flow
41. `POST .../connectors/:connectorId/sync` — manual sync
42. `GET .../connectors/:connectorId/sync-runs` — sync run history
43. `POST .../connectors/:connectorId/revoke`

### Phase 9 — Client Portal (Feature 6)

All routes implemented in `src/modules/client-view/client-view.routes.ts`. Registered at prefix `/v1`.

#### Manager share-management routes (`internalAuthGuard` + `requireManager`)

44. `GET /v1/projects/:projectId/client-shares` — list all shares for the project
45. `POST /v1/projects/:projectId/client-shares` — create share, returns raw token once
46. `GET /v1/projects/:projectId/client-shares/:shareId` — get share details (no raw token)
47. `PATCH /v1/projects/:projectId/client-shares/:shareId` — update name, expiresAt, configJson
48. `POST /v1/projects/:projectId/client-shares/:shareId/rotate-token` — rotate token, returns new raw token once
49. `POST /v1/projects/:projectId/client-shares/:shareId/revoke` — revoke share permanently

#### Public token routes (no auth — token in URL path)

50. `GET /v1/client/:token/bootstrap` — resolve token, return project name + config flags
51. `GET /v1/client/:token/project-summary` — lightweight project summary (no team/pressure/connector data)
52. `GET /v1/client/:token/brain` — client-safe brain (strips internal fields, no decision details)
53. `GET /v1/client/:token/brain/graph` — filtered graph (excludes `source_cluster` nodes, reports `hiddenInternalNodeCount`)
54. `GET /v1/client/:token/documents` — documents with `visibility=shared_with_client`, filtered by `allowedDocumentIds`
55. `GET /v1/client/:token/documents/:documentId/view` — full viewer payload with client-safe section overlays
56. `GET /v1/client/:token/documents/:documentId/anchors/:anchorId` — single section with accepted-change summaries
57. `GET /v1/client/:token/documents/:documentId/search` — full-text search within a single shared document
58. `GET /v1/client/:token/documents/:documentId/anchors/:anchorId/provenance` — accepted-change provenance (no message IDs, summaries only)

#### Token security model

- Raw token format: `cs_<32 random bytes base64url>` (prefix + 43 chars)
- Public client route params reject malformed tokens before token hash lookup; accepted token shape is `cs_` plus 43 URL-safe base64url characters.
- Only `tokenHash` (HMAC-SHA256 keyed on `CLIENT_SHARE_TOKEN_SECRET`) stored in DB
- Raw token returned **only** at create and rotate time
- Lookup: hash incoming token → find by `tokenHash` → `timingSafeEqual` verify
- Lazy expiry: token resolved as expired if `expiresAt < now()` and status is still `active`
- `lastAccessedAt` updated fire-and-forget on every public route hit

#### Client share config flags (`configJson`)

```typescript
{
  showBrain: boolean,                    // default true
  showGraph: boolean,                    // default true
  showDocuments: boolean,                // default true
  enableSocrates: boolean,               // default false (infrastructure ready, routes deferred)
  allowedDocumentIds: string[],          // [] = all shared_with_client docs
  showAcceptedChangeSummaries: boolean,  // default true
  showCommunicationEvidence: boolean     // default false
}
```

#### Client-safe projection rules

| Resource | Stripped fields |
|----------|----------------|
| Brain | `acceptedDecisions[].decisionId`, `recentAcceptedChanges[].proposalId`, `evidenceRefs[].messageId` |
| Graph | All `source_cluster` nodes + incident edges; nodes not anchored to shared docs |
| Document list | `uploadedBy`, `visibility` field |
| Section overlay | `proposalId`, `acceptedBy`, `messageRefs`; only returns `acceptedChangeSummaries: string[]` |
| Provenance | Returns text summaries only, never proposal IDs or message IDs |

#### Error behavior

All public routes return identical `404 NOT_FOUND` for expired/revoked/missing token and for inaccessible documents — no information leakage.

---

## 4.13 Project Ops

Internal-only, manager/dev project-ops routes:

- `GET /v1/calendar`
- `GET /v1/projects/:projectId/meetings`
- `POST /v1/projects/:projectId/meetings`
- `GET /v1/projects/:projectId/meetings/:meetingId`
- `PATCH /v1/projects/:projectId/meetings/:meetingId`
- `DELETE /v1/projects/:projectId/meetings/:meetingId`
- `GET /v1/projects/:projectId/deadlines`
- `POST /v1/projects/:projectId/deadlines`
- `GET /v1/projects/:projectId/deadlines/:deadlineId`
- `PATCH /v1/projects/:projectId/deadlines/:deadlineId`
- `DELETE /v1/projects/:projectId/deadlines/:deadlineId`
- `GET /v1/projects/:projectId/financials`
- `PUT /v1/projects/:projectId/financials`
- `GET /v1/projects/:projectId/subscriptions`
- `POST /v1/projects/:projectId/subscriptions`
- `GET /v1/projects/:projectId/subscriptions/:subscriptionId`
- `PATCH /v1/projects/:projectId/subscriptions/:subscriptionId`
- `DELETE /v1/projects/:projectId/subscriptions/:subscriptionId`

Rules:

- manager: full CRUD
- dev: read-only for assigned projects
- client: blocked
- org-wide grouped calendar is manager-only
- feature is manual-first, with no calendar sync or accounting workflows
- explicit `from/to` windows are validated and bounded
- partial updates must include at least one field
- meeting time bounds are enforced on both create and partial update

---

## Feature 8: Project Ops Automation + Integrations

Migration `0013`. Services: `RecurringService`, `CalendarConnectionsService`, `CostEntriesService`, `RollupsService`. All return `{ data, meta: null, error: null }`.

### Recurring event series

`GET /v1/projects/:projectId/meeting-series`
→ `EventSeriesItem[]`

`POST /v1/projects/:projectId/meeting-series`
Body: `{ title, eventType, timezone, frequency, interval?, byWeekday?, dayOfMonth?, startDate, endDate?, maxOccurrences?, isAllDay?, description? }`
→ `EventSeriesItem`

`GET /v1/projects/:projectId/meeting-series/:seriesId`
→ `EventSeriesItem`

`PATCH /v1/projects/:projectId/meeting-series/:seriesId`
Body: partial `EventSeriesItem` fields, at least one required
→ `EventSeriesItem`

`DELETE /v1/projects/:projectId/meeting-series/:seriesId`
→ `{ ok: true }`

`EventSeriesItem`: `{ id, projectId, title, description, eventType, timezone, isAllDay, frequency, interval, byWeekday, dayOfMonth, startDate, endDate, maxOccurrences, status, nextOccurrenceAt, source, createdAt, updatedAt }`

### Calendar connections

`GET /v1/projects/:projectId/calendar-connections`
→ `CalendarConnectionItem[]`

`GET /v1/projects/:projectId/calendar-connections/:connectionId`
→ `CalendarConnectionItem`

`POST /v1/projects/:projectId/calendar-connections/:provider/connect`
provider: `google_calendar` | `outlook_calendar`
→ `{ connectionId: string, authUrl: string }`

`POST /v1/projects/:projectId/calendar-connections/:connectionId/sync`
→ `{ syncRunId: string, status: "queued" }`

`POST /v1/projects/:projectId/calendar-connections/:connectionId/revoke`
→ `{ ok: true }`

`GET /v1/projects/:projectId/calendar-connections/:connectionId/sync-runs`
Query: `limit` (1–50, default 20)
→ `CalendarSyncRunItem[]`

`GET /v1/oauth/google-calendar/callback?code=&state=`
→ redirect to `APP_BASE_URL/projects/:projectId/settings/calendar?connected=1`

`GET /v1/oauth/outlook-calendar/callback?code=&state=`
→ redirect to `APP_BASE_URL/projects/:projectId/settings/calendar?connected=1`

`CalendarConnectionItem`: `{ id, projectId, provider, accountLabel, status, lastSyncedAt, lastError, createdAt }`
`CalendarSyncRunItem`: `{ id, connectionId, provider, syncType, status, summaryJson, errorMessage, startedAt, finishedAt, createdAt }`

### Cost entries

`GET /v1/projects/:projectId/cost-entries`
Query: `from` (ISO), `to` (ISO), `category`, `limit` (1–100), `cursor` (base64url)
→ `{ items: CostEntryItem[], nextCursor: string | null }`

`POST /v1/projects/:projectId/cost-entries`
Body: `{ category, title, description?, amount, currency, occurredAt }`
→ `CostEntryItem`

`GET /v1/projects/:projectId/cost-entries/:entryId`
→ `CostEntryItem`

`PATCH /v1/projects/:projectId/cost-entries/:entryId`
Body: partial, at least one field
→ `CostEntryItem`

`DELETE /v1/projects/:projectId/cost-entries/:entryId`
→ `{ ok: true }`

`CostEntryItem`: `{ id, projectId, category, title, description, amount, currency, occurredAt, source, createdAt, updatedAt }`

### Financial breakdown

`GET /v1/projects/:projectId/financials/breakdown?groupBy=month`
`GET /v1/projects/:projectId/financials/breakdown?groupBy=category`
→ `{ projectId, currency, groupBy, series: [{ bucket, amount }] }`
Month buckets: `"YYYY-MM"`. Category buckets: category name string.

### Renewals and ops summary

`GET /v1/projects/:projectId/subscriptions/renewals?windowDays=30`
→ `RenewalItem[]`
`RenewalItem`: `{ subscriptionId, name, provider, renewsAt, daysUntilRenewal, cost, currency, billingType, status }`

`GET /v1/projects/:projectId/ops-summary`
→ `{ projectId, upcomingRecurringMeetingsCount, upcomingImportedMeetingsCount, upcomingDeadlinesCount, urgentRenewalsCount, financials: { currency, budgetAmount, spentAmount, remainingAmount, ledgerTotal }, spendTrend: [{ bucket, amount }] }`
`spendTrend` covers last 6 months (YYYY-MM buckets). `spentAmount = max(financialSummary.spentAmount, ledgerTotal)`.

### Feature 8 auth rules
- manager: full CRUD, OAuth initiation
- dev: read-only GET routes only
- client: blocked (403 `project_ops_access_forbidden`)

### Feature 8 error codes
`project_ops_access_forbidden` (403), `manager_access_required` (403), `event_series_not_found` (404), `calendar_connection_not_found` (404), `cost_entry_not_found` (404), `cost_entry_invalid_amount` (400), `cost_entry_invalid_currency` (400), `cost_entry_invalid_category` (400), `oauth_state_invalid` (400), `calendar_provider_not_configured` (400)

---

## Socrates production hardening note

No Socrates route paths or SSE event names changed. The stable stream events remain:

- `message_created`
- `delta`
- `done`
- `error`

The backend now enforces Socrates-specific prompt/evidence budgets through `SOCRATES_*` env vars, validates citations against the final retrieved evidence set, validates open-targets against accepted citations, and records answer telemetry in audit payloads. Frontend clients should continue consuming the same Socrates route responses; invalid or unsafe citations/open-targets are omitted server-side rather than left for the frontend to filter.

---

*Generated 2026-04-23 from actual source code in `src/modules/**/routes.ts`, `src/modules/**/schemas.ts`, `src/app/build-app.ts`, `src/app/auth.ts`, and supporting service types. Code is the authoritative source — not the docs.*

## MVP Runtime Endpoint Notes

For `mvp-v0`, endpoint paths remain the same. Runtime flags control whether selected manager-only MVP actions can be performed by active internal project members and whether advanced provider/finance/subscription/calendar/version-history surfaces are visible.

Default MVP providers are `manual_import`, `fireflies_ai`, `slack`, `clickup`, `granola`, and `microsoft_teams`. Direct Gmail, Outlook, and WhatsApp provider connect/sync/webhook actions return `communication_provider_disabled_in_mvp` unless explicitly enabled. Slack and Microsoft Teams are conversation evidence. Microsoft Teams uses Microsoft Graph OAuth, selected teams/channels, channel-message reads, and reply reads; it does not send Teams messages or modify channels. ClickUp is task/comment/work-status evidence with read-first OAuth, selected task/comment/event sync, and webhook verification when configured. Granola is read-first meeting evidence with API-key connection/readiness, folder scoping, backfill/incremental note sync, and summary/transcript normalization into provider-neutral communication evidence; webhooks, writes, raw audio sync, and direct truth mutation are unsupported. WhatsApp screenshots/text exports are manual context/import evidence, not direct provider ingestion. Finance/subscription/cost/renewal/external-calendar/recurring-ops/version-history routes can return `feature_disabled` when their MVP flags are off, while simple manual calendar/meeting/deadline display remains available.

### MVP Part 2 responsibility endpoints

`GET /v1/projects/:projectId/responsibilities`
Query: `status`, `area`, `memberId`, `q`, `page`, `pageSize`
→ `{ data: ProjectResponsibilityItem[], meta: { page, pageSize, totalCount, totalPages }, error: null }`

`POST /v1/projects/:projectId/responsibilities`
Body: `{ memberId?, assigneeName?, title, description?, area, status?, source? }`
→ `ProjectResponsibilityItem`

`GET /v1/projects/:projectId/responsibilities/:responsibilityId`
→ `ProjectResponsibilityItem`

`PATCH /v1/projects/:projectId/responsibilities/:responsibilityId`
Body: partial `{ memberId?, assigneeName?, title?, description?, area?, status? }`
→ `ProjectResponsibilityItem`
Cannot clear both `memberId` and `assigneeName`.

`DELETE /v1/projects/:projectId/responsibilities/:responsibilityId`
→ `{ ok: true, deletedId }`

`ProjectResponsibilityItem`: `{ id, projectId, memberId, assigneeName, title, description, area, status, source, assignee, createdByUserId, updatedByUserId, createdAt, updatedAt }`

Areas: `frontend`, `backend`, `api`, `ai`, `design`, `qa`, `docs`, `devops`, `product`, `other`.
Statuses: `open`, `in_progress`, `done`, `blocked`.
Sources: `manual`, `socrates`.

Auth: normal mode keeps mutations manager-only. MVP mode with equal access enabled allows active internal `manager`/`dev` members to mutate. Client JWTs and tokenized client routes remain blocked from these internal routes.

Dashboard: project dashboard responses include `responsibilities` summary. Socrates: ownership/task questions can return `project_responsibility` citations/open targets. Responsibility rows are team context only and do not become Product Brain truth automatically.

### MVP Part 3 generated PRD/SRS endpoints

`GET /v1/projects/:projectId/documents/generation-templates`
→ `{ templates: [{ id, kind, label, description, sections }] }`

`POST /v1/projects/:projectId/documents/generate`
Body:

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

→ `{ documentId, documentVersionId, status, title, kind, next }`

Rules:

- `basic_mvp` is the PRD template; `basic_srs` is the SRS template.
- `contextIds` must be typed same-project refs: `document:<uuid>`, `responsibility:<uuid>`, or `context:<uuid>`.
- Generated markdown is saved as an internal `Document`/`DocumentVersion` with `sourceLabel=generated_by_socrates`.
- Status `queued` means parse/chunk/embed is still running; status `ready` means processing completed inline or the existing version was already ready.
- Generated docs feed Socrates/Product Brain/Live Doc only through the normal document processing and rebuild path; they are not accepted Product Brain truth automatically.

### MVP Part 4/5 manual and image context endpoints

Manual context is internal source evidence for notes, decisions, chat exports, manual transcripts, meeting notes, task/team context, and captions. Part 5 adds multipart uploads for image/chart/screenshot context and PDF/DOCX/TXT/Markdown context files. It is not accepted Product Brain truth and does not implement OCR-heavy parsing, audio transcription, direct WhatsApp integration, or fake vision summaries.

`GET /v1/projects/:projectId/context`

→ `{ data: ProjectContextItem[], meta: { page, pageSize, totalCount, totalPages }, error: null }`

`POST /v1/projects/:projectId/context`

```json
{
  "type": "decision_note",
  "title": "KYC onboarding decision",
  "body": "Client PM said onboarding must support KYC before payment setup.",
  "sourceDate": "2026-05-01T00:00:00.000Z",
  "participants": ["Client PM"],
  "tags": ["kyc"],
  "linkedMemberId": "optional-project-member-uuid",
  "importance": "high",
  "attachments": []
}
```

Same route for multipart:

```http
POST /v1/projects/:projectId/context
Content-Type: multipart/form-data

file=<png|jpg|webp|pdf|docx|txt|md>
type=chart_image|screenshot|chat_screenshot|whatsapp_screenshot|chat_export|manual_transcript|meeting_note|other
title=Onboarding KYC chart
caption=Chart showing KYC drop-off
description=Optional user summary
tags=["onboarding","kyc"]
```

Image/chart/screenshot uploads require `caption`; binary image bytes are stored but not parsed as text. Image uploads must pass both MIME and extension allowlists (`png`, `jpg/jpeg`, `webp`). PDF/DOCX/TXT/Markdown context uploads must have matching safe extensions; binary `application/octet-stream` is accepted only for text-like TXT/Markdown after a bounded text sniff. Audio files return `audio_file_context_not_supported_in_mvp`. Unsupported files return `unsupported_context_file_type`. WhatsApp screenshots use this manual image path; WhatsApp text exports use `chat_export`. Direct WhatsApp provider ingestion is not part of Part 5.

`GET /v1/projects/:projectId/context/:contextId`

→ `ProjectContextItem`

`PATCH /v1/projects/:projectId/context/:contextId`

→ `ProjectContextItem`

`DELETE /v1/projects/:projectId/context/:contextId`

→ `{ ok: true, deletedId }`

`POST /v1/projects/:projectId/context/:contextId/reindex`

→ `{ ok: true, contextId, status: "queued" }`

`GET /v1/projects/:projectId/context/:contextId/attachments/:attachmentId/signed-url`

→ `{ attachmentId, contextId, url, expiresInSeconds, mimeType, originalFilename }`

`GET /v1/projects/:projectId/context/:contextId/attachments/:attachmentId/content`

→ authenticated internal file bytes for local/dev storage and internal viewers.

`ProjectContextItem`: `{ id, projectId, type, title, body, sourceDate, participants, tags, linkedMemberId, linkedMember, importance, source, status, createdByUserId, updatedByUserId, createdAt, updatedAt, deletedAt, attachments, chunksSummary }`.

Allowed user-created types: `manual_note`, `decision_note`, `team_note`, `task_note`, `chat_export`, `manual_transcript`, `meeting_note`, `chart_caption`, `screenshot_caption`, `other`. `generated_prd` and `generated_srs` are reserved.

Attachment items expose safe metadata only: id, kind, original/safe filename, MIME type, file size, checksum, caption, description, storage status, metadata, and open target. Raw storage keys and raw local filesystem paths are not returned. S3 uses short-lived signed URLs; local/dev storage returns the authenticated content route path. Image context bodies include the evidence limitation: “This image was not parsed as text. Socrates only has the user-provided caption/description unless vision summary is enabled.”

Dashboard: project dashboard responses include `manualContext` summary plus image/chart/screenshot counts, never bodies/captions/storage URLs. Socrates: manual-context questions can return `project_context` citations/open targets with optional `attachmentId` and should state caption-only limitations. Deleted context is hidden from list/RAG/dashboard by default. Frontend must render bodies as text/sanitized markdown, not trusted HTML.

## Diagrams

`POST /v1/projects/:projectId/diagrams/generate`

→ `save=false`: `{ proposed, validation, next }`; `save=true`: `ProjectDiagramItem`

`POST /v1/projects/:projectId/diagrams`

→ `ProjectDiagramItem`

`GET /v1/projects/:projectId/diagrams`

→ paginated `ProjectDiagramItem[]`

`GET /v1/projects/:projectId/diagrams/:diagramId`

→ `ProjectDiagramItem`

`PATCH /v1/projects/:projectId/diagrams/:diagramId`

→ `ProjectDiagramItem`

`DELETE /v1/projects/:projectId/diagrams/:diagramId`

→ `{ ok: true, deletedId }`

`POST /v1/projects/:projectId/live-doc/sections/:sectionKey/diagrams/:diagramId/embed`

→ live doc section embed DTO

`DELETE /v1/projects/:projectId/live-doc/sections/:sectionKey/diagrams/:diagramId`

→ `{ ok: true, diagramId, sectionKey }`

`ProjectDiagramItem`: `{ id, projectId, title, description, diagramType, mermaidSource, source, status, linkedDocumentSectionIds, linkedBrainNodeIds, linkedContextEntryIds, linkedArtifactVersionId, createdByUserId, updatedByUserId, createdAt, updatedAt, deletedAt, embeddedInLiveDoc }`.

Allowed diagram types: `flowchart`, `coding_flow`, `requirement_flow`, `system_process`, `sequence`, `module_dependency`, `architecture`. Backend validates Mermaid source and rejects unsafe HTML/script/link/directive content. Diagram generation accepts at most one `artifact_version` source ref because the persisted DTO has a single `linkedArtifactVersionId`; additional artifact refs are rejected as `invalid_diagram_reference`. Frontend renders Mermaid; backend does not render it. Socrates cites diagrams as `project_diagram`; diagrams are internal evidence/artifacts and do not become accepted Product Brain truth automatically.

## Coding Requirements

`POST /v1/projects/:projectId/coding-requirements/generate`

→ `CodingRequirementsItem` with full `payload` and `next`

Body:

```json
{
  "prompt": "Focus on backend build order.",
  "focus": "backend",
  "includeMermaid": true,
  "saveFlowchart": true,
  "sourceRefs": [{ "type": "project_context", "id": "context-uuid" }]
}
```

`GET /v1/projects/:projectId/coding-requirements/current`

→ current `CodingRequirementsItem` with full `payload`, or `404 coding_requirements_not_found`

`GET /v1/projects/:projectId/coding-requirements/history?page=1&pageSize=20`

→ paginated prior/current `CodingRequirementsItem[]` without full payload

`GET /v1/projects/:projectId/coding-requirements/flowchart`

→ `{ mermaid, diagram, artifactVersionId, generatedAt }`

`CodingRequirementsPayload`: `{ summary, modules, globalRequirements, integrationPoints, assumptions, unknowns, suggestedBuildOrder, mermaid, citations, openTargets, generatedAt, evidenceSummary }`.

The payload is persisted as accepted `ArtifactType.engineering_requirements`; `ProjectCodingRequirements` links to that artifact and optional main flowchart `ProjectDiagram`. Mermaid must be safe `flowchart TD` or `flowchart LR`. Citations/openTargets are backend-filtered to validated evidence. Low-evidence output includes explicit unknowns/limitations rather than invented implementation plans. Socrates cites this as `coding_requirements`; client-safe contexts block it.

## MVP Part 8 Socrates Actions

Part 8 adds persisted internal Socrates action proposals. Socrates may return `suggested_actions[]` in the stream `done` payload, but these are proposals only. The frontend must call Apply/Reject using the backend `actionId`; raw model payloads are not executable and actions never auto-apply.

Routes:

- `POST /v1/projects/:projectId/socrates/sessions/:sessionId/actions`
- `GET /v1/projects/:projectId/socrates/actions`
- `GET /v1/projects/:projectId/socrates/actions/:actionId`
- `POST /v1/projects/:projectId/socrates/actions/:actionId/apply`
- `POST /v1/projects/:projectId/socrates/actions/:actionId/reject`

Action types: `generate_prd`, `generate_srs`, `create_context_note`, `create_diagram`, `embed_diagram_in_live_doc`, `generate_coding_requirements`, `create_responsibility`, `assign_task`, `update_team_member_responsibility`, `create_calendar_event`.

Statuses: `proposed`, `applying`, `applied`, `rejected`, `failed`. `applying` is transient while the backend executes the confirmed action.

Create example:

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

Apply calls existing domain services: document generation, manual context, persisted diagrams, Live Doc diagram embedding, coding requirements, responsibilities/tasks, and Project Ops meetings. Payload schemas are strict, bounded, project-scoped, and reject unsafe Mermaid/HTML/script content plus secret-like keys. Normal mode is manager-only for create/apply/reject; MVP equal-access mode allows active internal project members. Client JWTs and tokenized client routes are blocked. Audit events: `socrates_action_created`, `socrates_action_applied`, `socrates_action_rejected`, `socrates_action_failed`.

## Agent Context Pack Step 1

Feature 11 Step 1 adds project-scoped Agent Context Packs. Packs are derived, citation-backed, token-estimated artifacts available through `/v1/projects/:projectId/agent-context-packs`; they can be created, listed, viewed, refreshed, archived, and soft-deleted. Feature 11 Step 2 exports existing packs as copy-friendly Markdown, Claude, Codex, Cursor, AGENTS.md, JSON, GitHub issue brief, and GitHub PR brief content. Exports do not execute agents, create MCP tools, store agent runs, call GitHub APIs, mutate Product Brain or Live Doc truth, accept/reject proposals, or rewrite original PRD/SRS bytes. In `mvp-v0`, communication evidence defaults to manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams; disabled providers are filtered again at export time. See `docs/AGENT_CONTEXT_LAYER.md`.

Feature 11 Step 4 adds read-first MVP MCP routes at `/v1/mcp/readiness`, `/v1/mcp/tokens`, `/v1/mcp/tokens/:tokenId/revoke`, and `/v1/mcp`. MCP is disabled unless `MCP_ENABLED=true`, uses hashed/revocable project-scoped tokens, is read-only by default, is local/team/internal only in MVP, applies MVP provider gating, and cannot mutate Product Brain, Live Doc, proposals, accepted decisions, source evidence, GitHub, or repository files. See `docs/ORCHESTRA_MCP_SERVER.md`.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import` or `fireflies_ai`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Slack, ClickUp, Granola, and Microsoft Teams are read-first MVP evidence providers; Gmail/Outlook/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.

## MVP Product Brain Agent Files

Feature 12 Step 1 adds generated Markdown file-set endpoints under `/v1/projects/:projectId/agent-files`.

Typical flow:

1. `POST /v1/projects/:projectId/agent-files/file-sets` creates the default MVP file set.
2. `POST /v1/projects/:projectId/agent-files/default/preview` previews all seven Markdown files without persisting final versions.
3. `POST /v1/projects/:projectId/agent-files/default/generate` persists generated file versions inside Orchestra and returns `noRepoWrite: true`.
4. `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/files/:fileId/versions` lists generated versions for one file.

Step 1 does not write to GitHub, open PRs, commit files, create a CLI, auto-sync, expose MCP agent-file resources, mutate Product Brain, mutate Live Doc, or accept/reject proposals. Manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams evidence are allowed by default; Gmail/Outlook/WhatsApp evidence is excluded unless MVP flags explicitly enable it.

## Feature 13 Part 1 GitHub Integration Foundation

Read-first GitHub setup routes:

1. `GET /v1/github/readiness`
2. `GET /v1/github/install-url`
3. `GET /v1/github/callback?installation_id=...`
4. `GET /v1/github/installations`
5. `GET /v1/github/installations/:installationId/repositories`
6. `GET /v1/github/user-link`
7. `GET /v1/github/user-link/start`
8. `GET /v1/github/user-link/callback`
9. `POST /v1/github/user-link/revoke`
10. `POST /v1/webhooks/github`
11. `GET /v1/projects/:projectId/github`
12. `POST /v1/projects/:projectId/github/repositories/link`
13. `POST /v1/projects/:projectId/github/backfill`
14. `GET /v1/projects/:projectId/github/sync-runs`
15. `POST /v1/projects/:projectId/github/repositories/:repoLinkId/archive`

These endpoints use GitHub App installation evidence and optional identity-only user linking. They do not create PRs, comments, review requests, branches, commits, file writes, deployments, auto-merge actions, Product Brain mutations, Live Doc mutations, accepted decisions, or proposal accept/reject actions.
