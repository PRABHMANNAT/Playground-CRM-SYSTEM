# Feature 2: Socrates

## 1. Feature name and purpose

**Socrates** is the persistent AI assistant embedded in Orchestra.

Its purpose is to answer grounded product questions from any page of the Orchestra UI, using explicit evidence retrieved from the project's own data — current document chunks, the accepted Product Brain, brain nodes, accepted changes, decisions, communications, and dashboard facts.

Fireflies.ai meeting transcripts are included as internal communication evidence through timestamped `communication_message_chunks`. Socrates may cite exact transcript segments for provenance/communication-origin questions, but current-truth answers must prefer accepted Product Brain and accepted changes over raw transcript text. Client-view Socrates routes remain deferred and must exclude Fireflies transcript internals.

Socrates is **not** a general-purpose chatbot. It is a **page-aware, project-aware, citation-first product copilot** that enables team members to:
- ask questions about the current accepted product truth
- ask provenance questions about where something was first introduced or decided
- understand the history of how a requirement changed
- navigate directly to the exact source evidence
- get contextual prompt suggestions based on where they are in the product

---

## 2. Product role of Feature 2 in Orchestra

Socrates sits on top of the Feature 1 foundations (Product Brain, document indexing, brain graph, accepted changes, decision records).

It is the **conversational surface through which users interact with the structured product knowledge** built by Feature 1.

Without Socrates:
- The Product Brain and documents are read-only artifacts
- Users cannot ask natural-language questions against the product's current truth
- Evidence is only inspectable by browsing, not by asking

With Socrates:
- Users can ask any product question from any page and get a grounded, navigable answer
- Stakeholders on the client view can ask questions and get role-safe answers
- The UI can open the exact source section, message, or graph node from any answer

---

## 3. Exact scope of Feature 2

Feature 2 implements:
- Socrates session creation and management
- Page context and selected-object awareness with server-side target validation
- Query-intent classification (lexical, 11 intent types including ambiguous/no-evidence routing)
- Brain-centric retrieval planning (deterministic, per intent + page context + selected object)
- Product Brain / Brain Graph retrieval before flat chunk search for current-truth and brain-local questions
- Hybrid retrieval (independent dense/vector and lexical branches over plan-approved current document chunks and communication chunks, plus accepted Product Brain, brain nodes, change proposals, decision records, and dashboard snapshots)
- Direct selected-section retrieval plus hierarchical neighbor-section expansion (doc_viewer selected/adjacent sections before vector chunks)
- Reranking with page-context and intent-based boosts + selected-object hard boost
- Prompt construction (context pack + history + evidence)
- Streaming answer generation via Anthropic Claude (SSE)
- Structured answer schema validation (Zod)
- Retry with strict re-prompt on malformed JSON
- Citation persistence after backend validation against retrieved candidates and project entities
- Open-target persistence with backend validation per target type
- Role-safe filtering (client context never receives internal-only refs, including internal-only brain nodes)
- Live-doc section retrieval and open-target handling for the accepted current-truth live-doc surface
- Session history retrieval
- Page-aware contextual suggestion generation with LLM
- Suggestion TTL caching (15 min)
- Suggestion cache invalidation on context change and accepted-truth refresh
- Async suggestion precompute job (BullMQ)
- Audit event `socrates_answered`
- Request/job telemetry exposed via `/metrics`

---

## 3.1 Brain-Centric Retrieval Foundation

Socrates now builds a `RetrievalPlan` before retrieval. The planner is deterministic and lexical-first; it does not call an LLM.

Supported intents are `current_truth`, `original_source`, `change_history`, `decision_history`, `communication_lookup`, `doc_local`, `brain_local`, `dashboard_status`, `comparison_or_diff`, and `explain_for_role`. Low/no-evidence handling is a retrieval-confidence decision after evidence packing, not a separate persisted intent.

For current-truth questions, retrieval starts with the latest accepted Product Brain, accepted changes, accepted decisions, and the accepted Brain Graph neighborhood before it falls back to document/message evidence. For provenance and communication-origin questions, original document sections/chunks and original messages rank ahead of Product Brain summaries. For dashboard questions, the latest dashboard snapshot is the first-class evidence source.

When a document section or brain node is selected, the selected object gets a hard boost. Brain Graph context expands to direct neighbor nodes, linked sections, accepted changes, decisions, and linked messages where internal access is allowed.

Selected document sections and viewer anchors must resolve to the document's current `ready|partial` parsed version with matching parse revision. Selected brain nodes must belong to the latest accepted Brain Graph; stale nodes from superseded graphs are rejected before retrieval.

Client-view retrieval is a hard projection: internal messages, threads, communication chunks, accepted change/proposal internals, internal decision metadata, connector metadata, and provider refs are forbidden before reranking and validation.

## 3.2 Brain-Centric CHR-RAG Retrieval And Compression

Part 2 upgrades retrieval quality and prompt efficiency without changing public Socrates routes, SSE events, citation types, or open-target types.

Implemented Part 2 behavior:
- Hybrid retrieval records dense/vector, independent lexical, graph traversal, linked-evidence, merged, and client/forbidden-drop counts.
- Document and message chunks use compact contextual retrieval text for embeddings and lexical scoring while preserving raw chunk/message text for viewer/source rendering.
- The default reranker is deterministic and provider-independent. Optional `SOCRATES_RERANK_PROVIDER=cohere` calls Cohere Rerank with native `fetch`; optional `SOCRATES_RERANK_PROVIDER=llm` uses the existing `GenerationProvider` only for hard/ambiguous eligible intents and only after client/internal evidence is filtered.
- Every reranked candidate carries component score metadata where available: vector, lexical, graph, source-precedence, page-context, selected-object, recency, citation-availability, final score, retrieval stage, and why-selected rationale.
- Socrates compresses final candidates into evidence cards with capped excerpts, human-readable titles, why-selected reasons, confidence, citation refs, open targets, and trace IDs.
- Intent-aware token budgets cap final evidence counts and enforce source diversity while preserving selected section/node evidence.
- Prompt construction uses a stable static prefix (system rules, schema, citation/open-target rules, examples, client safety) followed by variable page context, selected object, compressed evidence cards, recent history, and the user query.
- Eval/debug telemetry includes rerank provider, hard-query state, evidence-card counts, token estimates, truncation flags, source-diversity drops, citation/open-target drops, and prompt version.

Part 2 does not enable provider reranking by default and does not add an LLM planner. Part 3 remains future work for deeper answer synthesis improvements and provider-specific calibration.

## 3.3 Part 4 AI Evaluation Gates

Feature 2 now ships with launch-grade Socrates eval coverage. The deterministic harness uses strict Zod-validated cases, golden synthetic project fixtures, real `SocratesService.answerForEval(...)` execution, and scoring that checks answer facts, forbidden claims, citation correctness, open-target correctness, source precedence, client safety, low-evidence honesty, and token-budget behavior.

Blocking Socrates release categories are:
- `current_truth`
- `provenance`
- `communication_origin`
- `doc_viewer_selected_section`
- `brain_graph_selected_node`
- `dashboard_status`
- `client_safe_leakage`
- `bad_ambiguous_no_evidence`

