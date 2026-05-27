# Orchestra Socrates + RAG Specification

## Part 4 Evaluation Gate

The Socrates implementation is now release-gated by deterministic evals. The harness validates strict structured answers, required facts, forbidden claims, citation/open-target correctness, source precedence, client-safe leakage denial, low-evidence honesty, token budgets, and retrieval/debug metadata using the real `answerForEval(...)` path plus materialized golden synthetic project fixtures.

## 1. Purpose

This document defines the **Socrates subsystem** in full detail.

Socrates is the AI copilot of Orchestra. It is not a generic chatbot. It is a **page-aware, project-aware, citation-first product copilot** that answers questions from:
- uploaded documents
- the current accepted Product Brain
- the Workflow DAG / graph
- accepted change records
- decision records
- communication threads and messages
- Fireflies.ai transcript segments as internal communication evidence
- manually added project context entries (`project_context`) for notes, decisions, manual transcripts, chat exports, meeting notes, task/team notes, and captioned image/chart/screenshot context
- dashboard snapshot facts

This document should be treated as the implementation contract for:
- retrieval
- prompt construction
- page context handling
- answer schemas
- citations and open-targets
- suggestions
- streaming behavior
- persistence
- validation

---

## 2. Product rules

### 2.1 Socrates is grounding-first
Socrates must never answer from vague model memory.

Every substantive answer must come from one or more of:
- `product_brain` artifact
- `brain_graph` nodes/edges
- `document_sections`
- `document_chunks`
- `accepted change proposals`
- `decision_records`
- `communication_messages`
- `project_context`
- `dashboard_snapshots`

Manual and image context have source precedence `manual_context`. They are internal source evidence only. Current-truth answers may use them as supporting evidence, but they are not accepted Product Brain truth until the normal reviewed Product Brain/update path reflects them. For caption-only image evidence, Socrates must not infer unseen pixels/OCR text and should include the limitation: “I only have the user-provided caption/description for this screenshot.”

### 2.2 Socrates is page-aware
The same user question can require different evidence depending on where the user is.

Example:
- on Dashboard, “What changed?” should prefer accepted changes and dashboard summaries
- on Doc Viewer, “What changed?” should prefer the currently open section, linked change markers, and source messages
- on Brain, “What changed?” should prefer current truth vs previous truth and changed graph nodes

### 2.3 Socrates must return navigable evidence
Every answer must be explorable.

If Socrates claims something, the frontend must be able to open:
- the exact document section
- the exact message/thread
- the exact brain node
- the exact change record
- or the exact dashboard drill target

### 2.4 Socrates must prefer current truth when the question is about current truth
If the user asks:
- “What is the current requirement?”
- “What should engineering follow now?”
- “What is the latest accepted understanding?”

then accepted current truth artifacts and accepted changes rank above stale original text.

### 2.5 Socrates must prefer original evidence when the question is about origin
If the user asks:
- “Where was this first mentioned?”
- “What did the original PRD say?”
- “Which Slack message introduced this?”

then original source evidence ranks above current summarized truth.

For PRD-backed Live Doc projects, current-truth answers should prefer accepted Product Brain, accepted proposals/decisions, and current Live Doc overlays before falling back to original PRD/SRS text. Provenance/origin answers should cite the immutable PRD/SRS document section or original message/transcript first. When page context is `live_doc` and the selected ref is `doc:<documentSectionId>`, retrieval should boost both the Live Doc section and the mapped `document_section`; open targets may include both `live_doc_section` and `document_section`.

---

## 2.6 Brain-Centric Retrieval Foundation

Socrates retrieval is controlled by a deterministic `RetrievalPlan` built from lexical intent, page context, selected reference, viewer state, and role safety. The hot path is:

question -> classify intent -> build retrieval plan -> retrieve latest accepted Product Brain / Brain Graph where required -> expand graph/evidence links -> retrieve plan-approved source evidence -> rerank -> answer with validated citations/open-targets.

The planner supports these intents: `current_truth`, `original_source`, `change_history`, `decision_history`, `communication_lookup`, `doc_local`, `brain_local`, `dashboard_status`, `comparison_or_diff`, and `explain_for_role`. Low/no-evidence handling is derived after retrieval confidence checks, not stored as a separate intent.

