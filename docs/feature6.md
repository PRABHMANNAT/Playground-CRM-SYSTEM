# Feature 6 — Client Portal

## Part 3 Client-Safe Socrates Contract

Client-safe Socrates filtering rules are documented here for future client-safe Socrates work, but client-safe Socrates routes are deferred and are not part of the current frontend handoff. Current client portal routes expose tokenized projections only. Any future client-safe Socrates implementation may use shared documents and client-safe brain summaries only. Backend validation must strip message/thread targets, raw proposal ids, provider refs, connector metadata, internal decisions, and internal LiveDoc/provenance details before citations/open-targets are returned.

## Day 6 client-safe smoke coverage

The backend launch-loop smoke can create a manager client share and exercise:

- `GET /v1/client/:token/bootstrap`
- `GET /v1/client/:token/project-summary`
- `GET /v1/client/:token/brain`
- `GET /v1/client/:token/documents`

It also attempts internal authenticated client access to connector, communication timeline, message, and review routes and expects `403` or `404`. If client share creation is unavailable in a staging environment, the smoke reports the portal portion as degraded while still running authenticated client leak checks.
## 1. Feature Name and Purpose

**Feature 6: Client Portal** is Orchestra's externally-accessible, tokenized read-only window into a project's shared current truth.

It allows a manager to create a secure, revocable share link for a specific project. An external client stakeholder opens that link — with no login required — and sees a curated, server-filtered view of the project: the Product Brain summary, the Brain Graph, shared documents, and accepted change summaries. Client-safe Socrates is documented as a future filtered surface, but its routes are not registered in the current implementation.

Fireflies.ai transcript evidence is internal-only. Client portal projections must not expose raw transcript text, speaker names/emails, transcript ids, provider URLs, recording URLs, connector metadata, message/thread ids, or raw Fireflies-derived proposal internals. A client may only see safe accepted summaries after manager acceptance changes current truth.

The portal is not a "public website." It is a tokenized projection surface, scoped per project and per share configuration.

---

## 2. Product Role in Orchestra

Orchestra's full product truth (PRDs, internal docs, messages, decisions, change proposals, communication metadata) is internal. The Client Portal bridges the gap between internal working state and external stakeholder communication without exposing internal team mechanics.

| Internal (manager/dev) | External (client portal) |
|------------------------|--------------------------|
| Full Brain with source evidence | Safe Brain summary only |
| All documents + internal notes | Only `shared_with_client` documents |
| Change proposals + source messages | Accepted change summaries (text only) |
| Internal decisions + metadata | Hidden by default |
| Communication threads/messages | Hidden by default |
| Full Socrates with all citations | Client-safe Socrates rules documented; routes deferred |
| Dashboard with team pressure | Not exposed |

Feature 6 is built as a backend-first, server-enforced projection system. The frontend cannot "see" internal data and choose not to render it — the data is never sent.

---

## 3. Exact Scope

**In scope:**
- `ProjectClientShare` model, migration, token helper
- Manager share-management API (create/list/get/update/rotate/revoke)
- Public tokenized client routes (`/v1/client/:token/*`)
- Client-safe Product Brain projection
- Client-safe Brain Graph projection (filtered nodes/edges)
- Client-safe document list and viewer
- Client-safe anchor/section retrieval
- Client-safe document search
- Client-safe provenance (stripped of internal refs)
- Client-safe project summary (dashboard-lite)
- Bootstrap route for frontend initialization
- Audit events for share lifecycle and access
- Application-level rate limiting for tokenized `/v1/client/:token/*` routes via `CLIENT_RATE_LIMIT_*`
- Full test suite (33 tests)
- Updated docs

**Out of scope (intentionally deferred):**
- Client-safe Socrates (schema and service hooks are in place; routes can be added when retrieval filtering is confirmed safe end-to-end)
- Frontend UI for the client portal (repo is backend-only; see `FRONTEND_CONTRACT.md`)
- Real-time share invalidation push (clients see 410 on next request)

---

## 4. What Feature 6 Is NOT

- Not a CMS or public content site
- Not a replacement for manager/dev authenticated routes
- Not a frontend-only access control (all filtering is server-side)
- Not a webhook or event push system
- Not a communication portal (client cannot send or view internal messages)
- Not a full dashboard (no team headcount, no change pressure, no connector status)

---

## 5. User-Facing Outcomes

