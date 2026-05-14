# Orchestra — Schema Source of Truth

**Version**: Extracted from code, not docs. All types reflect actual runtime shapes.
**Repo**: `orchestra-new-audited`
**Generated from**: `prisma/schema.prisma`, `src/modules/*/schemas.ts`, `src/lib/`, `src/types/`, `src/config/env.ts`, `src/worker.ts`

## Retrieval runtime types

Brain-Centric CHR-RAG Part 2 adds runtime-only retrieval metadata; it does not add a Prisma migration. Existing `document_chunks` and `communication_message_chunks` contextual/lexical content and embedding columns remain the indexing source for dense and lexical retrieval.

Runtime `RetrievalCandidate` objects now carry optional component scores and trace fields: vector, lexical, graph, source-precedence, page-context, selected-object, recency, citation-availability, final score, citationRef, dashboardSnapshotId, retrievalStage, whySelected, and existing artifact/node/edge/section/chunk/message/thread/change/decision IDs.

Evidence cards are prompt-only objects with capped excerpts, why-selected rationale, confidence, citationRef, openTarget, and trace IDs. They are not stored in Prisma.

## Eval runtime schemas

Part 4 adds strict runtime schemas for eval infrastructure only; no Prisma migration is required. `evals/helpers/schemas.ts` defines Zod schemas for:

- Socrates eval cases
- message-intelligence eval cases
- token-budget expectations
- required/forbidden citation and open-target refs
- golden project fixture manifests

Unknown eval fields fail fast during load. Part 4 target-count cases also carry `materialityKey`, and the runtime gate rejects missing or duplicate materiality keys. The runtime gate enforces materialized category minimums and structured report summaries, but these are eval-time contracts rather than persisted database schema.

---

## Runtime Retrieval Plan Types

AI Layer Part 1 adds runtime TypeScript retrieval types only; no Prisma migration is required. `RetrievalPlan` contains intent, page context, selected ref, primary/supporting/forbidden domains, source precedence, must/should include domains, candidate limits, accepted-truth/original-evidence/graph/dashboard requirements, selected-object boosts, page boosts, role-safety flags, and a non-secret explanation.

Retrieval domains include Product Brain, accepted changes, decisions, brain nodes/edges, document sections/chunks, communication messages/threads/chunks, dashboard snapshots, live-doc sections, and client-safe brain/document projections. Client-safe plans forbid dashboard snapshots, internal communications, proposal/change internals, decision metadata, connector metadata, and provider refs until a dedicated client-safe dashboard projection exists.

Retrieval candidates are runtime evidence objects, not database rows. Candidate factories attach traceability metadata where available: artifact version, brain node/edge, document section/chunk, message/thread, accepted change, decision record, source precedence, evidence role, client visibility, and an existing open-target shape. Client-view Product Brain candidates are built from the server-side client-safe projection and strip message, proposal, decision, connector, and provider refs before reranking/citation validation.

## Table of Contents