Plan fields include primary/supporting/forbidden domains, source precedence, must/should include domains, evidence limits, accepted-truth/original-evidence requirements, selected-object boost, page-context boosts, role-safety flags, and a non-secret explanation.

Source precedence is hard-coded:

- `current_truth`: latest accepted Product Brain, accepted changes, accepted decisions, Brain Graph, original documents/chunks, then communication support.
- `original_source`: original document sections/chunks, original communication messages/threads, accepted changes/decisions, then Product Brain explanation.
- `communication_lookup`: original messages/threads, linked accepted changes/decisions, linked document sections, then Product Brain explanation.
- `dashboard_status`: internal dashboard snapshot, accepted changes, current Product Brain, source evidence only when useful.

Client-safe plans only allow client-safe brain/document projections. They forbid dashboard snapshots, internal communications, internal proposal/change internals, internal decision metadata, connector metadata, provider refs, and internal open-targets until an explicit client-safe dashboard projection exists.

Fireflies.ai transcript chunks are internal communication evidence. Current-truth questions must prefer accepted Product Brain and accepted changes over raw transcript text. Provenance and communication-origin questions may cite exact Fireflies transcript segments internally with meeting title, speaker, timestamp range, and a backend-validated `message` open target. Client-view retrieval excludes Fireflies transcript chunks, speaker identities, transcript ids, provider URLs, recording URLs, connector metadata, message/thread ids, and raw proposal internals.

Doc-viewer questions with a selected `document_section` directly load the selected section and nearby sections before vector chunk retrieval, then add linked accepted changes/messages for internal users. Product Brain, graph, source, message, accepted-change, decision, and dashboard candidates carry traceability/open-target metadata where available; client-view Product Brain content is generated from the existing client-safe projection instead of raw artifact summary text. Required retrieval branches from `mustInclude` domains are explicit: a failed required branch is surfaced as a retrieval branch failure rather than silently returning a normal evidence pack.

### 2.7 Brain-Centric CHR-RAG Retrieval And Compression

Part 2 is implemented on top of the Part 1 planner. The runtime Socrates path is:

question -> deterministic intent/page routing -> Product Brain/graph/link traversal -> plan-approved dense + independent lexical retrieval -> deterministic or optional provider rerank -> evidence-card compression -> token budget -> cache-friendly prompt -> answer generation -> citation/open-target validation.

Hybrid retrieval uses:
- dense pgvector retrieval over contextual `document_chunks` and `communication_message_chunks`; document chunk retrieval is restricted to each document's `current_version_id`, valid `ready|partial` versions, matching `parse_revision`, and project scope so stale historical ready chunks cannot answer as current source evidence
- independent lexical retrieval over contextual/lexical content, exact terms, headings, titles, senders, subjects, anchors, and message bodies, so exact-term recall does not depend on vector recall
- structured traversal through Product Brain refs, Brain Graph neighbors, section links, accepted changes, decisions, messages, and dashboard snapshots

Reranking:
- defaults to `SOCRATES_RERANK_PROVIDER=cohere` for production Cohere reranking when `COHERE_API_KEY` is set
- falls back to deterministic scoring using vector, lexical, graph, source-precedence, page-context, selected-object, recency, citation-availability, and source-diversity signals when Cohere is disabled or fail-open fallback is needed
- optionally supports `RERANK_PROVIDER=llm` for hard/ambiguous eligible intents only, using compact candidate cards and fail-open fallback when configured
- never sends client-internal or not-explicitly-client-safe evidence to external or LLM rerankers in client context

The evidence pack compressor sends compact evidence cards, not raw database objects, whole Product Brain JSON, whole PRDs, whole threads, or all chunks/messages. Citation and open-target validation is restricted to the final evidence pack.

Telemetry records safe metadata: plan domains/precedence, dense/lexical/graph/link/merged counts, rerank provider and latency, hard-query reasons, final evidence count, token estimates, source-diversity and budget drops, prompt version, citation/open-target drops, and client-safety drops.

Part 2 does not add an LLM planner and does not make provider reranking default.

---

## 3. Main responsibilities

Socrates is responsible for five things:

1. **answering grounded product questions**
2. **explaining provenance and change history**
3. **suggesting useful prompts based on page context**
4. **opening exact targets on the right-side surface**
5. **maintaining short contextual session memory without becoming the source of truth itself**

---

## 4. Inputs Socrates depends on

## 4.1 Session context
Each Socrates session must store:
- `project_id`
- `user_id`
- `page_context`
- selected reference (`selected_ref_type`, `selected_ref_id`)
- optional viewer state (doc id, version id, page number, anchor id)
- short-turn history

## 4.2 Retrieval sources
Socrates retrieves from multiple evidence domains.

### Domain A — current product truth
- latest accepted `product_brain`
- latest accepted `clarified_brief`
- latest accepted `brain_graph`
- current graph nodes / edges

### Domain B — original documents
- `document_sections`
- `document_chunks`

### Domain C — communication
- `communication_threads`
- `communication_messages`
- `message_chunks`

Fireflies.ai evidence is stored in this domain as timestamped `communication_message_chunks`. Citation labels should use the pattern `Meeting Title - Speaker - 00:12:04-00:12:21` when those fields are available. Provider-deleted or locally soft-deleted transcript evidence must not be used for normal citations.

Slack, Microsoft Teams, and ClickUp evidence also lives only in this domain. Slack and Microsoft Teams are conversation evidence from channels, threads, messages, and replies; ClickUp is task/comment/work-status evidence where tasks map to communication threads and descriptions, comments, and task history items map to provider-neutral messages/events. Communication chunks preserve provider, connector, thread/message ids, source subtype, provider message id, provider permalink/task URL, timestamp, and unavailable state in chunk metadata so Socrates can cite the exact source without reading provider-specific side tables.

Socrates must distinguish accepted current truth from raw Slack/ClickUp/Microsoft Teams evidence and pending provider-derived proposal candidates. A Slack or Teams decision, ClickUp acceptance comment, status update, blocker, or delivery-risk item can support an answer or a pending proposal, but it is not accepted Product Brain or Live Doc truth unless the existing accepted-change flow has accepted it. Client-safe and MVP-mode retrieval must exclude hidden provider evidence and return a generic limitation rather than leaking hidden provider titles, snippets, ids, or metadata.

### Domain D — current decisions and accepted changes
- `decision_records`
- `spec_change_proposals` in accepted status
- linked overlays/markers if materialized

### Domain E — dashboard facts
- `dashboard_snapshots`

---

## 5. Page context model

## 5.1 Canonical page contexts
Use the following enum values:
- `dashboard_general`
- `dashboard_project`
- `brain_overview`
- `brain_graph`
- `doc_viewer`
- `client_view`

Optional later contexts:
- `change_detail`
- `decision_detail`
- `brain_node_detail`

## 5.2 Context object
Recommended runtime object:

```json
{
  "projectId": "proj_x",
  "pageContext": "doc_viewer",
  "selectedRef": {
    "type": "document_section",
    "id": "sec_123"
  },
  "viewerState": {
    "documentId": "doc_1",
    "documentVersionId": "docv_3",
    "pageNumber": 6,
    "anchorId": "anchor_reporting"
  }
}
```

## 5.3 Page-specific behavior

### dashboard_general
Prefer:
- general dashboard snapshot
- org-wide recent accepted changes
- project attention summaries

### dashboard_project
Prefer:
- project dashboard snapshot
- current product brain summary
- recent accepted changes and decisions for the project

### brain_overview
Prefer:
- product brain artifact
- clarified brief
- high-level graph nodes
- accepted changes and decisions

### brain_graph
Prefer:
- graph nodes and edges
- graph-linked source sections
- accepted changes affecting graph nodes

### doc_viewer
Prefer:
- selected document section
- nearby sections / same heading path
- linked accepted changes
- linked messages
- current truth overlay for that area

### client_view
Prefer:
- client-safe filtered data only
- shared docs only
- current client-safe brain view
- no internal-only refs

---

## 6. Retrieval design

## 6.1 Retrieval domains
Socrates needs two retrieval domains:

### Document retrieval
Used for:
- PRD/SRS evidence
- doc viewer citations
- product brain grounding

### Communication retrieval
Used for:
- source-message provenance
- change history
- decision history
- clarification history

---