The eval gate writes JSON and Markdown reports under `evals/outputs/` and fails CI when mandatory cases, category minimums, or safety/precedence checks fail.

## 4. What Feature 2 is NOT

- Not a general-purpose assistant. Every answer must be grounded in project evidence.
- Not a code generator. Socrates does not generate code.
- Not an autonomous agent. It does not take actions outside of answering and suggesting.
- Not a communication client. It reads communications but does not send them.
- Not the source of truth. It explains and navigates truth derived from Feature 1.
- Not a replacement for the doc viewer, brain graph, or dashboard. It is a companion surface.

---

## 5. User-facing outcomes

| User | Outcome |
|------|---------|
| Manager on Dashboard | "What projects need attention?" → grounded answer with dashboard facts + accepted changes |
| Engineer on Brain Graph | "What depends on this auth module?" → answer citing brain nodes + source docs |
| PM on Doc Viewer | "When was this feature first mentioned?" → provenance answer citing original message + doc section |
| Client on Client View | "What changed recently?" → role-safe answer citing only shared docs and approved brain data |
| Any user | Contextual suggestions for their current page updated after each answer |

---

## 6. Core internal objects

| Object | Description |
|--------|-------------|
| `SocratesSession` | Per-user, per-project session with page context and selected object state |
| `SocratesMessage` | One user or assistant message belonging to a session |
| `SocratesCitation` | A citation record linked to a specific assistant message |
| `SocratesOpenTarget` | A navigable open-target linked to a specific assistant message |
| `SocratesSuggestion` | Cached suggestion batch for a session + page context |
| `RetrievalCandidate` | Internal pipeline object representing a scored evidence candidate |
| `AnswerSchema` | Zod-validated shape of every Claude response before persistence |

---

## 7. Data model used by Feature 2

All tables are in the `orchestra` PostgreSQL database. Migrations are in:
- `prisma/migrations/0002_socrates_and_dashboard/`
- `prisma/migrations/0003_socrates_perf_indexes/`
- `prisma/migrations/0004_socrates_hardening/`
- `prisma/migrations/0005_communication_embeddings/`

### `socrates_sessions`
```
id               UUID PK
project_id       UUID FK → projects
user_id          UUID FK → users
page_context     SocratesPageContext enum
selected_ref_type SocratesSelectedRefType? enum
selected_ref_id  TEXT?
viewer_state_json JSONB?
created_at       TIMESTAMPTZ
updated_at       TIMESTAMPTZ
```
Index: `(project_id, page_context)`

### `socrates_messages`
```
id               UUID PK
session_id       UUID FK → socrates_sessions
role             SocratesMessageRole enum (user | assistant)
content          TEXT
response_status  SocratesResponseStatus? (streaming | completed | failed)
created_at       TIMESTAMPTZ
```
Indexes: `(session_id)`, `(session_id, created_at DESC)` — compound for history queries

### `socrates_citations`
```
id                   UUID PK
assistant_message_id UUID FK → socrates_messages
project_id           UUID FK → projects
citation_type        SocratesCitationType enum
ref_id               UUID
label                TEXT
page_number          INT?
confidence           DECIMAL(4,3)?
order_index          INT
created_at           TIMESTAMPTZ
```
Indexes: `(assistant_message_id)`, `(project_id, citation_type, ref_id)`

### `socrates_open_targets`
```
id                   UUID PK
assistant_message_id UUID FK → socrates_messages
target_type          SocratesOpenTargetType enum
target_payload_json  JSONB
order_index          INT
created_at           TIMESTAMPTZ
```
Index: `(assistant_message_id)`

### `socrates_suggestions`
```
id               UUID PK
session_id       UUID FK → socrates_sessions
page_context     SocratesPageContext enum
suggestions_json JSONB
created_at       TIMESTAMPTZ
expires_at       TIMESTAMPTZ?
```
Indexes: `(session_id, page_context)`, `(session_id, page_context, expires_at DESC)`

### `dashboard_snapshots`
```
id           UUID PK
project_id   UUID? FK → projects
org_id       UUID FK → organizations
scope        DashboardSnapshotScope enum (general | project)
payload_json JSONB
computed_at  TIMESTAMPTZ
```
Indexes: `(org_id, scope, computed_at DESC)`, `(project_id, scope, computed_at DESC)`

### `communication_message_chunks`
```
id                 UUID PK
message_id         UUID FK → communication_messages
thread_id          UUID FK → communication_threads
project_id         UUID FK → projects
chunk_index        INT
content            TEXT
contextual_content TEXT?
lexical_content    TEXT
embedding          VECTOR(1536)?
token_count        INT
metadata_json      JSONB?
created_at         TIMESTAMPTZ
```
Indexes: unique `(message_id, chunk_index)`, btree `(project_id, thread_id)`, btree `(message_id)`, pgvector cosine index, GIN lexical index

### Enums added by Feature 2

| Enum | Values |
|------|--------|
| `SocratesPageContext` | `dashboard_general`, `dashboard_project`, `brain_overview`, `brain_graph`, `doc_viewer`, `live_doc`, `client_view` |
| `SocratesSelectedRefType` | `document`, `document_section`, `brain_node`, `change_proposal`, `decision_record`, `dashboard_scope`, `live_doc_section` |
| `SocratesMessageRole` | `user`, `assistant` |
| `SocratesResponseStatus` | `streaming`, `completed`, `failed` |
| `SocratesCitationType` | `document_section`, `document_chunk`, `message`, `brain_node`, `product_brain`, `change_proposal`, `decision_record`, `dashboard_snapshot`, `live_doc_section` |
| `SocratesOpenTargetType` | `document_section`, `message`, `thread`, `brain_node`, `change_proposal`, `decision_record`, `dashboard_filter`, `live_doc_section` |
| `DashboardSnapshotScope` | `general`, `project` |

---

## 8. API routes used by Feature 2