**Manager can:**
- Create a share link for a project with a configurable visibility profile
- Receive a one-time raw token (stored only as hash in DB)
- Copy the client URL to share with stakeholders
- Update what the client can see (showBrain, showDocuments, enableSocrates, etc.)
- Rotate the token (old token immediately stops working)
- Revoke the share (all future requests with that token get 410)
- See lastAccessedAt to know if client has visited

**Client can:**
- Open the portal URL with no login
- See project name, description, preview URL (if shared)
- See safe Product Brain summary (no internal evidence refs)
- See safe Brain Graph (internal nodes filtered)
- See only explicitly shared documents
- Open shared documents in parsed viewer
- Search within shared documents
- See accepted change summaries as safe text (no proposal IDs)
- See safe provenance for any section

**Client cannot:**
- See internal documents, even by guessing document IDs
- See communication messages, thread IDs, or provider metadata
- See communication insights or change proposals in their full form
- See connector metadata or sync status
- See internal decision metadata
- See manager/dev-only routes at all (token routes are separate)
- Reuse a revoked or expired token

---

## 6. Core Internal Objects

| Object | Purpose |
|--------|---------|
| `ProjectClientShare` | Share record: tokenHash, config, status, expiresAt |
| `ClientShareConfig` | Visibility profile (showBrain, showDocuments, enableSocrates, allowedDocumentIds, etc.) |
| `ClientShareStatus` | `active` \| `revoked` \| `expired` |
| Raw share token | Returned once (create/rotate), never stored |
| Token hash | HMAC-SHA256 of raw token, stored in DB |
| Token prefix | First 10 chars of raw token, stored for display |

---

## 7. Data Model

### New enum

```prisma
enum ClientShareStatus {
  active
  revoked
  expired
}
```

### New model

```prisma
model ProjectClientShare {
  id             String            @id @default(uuid()) @db.Uuid
  projectId      String            @map("project_id") @db.Uuid
  orgId          String            @map("org_id") @db.Uuid
  name           String
  tokenHash      String            @unique @map("token_hash")
  tokenPrefix    String            @map("token_prefix")
  status         ClientShareStatus @default(active)
  expiresAt      DateTime?         @map("expires_at") @db.Timestamptz(6)
  revokedAt      DateTime?         @map("revoked_at") @db.Timestamptz(6)
  revokedBy      String?           @map("revoked_by") @db.Uuid
  createdBy      String            @map("created_by") @db.Uuid
  createdAt      DateTime          @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt      DateTime          @updatedAt @map("updated_at") @db.Timestamptz(6)
  lastAccessedAt DateTime?         @map("last_accessed_at") @db.Timestamptz(6)
  configJson     Json?             @map("config_json")
  project        Project           @relation(fields: [projectId], references: [id])
  organization   Organization      @relation(fields: [orgId], references: [id])
  creator        User              @relation("client_share_creator", fields: [createdBy], references: [id])

  @@index([projectId, status])
  @@index([orgId, status])
  @@index([expiresAt])
  @@map("project_client_shares")
}
```

### Migration

`prisma/migrations/0010_client_portal/migration.sql` — additive only, no destructive changes.

### Config JSON shape

```typescript
{
  showPreview: boolean;           // default true
  showBrain: boolean;             // default true
  showGraph: boolean;             // default true
  showDocuments: boolean;         // default true
  enableSocrates: boolean;        // default false
  allowedDocumentIds: string[];   // default [] (use all shared_with_client docs)
  showAcceptedChangeSummaries: boolean; // default true
  showAcceptedDecisionSummaries: boolean; // default false
  showCommunicationEvidence: boolean;    // default false
}
```

---

## 8. API Routes

### Manager share-management (requires `internalAuthGuard` + `requireManager`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/v1/projects/:projectId/client-shares` | List all shares for project |
| POST | `/v1/projects/:projectId/client-shares` | Create share — returns raw token ONCE |
| GET | `/v1/projects/:projectId/client-shares/:shareId` | Get share detail (no raw token) |
| PATCH | `/v1/projects/:projectId/client-shares/:shareId` | Update name/expiresAt/config |
| POST | `/v1/projects/:projectId/client-shares/:shareId/rotate-token` | Rotate token — returns new raw token ONCE |
| POST | `/v1/projects/:projectId/client-shares/:shareId/revoke` | Revoke share immediately |