## 6.2 Retrieval strategy
Use hybrid retrieval, not vector-only retrieval.

Signals should include:
- semantic similarity
- lexical/keyword overlap
- section/anchor priority
- page-context weighting
- source type weighting
- recency weighting for communication
- accepted-truth weighting for current-truth questions

---

## 6.3 Retrieval source ranking rules

When the user asks about **current truth**:
1. accepted `product_brain`
2. accepted `spec_change_proposals`
3. `decision_records`
4. `brain_nodes` / `brain_edges`
5. original documents
6. communication messages

Unaccepted `message_insights`, `thread_insights`, and `needs_review` proposals are not current truth and must not be ranked as accepted truth. They may appear only in internal review/status contexts, never as authoritative product facts.

When the user asks about **original mention / provenance**:
1. original document sections / document chunks
2. original communication messages
3. accepted changes and decisions
4. current brain summary

When the user asks about **dashboard status**:
1. dashboard snapshot
2. latest accepted changes affecting project
3. current brain summary

When the user is on **doc_viewer** and has a selected section:
- selected section and same-heading/nearby neighbors are loaded directly before flat vector search
- linked accepted changes and linked messages are added for internal users
- selected section receives the strongest ranking bonus; nearby sections rank above unrelated chunks

When the user is on **brain_graph** and has a selected node:
- selected node, directly connected nodes, and linked document sections must receive a strong ranking bonus

---

## 6.4 Retrieval depth guidelines

Recommended initial limits:
- top 8–12 candidates before reranking
- 4–6 final citations in typical answers
- max 2 citations from the same exact source object unless the answer truly requires it

Avoid flooding the answer with redundant citations.

---

## 7. Document chunking rules

## 7.1 Chunking goals
Chunks must be:
- retrieval-friendly
- semantically coherent
- traceable to sections/pages
- robust enough for both Socrates and Brain generation

## 7.2 Recommended chunking strategy

### Unit of chunking
Chunk from normalized section text, not from raw file bytes.

### Chunk window
Recommended starting point:
- 500–700 tokens per chunk
- 50–100 token overlap

### Preserve section metadata on every chunk
Each chunk should retain:
- `project_id`
- `document_version_id`
- `section_id`
- `chunk_index`
- `page_number`
- `heading_path`
- `anchor_id`

## 7.3 Contextualized chunk text
Store both:
- `content` = raw chunk text
- `contextual_content` = chunk text prefixed with lightweight context, such as:
  - document title
  - kind
  - heading path
  - page number

This improves retrieval without changing viewer rendering.

---

## 8. Communication chunking rules

## 8.1 Why message chunks exist
Long message threads should be retrievable like documents.

## 8.2 Message chunking rules
- chunk only long messages or normalized thread summaries when needed
- preserve provider ids and timestamps
- link chunks back to exact message ids

## 8.3 Thread summary retrieval (recommended later)
Once enough thread history exists, maintain lightweight retrievable thread summaries for faster provenance answers.

---

## 9. Prompt construction

## 9.1 System prompt requirements
The system prompt must enforce:
- answer only from supplied evidence
- do not invent facts
- prefer current truth or original evidence based on question intent
- cite exact evidence refs
- surface uncertainty honestly
- keep output structured

## 9.2 User prompt composition
Recommended composition:

```text
1. Session context
2. Page context
3. Selected entity context
4. Current question
5. Short conversation history
6. Ranked retrieval evidence pack
7. Output schema instruction
```

## 9.3 History policy
Use short recent history only.
Suggested default:
- last 8–10 turns max
- summarize older context if needed

The source of truth is evidence, not chat memory.

---

## 10. Answer contract

Every assistant response must validate before persistence.

## 10.1 Required response schema

```json
{
  "answer_md": "The reporting requirement was first introduced in the PRD and later changed in a Slack thread on April 10.",
  "citations": [
    {
      "type": "document_section",
      "refId": "uuid",
      "label": "PRD — Reporting Requirements",
      "pageNumber": 6,
      "confidence": 0.94
    },
    {
      "type": "message",
      "refId": "uuid",
      "label": "Slack message from Jack",
      "confidence": 0.88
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
  "suggested_actions": [
    {
      "actionId": "uuid",
      "type": "assign_task",
      "label": "Assign backend authentication to Ali",
      "payload": {},
      "status": "proposed",
      "confidence": "high",
      "requiresConfirmation": true
    }
  ],
  "confidence": "high",
  "limitations": []
}
```