All routes are under `/v1`. Auth is required (Bearer JWT) on all routes.

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/v1/projects/:projectId/socrates/sessions` | Create a new Socrates session |
| `PATCH` | `/v1/projects/:projectId/socrates/sessions/:sessionId/context` | Update page context and/or selected object |
| `GET` | `/v1/projects/:projectId/socrates/sessions/:sessionId/suggestions` | Get current contextual suggestions |
| `POST` | `/v1/projects/:projectId/socrates/sessions/:sessionId/messages/stream` | Stream an answer (SSE) |
| `GET` | `/v1/projects/:projectId/socrates/sessions/:sessionId/messages` | Get message history |

### Request/response shapes

**POST sessions body:**
```json
{
  "pageContext": "brain_graph",
  "selectedRefType": "brain_node",       // optional
  "selectedRefId": "uuid-or-section-key",// optional, type depends on selectedRefType
  "viewerState": { "anchorId": "...", "pageNumber": 3 }  // optional
}
```

**PATCH context body:**
```json
{
  "pageContext": "doc_viewer",           // optional
  "selectedRefType": "document_section", // optional, nullable
  "selectedRefId": "uuid-or-section-key",// optional, nullable
  "viewerState": { ... }                 // optional, nullable
}
```

**POST messages/stream body:**
```json
{ "content": "What is the current auth requirement?" }
```

Content max length: 8000 chars.

**SSE events emitted by stream route:**
| Event | Payload |
|-------|---------|
| `message_created` | `{ userMessageId, assistantMessageId }` |
| `delta` | `{ text }` — validated final answer markdown emitted before `done` |
| `done` | Full answer: `{ assistantMessageId, answer_md, citations, open_targets, suggested_prompts, confidence, limitations }` |
| `error` | `{ code, message }` |

Standard JSON envelope `{ data, meta, error }` is used for all non-SSE routes.

---

## 9. Full session creation and context flow

1. Frontend calls `POST /v1/projects/:projectId/socrates/sessions` with `pageContext` and optionally `selectedRefType`/`selectedRefId`/`viewerState`.
2. `SocratesService.createSession` verifies project membership via `ProjectService.ensureProjectAccess`.
3. If a selected ref is supplied, the backend verifies that the target exists in the same project and is allowed in the caller's context.
4. If `viewerState` is supplied, the backend verifies that the referenced document/version/anchor resolves to the current project state.
5. Creates `SocratesSession` record. Returns the session object.
4. Frontend stores `sessionId`. Uses it for all subsequent calls in this browser session.
5. When user navigates to a different page or selects a different object, frontend calls `PATCH .../:sessionId/context`.
6. `SocratesService.patchContext` validates the next full context state, then updates the session record.
7. If `pageContext` or `selectedRef*` changed, all existing `SocratesSuggestion` rows for this session are deleted to force fresh generation.

**Session ownership rule:** A session is private to the creating user (`userId`). Other project members cannot read or update another user's session or message history.

---

## 10. Full page-aware context model

Seven canonical page contexts determine both retrieval domain selection and reranking boosts:

| Page context | Primary evidence | Key bias |
|---|---|---|
| `dashboard_general` | Dashboard snapshots, org-wide accepted changes, brain nodes | Boost `dashboard_snapshot` 2.0×, `change_proposal` 1.4× |
| `dashboard_project` | Project dashboard snapshot, accepted Product Brain, recent changes/decisions | Boost `dashboard_snapshot` 1.8×, `product_brain` 1.5× |
| `brain_overview` | Accepted Product Brain, accepted changes/decisions, brain nodes | Boost `product_brain` 2.0×, `brain_node` 1.8× |
| `brain_graph` | Selected node + neighbors, linked sections, changes | Boost `brain_node` 2.0×, selected node 3.0× hard |
| `doc_viewer` | Selected section + ±2 adjacent sections, linked changes/messages | Boost `document_chunk` 2.0×, selected section 3.0× hard, neighbors 1.5× |
| `live_doc` | Accepted live-doc sections + accepted Product Brain + accepted changes/decisions | Boost `live_doc_section` 2.0×, selected live-doc section 3.0× hard |
| `client_view` | Client-safe documents + shared-evidence brain nodes only | Dashboard snapshots, internal messages, proposal internals, decisions, connector metadata, and provider refs are forbidden until dedicated client-safe projections exist |

Seven selected-ref types trigger specific behavior:
- `document_section` → selected section hard boost + neighbor expansion
- `brain_node` → selected node hard boost + edge-neighbor expansion
- `change_proposal` → selected proposal gets a hard rerank boost if retrieved
- `decision_record` → selected decision gets a hard rerank boost if retrieved
- `live_doc_section` → selected live-doc section gets a hard rerank boost and live-doc-section-first routing
- `document` / `dashboard_scope` → used for label resolution in suggestions and validated on session create/patch

---

## 11. Full suggestion generation flow

1. `GET .../:sessionId/suggestions` is called.
2. Service checks `socratesSuggestion` for a fresh (non-expired) row matching `sessionId` + current `pageContext`.
3. **Cache hit:** return `{ suggestions, cached: true }`.
4. **Cache miss:** call `generateAndCacheSuggestions`.
5. Resolve `selectedLabel` by looking up the selected ref entity (section anchor text, node title, etc.).
6. Build prompt via `buildSuggestionPrompt(pageContext, projectName, selectedLabel)`.
7. Call `generationProvider.generateObject` with `suggestionsOutputSchema` (1–5 strings).
8. On failure, fall back to `fallbackSuggestions(pageContext)` — deterministic per-page defaults.
9. Delete any older suggestion rows for the same `(sessionId, pageContext)`.
10. Store result in `socratesSuggestion` with `expiresAt = now + 15 min`.
11. Return `{ suggestions, cached: false }`.

**Invalidation triggers:**
- `patchContext` deletes all suggestion rows for the session when `pageContext` or `selectedRef*` changes.
- Feature 1 accepted artifact creation deletes all Socrates suggestions for sessions in the affected project, so Product Brain rebuilds and accepted-change application do not leave stale prompt suggestions behind.

**Async precompute:** `precompute_socrates_suggestions` job (BullMQ) calls `precomputeSuggestions(projectId, sessionId)` — skips if session or member no longer exists.

**Suggestion style contract:** ≤5 suggestions, ≤12 words each, page-specific, immediately actionable.

---

## 12. Full retrieval / CHR-RAG orchestration flow

CHR-RAG = Contextual Hybrid Hierarchical RAG. The current implementation is plan-guided and brain-centric:

```
Layer 1  classifyIntent(query)               →  RetrievalIntent
Layer 2  buildRetrievalPlan(...)             →  RetrievalPlan
Layer 3  hybridRetrieve(plan, ...)           →  Product Brain / graph / selected-object / source candidates
Layer 4  linked evidence + graph expansion   →  traceable supporting candidates
Layer 5  rerank(candidates, plan, ctx)       →  top-K RetrievalCandidate[]
Layer 6  buildUserPrompt(query, ctx)         →  compact evidence pack → Claude
```

### Layer 1 — Retrieval planning (`src/lib/retrieval/planner.ts`)

`buildRetrievalPlan(...)` returns a typed `RetrievalPlan`:
```ts
{
  intent,
  pageContext,
  selectedRef,
  primaryDomains,
  supportingDomains,
  forbiddenDomains,
  sourcePrecedence,
  mustInclude,
  shouldInclude,
  roleSafety
}
```
- Each page context and intent maps to primary/supporting/forbidden domains.
- `current_truth` requires accepted Product Brain and original evidence.
- `dashboard_status` requires dashboard snapshots first.
- `client_view` forbids communication messages/threads/chunks, internal change/proposal internals, internal decision metadata, connector metadata, and provider refs.

### Layer 2 — Hybrid retrieval (`src/lib/retrieval/hybrid.ts`)

Parallel retrieval branches, gated by the retrieval plan:

| Retriever | Method | Score |
|---|---|---|
| Document chunks | `$queryRawUnsafe` with pgvector `<=>` | `(0.6 × vecSim + 0.4 × lex) × docWeight` |
| Document lexical chunks | `$queryRawUnsafe` over `lexical_content`, `contextual_content`, and raw chunk text without requiring an embedding hit | `lexical weighted score × docWeight` |
| Product Brain | Prisma `findFirst` on latest accepted `product_brain` artifact | `0.75 × acceptedTruthBoost` |
| Brain nodes | Prisma `findMany` on latest accepted `brain_graph` artifact | `(isPriority ? 2.0 : lex + 0.3) × acceptedTruthBoost` |
| Change proposals | Prisma `findMany` on `accepted` proposals | `(lex + 0.4) × acceptedTruthBoost` |
| Decision records | Prisma `findMany` on `accepted` decisions | `(lex + 0.35) × acceptedTruthBoost` |
| Dashboard snapshot | Prisma `findFirst` on most recent project snapshot | Fixed `0.7` |
| Communication messages | pgvector retrieval over `communication_message_chunks` | `(0.6 × vecSim + 0.4 × lex) × commWeight` |
| Communication lexical chunks | `$queryRawUnsafe` over message chunk lexical/contextual/body/subject text without requiring an embedding hit | `lexical weighted score × commWeight` |

`Promise.allSettled` is used for optional branches. Branches marked `mustInclude` by the retrieval plan surface a `required_retrieval_branch_failed` error instead of silently producing a false-normal evidence pack.

**Vector scoring:** pgvector returns cosine distance `[0,2]`; converted to similarity via `1 - dist`. Only chunks with non-null embeddings are returned (WHERE clause: `AND dc.embedding IS NOT NULL`).

**Parse-revision safety:** document retrieval explicitly enforces `document_chunks.parse_revision = document_versions.parse_revision` and only joins `document_sections` from that same current parse revision. This prevents Socrates from citing stale chunks or stale anchors after Feature 1 reprocesses a document.

**Client context enforcement:** Raw changes, decisions, communications, and raw Product Brain artifact summaries are skipped when `isClientContext=true`. Client view uses the server-side client-safe brain/document projection, strips message/proposal/decision/provider refs, and still filters any remaining `isInternalOnly=true` candidates in the reranker.

**Communication retrieval path:** before semantic communication retrieval runs, Socrates ensures recent immutable `communication_messages` have chunk rows in `communication_message_chunks`. Missing chunks are created on demand, embedded once, and then reused by later queries. The unique `(message_id, chunk_index)` constraint plus duplicate-conflict handling keeps this safe under concurrent retrieval.

### Layer 3 — Hierarchical neighbor expansion

When `selectedSectionId` is set in `doc_viewer`, Socrates directly loads the selected section and the ±2 adjacent sections in the same document version and parse revision before vector retrieval. The selected section is tagged `isSelectedSection=true`, neighboring sections are tagged `isNeighborSection=true`, and internal users also receive linked accepted changes/messages for those sections.

Required retrieval branches from `RetrievalPlan.mustInclude` are not silently swallowed. If a required Product Brain/dashboard/doc-viewer branch fails, telemetry records `retrievalBranchFailureCount` and the required branch failure is surfaced instead of returning a false-normal evidence pack.

For brain node expansion: selected node's edge neighbors and section-linked nodes are included in the brain node query directly.

### Layer 4 — Intent classification (`src/lib/retrieval/intent.ts`)

`classifyIntent(query)` uses ordered regex patterns. No LLM call.

11 intent types (in order of check priority):
1. `comparison_or_diff` — compare/diff/vs patterns
2. `change_history` — what changed/list changes/accepted changes
3. `decision_history` — decision records/why was chosen
4. `original_source` — first mentioned/original PRD/which slack introduced
5. `communication_lookup` — slack/gmail/thread/message
6. `dashboard_status` — project status/workload/pressure
7. `brain_local` — brain/module/flow/architecture
8. `doc_local` — this section/in this doc/page N
9. `explain_for_role` — explain to client/plain language
10. `current_truth` — what is/currently/latest
Low/no-evidence and ambiguous cases are handled after retrieval confidence checks by returning a cautious degraded answer; they are not a separate classifier intent.

**Key ordering constraint:** `comparison_or_diff` before `original_source` (prevents "original vs" false-positive). `original_source` before `communication_lookup` (prevents "which Slack message introduced" routing to generic slack lookup).

### Layer 5 — Reranking (`src/lib/retrieval/rerank.ts`)

`rerank({ candidates, pageContext, intent, selectedRefId, selectedSectionId, selectedNodeId, topK, isClientContext })`:

1. Filter: if `isClientContext`, remove all `isInternalOnly=true` candidates.
2. Score each candidate: `score = base × PAGE_BOOST × INTENT_BOOST`.
3. Selected-object hard boost: `× 3.0` if `documentSectionId === selectedSectionId` or `id === selectedRefId` / `selectedNodeId`.
4. Neighbor-section moderate boost: `× 1.5` if `isNeighborSection=true`.
5. Sort descending by final score.
6. Deduplicate by `id`. Enforce `maxPerSource=2` cap (same `containerId`).
7. Return first `topK` results. Early return if `topK <= 0`.
8. Candidates below `RETRIEVAL_MIN_SCORE` are dropped before reranking.

---

## 13. Query-intent routing model

See Layer 4 above. Key product routing rules:

| Intent | Evidence prioritized |
|---|---|
| `current_truth` | Product Brain → brain nodes → accepted changes → decisions → docs |
| `original_source` | Document chunks → communication messages → changes |
| `change_history` | Change proposals → communication messages |
| `decision_history` | Decision records → change proposals |
| `communication_lookup` | Communication messages |
| `dashboard_status` | Dashboard snapshots → change proposals |
| `brain_local` | Brain nodes |
| `doc_local` | Document chunks (with section hard boost) |

These are implemented as `INTENT_BOOST` multipliers in `rerank.ts`, not as separate retrieval pipelines.

---

## 14. Current-truth vs original-source precedence model

The system enforces **two distinct evidence modes** through the reranking multipliers:

**Current-truth mode** (intent = `current_truth`):
- `product_brain`: `× 2.0` boost
- `brain_node`: `× 1.5` boost
- `change_proposal`: `× 1.4` boost
- `decision_record`: `× 1.3` boost
- Result: accepted truth surfaces above stale original text

**Original-source mode** (intent = `original_source`):
- `document_chunk`: `× 1.8` boost
- `communication_message`: `× 1.5` boost
- Result: original doc sections and messages surface above derived summaries

The system prompt reinforces this: rule 2 says "prefer current accepted truth for current-state questions" and rule 3 says "prefer original document sections for provenance questions".

---

## 15. Full answer generation flow

1. `classifyIntent(userContent)` → `intent`
2. `buildRetrievalPlan({ intent, pageContext, selectedRef, viewerState, isClientContext })` → `RetrievalPlan`
3. `embeddingProvider.embedText(userContent)` → `queryEmbedding`
4. `hybridRetrieve(...)` → Product Brain / graph / selected-object / source candidates according to the plan
5. `rerank(..., plan)` → top-K candidates
6. `loadHistory(sessionId, 8)` → last 8 completed turns (user + completed assistant only)
7. `buildUserPrompt(userContent, ctx)` → prompt string
8. `client.messages.stream({ model, max_tokens: 3000, system: SOCRATES_SYSTEM_PROMPT, messages: [{ role: "user", content: prompt }] })` → streaming response
9. Accumulate `fullText` from `stream.on("text", ...)`
10. `await stream.finalMessage()` — waits for completion
11. Parse `JSON.parse(fullText.trim())` → validate with `answerSchema.parse(...)`
12. On parse failure: `retryStructuredAnswer(prompt, malformedText)` — one retry via `generationProvider.generateObject`
13. `validateOpenTargets(parsedAnswer.open_targets, projectId, isClientContext)` — DB-validate each target
14. Transaction: update assistant message to `completed`, persist citations, persist valid open-targets
15. Fire-and-forget: `generateAndCacheSuggestions(session, ...)` — update suggestions post-answer
16. `auditService.record({ eventType: "socrates_answered", ... })`
17. `sendEvent("done", { assistantMessageId, answer_md, citations, open_targets, suggested_prompts, confidence })`

---

## 16. Full streaming lifecycle

```
Client                    Server (SocratesService.streamAnswer)
------                    -----------------------------------------
POST .../messages/stream
                          1. ensureSessionAccess + ensureProjectAccess
                          2. Persist user SocratesMessage
                          3. Create placeholder assistant message (responseStatus=streaming)
                          4. writeHead(200, SSE headers)
                          5. sendEvent("message_created", {...})
                          6. Start CHR-RAG pipeline (intent/domains/embed/retrieve/rerank)
                          7. Build prompt
                          8. If generation is unavailable but evidence exists, build evidence-only degraded output
                          9. Otherwise call client.messages.stream(...) and buffer provider text until final validation
                          10. Parse + validate answer JSON
                          11. Validate citations and open-targets
                          12. $transaction: update msg to completed + persist citations/targets