### Public tokenized client routes (no auth)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/v1/client/:token/bootstrap` | Share config + project info + capabilities + navigation |
| GET | `/v1/client/:token/project-summary` | Client-safe project summary (dashboard-lite) |
| GET | `/v1/client/:token/brain` | Client-safe Product Brain |
| GET | `/v1/client/:token/brain/graph` | Client-safe Brain Graph |
| GET | `/v1/client/:token/documents` | List shared documents |
| GET | `/v1/client/:token/documents/:documentId/view` | Full parsed viewer for shared doc |
| GET | `/v1/client/:token/documents/:documentId/anchors/:anchorId` | Single section |
| GET | `/v1/client/:token/documents/:documentId/search?q=...` | Search within shared doc |
| GET | `/v1/client/:token/documents/:documentId/anchors/:anchorId/provenance` | Safe provenance |

---

## 9. Client Share Management Flow

```
Manager → POST /v1/projects/:projectId/client-shares
         ↓
Backend: generate 32-byte random token → prefix cs_
         HMAC-SHA256 hash with CLIENT_SHARE_TOKEN_SECRET
         store: { tokenHash, tokenPrefix, configJson, status:"active" }
         return: { share, token: rawToken, clientUrl }
                                    ↓
Manager copies clientUrl → sends to client stakeholder

Client opens /client/<rawToken>
         ↓
Backend: hash incoming token
         look up by tokenHash (indexed unique)
         verify timing-safe
         check status != "revoked"
         check expiresAt (lazy expiry if past)
         update lastAccessedAt (async)
         audit client_share_accessed (async)
         apply config filters to all response data
```

`clientUrl` is built from `CLIENT_PORTAL_BASE_URL`, falling back to `FRONTEND_BASE_URL` and then `APP_BASE_URL` only outside production-style configuration. Production env validation requires a frontend/client-portal base URL so share links do not point at the API host when API and frontend are on separate domains.

---

## 10. Token Security Model

| Property | Implementation |
|----------|---------------|
| Entropy | `randomBytes(32)` → 256 bits |
| Encoding | `base64url` → URL-safe opaque string |
| Format | `cs_<base64url>`; public route params require `cs_` plus 43 URL-safe base64url characters before token lookup |
| Hash | HMAC-SHA256 with `CLIENT_SHARE_TOKEN_SECRET` |
| Storage | Only `tokenHash` stored; raw token discarded after generation |
| Display | `tokenPrefix` (first 10 chars) for UI identification |
| Lookup | Hash incoming token → find by `tokenHash` (DB unique index) |
| Timing safety | `timingSafeEqual(Buffer, Buffer)` — constant-time comparison |
| Revocation | Set `status=revoked`, `revokedAt`, `revokedBy`; token lookup returns 410 |
| Expiry | `expiresAt` checked on every request; lazy status update to `expired` |
| Rotation | Generate new token → replace `tokenHash`/`tokenPrefix`; old token immediately invalid |
| Logging | Raw token never in logs, audit payloads, list/detail responses |
| Env var | `CLIENT_SHARE_TOKEN_SECRET` (32+ chars and non-placeholder required in production) |

---

## 11. Public Client Portal Flow

```
GET /v1/client/:token/bootstrap
→ resolveShareByToken (hash, lookup, verify, check status/expiry)
→ return { share config, project, capabilities, navigation }

Frontend uses capabilities to render tabs/sections

GET /v1/client/:token/brain       [if capabilities.brain]
→ resolve token
→ check config.showBrain
→ fetch accepted product_brain artifact
→ projectBrainForClient() strips internal decisions, evidenceRefs, message IDs
→ return safe summary

GET /v1/client/:token/brain/graph [if capabilities.graph]
→ resolve token
→ check config.showGraph
→ fetch brain_graph artifact + BrainNode/BrainEdge rows
→ getClientSafeNodeIds() — only nodes linked to shared_with_client doc sections
→ projectGraphForClient() — exclude source_cluster nodes, filter edges
→ return safe graph

GET /v1/client/:token/documents   [if capabilities.documents]
→ resolve token
→ check config.showDocuments
→ query Document WHERE visibility=shared_with_client [+ allowedDocumentIds filter]
→ projectDocumentListForClient() — strips uploader, internal metadata

GET /v1/client/:token/documents/:documentId/view
→ resolve token
→ assertDocumentIsShared() — 404 if not shared_with_client [no reveal]
→ fetch sections for current version
→ per-section: getSectionAcceptedChangeSummaries() — text only, no IDs
→ projectSectionForClient() — strips acceptedBy, messageRefs, brainNodeRefs
```