## 10.2 Schema rules
- `answer_md` is required
- `citations[]`, `open_targets[]`, `suggested_prompts[]`, `suggested_actions[]`, and `limitations[]` are always arrays
- `confidence` is required and must be `high | medium | low`
- Unknown answer, citation, open-target, and suggested-action object fields are rejected before persistence
- Malformed model output gets one repair attempt; if repair fails, Socrates persists a deterministic low-confidence degraded answer with backend-selected evidence only
- Low-evidence retrieval bypasses model invention and returns an insufficiency answer with closest validated evidence

## 10.2.1 Backend validation
- Citations must come from final evidence cards or validated linked evidence; broad DB existence alone is insufficient.
- Open targets must resolve to real project-owned, requester-visible objects and be backed by validated citations.
- Deleted provider messages, stale parse revisions, non-current document versions, brain nodes outside the latest accepted graph, unaccepted proposals as current truth, and client-unsafe refs are dropped.
- Client-safe mode blocks raw messages, threads, internal proposals, provider refs, connector metadata, internal decisions, and internal LiveDoc data.

## 10.3 Citation types
Allowed citation types:
- `document_section`
- `document_chunk`
- `message`
- `brain_node`
- `change_proposal`
- `decision_record`
- `dashboard_snapshot`

---

## 11. Open-target behavior

Open-targets are not UI sugar. They are part of the answer contract.

### 11.1 Allowed target types
- `document_section`
- `message`
- `thread`
- `brain_node`
- `change_proposal`
- `decision_record`
- `dashboard_filter`

### 11.2 Validation rule
The backend must validate that:
- target exists
- target belongs to the project
- target is visible to the requester
- dashboard snapshot citations are scoped to the active project or to a general snapshot whose organization owns the active project

Never let the frontend invent open-targets without backend validation.

---

## 12. Suggestion generation

## 12.1 When suggestions should be generated
Suggestions should be generated when:
- a session is created
- page context changes
- selected entity changes
- a major accepted change updates current truth
- the user asks a question and the assistant finishes answering

## 12.2 Suggestion style
Suggestions must be:
- short
- contextual
- actionable
- grounded in the current page

## 12.3 Page-specific examples

### dashboard_general
- Which projects changed most this week?
- Which teams need attention?
- Summarize org-wide pressure.

### dashboard_project
- What changed recently in this project?
- What should engineering focus on now?
- Summarize current project truth.

### brain_overview
- Explain the main flows.
- Which areas are still uncertain?
- Show recent accepted changes.

### brain_graph
- What does this node depend on?
- Which source docs support this area?
- Which recent changes affect this module?

### doc_viewer
- When was this feature first mentioned?
- Show accepted changes affecting this section.
- Give engineering-ready explanation for this section.

### client_view
- Summarize current shared scope.
- What changed recently?
- What should the client know next?

---

## 13. Streaming behavior

## 13.1 Transport
Use **SSE** for primary answer streaming.

Why:
- simpler than WebSocket for request-response assistant behavior
- easier to debug
- easier through proxies/CDNs
- sufficient for current product needs

## 13.2 Message lifecycle
Recommended write pattern:
1. persist user message
2. create placeholder assistant message in `streaming`
3. stream answer tokens
4. finalize answer
5. persist citations + open-targets + suggestions
6. mark assistant message `completed`

## 13.3 Failure handling
If generation fails:
- assistant message should be marked `failed`
- frontend receives a readable failure event
- no half-valid citations should be persisted

---

## 14. Persistence design

## 14.1 Persisted session state
Persist:
- sessions
- messages
- citations
- open-targets
- suggestions

## 14.2 Do not persist raw prompt blobs by default
Unless debugging mode explicitly requires it.

If prompt persistence is needed later, store it in a separate debug/audit table with retention rules.

---

## 15. Fallback behavior

Socrates should fail gracefully.

## 15.1 If retrieval is weak
- answer should explicitly say evidence is weak
- suggest opening the relevant doc or asking a narrower question