event: delta { text }  ←  13. emit the validated final answer text
                          14. Update suggestion cache (non-blocking)
                          15. Record audit event and redacted AI telemetry
event: done {...}      ←  16. sendEvent("done", full answer)
                          17. reply.raw.end()  [in finally block]

On error at any step:
                          - Update assistant message to responseStatus=failed
event: error {...}     ←  - sendEvent("error", { code, message })
                          - reply.raw.end()  [in finally block]
```

**Failure invariant:** On any error after the placeholder message is created, it is always marked `failed`. No half-persisted citations are possible because citations/targets are persisted in a single transaction that only runs on successful answer validation.

---

## 17. Citation model

Each citation is persisted as a `SocratesCitation` row:

```ts
{
  type: "document_section" | "document_chunk" | "message" | "brain_node" 
      | "product_brain" | "change_proposal" | "decision_record" | "dashboard_snapshot"
  refId: UUID        // ID of the cited entity
  label: string      // human-readable label
  pageNumber?: int
  confidence?: 0–1
}
```

Citations are generated by Claude from the evidence pack, then validated before persistence:
- `refId` must match an actual retrieved candidate id from this answer
- the cited entity must still exist inside the same project
- client context may only cite client-safe entities
- invalid or hallucinated citations are dropped before `socrates_citations` rows are written

---

## 18. Open-target model

Each open-target is persisted as a `SocratesOpenTarget` row and validated before persistence.

The `targetPayloadJson` shape depends on `targetType`:

| `targetType` | `targetRef` shape |
|---|---|
| `document_section` | `{ documentId?, documentVersionId?, anchorId, pageNumber? }` |
| `message` | `{ messageId, threadId? }` |
| `thread` | `{ threadId }` |
| `brain_node` | `{ nodeId, artifactVersionId? }` |
| `change_proposal` | `{ proposalId }` |
| `decision_record` | `{ decisionId }` |
| `dashboard_filter` | `{ filter, value? }` — always passes validation (no DB entity) |

**Backend validation rules per type:**

- `document_section`: must exist in DB with matching `projectId` and `anchorId`. If `isClientContext`, document `visibility` must be `shared_with_client`.
- `message`: blocked entirely in client context. Must exist with matching `projectId` and also correspond to a validated `message` citation from this answer.
- `thread`: blocked entirely in client context. Must exist with matching `projectId` and contain at least one validated cited message from this answer.
- `brain_node`: must exist with matching `projectId`. In client context, every linked source document must be `shared_with_client`, and the node must already be cited in the answer.
- `change_proposal`: blocked in client context. Must exist with matching `projectId` and correspond to a validated `change_proposal` citation.
- `decision_record`: blocked in client context. Must exist with matching `projectId` and correspond to a validated `decision_record` citation.
- `dashboard_filter`: only valid when a `dashboard_snapshot` citation exists in the same answer.

Invalid targets are silently dropped (not an error). The citation remains; only the open-target is omitted.

---

## 19. Role filtering / client-safe rules

Client context is determined when:
```ts
const isClientContext = member.projectRole === "client" || session.pageContext === "client_view";
```

**Retrieval layer:**
- `hybridRetrieve`: never fetches internal changes, internal decisions, or communications for client context (skipped at task level, not filtered post-retrieval)
- `hybridRetrieve`: uses client-safe Product Brain projection in client context instead of raw accepted artifact summary text
- Document chunk retrieval: adds `AND d.visibility = 'shared_with_client'` SQL filter
- Brain node retrieval marks a node as client-safe only when it has linked source sections and every linked source document is `shared_with_client`

**Retrieval planning:**
- `buildRetrievalPlan`: `client_view` forbidden domains include changes/decisions/communications internals
- Intent overrides are guarded by `roleSafety` before adding internal change/decision/communication domains

**Reranker:**
- All `isInternalOnly=true` candidates are filtered before scoring

**Open-target validation:**
- `message`, `thread`, `change_proposal`, `decision_record` all return `false` for `isClientContext`

**Prompt:**
- `buildUserPrompt` adds `CLIENT-SAFE (internal refs must NOT appear in your answer)` notice when `isClientContext=true`

**System prompt:**
- Rule 1: "Answer ONLY from the supplied evidence" — evidence pack is already client-filtered

---

## 20. History and persistence model

`GET .../:sessionId/messages` returns all messages for the session in `createdAt ASC` order, including citations and open-targets.

`loadHistory` (used for prompt context) fetches the last 8 turns in `createdAt DESC` order, then reverses them. Filters:
- User messages: all included
- Assistant messages: only `responseStatus = 'completed'` with non-empty content

This prevents:
- Streaming placeholder messages (empty content, `streaming` status) from polluting context
- Failed messages from being included in conversational history

Timestamps are set by PostgreSQL `DEFAULT now()`. No client-provided timestamps accepted.

`responseStatus` lifecycle:
- Created as `streaming`
- Updated to `completed` in the same transaction as citation/target persistence
- Updated to `failed` in the catch block on any generation error

---

## 21. Tech stack used

| Layer | Technology |
|---|---|
| Runtime | Node.js 20+ |
| Language | TypeScript (strict) |
| HTTP framework | Fastify |
| ORM | Prisma |
| Database | PostgreSQL 15+ with pgvector extension |
| Queue | BullMQ (Redis-backed) or inline mode for tests |
| AI generation | Anthropic Claude (via `@anthropic-ai/sdk`) |
| Embeddings | OpenAI `text-embedding-3-small` (via `openai` SDK) |
| Validation | Zod |
| Testing | Vitest |

---

## 22. Libraries/packages/services used

| Package | Used for |
|---|---|
| `@anthropic-ai/sdk` | Streaming Claude responses via `client.messages.stream()` |
| `openai` | Embedding generation via `text-embedding-3-small` |
| `@prisma/client` | All database access |
| `zod` | Request body validation, AI output schema validation |
| `fastify` | HTTP server and route registration |
| `bullmq` | Async suggestion precompute job |
| `pino` | Structured logging |
| `jsonwebtoken` / `@fastify/jwt` | JWT auth guards |

---

## 23. Validation and security rules

### Input validation
- All route parameters and bodies validated with Zod schemas before service call
- `projectId` and `sessionId` must be valid UUIDs
- `pageContext` must be one of the 6 canonical values
- `selectedRefType` must be one of the 6 canonical values if present
- `content` (stream message) min 1 char, max 8000 chars

### AI output validation
- `answerSchema` (Zod) validates the full Claude response before any persistence and rejects unknown answer, citation, and open-target object fields.
- `answer_md` must be non-empty.
- `citations[]`, `open_targets[]`, `suggested_prompts[]`, and `limitations[]` are required arrays.
- Answer-level `confidence` is required as `high | medium | low`; citation-level confidence remains numeric 0–1.
- Citations and open targets are backend-validated against final evidence cards, project ownership, role visibility, stale/deleted state, and client-safety rules.
- Retry once with stricter prompt if parse fails; deterministic degraded fallback if retry fails.
- Low-evidence retrieval returns the required insufficiency answer rather than asking the model to invent.

### Prompt injection defense
- User query and conversation history are sanitized before prompt insertion
- `sanitizeUserText` strips null bytes and converts Markdown heading markers (`##`) to full-width `＃` characters to prevent prompt section hijacking