---

## 12. Client-Safe Product Brain Model

The Product Brain artifact (`artifact_versions.payload_json`) contains internal fields that must be stripped:

| Field in artifact | Client sees |
|-------------------|------------|
| `executiveSummary` | ✓ as `whatTheProductIs` |
| `targetAudience` | ✓ as `whoItIsFor` |
| `mainFlows` | ✓ |
| `modules` | ✓ |
| `constraints` | ✓ |
| `integrations` | ✓ |
| `unresolvedAreas` | ✓ |
| `acceptedDecisions` | ✗ stripped |
| `recentAcceptedChanges` (with proposalIds) | ✗ stripped; replaced with safe text summaries |
| `evidenceRefs` (with messageIds, documentIds) | ✗ stripped |

Accepted change summaries (text only) are shown only if `config.showAcceptedChangeSummaries=true`.

---

## 13. Client-Safe Graph Model

Node filtering rules:
- Include node only if it has a `BrainSectionLink` pointing to a `DocumentSection` from a `shared_with_client` document
- Exclude `source_cluster` node type always
- Exclude edges where either endpoint node was filtered out

Response includes `meta.hiddenInternalNodeCount` so the frontend can optionally show "N internal items hidden."

---

## 14. Client-Safe Document Viewer Model

Document access rules:
- `Document.visibility` must be `shared_with_client`
- If `config.allowedDocumentIds` is non-empty, document must also be in that list
- Both checks are enforced server-side in `assertDocumentIsShared()`

Section read model stripping:
- Accepted change markers: text summary only, no proposal IDs, no `acceptedBy`, no message refs
- No `linkedBrainNodeIds`, `linkedMessageRefs`, `linkedThreadIds`
- No internal user IDs
- `acceptedChangeSummaries: string[]` — raw strings only

---

## 15. Client-Safe Provenance Model

Provenance (`/anchors/:anchorId/provenance`) returns:
- The target section (text, headingPath, anchorId)
- Adjacent sections (±2 in order) for context
- `acceptedChangeSummaries` for the target section (text only)
- NO internal message refs
- NO internal decision IDs
- NO proposalIds, acceptedBy, or communication evidence

---

## 16. Client-Safe Socrates Model

Client-safe Socrates filtering rules are **documented but route-deferred**. `enableSocrates` exists in the share config and defaults to `false`, but no public `/v1/client/:token/socrates/*` routes are registered in the current implementation.

When client-safe Socrates routes are implemented in a later iteration, they must follow these constraints:
- Client sessions must be token-scoped under `/v1/client/:token/socrates/*`
- `pageContext` is forced to `client_view`
- Retrieval must use only `shared_with_client` document chunks
- No `CommunicationMessageChunk` retrieval
- Citations: only `document_section` and `document_chunk` types
- Open targets: only `document_section`, no `message`, `thread`, `change_proposal`, `decision_record`
- No internal message IDs in any output
- Sessions linked to `shareId`, not a real `userId`

Full client Socrates routes are not registered in this iteration and are not part of the current frontend handoff. The `requireSocratesEnabled()` helper is available in `ClientViewService` for when routes are added.

---

## 17. Role Filtering / Authorization Rules

| Actor | Access |
|-------|--------|
| Unauthenticated + valid token | Public client routes only |
| Unauthenticated + invalid/expired/revoked token | 404 or 410 |
| Authenticated manager | All manager share-management routes |
| Authenticated dev | No access to share-management routes |
| Authenticated client (projectRole=client) | No access to share-management routes |
| Any authenticated user | Manager/dev authenticated routes unchanged |

`requireManager` on all share-management routes enforces `workspaceRoleDefault === "manager"`.

Public client routes have no auth header — `resolveShareByToken` is the sole gate.

---

## 18. Interaction with Feature 1 (Product Brain)

- Feature 6 reads `ArtifactVersion` records with `artifactType="product_brain"` and `status="accepted"`
- Feature 6 reads `BrainNode`, `BrainEdge`, `BrainSectionLink` for graph projection
- Feature 6 does NOT trigger brain regeneration
- Feature 6 does NOT write to any artifact tables
- `getClientSafeNodeIds()` queries `BrainSectionLink` to determine which nodes are anchored to shared docs