## 15.2 If the model cannot produce valid structured output
- retry once with stricter instructions
- if still invalid, return a deterministic fallback answer shape:
  - short answer
  - citations only from the highest-confidence retrieved refs
  - no unsupported claims

## 15.3 If a target is not openable
- keep the citation
- omit invalid open-target
- log the issue for repair

---

## 16. Security and safety rules

## 16.1 Prompt-injection defense
Sanitize free text before prompt insertion.

## 16.2 Client-safe filtering
If session is in client context, internal-only refs must be removed before answer generation or before final response serialization.

## 16.3 Provenance integrity
Citations must be backend-validated.
The frontend must never create or modify them.

---

## 17. Testing and evaluation

## 17.1 Unit tests
- chunk ranking
- page-context weighting
- target validation
- suggestion generation
- citation serialization

## 17.2 Integration tests
- doc upload → parse → chunk → embed → ask question → get cited answer
- click-to-source target open for document section
- accepted change reflected in current-truth answers
- original evidence still available for provenance queries

## 17.3 Golden evaluation set

This repository now includes a deterministic Socrates regression harness under `evals/socrates/` with CI-friendly runners:

- `npm run eval:socrates`
- `npm run eval:all`

MVP launch-readiness requires the expanded MVP Socrates eval floor: 85 synthetic cases across generated PRD/SRS, manual context, image caption retrieval, coding requirements, Mermaid safety, responsibilities, Socrates actions, Fireflies transcripts, provider gating, and low-evidence honesty. These evals are deterministic release gates and are not replaced by dry-run/mock smoke diagnostics.

Case format is JSONL. Each case specifies:

- fixture world/setup
- session page context and role
- query
- required current-truth or provenance behavior
- allowed/required citation types
- required open-target types
- required/forbidden answer phrases

Implemented categories:

- `current_truth` — accepted Product Brain / accepted changes must override stale originals
- `provenance` — origin questions must prefer original docs/messages over summaries
- `communication_origin` — source message/thread lookup must work when evidence exists
- `citation_correctness` — citations/open-targets must point to real entities
- `role_safety` — client-safe queries must not leak internal evidence

Deterministic scoring dimensions:

- `answer_behavior_pass`
- `citation_presence_pass`
- `citation_type_pass`
- `open_target_pass`
- `truth_precedence_pass`
- `provenance_precedence_pass`
- `role_safety_pass`

Reports are emitted as JSON and Markdown under `evals/outputs/`.

---

## 17.4 Production budget and telemetry gate

Current implementation hardens Socrates with a compact evidence-pack stage before prompt construction:

- broad retrieval uses `SOCRATES_RETRIEVAL_TOP_K`
- deterministic reranking uses `SOCRATES_RERANK_TOP_K`
- recent history is capped by `SOCRATES_MAX_HISTORY_TURNS`
- final evidence is packed under `SOCRATES_MAX_CONTEXT_TOKENS`
- generated output is capped by `SOCRATES_MAX_OUTPUT_TOKENS`
- persisted citations are capped by `SOCRATES_MAX_CITATIONS`

The evidence pack preserves selected-object evidence first, then ranked candidates, while trimming excerpts, enforcing a small per-source diversity cap, and dropping lower-ranked evidence when the context budget would be exceeded. It never sends whole-project, whole-thread, or whole Product Brain dumps to the model.

Every final citation must be produced from the final retrieved evidence set and then revalidated against project scope and role safety. Every open-target must be backed by a valid citation and must resolve to a UI-openable target. Client context drops message, thread, change, decision, and internal Live Doc targets.

Socrates eval JSON now records budget telemetry fields:

- `estimated_input_tokens`
- `estimated_output_tokens`
- `evidence_items_before_budget`
- `evidence_items_after_budget`
- `budget_truncated`
- `dropped_citation_count`
- `dropped_open_target_count`

The Markdown eval report also summarizes budget-truncated cases and dropped citation/open-target counts.

---

## 18. Final Socrates rule

A Socrates answer is only “good” if the user can verify it and navigate from it.

If the system returns pretty text without grounded citations and open-targets, the system is incomplete.
# Part 5 Production AI Ops