### Authorization
- Internal Socrates routes require `internalAuthGuard` (Bearer JWT and client-workspace-role blocking)
- `ensureSessionAccess`: session must belong to project; caller must be project member (or own the session)
- `ensureProjectAccess`: caller must be active project member
- `dashboard_general` Socrates context is manager-only because it can retrieve org-wide dashboard snapshots
- Client-safe filtering is fully server-side — not gated by client-provided flags

### Generation credential behavior
- If `ANTHROPIC_API_KEY` is absent after retrieval succeeds, `streamAnswer` returns a schema-valid evidence-only degraded answer with low/appropriate confidence and backend-validated citations/open-targets.
- Retrieval, citation validation, open-target validation, telemetry, and history status handling still run; missing generation credentials are not treated as HTTP launch proof.

---

## 24. Error handling and edge cases

| Scenario | Behavior |
|---|---|
| Claude returns malformed JSON | Retry once with stricter prompt. If still invalid, return deterministic fallback answer shape. |
| Open-target ref not found in DB | Target silently dropped. Citation retained. |
| All retrieval tasks fail | Empty/failed evidence path returns a cautious low-evidence answer or retrieval error; it must not fabricate. |
| Generation throws mid-stream | If degraded mode has safe evidence, return evidence-only degraded output; otherwise assistant message is marked `failed`, an error SSE event is sent, and `reply.raw.end()` runs in `finally`. |
| `ANTHROPIC_API_KEY` missing | Retrieval still runs; if safe evidence exists, Socrates returns a schema-valid degraded evidence-only answer with backend-validated citations/open-targets. |
| Session not found | 404 `session_not_found` |
| Project access denied | 403 `project_access_denied` |
| Invalid pageContext | 400 `validation_error` (Zod) |
| pgvector query fails | `Promise.allSettled` catches it; other retrievers continue |
| Suggestion generation fails | Deterministic fallback suggestions returned. No error surfaced to user. |
| precomputeSuggestions — session gone | Returns early. No error. |