1. [Database Models (Prisma)](#1-database-models-prisma)
2. [Prisma Enums](#2-prisma-enums)
3. [Database Indexes and Constraints](#3-database-indexes-and-constraints)
4. [Migration History](#4-migration-history)
5. [API Request/Response Schemas (Zod)](#5-api-requestresponse-schemas-zod)
6. [Response Envelope](#6-response-envelope)
7. [Auth / JWT Schema](#7-auth--jwt-schema)
8. [AI Output Schemas](#8-ai-output-schemas)
9. [RAG / Retrieval Schemas](#9-rag--retrieval-schemas)
10. [Session and Context Schemas](#10-session-and-context-schemas)
11. [Citation and Open-Target Schemas](#11-citation-and-open-target-schemas)
12. [Provider-Normalized Communication Types](#12-provider-normalized-communication-types)
13. [Job / Worker Payload Schemas](#13-job--worker-payload-schemas)
14. [Dashboard Snapshot Schemas](#14-dashboard-snapshot-schemas)
15. [Viewer Payload Schemas](#15-viewer-payload-schemas)
16. [Audit Event Schemas](#16-audit-event-schemas)
17. [Credential Vault Schema](#17-credential-vault-schema)
18. [OAuth State Schema](#18-oauth-state-schema)
19. [Provider Adapter Interface Types](#19-provider-adapter-interface-types)
20. [State Machines](#20-state-machines)
21. [Env / Config Schema](#21-env--config-schema)
22. [Cross-Schema Invariants](#22-cross-schema-invariants)

---

## 1. Database Models (Prisma)

### Organization

```prisma
model Organization {
  id        String   @id @default(cuid())
  name      String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  users    User[]
  projects Project[]
}
```

---

### User

```prisma
model User {
  id                   String    @id @default(cuid())
  orgId                String
  email                String
  passwordHash         String
  displayName          String
  workspaceRoleDefault String    @default("dev")   // "manager" | "dev" | "client"
  globalRole           String    @default("member") // "admin" | "member"
  createdAt            DateTime  @default(now())
  updatedAt            DateTime  @updatedAt
  lastLoginAt          DateTime?

  org            Organization     @relation(fields: [orgId], references: [id])
  refreshTokens  RefreshToken[]
  projectMembers ProjectMember[]
  oauthStates    OAuthState[]

  @@unique([orgId, email])
}
```

**Key constraint**: `[orgId, email]` unique — email is scoped to org, not globally unique.

---

### Feature 7 note

The runtime schema now also includes project-ops models and enums for:

- `ProjectEvent`
- `ProjectDeadline`
- `ProjectFinancialSummary`
- `ProjectSubscription`
- `ProjectEventType`
- `ProjectEventSource`
- `DeadlineStatus`
- `BillingType`
- `SubscriptionStatus`

These power dashboard-adjacent operational reads only. They are intentionally not part of the Product Brain truth artifact chain.

Feature 7 request validation also enforces:

- strict 3-letter uppercase currency codes
- non-negative 2-decimal money values
- bounded chronological date ranges for list/calendar reads
- non-empty update payloads for partial updates

### RefreshToken

```prisma
model RefreshToken {
  id        String   @id @default(cuid())
  userId    String
  tokenHash String   @unique
  expiresAt DateTime
  createdAt DateTime @default(now())
  revokedAt DateTime?

  user User @relation(fields: [userId], references: [id])
}
```

**Note**: Refresh tokens are stored hashed. The raw token is never persisted.

---

### Project

```prisma
model Project {
  id          String    @id @default(cuid())
  orgId       String
  name        String
  description String?
  status      String    @default("active") // "active" | "archived"
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  archivedAt  DateTime?

  org                   Organization           @relation(fields: [orgId], references: [id])
  members               ProjectMember[]
  documents             Document[]
  artifactVersions      ArtifactVersion[]
  specChangeProposals   SpecChangeProposal[]
  decisionRecords       DecisionRecord[]
  communicationThreads  CommunicationThread[]
  communicationConnectors CommunicationConnector[]
  socratesSessions      SocratesSession[]
  dashboardSnapshots    DashboardSnapshot[]
  messageInsights       MessageInsight[]
  threadInsights        ThreadInsight[]
  jobRuns               JobRun[]
}
```

---

### ProjectMember

```prisma
model ProjectMember {
  id                  String      @id @default(uuid()) @db.Uuid
  projectId           String      @map("project_id") @db.Uuid
  userId              String      @map("user_id") @db.Uuid
  projectRole         ProjectRole @map("project_role")
  roleInProject       String?     @map("role_in_project")
  allocationPercent   Int?        @map("allocation_percent")
  weeklyCapacityHours Int?        @map("weekly_capacity_hours")
  isActive            Boolean     @default(true) @map("is_active")
  joinedAt            DateTime    @default(now()) @map("joined_at") @db.Timestamptz(6)
  updatedAt           DateTime    @updatedAt @map("updated_at") @db.Timestamptz(6)

  project Project @relation(fields: [projectId], references: [id])
  user    User    @relation(fields: [userId], references: [id])

  @@unique([projectId, userId])
  @@map("project_members")
}
```

**Note**: `projectRole` is project-scoped. Membership mutations use `ProjectService.ensureProjectManager`, not only the workspace-level `requireManager` helper.

---

### Document

```prisma
model Document {
  id        String   @id @default(cuid())
  projectId String
  title     String
  mimeType  String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  project  Project           @relation(fields: [projectId], references: [id])
  versions DocumentVersion[]
}
```

---

### DocumentVersion

```prisma
model DocumentVersion {
  id           String    @id @default(cuid())
  documentId   String
  projectId    String
  versionLabel String
  status       String    @default("processing") // DocumentVersionStatus enum values
  storageKey   String    // S3 object key
  rawText      String?   @db.Text
  pageCount    Int?
  wordCount    Int?
  uploadedAt   DateTime  @default(now())
  processedAt  DateTime?
  failedAt     DateTime?

  document  Document          @relation(fields: [documentId], references: [id])
  sections  DocumentSection[]
  chunks    DocumentChunk[]
}
```

**Current implementation note**: the canonical Prisma model uses immutable `fileKey`, `checksumSha256`, `mimeType`, `fileSize`, `status`, and `parseRevision` fields on `DocumentVersion`; source bytes are stored through the storage driver and are not rewritten by parse/reprocess jobs.

**Immutability invariant**: source file keys/checksums and uploaded bytes are never mutated after upload. Source evidence is immutable.

**Current-source invariant**: Source Package generation reads only each logical document’s `currentVersionId` when that version is `ready` or `partial`. Historical ready versions remain inspectable but are excluded from current Product Brain source generation.

---

### DocumentSection

```prisma
model DocumentSection {
  id                String  @id @default(cuid())
  documentVersionId String
  projectId         String
  parentSectionId   String?
  title             String?
  headingLevel      Int?
  bodyText          String  @db.Text
  pageStart         Int?
  pageEnd           Int?
  sectionIndex      Int
  anchorId          String?
  wordCount         Int?

  documentVersion DocumentVersion   @relation(fields: [documentVersionId], references: [id])
  parentSection   DocumentSection?  @relation("SectionHierarchy", fields: [parentSectionId], references: [id])
  childSections   DocumentSection[] @relation("SectionHierarchy")
  chunks          DocumentChunk[]
  brainSectionLinks BrainSectionLink[]
  specChangeLinks SpecChangeLink[]
}
```

---

### DocumentChunk

```prisma
model DocumentChunk {
  id                String   @id @default(cuid())
  documentVersionId String
  documentSectionId String?
  projectId         String
  chunkIndex        Int
  rawText           String   @db.Text
  contextualText    String   @db.Text
  embedding         Unsupported("vector(1536)")?
  pageNumber        Int?
  tokenCount        Int?
  createdAt         DateTime @default(now())

  documentVersion DocumentVersion  @relation(fields: [documentVersionId], references: [id])
  documentSection DocumentSection? @relation(fields: [documentSectionId], references: [id])
}
```

**Vector column**: `embedding vector(1536)` — pgvector, OpenAI `text-embedding-3-small` / compatible 1536-dim model.

**Current implementation note**: document sections/chunks are keyed by `documentVersionId + parseRevision`; chunks store raw `content`, `contextualContent`, and `lexicalContent`. Viewer/source surfaces render raw content, while embeddings and lexical retrieval use contextual/lexical content.

---

### ArtifactVersion

```prisma
model ArtifactVersion {
  id             String    @id @default(cuid())
  projectId      String
  artifactType   String    // ArtifactType enum values
  status         String    @default("draft") // ArtifactStatus enum values
  versionNumber  Int
  payload        Json
  supersededById String?
  acceptedAt     DateTime?
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt

  project            Project              @relation(fields: [projectId], references: [id])
  supersededBy       ArtifactVersion?     @relation("ArtifactSupersession", fields: [supersededById], references: [id])
  supersedes         ArtifactVersion[]    @relation("ArtifactSupersession")
  brainNodes         BrainNode[]
  brainEdges         BrainEdge[]
  specChangeProposals SpecChangeProposal[] @relation("AcceptedBrainVersion")
}
```

**Versioning invariant**: When a new accepted brain is created, the previous `ArtifactVersion` is updated to set `supersededById`. Only one `status="accepted"` brain artifact per project at any time.

---

### BrainNode

```prisma
model BrainNode {
  id               String  @id @default(cuid())
  artifactVersionId String
  projectId        String
  nodeKey          String
  nodeType         String  // BrainNodeType enum values
  label            String
  summary          String? @db.Text
  payload          Json?
  pageStart        Int?
  pageEnd          Int?

  artifactVersion  ArtifactVersion  @relation(fields: [artifactVersionId], references: [id])
  outgoingEdges    BrainEdge[]      @relation("EdgeSource")
  incomingEdges    BrainEdge[]      @relation("EdgeTarget")
  sectionLinks     BrainSectionLink[]
  specChangeLinks  SpecChangeLink[]

  @@unique([artifactVersionId, nodeKey])
}
```

---

### BrainEdge

```prisma
model BrainEdge {
  id               String @id @default(cuid())
  artifactVersionId String
  projectId        String
  sourceNodeId     String
  targetNodeId     String
  edgeType         String // BrainEdgeType enum values
  label            String?
  weight           Float  @default(1.0)

  artifactVersion ArtifactVersion @relation(fields: [artifactVersionId], references: [id])
  sourceNode      BrainNode       @relation("EdgeSource", fields: [sourceNodeId], references: [id])
  targetNode      BrainNode       @relation("EdgeTarget", fields: [targetNodeId], references: [id])
}
```

---

### BrainSectionLink

```prisma
model BrainSectionLink {
  id          String @id @default(cuid())
  brainNodeId String
  sectionId   String
  projectId   String
  linkStrength Float @default(1.0)

  brainNode BrainNode       @relation(fields: [brainNodeId], references: [id])
  section   DocumentSection @relation(fields: [sectionId], references: [id])

  @@unique([brainNodeId, sectionId])
}
```

---

### SpecChangeProposal

```prisma
model SpecChangeProposal {
  id                   String    @id @default(cuid())
  projectId            String
  title                String
  summary              String    @db.Text
  status               String    @default("needs_review") // SpecChangeStatus enum values
  proposedById         String?
  reviewedById         String?
  acceptedBy           String?
  rejectedBy           String?
  acceptedAt           DateTime?
  rejectedAt           DateTime?
  rejectionReason      String?   @db.Text
  sourceMessageCount   Int       @default(0)
  acceptedBrainVersionId String?
  externalEvidenceRefs Json?
  createdAt            DateTime  @default(now())
  updatedAt            DateTime  @updatedAt

  project             Project          @relation(fields: [projectId], references: [id])
  acceptedBrainVersion ArtifactVersion? @relation("AcceptedBrainVersion", fields: [acceptedBrainVersionId], references: [id])
  links               SpecChangeLink[]
}
```

**Acceptance invariant**: `accept()` validates:
1. `sourceMessageCount > 0`
2. At least one link with `linkType="document_section"`
3. At least one link with `linkType="brain_node"`

---

### SpecChangeLink

```prisma
model SpecChangeLink {
  id                 String  @id @default(cuid())
  proposalId         String
  projectId          String
  linkType           String  // SpecChangeLinkType enum values
  relationship       String  // SpecChangeLinkRelationship enum values
  documentSectionId  String?
  brainNodeId        String?
  messageId          String?
  externalRef        String?

  proposal        SpecChangeProposal @relation(fields: [proposalId], references: [id])
  documentSection DocumentSection?   @relation(fields: [documentSectionId], references: [id])
  brainNode       BrainNode?         @relation(fields: [brainNodeId], references: [id])
  message         CommunicationMessage? @relation(fields: [messageId], references: [id])
}
```

**Link types**: `"message"` | `"thread"` | `"document_section"` | `"brain_node"`
**Relationship types**: `"source"` | `"affected"` | `"context"`

---

### DecisionRecord

```prisma
model DecisionRecord {
  id          String   @id @default(cuid())
  projectId   String
  title       String
  body        String   @db.Text
  status      String   @default("open") // DecisionStatus enum values
  decidedById String?
  decidedAt   DateTime?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  project Project @relation(fields: [projectId], references: [id])
}
```

---

### CommunicationConnector

```prisma
model CommunicationConnector {
  id              String    @id @default(cuid())
  projectId       String
  orgId           String
  provider        String    // CommunicationProvider enum values
  accountLabel    String
  status          String    @default("pending") // ConnectorStatus enum values
  syncMode        String    @default("manual")  // ConnectorSyncMode enum values
  lastSyncAt      DateTime?
  lastSyncError   String?
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  credentialRef   String?   // CredentialVault key (not the credential itself)

  project Project               @relation(fields: [projectId], references: [id])
  threads CommunicationThread[]
  syncRuns CommunicationSyncRun[]
}
```

---

### CommunicationThread

```prisma
model CommunicationThread {
  id                String    @id @default(cuid())
  projectId         String
  connectorId       String
  providerThreadId  String
  subject           String?
  participantEmails Json?     // string[]
  threadType        String    @default("email") // ThreadType enum values
  messageCount      Int       @default(0)
  firstMessageAt    DateTime?
  lastMessageAt     DateTime?
  threadStateHash   String?
  isDeletedByProvider Boolean @default(false)
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  project   Project                @relation(fields: [projectId], references: [id])
  connector CommunicationConnector @relation(fields: [connectorId], references: [id])
  messages  CommunicationMessage[]
  insights  ThreadInsight[]

  @@unique([connectorId, providerThreadId])
}
```

---

### CommunicationMessage

```prisma
model CommunicationMessage {
  id                  String    @id @default(cuid())
  projectId           String
  threadId            String
  connectorId         String
  providerMessageId   String?
  fromEmail           String?
  fromName            String?
  toEmails            Json?     // string[]
  ccEmails            Json?     // string[]
  subject             String?
  bodyText            String?   @db.Text
  bodyHtml            String?   @db.Text
  bodyHash            String?
  sentAt              DateTime?
  receivedAt          DateTime?
  importedAt          DateTime  @default(now())
  isDeletedByProvider Boolean   @default(false)
  revisionCount       Int       @default(0)

  thread      CommunicationThread         @relation(fields: [threadId], references: [id])
  revisions   CommunicationMessageRevision[]
  attachments CommunicationAttachment[]
  chunks      CommunicationMessageChunk[]
  insights    MessageInsight[]
  changeLinks SpecChangeLink[]
}
```

---

### CommunicationMessageRevision

```prisma
model CommunicationMessageRevision {
  id          String   @id @default(cuid())
  messageId   String
  bodyText    String?  @db.Text
  bodyHtml    String?  @db.Text
  bodyHash    String
  revisedAt   DateTime @default(now())

  message CommunicationMessage @relation(fields: [messageId], references: [id])
}
```

---

### CommunicationAttachment

```prisma
model CommunicationAttachment {
  id          String   @id @default(cuid())
  messageId   String
  filename    String
  mimeType    String
  sizeBytes   Int?
  storageKey  String?
  createdAt   DateTime @default(now())

  message CommunicationMessage @relation(fields: [messageId], references: [id])
}
```

---

### CommunicationMessageChunk

```prisma
model CommunicationMessageChunk {
  id            String   @id @default(cuid())
  messageId     String
  projectId     String
  connectorId   String
  chunkIndex    Int
  rawText       String   @db.Text
  contextualText String  @db.Text
  embedding     Unsupported("vector(1536)")?
  tokenCount    Int?
  createdAt     DateTime @default(now())

  message CommunicationMessage @relation(fields: [messageId], references: [id])
}
```

**Vector column**: `embedding vector(1536)` — same pgvector schema as DocumentChunk.

---

### CommunicationSyncRun

```prisma
model CommunicationSyncRun {
  id            String    @id @default(cuid())
  connectorId   String
  projectId     String
  status        String    @default("running") // SyncRunStatus enum values
  triggeredBy   String    @default("manual")
  startedAt     DateTime  @default(now())
  completedAt   DateTime?
  errorMessage  String?
  threadsFound  Int?
  messagesFound Int?

  connector CommunicationConnector @relation(fields: [connectorId], references: [id])
}
```

---

### OAuthState

```prisma
model OAuthState {
  id          String   @id @default(cuid())
  userId      String
  projectId   String
  provider    String
  stateToken  String   @unique
  expiresAt   DateTime
  used        Boolean  @default(false)
  createdAt   DateTime @default(now())

  user User @relation(fields: [userId], references: [id])
}
```

---

### ProviderWebhookEvent

```prisma
model ProviderWebhookEvent {
  id            String   @id @default(cuid())
  connectorId   String?
  provider      String
  eventType     String
  payloadJson   Json
  processedAt   DateTime?
  errorMessage  String?
  receivedAt    DateTime @default(now())
}
```

---

### MessageInsight

```prisma
model MessageInsight {
  id               String   @id @default(cuid())
  projectId        String
  messageId        String
  insightType      String   // InsightType enum values
  confidence       Float
  summary          String   @db.Text
  affectedRefsJson Json?    // { documentSectionIds: string[], brainNodeIds: string[] }
  shouldCreateProposal Boolean @default(false)
  bodyHash         String
  classifiedAt     DateTime @default(now())

  message  CommunicationMessage @relation(fields: [messageId], references: [id])
  project  Project              @relation(fields: [projectId], references: [id])

  @@unique([messageId, bodyHash])
}
```

**Key field**: `affectedRefsJson` contains backend-validated refs nominated from `ImpactResolverService` candidates. Invalid classifier refs are dropped and reduce confidence. Communication-generated requirement/clarification/contradiction/decision/approval proposals require at least one validated `documentSectionId` and one validated `brainNodeId`; no-ref global decision candidates are deferred until the schema can represent a safe global truth target.

**Idempotency invariant**: `(messageId, bodyHash)` is append-preserving. Re-running classification for the same hash returns the existing insight instead of overwriting it; an edited message receives a new body hash and a new insight row.

---

### ThreadInsight

```prisma
model ThreadInsight {
  id              String   @id @default(cuid())
  projectId       String
  threadId        String
  insightType     String   // InsightType enum values
  confidence      Float
  summary         String   @db.Text
  threadStateHash String
  classifiedAt    DateTime @default(now())

  thread  CommunicationThread @relation(fields: [threadId], references: [id])
  project Project             @relation(fields: [projectId], references: [id])

  @@unique([threadId, threadStateHash])
}
```

**Idempotency invariant**: `(threadId, threadStateHash)` is append-preserving. Re-running classification for the same thread snapshot returns the existing insight. Thread-derived proposals link all source messages captured in the thread insight, not only the first message.

---

### AuditEvent

```prisma
model AuditEvent {
  id         String   @id @default(cuid())
  projectId  String?
  orgId      String?
  actorId    String?
  eventType  String   // AuditEventType enum values
  entityType String?
  entityId   String?
  payload    Json?
  occurredAt DateTime @default(now())
}
```

---

### SocratesSession

```prisma
model SocratesSession {
  id               String   @id @default(cuid())
  projectId        String
  userId           String
  pageContext      String?  // PageContext enum values
  selectedRefType  String?  // SelectedRefType enum values
  selectedRefId    String?
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  project  Project          @relation(fields: [projectId], references: [id])
  messages SocratesMessage[]
  suggestions SocratesSuggestion[]
}
```

---

### SocratesMessage

```prisma
model SocratesMessage {
  id                String   @id @default(uuid())
  sessionId         String
  role              String   // "user" | "assistant"
  content           String   @db.Text
  answerPayloadJson Json?    // strict AnswerSchema persisted after validation
  responseStatus    String?  // "streaming" | "completed" | "failed"
  createdAt         DateTime @default(now())

  session   SocratesSession    @relation(fields: [sessionId], references: [id])
  citations SocratesCitation[]
  openTargets SocratesOpenTarget[]
}
```

---

### SocratesCitation

```prisma
model SocratesCitation {
  id         String  @id @default(cuid())
  messageId  String
  sessionId  String
  projectId  String
  type       String  // CitationType enum values
  refId      String
  label      String
  pageNumber Int?
  confidence Float?
  anchorId   String?

  message SocratesMessage @relation(fields: [messageId], references: [id])
}
```

---

### SocratesOpenTarget

```prisma
model SocratesOpenTarget {
  id          String @id @default(cuid())
  messageId   String
  sessionId   String
  projectId   String
  targetType  String // OpenTargetType enum values
  refId       String
  label       String
  description String? @db.Text

  message SocratesMessage @relation(fields: [messageId], references: [id])
}
```

---

### SocratesSuggestion

```prisma
model SocratesSuggestion {
  id          String   @id @default(cuid())
  sessionId   String
  projectId   String
  pageContext String?
  promptText  String   @db.Text
  usedAt      DateTime?
  createdAt   DateTime @default(now())

  session SocratesSession @relation(fields: [sessionId], references: [id])
}
```

---

### DashboardSnapshot

```prisma
model DashboardSnapshot {
  id          String                 @id @default(uuid())
  projectId   String?                // null for general dashboard
  orgId       String
  scope       DashboardSnapshotScope // "general" | "project"
  payloadJson Json
  computedAt  DateTime

  organization Organization @relation(fields: [orgId], references: [id])
  project Project? @relation(fields: [projectId], references: [id])
}
```

**Cache TTL**: `SNAPSHOT_STALE_MS = 5 * 60 * 1000` (5 minutes). Snapshot is stale when `now - computedAt > SNAPSHOT_STALE_MS`.

---

### JobRun

```prisma
model JobRun {
  id             String    @id @default(cuid())
  projectId      String?
  jobName        String
  idempotencyKey String    @unique
  status         String    @default("pending") // JobRunStatus enum values
  payload        Json?
  result         Json?
  errorMessage   String?
  attempt        Int       @default(1)
  startedAt      DateTime?
  completedAt    DateTime?
  failedAt       DateTime?
  createdAt      DateTime  @default(now())

  project Project? @relation(fields: [projectId], references: [id])
}
```

---

### ProjectClientShare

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

  project      Project      @relation(fields: [projectId], references: [id])
  organization Organization @relation(fields: [orgId], references: [id])
  creator      User         @relation("client_share_creator", fields: [createdBy], references: [id])

  @@index([projectId, status])
  @@index([orgId, status])
  @@index([expiresAt])
  @@map("project_client_shares")
}
```

**`configJson` shape** (`ClientShareConfig`):
```typescript
{
  showBrain: boolean,                    // default true
  showGraph: boolean,                    // default true
  showDocuments: boolean,                // default true
  enableSocrates: boolean,               // default false
  allowedDocumentIds: string[],          // [] = all shared_with_client docs
  showAcceptedChangeSummaries: boolean,  // default true
  showCommunicationEvidence: boolean     // default false
}
```

**Security**: `tokenHash` is HMAC-SHA256 keyed on `CLIENT_SHARE_TOKEN_SECRET`. Raw token is returned only at create/rotate time and never stored. `tokenPrefix` stores first 11 chars (e.g. `cs_xKzW4p`) for UI display.

---

## 2. Prisma Enums

```prisma
// Document processing status
enum DocumentVersionStatus {
  processing
  ready
  failed
}

// Artifact types (ProductBrain is the versioned output)
enum ArtifactType {
  source_package
  clarified_brief
  brain_graph
  product_brain
}

// Artifact lifecycle states
enum ArtifactStatus {
  draft
  accepted
  superseded
}

// Brain node semantic types
enum BrainNodeType {
  feature
  requirement
  constraint
  assumption
  decision
  risk
  actor
  system
  integration
  flow
  goal
  module
}

// Brain edge relationship types
enum BrainEdgeType {
  depends_on
  related_to
  conflicts_with
  implements
  extends
  triggers
  blocks
}

// Change proposal lifecycle
enum SpecChangeStatus {
  needs_review
  accepted
  rejected
}

// Spec change link categories
enum SpecChangeLinkType {
  message
  thread
  document_section
  brain_node
}

// How the linked entity relates to the change
enum SpecChangeLinkRelationship {
  source
  affected
  context
}

// Decision record states
enum DecisionStatus {
  open
  decided
  superseded
}

// Communication providers
enum CommunicationProvider {
  manual_import
  slack
  gmail
  outlook
  microsoft_teams
  whatsapp_business
}

// Connector lifecycle states
enum ConnectorStatus {
  pending_auth
  connected
  syncing
  error
  revoked
}

// How the connector is synced
enum ConnectorSyncMode {
  manual
  webhook
  polling
}

// Communication thread categories
enum ThreadType {
  email
  slack_channel
  slack_dm
  teams_channel
  teams_chat
  manual
}

// Sync run outcomes
enum SyncRunStatus {
  queued
  running
  completed
  partial
  failed
}

// Message and thread insight categories
enum InsightType {
  info
  clarification
  decision
  requirement_change
  contradiction
  blocker
  action_needed
  risk
  approval
}

// Audit trail event types
enum AuditEventType {
  document_uploaded
  document_processed
  document_failed
  brain_generated
  brain_accepted
  change_proposed
  change_accepted
  change_rejected
  message_ingested
  message_classified
  connector_created
  connector_synced
  session_created
  answer_generated
}

// Socrates page context for retrieval biasing
enum PageContext {
  dashboard_general
  dashboard_project
  brain_overview
  brain_graph
  doc_viewer
  live_doc
  client_view
}

// Object types that can be selected in Socrates
enum SelectedRefType {
  document
  document_section
  live_doc_section
  brain_node
  change_proposal
  decision_record
  dashboard_scope
}

// Citation source type
enum CitationType {
  live_doc_section
  document_section
  document_chunk
  message
  brain_node
  product_brain
  change_proposal
  decision_record
  dashboard_snapshot
}

// Open target navigation types
enum OpenTargetType {
  live_doc_section
  document_section
  message
  thread
  brain_node
  change_proposal
  decision_record
  dashboard_filter
}

// Job execution states
enum JobRunStatus {
  pending
  running
  completed
  failed
}

// Client share lifecycle states
enum ClientShareStatus {
  active
  revoked
  expired
}
```

---

## 3. Database Indexes and Constraints

### Unique Constraints

| Model | Unique Fields | Notes |
|-------|--------------|-------|
| User | `[orgId, email]` | Email scoped to org |
| ProjectMember | `[projectId, userId]` | No duplicate members |
| BrainNode | `[artifactVersionId, nodeKey]` | Node key unique per brain version |
| BrainSectionLink | `[brainNodeId, sectionId]` | No duplicate section links |
| CommunicationThread | `[connectorId, providerThreadId]` | Provider thread deduplication |
| MessageInsight | `[messageId, bodyHash]` | Re-classify only if body changed |
| ThreadInsight | `[threadId, threadStateHash]` | Re-classify only if thread changed |
| OAuthState | `stateToken` | OAuth CSRF protection |
| RefreshToken | `tokenHash` | Token uniqueness |
| JobRun | `idempotencyKey` | Job deduplication |

### pgvector Indexes

Both vector columns use cosine similarity index for HNSW queries:

```sql
-- DocumentChunk
CREATE INDEX idx_document_chunk_embedding ON "DocumentChunk"
  USING hnsw (embedding vector_cosine_ops);

-- CommunicationMessageChunk
CREATE INDEX idx_comm_chunk_embedding ON "CommunicationMessageChunk"
  USING hnsw (embedding vector_cosine_ops);
```

### Notable Composite Indexes

```sql
-- Project-scoped message queries
CREATE INDEX idx_message_project_received ON "CommunicationMessage" (projectId, receivedAt DESC);

-- Project-scoped chunk retrieval
CREATE INDEX idx_doc_chunk_project ON "DocumentChunk" (projectId, documentVersionId);
CREATE INDEX idx_comm_chunk_project ON "CommunicationMessageChunk" (projectId, connectorId);

-- Proposal status filtering
CREATE INDEX idx_proposal_project_status ON "SpecChangeProposal" (projectId, status);
```

---

## 4. Migration History

| Migration | Description |
|-----------|-------------|
| `0001_init` | Base schema: Organization, User, Project, ProjectMember, RefreshToken, Document, DocumentVersion |
| `0002_brain` | ArtifactVersion, BrainNode, BrainEdge, BrainSectionLink, DocumentSection, DocumentChunk + pgvector extension |
| `0003_spec_changes` | SpecChangeProposal, SpecChangeLink, DecisionRecord, AuditEvent |
| `0004_socrates` | SocratesSession, SocratesMessage, SocratesCitation, SocratesOpenTarget, SocratesSuggestion |
| `0005_dashboard` | DashboardSnapshot |
| `0006_jobs` | JobRun |
| `0007_communication_layer_c1` | CommunicationConnector, CommunicationThread, CommunicationMessage, CommunicationAttachment, CommunicationMessageRevision |
| `0008_communication_layer_c2a` | CommunicationMessageChunk + pgvector index; OAuthState, ProviderWebhookEvent, CommunicationSyncRun |
| `0009_communication_layer_c2` | MessageInsight, ThreadInsight; `isDeletedByProvider` on Thread and Message; `credentialRef` on Connector; `sourceMessageCount` + `acceptedBrainVersionId` on SpecChangeProposal |
| `0010_client_portal` | `ClientShareStatus` enum, `ProjectClientShare` model; back-relations on Organization, Project, User |

**Total**: 10 migrations. No pending migrations as of Feature 6 commit.

---

## 5. API Request/Response Schemas (Zod)

### Auth Routes

#### `POST /v1/auth/signup`
```typescript
{
  email: string,         // valid email
  password: string,      // min length 8
  displayName: string,   // min length 1
  orgName: string        // min length 1
}
```

#### `POST /v1/auth/login`
```typescript
{
  email: string,         // valid email
  password: string       // min length 1
}
```

**Response**:
```typescript
{
  data: {
    accessToken: string,
    refreshToken: string,
    user: {
      id: string,
      email: string,
      displayName: string,
      workspaceRoleDefault: string,
      globalRole: string
    }
  }
}
```

#### `POST /v1/auth/refresh`
```typescript
{
  refreshToken: string   // min length 1
}
```

#### `POST /v1/auth/logout`
```typescript
{
  refreshToken: string   // min length 1
}
```

---

### Project Routes

#### `POST /v1/projects`
```typescript
{
  name: string,           // min length 1
  description?: string
}
```

#### `GET /v1/projects` — no body, returns project list

#### `GET /v1/projects/:projectId` — no body

#### `GET /v1/projects/:projectId/members` — no body

Response member user objects are DTOs selected by the backend:

```typescript
{
  id: string;
  projectId: string;
  userId: string;
  projectRole: "manager" | "dev" | "client";
  roleInProject: string | null;
  allocationPercent: number | null;
  weeklyCapacityHours: number | null;
  isActive: boolean;
  joinedAt: Date;
  updatedAt: Date;
  user: {
    id: string;
    email: string;
    displayName: string;
    jobTitle: string | null;
    isActive: boolean;
  } | null;
}
```

The response never includes `passwordHash`, `globalRole`, `workspaceRoleDefault`, refresh-token rows, or other internal auth fields.

#### `POST /v1/projects/:projectId/members`
```typescript
{
  email: string, // valid email; existing same-org active user
  projectRole: "manager" | "dev" | "client",
  roleInProject?: string | null, // min 1, max 120 when present
  allocationPercent?: number | null, // integer 0..100
  weeklyCapacityHours?: number | null // integer 0..168
}
```

#### `PATCH /v1/projects/:projectId/members/:memberId`
```typescript
{
  projectRole?: "manager" | "dev" | "client",
  roleInProject?: string | null, // min 1, max 120 when present
  allocationPercent?: number | null, // integer 0..100
  weeklyCapacityHours?: number | null, // integer 0..168
  isActive?: boolean
}
```

At least one field is required. The final active project manager cannot be deactivated or demoted.

---

### Document Routes

#### `POST /v1/projects/:projectId/documents`
Two accepted content-types:

**Multipart upload**:
```
Content-Type: multipart/form-data
file: binary (≤100MB)
title: string
```

**JSON URL ingestion**:
```typescript
{
  title: string,          // min length 1
  storageKey: string,     // S3 key
  mimeType: string,
  versionLabel?: string
}
```

#### `GET /v1/projects/:projectId/documents`
```typescript
// Query params
{
  page?: number,          // default 1
  pageSize?: number,      // default 20, max 100
  status?: "processing" | "ready" | "failed"
}
```

#### `GET /v1/projects/:projectId/documents/:documentId/view`
```typescript
// Query params (`anchorId`, `sectionId`, and `chunkId` are mutually exclusive)
{
  versionId?: string,
  page?: number,
  pageSize?: number,       // max 200
  anchorId?: string,
  sectionId?: string,
  chunkId?: string,
  highlightCitationId?: string
}
```

Default opens use `documents.current_version_id` only when that version is `ready|partial`.
If the current version is `pending`, `processing`, or `failed`, the viewer returns `document_version_not_viewable` instead of falling back to an older parsed version.
Citation highlights must resolve to the same current parsed version and matching `parse_revision`.

#### `POST /v1/projects/:projectId/documents/:documentId/reprocess`
No body. Manager-only.

#### `GET /v1/projects/:projectId/documents/:documentId/search`
```typescript
// Query params
{
  q: string,              // min length 1
  limit?: number          // default 20, max 50
}
```

---

### Brain Routes

#### `GET /v1/projects/:projectId/brain` — no body

#### `GET /v1/projects/:projectId/brain/graph` — no body

#### `GET /v1/projects/:projectId/brain/nodes/:nodeId` — no body

#### `POST /v1/projects/:projectId/brain/rebuild`
No body. Manager-only.

---

### Change Proposal Routes

#### `GET /v1/projects/:projectId/changes`
```typescript
// Query params
{
  status?: "needs_review" | "accepted" | "rejected",
  page?: number,
  pageSize?: number
}
```

#### `POST /v1/projects/:projectId/changes`
```typescript
{
  title: string,                              // min length 1
  summary: string,                            // min length 1
  affectedDocumentSectionIds: string[],       // min 1 item
  affectedBrainNodeIds: string[],             // min 1 item
  communicationMessageIds?: string[],
  externalEvidenceRefs?: string[]
  // Invariant: communicationMessageIds OR externalEvidenceRefs must be non-empty
}
```

#### `GET /v1/projects/:projectId/changes/:proposalId` — no body

#### `POST /v1/projects/:projectId/changes/:proposalId/accept`
```typescript
{
  reviewNotes?: string
}
```

#### `POST /v1/projects/:projectId/changes/:proposalId/reject`
```typescript
{
  reason: string   // min length 1
}
```

---

### Socrates Routes

#### `POST /v1/projects/:projectId/socrates/sessions`
```typescript
{
  pageContext?: PageContext,     // enum
  selectedRefType?: SelectedRefType,  // enum; must be paired with selectedRefId
  selectedRefId?: string        // must be paired with selectedRefType
  // Invariant: selectedRefType and selectedRefId must both be set or both absent
}
```

#### `PATCH /v1/projects/:projectId/socrates/sessions/:sessionId/context`
```typescript
{
  pageContext?: PageContext | null,
  selectedRefType?: SelectedRefType | null,  // must be null if selectedRefId is null
  selectedRefId?: string | null             // must be null if selectedRefType is null
}
```

#### `POST /v1/projects/:projectId/socrates/sessions/:sessionId/messages/stream`
```typescript
{
  content: string   // min length 1
}
```
Returns SSE events `message_created`, `delta`, `done`, and `error`.

#### `GET /v1/projects/:projectId/socrates/sessions/:sessionId/suggestions`
No body.

---

### Communications Routes

#### `GET /v1/projects/:projectId/connectors`
Query: `provider?`, `status?`. Manager/dev read; client role denied by communication read guard. Connector DTOs never include `credentialsRef`, OAuth tokens, webhook secrets, or vault internals.

#### `GET /v1/projects/:projectId/connectors/readiness`
No body. Returns provider readiness rows for `manual_import`, `slack`, `gmail`, `outlook`, `microsoft_teams`, and `whatsapp_business` with non-secret `state`, `canConnect`, `canSync`, `reasons`, `missingConfig`, and `deferredFeatures`.

#### `GET /v1/projects/:projectId/connectors/:connectorId` — no body

#### `PATCH /v1/projects/:projectId/connectors/:connectorId`
Manager-only. Body: `{ accountLabel?: string, config?: Record<string, unknown> }`. `config` is metadata-only; token/secret/credential/password keys and obvious OAuth/Bearer token values are rejected with `connector_config_contains_secret` before persistence.

#### `POST /v1/projects/:projectId/connectors/:provider/connect`
Manager-only. Starts OAuth/provider connect where supported and creates signed, expiring, one-time OAuth state for OAuth providers.

#### `POST /v1/projects/:projectId/connectors/:connectorId/sync`
Manager-only. Body: `{ syncType?: "manual" | "webhook" | "backfill" | "incremental" }`.

#### `POST /v1/projects/:projectId/connectors/:connectorId/revoke`
Manager-only. Revokes the connector, invalidates vault credentials where available, and blocks future sync.

#### `GET /v1/projects/:projectId/connectors/:connectorId/sync-runs`
Query: `limit?`.

#### `GET /v1/projects/:projectId/job-runs`
Manager-only. Query: `status?`, `jobType?`, `limit?`. Returns sanitized job status metadata only; payload bodies and credential/debug material are not returned.

#### `POST /v1/projects/:projectId/communications/import`
```typescript
{
  provider?: "manual_import",
  accountLabel?: string,
  thread: {
    providerThreadId: string,
    subject?: string | null,
    participants?: Array<{ label: string, externalRef?: string | null, email?: string | null }>,
    startedAt?: string | null,
    threadUrl?: string | null,
    rawMetadata?: Record<string, unknown> | null
  },
  messages: Array<{
    providerMessageId: string,
    senderLabel: string,
    senderExternalRef?: string | null,
    senderEmail?: string | null,
    sentAt: string,
    bodyText: string,
    bodyHtml?: string | null,
    messageType: "user" | "system" | "bot" | "file_share" | "note" | "other",
    providerPermalink?: string | null,
    replyToProviderMessageId?: string | null,
    rawMetadata?: Record<string, unknown> | null,
    attachments?: Array<{
      providerAttachmentId?: string | null,
      filename?: string | null,
      mimeType?: string | null,
      fileSize?: number | null,
      providerUrl?: string | null,
      rawMetadata?: Record<string, unknown> | null
    }>
  }>
}
```
Manager-only. Creates/reuses the `manual_import` connector, upserts threads/messages idempotently, creates revisions on body changes, stores attachment metadata, enqueues indexing/classification, and refreshes Dashboard pressure. It never marks imported messages as truth.

#### `GET /v1/projects/:projectId/threads`
```typescript
// Query params
{
  cursor?: string,
  limit?: number,          // default 25, max 100
  provider?: CommunicationProvider
  updatedSince?: string,
  search?: string
}
```

#### `GET /v1/projects/:projectId/threads/:threadId` — no body

#### `GET /v1/projects/:projectId/messages/:messageId` — no body

#### `GET /v1/projects/:projectId/communications/timeline`
```typescript
// Query params
{
  cursor?: string,
  limit?: number,          // default 25, max 100
  provider?: CommunicationProvider,
  insightType?: MessageInsightType,
  hasChangeProposal?: "true" | "false",
  hasOpenDecision?: "true" | "false",
  hasBlocker?: "true" | "false",
  dateFrom?: string,
  dateTo?: string,
  search?: string
}
```
Secondary evidence filters scan a bounded candidate window beyond the requested page size before paging to avoid hiding sparse matches behind unrelated recent threads.

#### `GET /v1/projects/:projectId/message-insights`
Query: `status?`, `insightType?`, `threadId?`, `messageId?`, `provider?`, `minConfidence?`, `hasProposal?`, `cursor?`, `limit?`.

#### `GET /v1/projects/:projectId/message-insights/:insightId` — no body

#### `POST /v1/projects/:projectId/message-insights/:insightId/ignore`
Manager-only.

#### `POST /v1/projects/:projectId/message-insights/:insightId/create-proposal`
Manager-only. Creates a needs-review proposal only when backend truth policy has validated affected refs.

#### `POST /v1/projects/:projectId/messages/:messageId/classify`
Manager-only.

#### `POST /v1/projects/:projectId/threads/:threadId/classify`
Manager-only.

#### `GET /v1/projects/:projectId/communication-review`
Manager/dev read; client role denied.

#### OAuth / Webhook (public routes)

```
GET /v1/oauth/slack/callback
GET /v1/oauth/google/callback
GET /v1/oauth/microsoft/callback
POST /v1/webhooks/slack
GET /v1/webhooks/outlook
POST /v1/webhooks/outlook
GET /v1/webhooks/teams
POST /v1/webhooks/teams
GET /v1/webhooks/whatsapp-business
POST /v1/webhooks/whatsapp-business
```

OAuth callback and webhook routes do not require JWT auth.
Webhooks use provider-specific signature verification.
Webhook body size limit: 1MB (separate multipart instance).

---

### Dashboard Routes

#### `GET /v1/dashboard/general`
No body. Manager-only. Returns `GeneralDashboardPayload`.

#### `GET /v1/projects/:projectId/dashboard`
No body. Returns `ProjectDashboardPayload`. Manager and assigned-dev project members can read it; explicit `forceRefresh=true` is manager-only.

#### `POST /v1/projects/:projectId/dashboard/refresh`
No body. Manager-only. Forces an inline project dashboard snapshot rebuild.

---

## 6. Response Envelope

All API responses use a standard envelope:

```typescript
// Success
{
  data: T,                 // payload type varies by route
  meta: {
    page?: number,
    pageSize?: number,
    total?: number,
    cursor?: string,       // cursor-paginated routes
    nextCursor?: string
  } | null,
  error: null
}

// Error
{
  data: null,
  meta: null,
  error: {
    code: string,          // e.g. "validation_error", "not_found", "forbidden", "internal_error"
    message: string,
    details: unknown | null
  }
}
```

### Standard Error Codes

| Code | HTTP Status | Source |
|------|------------|--------|
| `validation_error` | 400 | ZodError in request body/query |
| `unauthorized` | 401 | Missing or invalid JWT |
| `forbidden` | 403 | Insufficient role |
| `not_found` | 404 | Resource not found |
| `conflict` | 409 | Duplicate resource |
| `internal_error` | 500 | Unhandled exception |

---

## 7. Auth / JWT Schema

### Access Token Payload (JwtUser)

```typescript
interface JwtUser {
  userId: string;
  orgId: string;
  workspaceRoleDefault: "manager" | "dev" | "client";
  globalRole: "admin" | "member";
}
```

**Issuer**: Fastify JWT with `JWT_ACCESS_SECRET`
**TTL**: `JWT_ACCESS_TTL` env var (default: `"15m"`)

### Refresh Token

- Raw token: UUID or random bytes (generated server-side)
- Stored: SHA-256 hash in `RefreshToken.tokenHash`
- TTL: `JWT_REFRESH_TTL` env var (default: `"7d"`)
- One-time use: revoked after successful refresh

### Auth Guards

```typescript
// Checks JWT validity, assigns request.authUser
authGuard(handler)

// Checks JWT validity and blocks workspaceRoleDefault === "client" for internal product routes
internalAuthGuard(handler)

// Checks workspaceRoleDefault === "manager"
requireManager(request)

// Checks workspaceRoleDefault in provided list
requireWorkspaceRole(request, ["manager", "dev"])
requireWorkspaceRole(request, ["manager", "dev", "client"])
```

**Important**: Internal product routes use `internalAuthGuard`; tokenized `/v1/client/:token/*` routes are the only client-facing projection surface. Some route helpers check `workspaceRoleDefault` from JWT, but project-scoped access and membership mutation authority are enforced by `ProjectMember.projectRole` through `ProjectService.ensureProjectAccess` and `ProjectService.ensureProjectManager`.

---

## 8. AI Output Schemas

### AnswerSchema (Socrates — Zod validated)

```typescript
const AnswerSchema = z.object({
  answer_md: z.string(),              // Markdown-formatted answer
  citations: z.array(citationSchema),
  open_targets: z.array(openTargetRefSchema),
  suggested_prompts: z.array(z.string()),
  confidence: z.enum(["high", "medium", "low"]),
  limitations: z.array(z.string())
}).strict();
```

### CommunicationInsightOutput (AI classifier output)

```typescript
interface CommunicationInsightOutput {
  insightType: InsightType;           // "info" | "clarification" | "decision" | "requirement_change" | "contradiction" | "blocker" | "action_needed" | "risk" | "approval"
  confidence: number;                 // 0.0 – 1.0
  summary: string;
  shouldCreateProposal: boolean;      // advisory only; backend communication truth policy is authoritative
  affectedRefs: {
    documentSectionIds: string[];
    brainNodeIds: string[];
  };
}
```

Classifier output may only nominate affected refs from the resolver candidate set. The backend drops invalid refs, degrades confidence, and blocks proposal creation when required document-section and brain-node refs are missing.

### SourcePackage (ProductBrain pipeline stage 1)

```typescript
interface SourcePackage {
  projectId: string;
  documentVersionIds: string[];
  sections: Array<{
    sectionId: string;
    title: string;
    summary: string;
    pageStart?: number;
    pageEnd?: number;
  }>;
  keyTerms: string[];
  stakeholders: string[];
  rawWordCount: number;
}
```

### ClarifiedBrief (ProductBrain pipeline stage 2)

```typescript
interface ClarifiedBrief {
  projectId: string;
  goalStatement: string;
  successCriteria: string[];
  constraints: string[];
  assumptions: string[];
  openQuestions: string[];
  outOfScope: string[];
  actors: string[];
}
```

### BrainGraph (ProductBrain pipeline stage 3)

```typescript
interface BrainGraph {
  projectId: string;
  nodes: Array<{
    nodeKey: string;
    nodeType: BrainNodeType;
    label: string;
    summary: string;
    payload?: Record<string, unknown>;
    pageStart?: number;
    pageEnd?: number;
    linkedSectionIds?: string[];
  }>;
  edges: Array<{
    sourceNodeKey: string;
    targetNodeKey: string;
    edgeType: BrainEdgeType;
    label?: string;
    weight?: number;
  }>;
}
```

### ProductBrain (ProductBrain pipeline stage 4 / final artifact)

```typescript
interface ProductBrain {
  projectId: string;
  versionNumber: number;
  executiveSummary: string;
  productGoal: string;
  keyFeatures: string[];
  technicalConstraints: string[];
  openRisks: string[];
  decisionLog: Array<{
    topic: string;
    decision: string;
    rationale: string;
  }>;
  graphRef: string;               // artifactVersionId of the BrainGraph artifact
  sourceSectionCount: number;
  acceptedChangeCount: number;
}
```

---

## 9. RAG / Retrieval Schemas

### QueryIntent (enum)

```typescript
enum QueryIntent {
  current_truth      = "current_truth",
  original_source    = "original_source",
  change_history     = "change_history",
  decision_history   = "decision_history",
  communication_lookup = "communication_lookup",
  doc_local          = "doc_local",
  brain_local        = "brain_local",
  dashboard_status   = "dashboard_status",
  comparison_or_diff = "comparison_or_diff",
  explain_for_role   = "explain_for_role"
}
```

### RetrievalDomains

```typescript
interface RetrievalDomains {
  includeDocuments: boolean;
  includeBrainNodes: boolean;
  includeProductBrain: boolean;
  includeChanges: boolean;
  includeDecisions: boolean;
  includeDashboard: boolean;
  includeCommunications: boolean;
}
```

### HybridRetrievalInput

```typescript
interface HybridRetrievalInput {
  query: string;
  projectId: string;
  intent: QueryIntent;
  domains: RetrievalDomains;
  pageContext?: PageContext;
  selectedRefType?: SelectedRefType;
  selectedRefId?: string;
  topK?: number;                        // default 20
  includeCommunications?: boolean;
}
```

### RetrievalCandidate

```typescript
interface RetrievalCandidate {
  id: string;                           // evidence object id
  sourceType:
    | "product_brain"
    | "brain_node"
    | "document_chunk"
    | "communication_message"
    | "change_proposal"
    | "decision_record"
    | "dashboard_snapshot"
    | "live_doc_section";
  domain?: RetrievalDomain;
  projectId: string;
  rawText: string;
  contextualText: string;
  sourcePrecedence?: SourcePrecedence;
  evidenceRole?:
    | "accepted_truth"
    | "source_evidence"
    | "communication_evidence"
    | "accepted_change"
    | "accepted_decision"
    | "dashboard_fact"
    | "client_safe_projection";
  vectorScore?: number;                 // cosine similarity
  lexicalScore?: number;                // BM25 or similar
  finalScore: number;                   // after reranking
  artifactVersionId?: string;
  brainNodeId?: string;
  brainEdgeId?: string;
  documentVersionId?: string;
  documentSectionId?: string;
  documentChunkId?: string;
  messageId?: string;
  threadId?: string;
  changeProposalId?: string;
  decisionRecordId?: string;
  linkedSectionIds?: string[];
  linkedMessageIds?: string[];
  linkedChangeProposalIds?: string[];
  decisionRecordIds?: string[];
  pageNumber?: number;
  anchorId?: string;
  containerId?: string;
  nodeKey?: string;
  isSelectedSection?: boolean;
  isNeighborSection?: boolean;
  isSelectedNode?: boolean;
  isGraphNeighbor?: boolean;
  isLinkedEvidence?: boolean;
  isClientSafe?: boolean;
  isInternalOnly?: boolean;
  openTarget?: OpenTarget;
}
```

### ChunkResult

```typescript
interface ChunkResult {
  chunkId: string;
  text: string;
  score: number;
  sectionId?: string;
  pageNumber?: number;
  sourceType: "document" | "communication";
}
```

---

## 10. Session and Context Schemas

### SocratesSession state

```typescript
interface SessionContext {
  sessionId: string;
  projectId: string;
  userId: string;
  pageContext: PageContext | null;
  selectedRefType: SelectedRefType | null;
  selectedRefId: string | null;
  messageHistory: Array<{
    role: "user" | "assistant";
    contentMd: string;
  }>;
}
```

### PageContext enum values

```
"dashboard_general" | "dashboard_project" | "brain_overview" | "brain_graph" | "doc_viewer" | "live_doc" | "client_view"
```

### SelectedRefType enum values

```
"document" | "document_section" | "live_doc_section" | "brain_node" | "change_proposal" | "decision_record" | "dashboard_scope"
```

### Context constraints

- `selectedRefType` and `selectedRefId` must both be set or both be null/absent
- On `PATCH /context`: if either is set to null, both must be null
- Page context biases retrieval domain selection but does not restrict it completely
- `document_section` refs and viewer anchors must resolve to the current `ready|partial` parsed document version
- `brain_node` refs must belong to the latest accepted Brain Graph

---

## 11. Citation and Open-Target Schemas

### citationSchema (Zod)

```typescript
const citationSchema = z.object({
  type: z.enum([
    "live_doc_section",
    "document_section",
    "document_chunk",
    "message",
    "brain_node",
    "product_brain",
    "change_proposal",
    "decision_record",
    "dashboard_snapshot"
  ]),
  refId: z.string().min(1).max(200),
  label: z.string(),
  pageNumber: z.number().int().positive().optional(),
  confidence: z.number().min(0).max(1).optional()
}).strict();
```

### openTargetRefSchema (Zod — strict union)

```typescript
const openTargetRefSchema = z.union([
  z.object({ targetType: z.literal("live_doc_section"), targetRef: z.object({ sectionKey: z.string().min(1).max(200) }).strict() }).strict(),
  z.object({ targetType: z.literal("document_section"), targetRef: z.object({ documentId: z.string().uuid().optional(), documentVersionId: z.string().uuid().optional(), anchorId: z.string(), pageNumber: z.number().int().positive().optional() }).strict() }).strict(),
  z.object({ targetType: z.literal("message"), targetRef: z.object({ messageId: z.string().uuid(), threadId: z.string().uuid().optional() }).strict() }).strict(),
  z.object({ targetType: z.literal("thread"), targetRef: z.object({ threadId: z.string().uuid() }).strict() }).strict(),
  z.object({ targetType: z.literal("brain_node"), targetRef: z.object({ nodeId: z.string().uuid(), artifactVersionId: z.string().uuid().optional() }).strict() }).strict(),
  z.object({ targetType: z.literal("change_proposal"), targetRef: z.object({ proposalId: z.string().uuid() }).strict() }).strict(),
  z.object({ targetType: z.literal("decision_record"), targetRef: z.object({ decisionId: z.string().uuid() }).strict() }).strict(),
  z.object({ targetType: z.literal("dashboard_filter"), targetRef: z.object({ filter: z.string(), value: z.string().optional() }).strict() }).strict()
]);
```

### Open-target navigation contract

| targetType | Frontend action |
|-----------|----------------|
| `live_doc_section` | Open current accepted live doc section |
| `document_section` | Navigate to viewer, scroll to `anchorId` |
| `message` | Open message detail or thread and highlight message |
| `thread` | Open communication thread |
| `brain_node` | Open brain viewer, highlight node |
| `change_proposal` | Open changes panel, expand proposal |
| `decision_record` | Open decision detail surface |
| `dashboard_filter` | Apply safe dashboard filter |

### Role visibility of citations

- `manager` and `dev`: may receive all validated citation types, including internal messages and dashboard snapshots.
- `client`: internal messages, live-doc internals, product-brain internals, change proposals, decisions, and dashboard snapshots are stripped before prompt construction/validation.

---

## 12. Provider-Normalized Communication Types

### NormalizedCommunicationBatch

```typescript
interface NormalizedCommunicationBatch {
  connectorId: string;
  projectId: string;
  provider: CommunicationProvider;
  threads: NormalizedThread[];
  fetchedAt: Date;
}
```

### NormalizedThread

```typescript
interface NormalizedThread {
  providerThreadId: string;
  subject?: string;
  threadType: ThreadType;
  participantEmails?: string[];
  firstMessageAt?: Date;
  lastMessageAt?: Date;
  messages: NormalizedMessage[];
}
```

### NormalizedMessage

```typescript
interface NormalizedMessage {
  providerMessageId?: string;
  fromEmail?: string;
  fromName?: string;
  toEmails?: string[];
  ccEmails?: string[];
  subject?: string;
  bodyText?: string;
  bodyHtml?: string;
  sentAt?: Date;
  attachments?: NormalizedAttachment[];
}
```

### NormalizedAttachment

```typescript
interface NormalizedAttachment {
  filename: string;
  mimeType: string;
  sizeBytes?: number;
  storageKey?: string;
}
```

---

## 13. Job / Worker Payload Schemas

### Job Names (16 total)

| Job Name | Trigger | Idempotency Key Pattern |
|----------|---------|------------------------|
| `parse_document` | Document upload/reprocess | `parse:{documentVersionId}:{parseRevision}` |
| `chunk_document` | After parse | `chunk:{documentVersionId}:{parseRevision}` |
| `embed_document_chunks` | After chunking | `embed:{documentVersionId}:{parseRevision}` |
| `generate_source_package` | After current `ready|partial` source docs | `source-package:{projectId}:{signature}` |
| `generate_clarified_brief` | After source package | `brain:clarified-brief:{projectId}` |
| `generate_brain_graph` | After clarified brief | `brain:graph:{projectId}` |
| `generate_product_brain` | After brain graph | `brain:product:{projectId}` |
| `generate_live_doc` | After accepted truth changes | `live-doc:{projectId}` |
| `apply_accepted_change` | After proposal accepted | `change:apply:{proposalId}` |
| `sync_communication_connector` | Manual/webhook/backfill sync | `communication:sync:{connectorId}:{syncType}` |
| `ingest_communication_batch` | Deferred batch ingestion | `communication:ingest:{projectId}:{batchHash}` |
| `index_communication_message` | After message ingestion | `communication:index-message:{messageId}:{bodyHash}` |
| `classify_message_insight` | After indexing | `communication:classify-message:{messageId}:{bodyHash}` |
| `classify_thread_insight` | After thread update | `communication:classify-thread:{threadId}:{threadStateHash}` |
| `generate_change_proposal_from_insight` | Manager review/proposal creation | `communication:proposal:{insightId}` |
| `precompute_socrates_suggestions` | Session/context/truth changes | `socrates:suggestions:{sessionId}:{contextHash}` |
| `refresh_dashboard_snapshot` | Dashboard-affecting events | `dashboard:{scope}:{projectIdOrOrgId}:{reason}:{YYYY-MM-DDTHH:mm}` |
| `sync_calendar_connection` | Feature 8 calendar sync | `project-ops:calendar-sync:{connectionId}` |

`materialize_recurring_events` is not a job in the current runtime contract; recurrence materialization is synchronous Feature 8 service behavior.

### Job Payload Types

```typescript
interface ParseDocumentPayload {
  documentVersionId: string;
  projectId: string;
}

interface ChunkDocumentPayload {
  documentVersionId: string;
  projectId: string;
}

interface GenerateSourcePackagePayload {
  projectId: string;
  documentVersionIds: string[];
  triggeredBy?: string;
}

interface GenerateBrainPayload {
  projectId: string;
  artifactVersionId: string;
}

interface IndexCommunicationMessagesPayload {
  connectorId: string;
  projectId: string;
  messageIds: string[];
}

interface ClassifyMessagePayload {
  messageId: string;
  projectId: string;
  bodyHash: string;
}

interface ApplyAcceptedChangePayload {
  proposalId: string;
  projectId: string;
  acceptedBy: string;
}

interface SyncConnectorPayload {
  connectorId: string;
  projectId: string;
  syncRunId: string;
  syncType: "manual" | "webhook" | "backfill" | "incremental";
}

interface ProcessWebhookEventPayload {
  webhookEventId: string;
  provider: string;
}
```

### Job Execution Contract

- All jobs are idempotent — re-enqueueing with the same key is a no-op
- Jobs check `JobRun.status` on start; skip if already `"completed"`
- Failed jobs set `status="failed"` with `errorMessage`; can be retried with new `JobRun` record
- BullMQ queue prefix: `QUEUE_PREFIX` env var
- Worker concurrency: `WORKER_CONCURRENCY` env var, default `5`
- Default attempts/backoff: `JOB_DEFAULT_ATTEMPTS`, `JOB_DEFAULT_BACKOFF_MS`
- `NODE_ENV=production` with `QUEUE_MODE=inline` is invalid and fails startup
- `GET /v1/projects/:projectId/job-runs` returns sanitized job status only and excludes `payload_json`

---

## 14. Dashboard Snapshot Schemas

### GeneralDashboardPayload

```typescript
interface GeneralDashboardPayload {
  org: {
    id: string;
    name: string;
  };
  projects: ProjectCard[];
  team: TeamSummary;
  generatedAt: string;   // ISO datetime
}
```

### ProjectCard

```typescript
interface ProjectCard {
  projectId: string;
  name: string;
  status: string;
  brain: {
    hasAcceptedBrain: boolean;
    freshnessState: "current" | "stale" | "missing";
    lastAcceptedAt?: string;
    pendingChangesCount: number;
  };
  activity: {
    messagesLast7Days: number;
    acceptedChangesLast30Days: number;
  };
}
```

### ProjectDashboardPayload

```typescript
interface ProjectDashboardPayload {
  projectId: string;
  name: string;
  team: TeamSummary;
  brain: BrainSummary;
  changes: ChangeSummary;
  decisions: DecisionSummary;
  communications: CommunicationSummary;
  generatedAt: string;
}
```

### TeamSummary

```typescript
interface TeamSummary {
  totalMembers: number;
  byRole: {
    manager: number;
    dev: number;
    client: number;
  };
}
```

### BrainSummary

```typescript
interface BrainSummary {
  hasAcceptedBrain: boolean;
  versionNumber?: number;
  acceptedAt?: string;
  freshnessState: "current" | "stale" | "missing";
  nodeCount?: number;
  edgeCount?: number;
  daysSinceAccepted?: number;
}
```

**Freshness threshold**: `BRAIN_STALE_AFTER_MS = 14 * 24 * 60 * 60 * 1000` (14 days).
State is `"stale"` if `daysSinceAccepted > 14`. `"missing"` if no accepted brain.

### ChangeSummary

```typescript
interface ChangeSummary {
  needsReviewCount: number;
  acceptedRecentCount: number;   // accepted in last 30 days
  rejectedRecentCount: number;
  changePressure: "low" | "medium" | "high";
}
```

**Pressure thresholds**: `low` = 0–2 pending, `medium` = 3–7, `high` = 8+.

### DecisionSummary

```typescript
interface DecisionSummary {
  openCount: number;
  decidedCount: number;
}
```

### CommunicationSummary

```typescript
interface CommunicationSummary {
  connectorCount: number;
  totalThreads: number;
  totalMessages: number;
  messagesLast7Days: number;
  pendingInsightsCount: number;
}
```

### Snapshot cache behavior

- Snapshot is valid if `now - DashboardSnapshot.computedAt <= 5 minutes`
- `forceRefresh: true` bypasses cache and generates a fresh snapshot; on project dashboard reads this is manager-only
- Dashboard-affecting writes enqueue `refresh_dashboard_snapshot` jobs with a per-scope/target/reason/minute idempotency key
- If rebuild fails and an older snapshot exists, the older snapshot is returned with fallback telemetry; if no older snapshot exists, the request fails with a controlled error
- `refresh_dashboard_snapshot` payload validation requires `projectId` for project snapshots and forbids `projectId` for general snapshots

---

## 15. Viewer Payload Schemas

### ViewerPayload (returned by `GET /documents/:id/view`)

```typescript
interface ViewerPayload {
  document: {
    id: string;
    title: string;
    kind: string;
    currentVersionId: string | null;
  };
  version: {
    id: string;
    sourceLabel: string | null;
    status: DocumentVersionStatus;
    parseRevision: number;
    isCurrent: boolean;
    processedAt?: string | null;
  };
  sections: SectionReadModel[];
  selected: null | {
    source: "anchor" | "section" | "chunk" | "citation";
    documentId: string;
    documentVersionId: string;
    sectionId: string;
    anchorId: string;
    pageNumber: number | null;
    chunkId: string | null;
  };
  highlight: HighlightReadModel | null;
  viewerState: null | { documentId: string; documentVersionId: string; anchorId: string; pageNumber: number | null };
  meta: { page: number; pageSize: number; totalCount: number; totalPages: number; hasMore: boolean };
}
```

### SectionReadModel

```typescript
interface SectionReadModel {
  sectionId: string;
  anchorId: string;
  citationLabel: string;
  pageNumber: number | null;
  headingPath: string[];
  orderIndex: number;
  text: string;
  hasCurrentTruthOverlay: boolean;
  currentTruthSummary: string[] | null;
  changeMarkers: ViewerChangeMarker[];
  linkedDecisionIds: string[];
  linkedMessageRefs: MessageRef[];
}
```

### ViewerChangeMarker

```typescript
interface ViewerChangeMarker {
  changeProposalId: string | null;
  proposalType: string;
  status: "accepted";
  acceptedAt: string | null;
  acceptedBy: string | null;
  title: string;
  summary: string;
  decisionRecordId: string | null;
  linkedBrainNodeIds: string[];
  linkedThreadIds: string[];
  linkedMessageRefs: MessageRef[];
}
```

### HighlightReadModel

```typescript
interface HighlightReadModel {
  citationId: string;
  citationType: "document_section" | "document_chunk";
  refId: string;
  sectionId: string;
  anchorId: string;
  pageNumber: number | null;
  chunkId: string | null;
  citationLabel: string;
  openTarget: { targetType: "document_section"; targetRef: { documentId: string; documentVersionId: string; anchorId: string; pageNumber?: number | null } };
}
```

### MessageRef

```typescript
interface MessageRef {
  type: "message" | "thread";
  id: string;
  senderLabel?: string;
  subject?: string | null;
  sentAt?: string;
  lastMessageAt?: string | null;
  threadId?: string | null;
}
```

**Client-safe stripping**: tokenized client document routes expose only shared documents and safe accepted-change summary text. They strip proposal ids, source message/thread ids, provider refs, acceptedBy/internal users, internal decisions, comments, and ops metadata.

---

## 16. Audit Event Schemas

### AuditEvent record

```typescript
interface AuditEventRecord {
  id: string;
  projectId?: string;
  orgId?: string;
  actorId?: string;
  eventType: AuditEventType;
  entityType?: string;
  entityId?: string;
  payload?: Record<string, unknown>;
  occurredAt: Date;
}
```

### Event type payloads

```typescript
// document_uploaded
{ documentId: string, documentVersionId: string, title: string, mimeType: string }

// document_processed
{ documentVersionId: string, sectionCount: number, chunkCount: number }

// document_failed
{ documentVersionId: string, errorMessage: string }

// brain_generated
{ artifactVersionId: string, artifactType: ArtifactType, versionNumber: number }

// brain_accepted
{ artifactVersionId: string, versionNumber: number, supersededVersionId?: string }

// change_proposed
{ proposalId: string, title: string, sourceMessageCount: number }

// change_accepted
{ proposalId: string, acceptedBy: string, newBrainVersionId: string }

// change_rejected
{ proposalId: string, rejectedBy: string, reason: string }

// message_ingested
{ messageId: string, connectorId: string, threadId: string }

// message_classified
{ messageId: string, insightType: InsightType, confidence: number, shouldCreateProposal: boolean }

// connector_created
{ connectorId: string, provider: CommunicationProvider, syncMode: ConnectorSyncMode }

// connector_synced
{ connectorId: string, syncRunId: string, threadsFound: number, messagesFound: number }

// session_created
{ sessionId: string, pageContext?: PageContext }

// answer_generated
{ messageId: string, sessionId: string, citationCount: number, openTargetCount: number }
```

---

## 17. Credential Vault Schema

OAuth tokens and connector credentials are stored encrypted, never in Prisma rows.

### StoredEnvelope (AES-256-GCM encrypted)

```typescript
interface StoredEnvelope {
  version: 1;
  algorithm: "aes-256-gcm";
  iv: string;           // base64, 12 bytes nonce
  authTag: string;      // base64, 16 bytes GCM auth tag
  ciphertext: string;   // base64 encrypted payload
}
```

### Credential payload (decrypted content)

```typescript
interface StoredCredential {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;    // Unix timestamp ms
  scope?: string;
  providerAccountId?: string;
  providerEmail?: string;
  raw?: Record<string, unknown>;  // provider-specific extras
}
```

### Storage reference

- `CommunicationConnector.credentialRef` — a lookup key (e.g. `"cred:{connectorId}"`) for the vault
- Vault backed by configured `CONNECTOR_CREDENTIAL_VAULT_MODE`; current modes are `memory` for dev/test and `encrypted_file` for production.
- Encryption key material is derived from `CONNECTOR_OAUTH_STATE_SECRET`.
- Connector DTOs and readiness DTOs never return `credentialsRef`, raw tokens, webhook secrets, or vault internals.

---

## 18. OAuth State Schema

### OAuthState (database record)

```typescript
interface OAuthStateRecord {
  id: string;
  userId: string;
  projectId: string;
  provider: string;
  stateToken: string;   // HMAC-SHA256 signed, URL-safe base64
  expiresAt: Date;      // typically 10 minutes from creation
  used: boolean;
  createdAt: Date;
}
```

### State token composition

```
stateToken = base64url(HMAC-SHA256(
  key=OAUTH_STATE_SECRET,
  data="{id}:{userId}:{projectId}:{provider}:{nonce}"
))
```

### OAuth flow

```
1. POST /v1/projects/:projectId/connectors/:provider/connect checks provider readiness
2. Backend creates signed one-time OAuth state for OAuth providers
3. Provider redirects to `/v1/oauth/slack/callback`, `/v1/oauth/google/callback`, or `/v1/oauth/microsoft/callback`
4. Callback verifies and consumes state
5. Exchanges code → stores encrypted credential via CredentialVault
6. Updates connector status to `connected` and enqueues initial backfill where applicable
```

---

## 19. Provider Adapter Interface Types

All communication providers implement a common adapter interface.

### ProviderAdapter

```typescript
interface ProviderAdapter {
  provider: CommunicationProvider;
  getAuthorizationUrl(params: {
    connectorId: string;
    stateToken: string;
    redirectUri: string;
  }): string;
  handleCallback(params: {
    code: string;
    stateToken: string;
    redirectUri: string;
  }): Promise<ProviderCallbackResult>;
  sync(params: {
    connectorId: string;
    credential: StoredCredential;
    lastSyncAt?: Date;
  }): Promise<ProviderSyncResult>;
  verifyWebhook(params: {
    headers: Record<string, string>;
    body: Buffer;
    credential?: StoredCredential;
  }): Promise<ProviderWebhookVerificationResult>;
}
```

### ProviderCallbackResult

```typescript
interface ProviderCallbackResult {
  credential: StoredCredential;
  providerAccountId: string;
  providerEmail?: string;
}
```

### ProviderSyncResult

```typescript
interface ProviderSyncResult {
  batch: NormalizedCommunicationBatch;
  syncedAt: Date;
  hasMore: boolean;
  nextCursor?: string;
}
```

### ProviderWebhookVerificationResult

```typescript
interface ProviderWebhookVerificationResult {
  valid: boolean;
  eventType?: string;
  providerEventId?: string;
  affectedThreadIds?: string[];
  affectedMessageIds?: string[];
}
```

### Provider implementations

| Provider | Auth method | Sync method | Webhook support |
|----------|------------|-------------|-----------------|
| `manual_import` | None | manual import only | N/A |
| `outlook` | OAuth2 (Microsoft) | Graph API | Graph subscriptions |
| `slack` | OAuth2 (Slack) | Web API | Event subscriptions |
| `gmail` | OAuth2 (Google) | Gmail API polling/manual sync | Push/watch deferred |
| `microsoft_teams` | OAuth2 (Microsoft) | Graph API | Change notifications |
| `whatsapp_business` | Webhook verify token/signature | webhook-first inbound only | WhatsApp Business inbound |

---

## 20. State Machines

### DocumentVersion Status

```
processing → ready       (after chunking + embedding complete)
processing → failed      (on any processing error)
failed     → processing  (on reprocess trigger, manager-only)
ready      → (terminal)  (immutable once ready)
```

### ArtifactVersion Status

```
draft      → accepted    (createAcceptedArtifact(); sets acceptedAt, supersedes prior)
accepted   → superseded  (when a newer version is accepted; supersededById set)
draft      → (discarded) (not tracked as a state; record may be GC'd)
```

**Invariant**: Only one artifact per `(projectId, artifactType)` can have `status="accepted"` at any time.

### SpecChangeProposal Status

```
needs_review → accepted  (manager-only accept())
needs_review → rejected  (manager-only reject())
accepted     → (terminal)
rejected     → (terminal)
```

**On accept**: enqueues `apply_accepted_change` → `applyAcceptedProposal()` → generates new brain version.

### CommunicationConnector Status

```
pending_auth → connected  (after successful OAuth callback)
connected    → syncing    (while a sync is running)
syncing      → connected  (after successful sync)
connected    → error      (after sync failure)
error        → connected  (after successful re-auth/sync)
connected    → revoked    (after revoke; evidence is preserved)
```

### CommunicationSyncRun Status

```
queued  → running       (worker begins)
running → completed     (sync finished successfully)
running → partial       (provider skipped/locked/degraded but visible)
running → failed        (sync error; errorMessage set)
```

---

## 21. Env / Config Schema

All env vars are validated at startup via `src/config/env.ts`. Application will not start if required vars are missing.

### Required

| Variable | Type | Description |
|----------|------|-------------|
| `DATABASE_URL` | string | PostgreSQL connection string with pgvector |
| `JWT_ACCESS_SECRET` | string | JWT signing secret; 32+ chars and non-placeholder required in production |
| `JWT_REFRESH_SECRET` | string | Refresh token signing secret; 32+ chars and non-placeholder required in production |
| `OPENAI_API_KEY` | string | OpenAI API key for embeddings and LLM |
| `S3_BUCKET` | string | S3 bucket for document storage |
| `S3_REGION` | string | AWS region |
| `S3_ACCESS_KEY_ID` | string | AWS access key |
| `S3_SECRET_ACCESS_KEY` | string | AWS secret key |
| `CONNECTOR_OAUTH_STATE_SECRET` | string | HMAC secret for connector OAuth state and encrypted connector credential vault key material |

### Optional with defaults

| Variable | Type | Default | Description |
|----------|------|---------|-------------|
| `PORT` | number | `3000` | HTTP server port |
| `HOST` | string | `"0.0.0.0"` | Bind address |
| `NODE_ENV` | string | `"development"` | Environment |
| `LOG_LEVEL` | string | `"info"` | Pino log level |
| `CORS_ALLOWED_ORIGINS` | string | `"http://localhost:3001"` | Comma-separated origins |
| `JWT_ACCESS_TTL` | string | `"15m"` | Access token TTL (ms-style string) |
| `JWT_REFRESH_TTL` | string | `"7d"` | Refresh token TTL |
| `REDIS_URL` | string | `"redis://localhost:6379"` | Redis connection for BullMQ |
| `QUEUE_MODE` | string | `"inline"` | `inline` for local/test or `bullmq` for production workers |
| `QUEUE_PREFIX` | string | `"orchestra"` | BullMQ queue prefix |
| `WORKER_CONCURRENCY` | number | `5` | Worker process concurrency |
| `JOB_DEFAULT_ATTEMPTS` | number | `3` | Default BullMQ attempts |
| `JOB_DEFAULT_BACKOFF_MS` | number | `1000` | Default exponential backoff delay |
| `OPENAI_EMBEDDING_MODEL` | string | `"text-embedding-3-small"` | Embedding model |
| `OPENAI_CHAT_MODEL` | string | `"gpt-4o"` | Chat/completion model |
| `EMBEDDING_DIMENSIONS` | number | `1536` | Vector dimensions |
| `S3_ENDPOINT` | string | undefined | S3-compatible endpoint (MinIO etc.) |
| `S3_FORCE_PATH_STYLE` | boolean | `false` | Force S3 path-style URLs |
| `METRICS_TOKEN` | string | undefined | If set, secures /metrics endpoint |
| `CONNECTOR_CREDENTIAL_VAULT_MODE` | string | `"memory"` | `memory` for dev/test, `encrypted_file` for production |
| `CONNECTOR_OAUTH_STATE_SECRET` | string | derived dev fallback | OAuth state signing and encrypted credential vault key source |
| `BRAIN_STALE_DAYS` | number | `14` | Days before brain is considered stale |
| `DASHBOARD_SNAPSHOT_TTL_MS` | number | `300000` | Snapshot TTL in milliseconds |
| `MAX_UPLOAD_SIZE_MB` | number | `100` | Max file upload size |
| `WEBHOOK_BODY_LIMIT_MB` | number | `1` | Max webhook payload size |
| `SLACK_REDIRECT_URI` | string | undefined | Slack OAuth callback URL |
| `GOOGLE_REDIRECT_URI` | string | undefined | Gmail OAuth callback URL |
| `MICROSOFT_REDIRECT_URI` | string | undefined | Microsoft OAuth callback URL |
| `MICROSOFT_TENANT_ID` | string | `"common"` | Microsoft tenant id |
| `GOOGLE_CLIENT_ID` | string | undefined | Gmail OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | string | undefined | Gmail OAuth client secret |
| `MICROSOFT_CLIENT_ID` | string | undefined | Outlook/Teams OAuth client ID |
| `MICROSOFT_CLIENT_SECRET` | string | undefined | Outlook/Teams OAuth client secret |
| `SLACK_CLIENT_ID` | string | undefined | Slack OAuth client ID |
| `SLACK_CLIENT_SECRET` | string | undefined | Slack OAuth client secret |
| `SLACK_SIGNING_SECRET` | string | undefined | Slack webhook signature verification |
| `WHATSAPP_WEBHOOK_VERIFY_TOKEN` | string | undefined | WhatsApp challenge verification |
| `WHATSAPP_APP_SECRET` | string | undefined | WhatsApp webhook signature verification |
| `WHATSAPP_READINESS_MODE` | string | `"disabled"` | WhatsApp inbound readiness gate |
| `CLIENT_SHARE_TOKEN_SECRET` | string | `"change_me_client_share_secret"` | HMAC key for client share token hashing; 32+ chars and non-placeholder required in production |

---

## 22. Cross-Schema Invariants

These rules span multiple schema layers and must hold at all times.

### Immutability

| What | Never mutate |
|------|-------------|
| `DocumentVersion.rawText` | Source document text is immutable after upload |
| `DocumentVersion.storageKey` | S3 object is never overwritten |
| `CommunicationMessage.bodyText` + `bodyHtml` | Original message body immutable; revisions tracked in `CommunicationMessageRevision` |
| `MessageInsight` and `ThreadInsight` | Deduped by body/state hash; a new hash = new record, not mutation |

### Provenance linking

Every `SpecChangeProposal` must have:
- At least 1 `SpecChangeLink` with `linkType="document_section"` and `relationship="affected"`
- At least 1 `SpecChangeLink` with `linkType="brain_node"` and `relationship="affected"`
- `sourceMessageCount > 0` (set from count of `linkType="message"` links)

### Brain versioning

- Only one `ArtifactVersion` with `artifactType="product_brain"` and `status="accepted"` per `projectId`
- When a new brain is accepted, the old record's `supersededById` is set atomically
- `SpecChangeProposal.acceptedBrainVersionId` is set after `applyAcceptedProposal()` completes

### Vector dimensions

- Both `DocumentChunk.embedding` and `CommunicationMessageChunk.embedding` are `vector(1536)`
- Changing `EMBEDDING_DIMENSIONS` env var requires re-indexing all chunks; the schema column dimension is fixed at migration time

### Cursor pagination

Communications routes (threads, messages, timeline) use opaque string cursors:
- Cursor encodes a `receivedAt` or `lastMessageAt` timestamp
- `limit` max is 100 on all cursor-paginated routes
- Response includes `nextCursor: string | null`

### Offset pagination

Document routes use `page` + `pageSize`:
- `pageSize` max is 100
- Response `meta` includes `{ page, pageSize, total }`

### Role enforcement matrix

| Resource | Manager | Dev | Client |
|----------|---------|-----|--------|
| Read project | ✓ | ✓ | ✓ |
| Manage project members | ✓ | ✗ | ✗ |
| Upload document | ✓ | ✓ | ✗ |
| Reprocess document | ✓ | ✗ | ✗ |
| View brain | ✓ | ✓ | ✓ |
| Rebuild brain | ✓ | ✗ | ✗ |
| View proposals | ✓ | ✓ | ✗ |
| Create proposal | ✓ | ✗ | ✗ |
| Accept/reject proposal | ✓ | ✗ | ✗ |
| View dashboard (general) | ✓ | ✗ | ✗ |
| View project dashboard | ✓ | ✓ | ✗ |
| View comms threads/messages | ✓ | ✓ | ✗ |
| Create connector | ✓ | ✗ | ✗ |
| Manual import | ✓ | ✓ | ✗ |
| Viewer message citations | ✓ | ✓ | ✗ |
| Socrates comm citations | ✓ | ✓ | ✗ |
| Manage client shares | ✓ | ✗ | ✗ |
| Access via client token | — | — | token-only |

**Note**: Internal route helpers may use `workspaceRoleDefault`, but project-scoped service methods use `ProjectMember.projectRole` for access. Client token routes use no JWT — access is gated solely on the bearer token in the URL path.

---

## Feature 8 schema additions (migration 0013)

### New enums

```prisma
enum EventRecurrenceFrequency { daily weekly monthly yearly }
enum EventRecurrenceStatus { active paused ended }
enum ProjectCalendarProvider { google_calendar outlook_calendar }
enum CalendarConnectionStatus { pending_auth connected syncing error revoked }
enum CalendarSyncType { manual backfill incremental }
enum CalendarSyncStatus { queued running completed partial failed }
enum CostEntryCategory { infrastructure software contractor tools cloud communication design misc }
```

### ProjectEvent extensions

```prisma
model ProjectEvent {
  // ... existing fields ...
  seriesId               String?  @map("series_id") @db.Uuid
  isGeneratedOccurrence  Boolean  @default(false) @map("is_generated_occurrence")
  externalCalendarRef    String?  @map("external_calendar_ref")
  providerCalendarId     String?  @map("provider_calendar_id")
  series                 ProjectEventSeries? @relation(fields: [seriesId], references: [id])
  @@index([seriesId])
}
```

### ProjectEventSeries

```prisma
model ProjectEventSeries {
  id             String                   @id @default(uuid()) @db.Uuid
  orgId          String                   @map("org_id") @db.Uuid
  projectId      String                   @map("project_id") @db.Uuid
  title          String
  description    String?
  eventType      ProjectEventType         @map("event_type")
  timezone       String
  isAllDay       Boolean                  @default(false) @map("is_all_day")
  frequency      EventRecurrenceFrequency
  interval       Int                      @default(1)
  byWeekdayJson  Json?                    @map("by_weekday_json")
  dayOfMonth     Int?                     @map("day_of_month")
  startDate      DateTime                 @map("start_date") @db.Timestamptz(6)
  endDate        DateTime?                @map("end_date") @db.Timestamptz(6)
  maxOccurrences Int?                     @map("max_occurrences")
  status         EventRecurrenceStatus    @default(active)
  source         ProjectEventSource       @default(manual)
  createdBy      String                   @map("created_by") @db.Uuid
  createdAt      DateTime                 @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt      DateTime                 @updatedAt @map("updated_at") @db.Timestamptz(6)
  org            Organization             @relation(...)
  project        Project                  @relation(...)
  occurrences    ProjectEvent[]
  @@index([projectId, status])
  @@index([orgId, startDate])
  @@map("project_event_series")
}
```

### ProjectCalendarConnection

```prisma
model ProjectCalendarConnection {
  id               String                  @id @default(uuid()) @db.Uuid
  orgId            String                  @map("org_id") @db.Uuid
  projectId        String                  @map("project_id") @db.Uuid
  provider         ProjectCalendarProvider
  accountLabel     String                  @map("account_label")
  status           CalendarConnectionStatus @default(pending_auth)
  credentialsRef   String?                 @map("credentials_ref")  // vault reference only
  configJson       Json?                   @map("config_json")      // OAuth nonce/metadata only; no raw tokens
  providerCursorJson Json?                 @map("provider_cursor_json")  // incremental sync cursor
  lastSyncedAt     DateTime?               @map("last_synced_at") @db.Timestamptz(6)
  lastError        String?                 @map("last_error")
  createdBy        String                  @map("created_by") @db.Uuid
  createdAt        DateTime                @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt        DateTime                @updatedAt @map("updated_at") @db.Timestamptz(6)
  syncRuns         ProjectCalendarSyncRun[]
  @@index([projectId, provider])
  @@index([projectId, status])
  @@map("project_calendar_connections")
}
```

### ProjectCalendarSyncRun

```prisma
model ProjectCalendarSyncRun {
  id              String               @id @default(uuid()) @db.Uuid
  connectionId    String               @map("connection_id") @db.Uuid
  orgId           String               @map("org_id") @db.Uuid
  projectId       String               @map("project_id") @db.Uuid
  provider        ProjectCalendarProvider
  syncType        CalendarSyncType     @map("sync_type")
  status          CalendarSyncStatus   @default(queued)
  cursorBeforeJson Json?               @map("cursor_before_json")
  cursorAfterJson Json?                @map("cursor_after_json")
  summaryJson     Json?                @map("summary_json")
  errorMessage    String?              @map("error_message")
  startedAt       DateTime?            @map("started_at") @db.Timestamptz(6)
  finishedAt      DateTime?            @map("finished_at") @db.Timestamptz(6)
  createdAt       DateTime             @default(now()) @map("created_at") @db.Timestamptz(6)
  connection      ProjectCalendarConnection @relation(...)
  @@index([connectionId, createdAt(sort: Desc)])
  @@index([projectId, status])
  @@map("project_calendar_sync_runs")
}
```

### ProjectCostEntry

```prisma
model ProjectCostEntry {
  id          String            @id @default(uuid()) @db.Uuid
  orgId       String            @map("org_id") @db.Uuid
  projectId   String            @map("project_id") @db.Uuid
  category    CostEntryCategory
  title       String
  description String?
  amount      Decimal           @db.Decimal(12, 2)
  currency    String            @db.Char(3)
  occurredAt  DateTime          @map("occurred_at") @db.Timestamptz(6)
  source      String            @default("manual")
  createdBy   String            @map("created_by") @db.Uuid
  createdAt   DateTime          @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt   DateTime          @updatedAt @map("updated_at") @db.Timestamptz(6)
  org         Organization      @relation(...)
  project     Project           @relation(...)
  CHECK constraint: amount >= 0
  @@index([projectId, occurredAt(sort: Desc)])
  @@index([projectId, category, occurredAt(sort: Desc)])
  @@index([orgId, occurredAt(sort: Desc)])
  @@map("project_cost_entries")
}
```

### Feature 8 role matrix additions

| Resource | Manager | Dev | Client |
|----------|---------|-----|--------|
| Recurring series CRUD | ✓ | Read | ✗ |
| Calendar connections (initiate/revoke) | ✓ | Read | ✗ |
| Calendar sync trigger | ✓ | ✗ | ✗ |
| Cost entries CRUD | ✓ | Read | ✗ |
| Financial breakdown | ✓ | ✓ | ✗ |
| Renewals | ✓ | ✓ | ✗ |
| Ops summary | ✓ | ✓ | ✗ |

---

## Runtime env schema additions: Socrates budgets

`src/config/env.ts` defines Socrates-specific budget controls in addition to generic retrieval config:

| Env var | Default | Validation | Purpose |
| --- | ---: | --- | --- |
| `SOCRATES_MAX_CONTEXT_TOKENS` | `12000` | integer `1000..100000` | Estimated total prompt budget for Socrates answer generation. |
| `SOCRATES_MAX_HISTORY_TURNS` | `8` | integer `0..50` | Recent conversation turns included in prompts. |
| `SOCRATES_RETRIEVAL_TOP_K` | `32` | integer `1..100` | Broad retrieval candidate count before reranking. |
| `SOCRATES_RERANK_TOP_K` | `8` | integer `1..25` | Final reranked candidates considered by evidence packing. |
| `SOCRATES_MAX_CITATIONS` | `6` | integer `1..20` | Persisted citation cap after backend validation. |
| `SOCRATES_MAX_OUTPUT_TOKENS` | `1800` | integer `256..8000` | Anthropic streaming answer output cap. |
| `SOCRATES_MAX_OPEN_TARGETS` | `6` | integer `0..20` | Returned/persisted open-target cap after backend validation. |
| `SOCRATES_MAX_SAME_SOURCE_CITATIONS` | `2` | integer `1..10` | Same citation-source cap before final persistence. |
| `SOCRATES_MAX_DAILY_COST_PER_PROJECT` / `SOCRATES_MAX_DAILY_COST_PER_USER` | `0` | number >= 0 | Optional daily estimated-cost budget. `0` disables the budget. |
| `SOCRATES_RERANK_PROVIDER` / `SOCRATES_RERANK_MODEL` / `SOCRATES_ENABLE_RERANKER` | `none` / `rerank-v3.5` / `auto` | enums/strings | Socrates-specific provider reranker controls; legacy `RERANK_*` is fallback compatibility only. |

These variables do not change Prisma schema or route DTOs.

---

*End of schema.md — extracted from code, not docs.*
# Part 5 AI Ops Schema Notes

No Prisma migration is added for Part 5. Redacted AI telemetry is persisted through the existing `AuditEvent` path using event types `socrates_ai_telemetry` and `message_intelligence_ai_telemetry`; message/thread insight rows also store compact `modelJson.aiOps` summaries for eval/report inspection.

Production config validation rejects placeholder Socrates model names and zero model/embedding prices. Redis-backed limit counters are used in production when `REDIS_URL` is available; the in-memory limiter is restricted to test/local single-process use.