Every Socrates answer emits redacted AI telemetry for request/session context, intent, page context, retrieval domains, candidate counts, rerank results, final evidence ids/types, citations/open targets returned, dropped citation/open-target reasons, token estimates, model tier/name/provider, cache status, embedding/retrieval/rerank/generation/validation latency, estimated cost, degraded mode and degradation reason, schema repair attempts, low/no-evidence status, no-citation status, role-safety drops, and budget truncation.

Model selection is configured through Socrates model tiers. Hard current-truth, provenance, selected-section/node, and ambiguous evidence questions use the high-quality tier; suggestions and lower-risk work use the fast tier; failures use fallback or deterministic evidence-only degraded output. Missing generation credentials do not bypass retrieval; Socrates retrieves first and returns a schema-valid degraded evidence-only answer when safe evidence exists. The model is never allowed to cite outside the final evidence pack, and degraded responses retain only backend-validated citations/open targets.

## MVP Responsibility Evidence

Part 2 adds `project_responsibility` as an internal Socrates evidence type for lightweight team ownership/task questions.

Examples:

- “Who owns frontend?”
- “What is Sara working on?”
- “Which tasks are blocked?”
- “What backend responsibilities are open?”

Responsibility retrieval is project-scoped and disabled for client context. Evidence cards may include `responsibilityId`, title, description, area, status, assignee display data, and a `project_responsibility` citation/open target. These rows are team context only; Socrates must not promote them to Product Brain truth, create proposals from them automatically, or expose them through tokenized client-share routes.

## MVP Generated PRD/SRS Evidence

Part 3 adds generated PRD/SRS documents through `POST /v1/projects/:projectId/documents/generate`. Socrates assists generation through the backend generation provider, but the generated output is persisted as a normal immutable `Document`/`DocumentVersion` with `sourceLabel=generated_by_socrates`.

After the existing parse/chunk/embed pipeline completes, generated PRD/SRS content is retrieved by Socrates through the same `document_chunk` and `document_section` evidence paths as uploaded PRDs/SRS files. Citations/open-targets therefore use the existing document viewer target shapes. Generated documents are source evidence only; they do not become accepted Product Brain truth until the normal Product Brain rebuild and acceptance path uses the processed document evidence.
## Part 6 Diagram Evidence

Persisted Mermaid diagrams participate in internal Socrates/RAG as `project_diagram` evidence. Diagram lookup questions route to the `diagram_lookup` intent and retrieve active `ProjectDiagram` rows. Deleted diagrams and wrong-project diagrams are excluded.

Citation type: `project_diagram`.

Open target:

```json
{
  "targetType": "project_diagram",
  "targetRef": {
    "projectId": "project-uuid",
    "diagramId": "diagram-uuid"
  }
}
```

Embedded diagram targets may also use `live_doc_section` with `{ "sectionKey": "...", "diagramId": "..." }` when the diagram is actively embedded in that section.

Diagrams are visual artifacts/evidence, not accepted Product Brain truth by themselves. Current-truth answers should prefer accepted Product Brain/changes/decisions for product facts and cite diagrams directly only for diagram/artifact questions or supporting provenance.

## Part 7 Coding Requirements Evidence

Coding requirements participate in internal Socrates/RAG as `coding_requirements` evidence for developer-facing questions such as:

- “What needs to be coded?”
- “What should we build first?”
- “What are the backend modules?”
- “What are the implementation unknowns?”
- “Show me the main coding flow.”

Retrieval intent: `coding_requirements`.

Citation type: `coding_requirements`.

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

The evidence card includes the current engineering requirements summary, module names, unknowns, Mermaid excerpt, `artifactVersionId`, and `codingRequirementsId`. Deleted/stale behavior is modeled by accepted artifact status: only `ProjectCodingRequirements` rows linked to accepted `ArtifactType.engineering_requirements` versions are retrieved/citable. Superseded versions remain history but are not current retrieval evidence.

Client-safe contexts block `coding_requirements` citations/open targets. Coding requirements are derived engineering artifacts only; current-truth product questions should still prefer Product Brain and reviewed changes/decisions.

## 20. Socrates action layer

Socrates can suggest backend-persisted MVP actions, but it cannot mutate backend state by itself. Suggested actions are optional, schema-validated, and persisted as `SocratesAction` rows linked to the session and assistant message before they are returned to the frontend.