---

## 25. Testing strategy

### Test files

| File | What it tests |
|---|---|
| `tests/socrates-intent.test.ts` | `classifyIntent` cases covering intent routing and fall-through |
| `tests/retrieval-planner.test.ts` | `buildRetrievalPlan` — intent/page-context mappings, client-safe forbidden domains, limits, role-safety flags |
| `tests/socrates-rerank.test.ts` | `rerank` — plan precedence, boosts, hard boost, client filter, dedup, per-source cap |
| `tests/socrates-rerank-neighbor.test.ts` | Extended rerank: neighbor boost, current-truth vs original-source precedence, edge cases |
| `tests/socrates-hybrid.test.ts` | Hybrid retrieval: parse-revision safety, Product Brain retrieval, neighbor parse revision, semantic communication chunk indexing |
| `tests/socrates-brain-centric-retrieval.test.ts` | Brain-centric orchestration: Product Brain first, dashboard first, selected doc-viewer sections, traceability, client stripping, required branch failures |
| `tests/socrates-graph-expansion.test.ts` | Selected brain node expansion, graph neighbors, linked sections, accepted changes/messages, client-safe stripping |
| `tests/socrates-evidence-map.test.ts` | Product Brain/graph evidence maps, traceability metadata, client-safe Product Brain projection |
| `tests/socrates-schemas.test.ts` | Zod schema validation — 15 cases for all request/response schemas |
| `tests/socrates-prompts.test.ts` | Prompt construction + sanitization — 13 cases including injection defense |
| `tests/socrates-service.test.ts` | Service unit tests — suggestion invalidation, cache hit/miss, precompute, owner-only sessions, selected-ref validation, API key guard |
| `tests/socrates-routes.test.ts` | Route contract tests — 8 cases via Fastify `inject` with mocked service |

All tests are pure unit tests (no DB, no LLM, no network).

### Coverage intent
- Deterministic pipeline layers (intent, domains, rerank) have exhaustive unit tests
- Schema validation tests cover happy path, empty arrays, invalid types, range violations
- Prompt tests verify structural sections and sanitization
- Service tests verify business logic invariants (invalidation, auth guard, caching)
- Route tests verify HTTP contract shape and auth enforcement

### Automated eval harness

Feature 2 now ships with a deterministic regression harness under `evals/socrates/` and runner scripts under `scripts/`.

Primary commands:

- `npm run eval:socrates`
- `npm run eval:all`

The harness executes the real Socrates retrieval/orchestration path through `SocratesService.answerForEval(...)` against seeded fixture worlds and scores each case with deterministic checks for:

- answer behavior
- truth precedence
- provenance precedence
- citation presence
- citation type correctness
- open-target validity
- role/client-safe filtering

Implemented Socrates eval categories and case counts:

- `current_truth` — 50 materialized Part 4 cases
- `provenance` — 40 materialized Part 4 cases
- `communication_origin` — 30 materialized Part 4 cases
- `doc_viewer_selected_section` — 20 materialized Part 4 cases
- `brain_graph_selected_node` — 20 materialized Part 4 cases
- `dashboard_status` — 20 materialized Part 4 cases
- `client_safe_leakage` — 20 materialized Part 4 cases
- `bad_ambiguous_no_evidence` — 20 materialized Part 4 cases
- legacy `citation_correctness` and `role_safety` JSONL cases still run as extra regressions

Current total: 274 Socrates cases. Target-count cases are committed under `docs/fixtures/evals/golden_projects/*/expected_socrates.jsonl` and must carry unique `materialityKey` values.

Reports are emitted to `evals/outputs/` in JSON and Markdown form for local debugging and CI artifacts.

---

## 26. Production-readiness notes

### Environment variables required for Socrates