---

## 19. Interaction with Feature 2 (Socrates)

- Feature 6 does not call `SocratesService` in the current implementation
- `client_view` page context already exists in `SocratesPageContext` enum
- Client-safe Socrates integration is deferred pending safe retrieval filter implementation
- No Socrates session data is exposed through client routes

---

## 20. Interaction with Feature 3 (Live Doc Viewer)

- Feature 6 reuses `DocumentSection` and `DocumentVersion` models
- Feature 6 applies stricter filters than the internal viewer:
  - Only `shared_with_client` docs visible
  - Sections stripped of internal change markers, message refs, acceptedBy
- Feature 6 does NOT call `DocumentService.getViewerPayload()` (would include internal data)
- Feature 6 uses direct Prisma queries with explicit client-safe projection functions

---

## 21. Interaction with Feature 4 (Dashboard)

- Feature 6 does NOT expose the Dashboard payload
- Feature 6 provides a lightweight `project-summary` route instead
- The summary includes: shared doc count, safe brain summary, recent accepted change summaries
- No change pressure, no team headcount, no connector counts, no internal allocation data

---

## 22. Interaction with Feature 5 (Communication Layer)

- Feature 6 never exposes communication data by default (`showCommunicationEvidence: false`)
- Accepted changes that originated from communication messages are shown ONLY as summary text
- No message IDs, thread IDs, provider permalinks, or sender labels are exposed
- `SpecChangeLink` records with `linkType="message"` are not traversed in client routes
- Communication connector metadata is completely hidden

---

## 23. Tech Stack Used

- Node.js + TypeScript + Fastify (consistent with all other modules)
- Prisma (`ProjectClientShare` model + migration 0010)
- `node:crypto` — `randomBytes`, `createHmac`, `timingSafeEqual`
- Zod — request validation schemas
- `AuditService` — audit events for share lifecycle
- `ProjectService.ensureProjectManager` — manager gate on share management

---

## 24. Libraries / Packages / Services Used

| Component | Library |
|-----------|---------|
| Token HMAC | `node:crypto` (no new dependencies) |
| Schema validation | `zod` (existing) |
| DB access | `@prisma/client` (existing, new model added) |
| Audit | `AuditService` (existing) |
| Manager gate | `ProjectService.ensureProjectManager` (existing) |
| Auth guard | `internalAuthGuard`, `requireManager` from `src/app/auth.ts` |

No new npm packages added.

---

## 25. Validation and Security Rules

1. `CLIENT_SHARE_TOKEN_SECRET` must be 32+ chars and non-placeholder in production
2. Token: 32 random bytes → base64url → `cs_` prefix
3. Only HMAC-SHA256 hash stored; raw token discarded after return
4. Timing-safe comparison: `timingSafeEqual(Buffer, Buffer)` — not string comparison
5. Token lookup: DB unique index on `tokenHash` prevents timing oracle from index timing
6. Revocation: checked before any data is returned
7. Expiry: checked before any data is returned; lazy DB update to `expired` status
8. Document guard: `assertDocumentIsShared()` checks both `visibility` and `allowedDocumentIds`
9. `allowedDocumentIds` validated as UUIDs (Zod)
10. Graph filter: `source_cluster` nodes excluded unconditionally
11. Brain projection: `evidenceRefs`, `acceptedDecisions`, internal proposal IDs stripped unconditionally
12. Raw token never logged, never in audit payloads (only `tokenPrefix` in audit)
13. Async `lastAccessedAt` update: `void prisma.update().catch(() => undefined)` — non-blocking, silent on error
14. `resolveShareByToken` returns identical 404 for "not found" and "bad token" — no oracle

---

## 26. Error Handling and Edge Cases

| Scenario | Response |
|----------|---------|
| Invalid token | `404 client_share_not_found` |
| Revoked token | `410 client_share_revoked` |
| Expired token | `410 client_share_expired` |
| Feature disabled in config | `403 client_share_feature_disabled` |
| Internal document requested by ID | `404 client_document_not_shared` (no reveal) |
| No accepted brain yet | `404 brain_not_ready` |
| No accepted graph yet | `404 graph_not_ready` |
| Anchor not in shared doc | `404 anchor_not_found` |
| Dev tries to create share | `403 manager_access_required` |
| Client tries to create share | `403 manager_access_required` |
| Share for wrong project | `404 client_share_not_found` |