Supported action types:

- `generate_prd`
- `generate_srs`
- `create_context_note`
- `create_diagram`
- `embed_diagram_in_live_doc`
- `generate_coding_requirements`
- `create_responsibility`
- `assign_task`
- `update_team_member_responsibility`
- `create_calendar_event`

Rules:

- The model may propose an action only when the user asks for a mutation or an answer naturally has a clear next step.
- Ambiguous actions must become clarification text, not executable proposals.
- The frontend must call Apply/Reject with a persisted `actionId`; raw model payloads are never executable.
- Apply revalidates payloads and references, then calls existing domain services. Product Brain truth and accepted Live Doc text are not silently mutated.
- Client-safe contexts drop suggested actions.
- Action audit events record IDs, type, status, result IDs, and failure reasons; they do not store hidden prompts or credentials.

## Agent Context Pack Step 1

Feature 11 Step 1 adds project-scoped Agent Context Packs. Packs are derived, citation-backed, token-estimated artifacts available through `/v1/projects/:projectId/agent-context-packs`; they can be created, listed, viewed, refreshed, archived, and soft-deleted. Feature 11 Step 2 exports existing packs as copy-friendly Markdown, Claude, Codex, Cursor, AGENTS.md, JSON, GitHub issue brief, and GitHub PR brief content. Exports do not execute agents, create MCP tools, store agent runs, call GitHub APIs, mutate Product Brain or Live Doc truth, accept/reject proposals, or rewrite original PRD/SRS bytes. In `mvp-v0`, communication evidence defaults to manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams; disabled providers are filtered again at export time. Granola evidence is meeting evidence and Teams evidence is conversation evidence; both remain raw/pending evidence, never accepted truth. Socrates may cite synced Granola summaries/transcript segments and Teams channel/reply messages only as communication evidence, and current truth changes still require the existing review gate. See `docs/AGENT_CONTEXT_LAYER.md`.
## MVP Agent Quality Review Evidence

Socrates retrieves `agent_quality_review` evidence for questions about whether an agent stayed aligned, what requirements may be missing, what MVP-mode violations exist, what test/docs gaps remain, and what should carry forward into the next context pack. Answers must cite review reports and agent runs when available and must warn that deterministic/manual review evidence is not accepted Product Brain truth.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import` or `fireflies_ai`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Slack, ClickUp, Granola, and Microsoft Teams are read-first MVP evidence providers; Gmail/Outlook/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.

## Feature 13 GitHub Evidence

GitHub PRs, commits, branches, reviews, comments, checks, workflows, and deployment metadata are engineering evidence only. Socrates/RAG may later cite normalized GitHub evidence/openTargets, but answers must distinguish GitHub evidence from accepted Product Brain truth and must not infer accepted decisions, Live Doc updates, proposal acceptance, or implementation readiness from GitHub data alone. In `mvp-v0`, GitHub evidence remains internal and read-only.

## Feature 13 Part 4 Readiness Questions

Socrates can answer readiness questions from the readiness-first dashboard snapshot and FDE readiness evidence: whether a file is safe to touch, which endpoints are mocked, which seams are open, why a route is risky, what agents changed, which decisions explain a module, what branch/deploy truth is known, and what to read before editing. Answers must cite dashboard/readiness evidence, preserve openTargets, and explicitly distinguish accepted Product Brain truth and Live Doc current truth from engineering evidence, agent claims, dashboard warnings, and low-confidence rationale traces.

Readiness answers are not accepted truth and cannot mutate Product Brain, Live Doc, proposals, accepted decisions, GitHub, deployments, MCP state, or Product Brain Agent Files. In `mvp-v0`, disabled provider evidence is filtered before retrieval/output and low-confidence traces must be described as possible related rationale, not confirmed cause.
# Beta Document-Memory Mode

In `ORCHESTRA_PROFILE=mvp_beta`, Socrates retrieval is intentionally restricted to uploaded project documents:

- `document_sections`
- `document_chunks`

The beta path does not retrieve communication evidence, provider messages, agent evidence, GitHub/FDE evidence, proposals, decisions, or Live Doc accepted-change overlays. Web and VS Code both call the same document-memory answer path and must return document citations/openTargets or the no-evidence fallback.