| Variable | Required | Default | Notes |
|---|---|---|---|
| `ANTHROPIC_API_KEY` | Required for model generation | — | If absent, Socrates can return evidence-only degraded answers after retrieval; this is not HTTP launch proof |
| `ANTHROPIC_MODEL_REASONING` | Yes | `claude-3-7-sonnet-latest` | Claude model ID |
| `OPENAI_API_KEY` | Yes for embeddings | — | Required for vector retrieval |
| `OPENAI_EMBEDDING_MODEL` | Yes | `text-embedding-3-small` | Must match the dimension used for stored embeddings |
| `RETRIEVAL_TOP_K` | No | `8` | Number of candidates before reranking |
| `RETRIEVAL_MIN_SCORE` | No | `0.2` | Candidates below this score are discarded before reranking |
| `RETRIEVAL_DOC_WEIGHT` | No | `1.0` | Multiplier applied to document chunk scores |
| `RETRIEVAL_COMM_WEIGHT` | No | `0.8` | Multiplier applied to communication message scores |
| `RETRIEVAL_ACCEPTED_TRUTH_BOOST` | No | `1.2` | Multiplier applied to accepted-truth sources (changes, decisions, brain nodes) |
| `METRICS_TOKEN` | No | unset | If set, `/metrics` requires matching `x-metrics-token` header |

### Deployment checklist
- [ ] PostgreSQL must have `pgvector` extension enabled
- [ ] All Feature 1 migrations applied before Feature 2 migrations
- [ ] `ANTHROPIC_API_KEY` set in production environment
- [ ] `OPENAI_API_KEY` set in production environment (or substitute embedding provider)
- [ ] Redis running and `REDIS_URL` set if using BullMQ mode for suggestion precompute
- [ ] `QUEUE_MODE=bullmq` for production; `inline` for dev/test only
- [ ] Document chunks indexed with embeddings before Socrates queries are expected to return results

### Operational concerns
- Each `streamAnswer` call embeds the query (OpenAI API call) before retrieval — latency ~150-400ms at cold start
- Suggestion generation adds one Claude API call per page context change — gated by 15-min TTL
- `$queryRawUnsafe` with pgvector requires that the embedding dimension matches exactly; mismatched dimensions will throw a pgvector error at query time
- High-volume deployments should consider connection pool settings for the Prisma client (default Prisma pool is sufficient for moderate load)
- `socrates_messages` with compound index `(session_id, created_at DESC)` ensures history queries are fast even with many messages per session
- `/metrics` exposes request and job counters/histograms in Prometheus text format; protect it with `METRICS_TOKEN` outside local development

---

## 27. How the feature was actually implemented in this repo

Feature 2 was implemented as a set of new modules on top of the existing modular monolith:

1. **Prisma schema extension** (`prisma/schema.prisma`): Added 7 new enums and 5 new models + `DashboardSnapshot`. Migration in `0002_socrates_and_dashboard`.
2. **CHR-RAG pipeline** (`src/lib/retrieval/`): Intent classification, deterministic retrieval planning, hybrid retrieval, reranking, evidence packing, and legacy domain selection. Extended `types.ts` with section/node neighbor and plan metadata.
3. **Socrates module** (`src/modules/socrates/`): `schemas.ts`, `prompts.ts`, `service.ts`, `routes.ts`, `index.ts`.
4. **Wiring**: `src/types/index.ts` extended with `socratesService`. `src/setup-context.ts` instantiates `SocratesService` and adds inline job handler. `src/app/build-app.ts` registers routes. `src/worker.ts` registers BullMQ handler. `src/lib/jobs/types.ts` adds `precomputeSocratesSuggestions`.

---

## 28. File/module map of the implementation

```
src/
  modules/
    socrates/
      schemas.ts      — Zod schemas: createSession, patchContext, streamMessage, answerSchema, citationSchema, openTargetRefSchema
      prompts.ts      — SOCRATES_SYSTEM_PROMPT, buildUserPrompt, buildSuggestionPrompt, sanitizeUserText
      service.ts      — SocratesService: createSession, patchContext, getSuggestions, streamAnswer, getHistory
      routes.ts       — 5 Fastify routes
      index.ts        — barrel re-export
  lib/
    retrieval/
      intent.ts       — classifyIntent (lexical, no LLM)
      planner.ts      — buildRetrievalPlan (deterministic)
      brain-evidence.ts — Product Brain / graph / linked evidence normalization
      graph-expansion.ts — selected brain node graph-neighborhood expansion
      hybrid.ts       — hybridRetrieve (plan-guided retrievers, selected-section loading)
      rerank.ts       — rerank (plan precedence, page/intent/selected-object boosts, dedup, per-source cap)
      types.ts        — RetrievalPlan, RetrievalCandidate, RetrievalDomain, RetrievalSourceType

prisma/
  schema.prisma       — SocratesSession, SocratesMessage, SocratesCitation, SocratesOpenTarget, SocratesSuggestion, DashboardSnapshot + all enums
  migrations/
    0002_socrates_and_dashboard/migration.sql
    0003_socrates_perf_indexes/migration.sql

tests/
  socrates-intent.test.ts
  socrates-domains.test.ts
  socrates-rerank.test.ts
  socrates-rerank-neighbor.test.ts
  socrates-schemas.test.ts
  socrates-prompts.test.ts
  socrates-service.test.ts
  socrates-routes.test.ts
```

---

## 29. How Feature 2 depends on Feature 1

Feature 2 is a pure consumer of Feature 1's outputs. It does not write to any Feature 1 entities.

| Feature 1 entity | How Feature 2 uses it |
|---|---|
| `document_chunks` | Primary vector retrieval source; requires `embedding` column populated by Feature 1 pipeline |
| `document_sections` | Anchor lookup for open-target validation; neighbor-section expansion |
| `artifact_versions` (`live_doc`) | Accepted live-doc sections are retrieved for `pageContext = live_doc` and cited/opened as `live_doc_section` |
| `document_versions` | JOIN target in dense/lexical document retrieval; must be the parent document's `current_version_id`, have `status IN ('ready', 'partial')`, and match chunk/section parse revision |
| `documents` | `visibility` filter for client-safe retrieval |
| `artifact_versions` (brain_graph) | `SocratesService` queries latest `accepted` brain_graph artifact to scope brain node retrieval |
| `artifact_versions` (product_brain) | `hybridRetrieve` can inject the latest accepted Product Brain as current-truth evidence |
| `brain_nodes` | Retrieved as evidence; cited; used as open-targets |
| `brain_edges` | Neighbor expansion for selected node |
| `brain_section_links` | Expansion: find brain nodes linked to the selected section |
| `spec_change_proposals` (accepted) | Retrieved as evidence; cited; used as open-targets |
| `decision_records` (accepted) | Retrieved as evidence; cited; used as open-targets |
| `communication_messages` | Retrieved as evidence; cited; used as open-targets |
| `communication_message_chunks` | Semantic and independent lexical message retrieval store |
| `communication_threads` | Used for open-target `thread` type validation |

**Dependency:** If no `document_chunks` exist (Feature 1 pipeline not run), Socrates still functions — it falls back to brain nodes, changes, decisions, and dashboard facts. Suggestions and answers about specific doc sections will be weaker.

---

## 30. How Feature 3 (Live Doc Viewer) and later features consume Feature 2 outputs