---

## 27. Testing Strategy

33 tests in `tests/client-view.test.ts`:

| Group | Count | What is tested |
|-------|-------|---------------|
| Token helper | 7 | Generation, prefix, hash, verify correct/wrong/wrong-secret, determinism |
| ClientSharesService | 8 | Create/list/rotate/revoke/resolve; revoked/expired/invalid token rejection; dev gate |
| Projection: brain | 3 | Internal field stripping, safe field inclusion, change summary gating |
| Projection: graph | 3 | source_cluster exclusion, dangling edge exclusion, hiddenCount |
| Projection: docs | 1 | Uploader field stripping |
| Projection: section | 1 | Internal ref stripping |
| Projection: summary | 1 | No pressure/connector/team data |
| ClientViewService.getBootstrap | 2 | Correct nav, previewUrl gated by config |
| ClientViewService.listDocuments | 2 | Only shared docs, 403 when feature disabled |
| ClientViewService.getDocumentView | 1 | Internal doc by guessed ID → 404 no reveal |
| ClientViewService.getBrain | 1 | Internal message refs, decision IDs stripped |
| Regression | 1 | Manager gate still rejects non-manager |

All 167 pre-existing tests continue to pass. Total: **200 tests**.

---

## 28. Performance / Read-Model Strategy

- Token lookup: single DB query by unique index (`tokenHash`) — O(1)
- `lastAccessedAt`: fire-and-forget async update — does not block response
- Audit events: fire-and-forget — does not block response
- `getClientSafeNodeIds()`: 3 DB queries (documents → versions → sections → links); acceptable for per-request graph filtering; can be cached if needed
- No new background jobs required
- Snapshot invalidation: not applicable (client view reads live data, not snapshots)

---

## 29. Production-Readiness Notes

- Set `CLIENT_SHARE_TOKEN_SECRET` to a cryptographically random 32+ char value
- App will refuse to start in production with `change_me` default
- `expiresAt` recommended for all externally-distributed tokens
- Revoke shares when a client engagement ends
- Rotate tokens if a share URL is accidentally leaked
- Raw token appears only in `POST /client-shares` and `POST /rotate-token` responses; log scrubbing for those endpoints is the caller's responsibility
- Tokenized `/v1/client/:token/*` routes are covered by the generic Fastify limiter and the stricter `CLIENT_RATE_LIMIT_*` profile; public deployments should still keep shared gateway/WAF limits in front of multi-instance API nodes.

---

## 30. File / Module Map

```
src/modules/client-view/
  client-share-token.ts        Token generation, hashing, timing-safe verification
  client-view.schemas.ts       Zod schemas: config, create/update body, route params
  client-shares.service.ts     ClientSharesService: create/list/get/update/rotate/revoke/resolve
  client-view.projections.ts   Pure projection functions: brain, graph, docs, section, summary
  client-view.service.ts       ClientViewService: bootstrap/summary/brain/graph/docs/viewer
  client-view.routes.ts        Fastify route registration (manager + public token routes)

prisma/
  schema.prisma                Added: ClientShareStatus enum, ProjectClientShare model
  migrations/0010_client_portal/migration.sql

src/config/env.ts              Added: CLIENT_SHARE_TOKEN_SECRET
src/types/index.ts             Added: ClientSharesService, ClientViewService to AppServices
src/setup-context.ts           Instantiates and wires ClientSharesService + ClientViewService
src/app/build-app.ts           Registers registerClientViewRoutes at /v1 prefix

tests/
  client-view.test.ts          33 Feature 6 tests
```

---

## 31. Known Limitations / Intentionally Deferred Work

| Item | Status |
|------|--------|
| Client-safe Socrates routes | Deferred — retrieval filter needs end-to-end verification |
| Frontend UI pages | Deferred — repo is backend-only; see FRONTEND_CONTRACT.md |
| `showCommunicationEvidence=true` rendering | Stub in config; not implemented (defaults to hidden) |
| `showAcceptedDecisionSummaries=true` | Config field exists; summary projection returns empty for decisions |
| Real-time share invalidation push | Not implemented; clients see 410 on next request |
| Per-share analytics / access log table | AuditEvent used instead; no dedicated access log table |
| Share reactivation after revocation | Not implemented; rotate a new share instead |