### Feature 3 — Live Doc Viewer and Live Doc Surface
- The `open_targets` returned by Socrates include `document_section` targets with `anchorId`.
- Part 3 generated PRD/SRS documents enter Socrates retrieval only after they are persisted, parsed, chunked, and embedded through the normal document pipeline.
- Feature 3's viewer now resolves those targets through:
  - `GET /v1/projects/:projectId/documents/:documentId/view?versionId=...&anchorId=...`
  - `GET /v1/projects/:projectId/documents/:documentId/view?highlightCitationId=...`
  - `GET /v1/projects/:projectId/documents/:documentId/anchors/:anchorId`
- Citations of type `document_chunk` or `document_section` highlight the relevant section through the viewer `highlight` block, with chunk citations resolving upward to the parent section.
- `GET /v1/projects/:projectId/documents/:documentId/anchors/:anchorId/provenance` is the backend click-to-source contract for explaining where a cited section came from.
- Feature 3 should update the Socrates session's `viewerState` (via `PATCH .../context`) when the user navigates to a new section, so subsequent Socrates answers are biased toward that section.
- Feature 3 also exposes `GET /v1/projects/:projectId/live-doc/current` and related live-doc routes. Socrates can now cite `live_doc_section` and return `targetType = "live_doc_section"` so the frontend can focus a stable `sectionKey` inside the current accepted live doc.
- On `pageContext = live_doc`, retrieval is current-truth-first:
  1. accepted live-doc sections
  2. accepted Product Brain
  3. accepted changes/decisions
  4. original document/message provenance only when the question asks for origin or source

### Feature 4 — Dashboard
- `DashboardSnapshot` rows are written by Feature 4's snapshot compute job.
- Socrates reads these as retrieval candidates for `dashboard_status` intent queries.
- Feature 4 should trigger suggestion cache invalidation (delete `socrates_suggestions` for affected sessions) when a new snapshot is published, to keep suggestions fresh after dashboard facts change.

### Future features
- A `brain_node_detail` page context may be added — the system supports it by adding a new value to `SocratesPageContext` enum and a new entry in the `BASE_DOMAINS` map in `domains.ts` and `PAGE_BOOST` in `rerank.ts`.
- Suggestion precompute can be triggered from any event that updates accepted truth (change accepted, brain graph rebuilt) by enqueuing `precompute_socrates_suggestions` for all active sessions in the affected project.

---

## 31. Known limitations / intentionally deferred items

| Item | Status | Notes |
|---|---|---|
| Communication message embeddings | Implemented | Missing `communication_message_chunks` are indexed on demand and reused by later retrievals. |
| `RETRIEVAL_MIN_SCORE` hard filter | Implemented | `hybridRetrieve` now filters candidates below `minScore` before reranking. |
| `neighborSectionIds` manual override | Deferred | The `HybridRetrievalInput` accepts `neighborSectionIds[]` for manual injection but callers always pass `undefined`, triggering auto-resolution. |
| Live-doc visual diff rendering | Deferred | Socrates can cite `live_doc_section`, but frontend diff rendering for section history is handled by Feature 3 rather than the Socrates answer surface. |
| Suggestion invalidation on accepted change | Implemented | Feature 1 accepted artifact creation deletes Socrates suggestions for sessions in the affected project. |
| Streaming timeout | Implemented | `streamAnswer` wraps the Anthropic stream with a 120-second `AbortController`. On abort, the assistant message is marked `failed` and the SSE connection receives an error event before closing. |
| Dashboard snapshot writes | Not Feature 2 | `DashboardSnapshot` schema is present; writes are the responsibility of Feature 4. |
| Golden evaluation set | Implemented | Deterministic JSONL golden cases and CI-friendly runners now live under `evals/socrates/` and `scripts/run-socrates-evals.ts`. |
| Multi-session per user | Not restricted | A user can have multiple sessions per project. No deduplication. Session state is lightweight (no cost per idle session). |

---

## Audit Notes — 2026-04-17

Production audit completed against the implemented codebase.

### Bug fix applied
**Streaming timeout**: `SocratesService.streamAnswer` creates an `AbortController` before initiating the Anthropic stream and sets a timeout to call `abortController.abort()`. The signal is passed to the Anthropic SDK's `messages.stream` call as the second argument (`{ signal: abortController.signal }`). In the `finally` block, `clearTimeout` is always called to prevent timer leaks. If the stream is aborted, Socrates either returns configured evidence-only degraded output when safe evidence exists or marks the assistant message `failed`, sends an SSE `error` event, and closes the connection.

### Confirmed implemented
- 10 `QueryIntent` values: `current_truth`, `original_source`, `change_history`, `decision_history`, `communication_lookup`, `doc_local`, `brain_local`, `dashboard_status`, `comparison_or_diff`, `explain_for_role`
- 7 `PageContext` values: `dashboard_general`, `dashboard_project`, `brain_overview`, `brain_graph`, `doc_viewer`, `live_doc`, `client_view`
- CHR-RAG pipeline: intent classification → deterministic retrieval plan → plan-approved hybrid retrieval/graph/link expansion → reranking → evidence-card compression → prompt construction with injection defense
- SSE lifecycle: persist user msg → placeholder assistant msg → retrieve/generate or evidence-only degrade → validate schema/citations/open-targets → persist transactionally → emit `delta` + `done`
- Suggestion invalidation now happens at two points: embed completion (Feature 1 fix) and accepted artifact creation (brain pipeline end)

### Test coverage
- Covered by the full backend `npm test` suite plus Socrates evals; do not rely on this document for a static test count.

## Launch-Gate Loop — 2026-04-21

`tests/launch_gate_communication_truth.e2e.test.ts` proves the full end-to-end loop.

Feature 2 integration confirmed:
- `hybridRetrieve()` with `includeCommunications: true` returns the ingested message with `sourceType: "communication_message"`
- Communication message chunks are created during retrieval indexing
- `isDeletedByProvider: false` filter is applied at the `findMany` level and in raw SQL

## Part 7 Coding Requirements Integration

Socrates now treats persisted engineering requirements as internal `coding_requirements` evidence. The `coding_requirements` intent routes developer-facing questions to the latest accepted `engineering_requirements` artifact plus supporting Product Brain, document, manual context, responsibility, communication, and diagram evidence.

Citation/open-target validation supports `coding_requirements` and resolves only same-project `ProjectCodingRequirements` rows linked to accepted engineering requirement artifacts. Client-safe contexts block this source.
# Part 5 AI Ops Update

Socrates now records production AI telemetry for each answer, including model tier/name/provider, token and cost estimates, embedding/retrieval/rerank/generation/validation latency, degraded-mode status and reason, schema repair attempts, low/no-evidence flags, no-citation flag, citation/open-target validation drops, and final evidence counts. The runtime enforces configured answer, context, retrieval, rerank, evidence, citation, open-target, same-source citation, repair, timeout, request, concurrency, classification, and optional daily cost limits. Socrates-specific reranker config is `SOCRATES_RERANK_*`; legacy `RERANK_*` remains fallback compatibility only.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import` or `fireflies_ai`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Slack and ClickUp are read-first MVP evidence providers; Gmail/Outlook/Teams/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.
