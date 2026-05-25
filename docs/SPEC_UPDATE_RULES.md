# Orchestra Living Spec Update Rules

## 1. Purpose

This document defines the **exact rules by which Orchestra updates the current product truth**.

This is one of the most important documents in the entire repo.

The product’s core claim is not only that it stores PRDs, messages, and summaries.
Its core claim is that it maintains a **living, traceable current truth** of the product while preserving original source evidence.

This document tells the backend exactly how to do that.

---

## 2. The core truth model

Orchestra must distinguish between:

1. **original source evidence**
2. **derived current accepted understanding**

### Original source evidence includes
- uploaded PRD/SRS files
- uploaded supporting documents
- parsed document sections/chunks
- communication threads/messages
- Fireflies.ai meeting transcript messages and timestamped transcript chunks
- original provider metadata

### Derived current accepted understanding includes
- Source Package
- Clarified Brief
- Workflow DAG / graph
- accepted decisions
- accepted change records
- current Product Brain version

The original sources are immutable.
The derived understanding evolves by version.
Source Package generation reads the current parsed source state only: each logical document contributes its `current_version_id` when that version is `ready` or `partial`, and sections/chunks must match that version’s current parse revision. Historical ready versions remain inspectable provenance, not current source truth.
Source Package, Clarified Brief, Brain Graph, and Product Brain payloads are strict schemas; unknown AI-generated fields are rejected rather than silently accepted.

---

## 3. Absolute rules

## 3.1 Never rewrite the original PRD/SRS bytes
If a message changes a requirement, do **not** overwrite the stored original file.

### Instead
- preserve the original file/version
- create a structured proposal or decision record
- review it
- if accepted, create a new current-truth artifact version
- mark the affected document section visually in the Doc Viewer and the PRD-backed Live Doc current layer

The Live Doc is the editable/current layer on top of the primary PRD/SRS source. `ProjectLiveDocSource` points to that source document, `/live-doc/current` maps each parsed source section to `sectionKey = doc:<documentSectionId>`, and accepted changes create section-level revisions/overlays. Original PRD/SRS bytes and parsed source text remain provenance forever.

---

## 3.2 No silent truth changes
Nothing should become part of the current accepted truth unless it is accepted by an authorized manager role.

Detected changes can exist in:
- `detected`
- `needs_review`
- `accepted`
- `rejected`
- `superseded`

Only `accepted` updates the living truth.

For communication-layer C2 specifically:
- `message_insights` and `thread_insights` may be `detected`, `ignored`, `converted_to_proposal`, `converted_to_decision`, or `superseded`
- insights are never accepted truth
- communication-generated proposals are created in `needs_review`, never auto-accepted
- Fireflies.ai transcript text, Fireflies summaries, Fireflies action items, transcript-derived insights, thread insights, and needs-review proposals are also not truth. They can only affect current Product Brain truth after manager acceptance of a proposal derived from that evidence.

---

## 3.3 Every accepted change must remain linked forever
Every accepted change must keep durable links to:
- source platform
- source connector id
- source thread id
- source message id(s)
- source message chunk id(s), speaker metadata, and timestamp range when the source is a Fireflies.ai transcript segment
- affected document section id(s)
- affected brain node id(s)
- previous understanding
- new understanding
- who accepted it
- when it was accepted

If any of those links are missing, the change application is incomplete.

---

## 3.4 Current truth is versioned
Applying an accepted change must create a new current-truth version.

Do not patch the accepted current truth in place.

---

## 4. Terminology

## 4.1 Source evidence
Immutable raw material.

## 4.2 Message insight
A machine-derived classification of a message, such as:
- clarification
- decision
- change
- contradiction
- blocker
- info

Message insight is **not yet authoritative truth**.

## 4.3 Change proposal
A structured candidate update to the current truth, derived from communication or manual review.

## 4.4 Decision record
A structured accepted/rejected decision with provenance.

## 4.5 Current truth version
The latest accepted Product Brain / derived truth artifact.

## 4.6 Overlay marker
A viewer-visible marker that indicates the original source section has an accepted change affecting it.

---

## 5. Which events can create change candidates

A change candidate can be created from:
- a new communication message/thread
- a re-synced edited communication message
- a manager-created manual proposal
- a contradiction found between source evidence and current truth
- a clarification thread that materially changes understanding

A change candidate should **not** be created for every informational message.

---

## 6. Supported update classes

Use these conceptual classes:
- `clarification`
- `decision`
- `requirement_addition`
- `requirement_modification`
- `requirement_removal`
- `constraint_change`
- `integration_change`
- `contradiction_resolution`

These can map to one or more database enums such as `proposal_type` and `insight_type`.

---

## 7. Update lifecycle

## Step 1: detect candidate
A new or edited message arrives.
The system classifies it as possible:
- clarification
- decision
- change
- contradiction
- blocker

At this point, nothing has changed in current truth.

---

## Step 2: resolve impact
The system maps the candidate to:
- affected document sections
- affected brain nodes
- current change/decision context
- likely old understanding vs likely new understanding

This should be explicit and queryable.

For communication-layer C2, impact resolution should be targeted and conservative:
- use the current message/thread
- use nearby thread context
- use the latest accepted Product Brain
- use likely relevant document sections and graph nodes only
- use accepted changes, accepted decisions, and unresolved proposals when they help dedupe or disambiguate
- lower confidence when affected refs are weak or invalid
- never auto-attach affected refs just because a candidate exists; refs must be explicitly nominated and validated against the resolver candidate set

---

## Step 3: create structured proposal
Create a `spec_change_proposal` with:
- title
- summary
- proposal_type
- status = `detected` or `needs_review`
- old understanding
- new understanding
- impact summary
- source links
- affected section/node links

At this stage, it is still only a candidate.

For communication-derived proposals in the current repo implementation:
- create them as `needs_review`
- add `spec_change_links` for:
  - source `message` for each source message preserved by the insight
  - evidence `thread`
  - affected `document_section`
  - affected `brain_node`
- dedupe against existing open/accepted proposals in the same area before creating a new proposal
- block proposal creation if backend truth policy says the insight is review-only or under-evidenced

---

## Step 4: review by authorized manager
A manager reviews the proposal and chooses:
- accept
- reject
- supersede / replace via later proposal

Devs may help interpret, but they must not accept/reject authoritative truth changes.

---

## Step 5: apply accepted proposal
If accepted, the backend must:
1. create a new current Product Brain artifact version
2. update or regenerate the graph projection if needed
3. persist acceptance metadata on the proposal
4. persist links to source messages and affected refs
5. attach overlay markers to affected document sections
6. update dashboard freshness / change pressure
7. make the new version the current accepted truth

---

## Step 6: preserve history
After acceptance:
- original doc remains unchanged
- original message remains unchanged
- accepted change remains queryable forever
- previous accepted brain version remains available for diff/history

---

## 8. Decision lifecycle

Decisions should follow a similar but slightly different path.

## Step 1: detect or create decision candidate
A message or review process identifies a decision.

## Step 2: normalize into decision record
Create `decision_record` with:
- title
- statement
- source summary
- status = `open`

## Step 3: accept/reject decision
Authorized manager accepts or rejects.

If the decision candidate was generated from communication and linked to a `decision_change` proposal:
- accept the proposal through the normal proposal acceptance path
- upgrade the existing open `decision_record` to `accepted`
- do not create a second duplicate decision row

## Step 4: if accepted and truth-affecting, update current truth
If the decision changes the product understanding, create a new current Product Brain version or include the decision in the next accepted version.

---

## 9. Source precedence rules

## 9.1 Current-truth questions
For questions like:
- What should engineering follow?
- What is the current requirement?
- What is the accepted scope now?

The precedence is:
1. latest accepted Product Brain
2. accepted changes
3. accepted decisions
4. original documents/messages

## 9.2 Origin/provenance questions
For questions like:
- Where was this first mentioned?
- What did the original PRD say?
- Which message introduced this change?

The precedence is:
1. original docs/messages
2. accepted change/decision overlays
3. current truth summaries

## 9.3 Conflict rule
If current truth differs from original text:
- do not hide original text
- do not pretend the original text changed
- show the difference through overlay markers and linked accepted changes

---

## 10. What counts as a truth update vs a note

## Truth update
A proposal/decision updates current truth if it changes:
- requirement meaning
- scope
- constraint
- integration
- flow/module logic
- accepted interpretation

## Informational note
A message may stay informational if it only:
- discusses timing casually
- repeats existing understanding
- asks a question without resolution
- provides context without changing accepted meaning

The system must not over-upgrade informational chatter into current-truth changes.

Conservative thresholds in the current communication-layer implementation:
- requirement_change: `>= 0.86` and validated affected document-section plus brain-node refs
- contradiction: `>= 0.84` and validated affected document-section plus brain-node refs
- clarification (truth-affecting): `>= 0.90` and validated affected document-section plus brain-node refs
- decision/approval: `>= 0.88` with validated affected document-section and brain-node refs; no-ref global decision proposals are deferred until Orchestra has a safe global truth target model
- blocker/risk/action_needed: insight only by default
- info: no proposal

The backend recomputes `shouldCreateProposal`, `shouldCreateDecision`, and `proposalType`; model-supplied booleans are treated as hints only.

---

## 11. Document overlay rules

The Live Doc Viewer must expose the difference between:
- original document text
- accepted current-truth overlays

## 11.1 Overlay marker requirements
For every affected section, the backend should be able to return:
- change proposal id
- change status
- linked message ids
- linked thread ids
- affected brain node ids
- short change summary
- acceptance metadata

## 11.2 Overlay semantics
Markers should communicate:
- this section has an accepted change
- what changed at a high level
- where to inspect the source message

## 11.3 Viewer rule
The viewer must never imply that the raw document itself was rewritten.
Default viewer opens, citation highlights, chunk-to-section resolution, and client-token document routes must resolve against the document's current `ready|partial` parsed version and matching parse revision. If the current version is not viewable, the backend returns an explicit error instead of showing an older ready version as current truth evidence.
Provider-deleted source messages must not appear in overlay/provenance message refs.

---

## 12. Product Brain versioning rules

## 12.1 New version creation
Create a new `product_brain` artifact version when:
- accepted change proposal materially affects product truth
- accepted decision materially affects product truth
- manager explicitly rebuilds current truth from accepted state

## 12.2 Parent linkage
Every new version should reference:
- parent version id
- change summary
- source refs

## 12.3 Accepted version uniqueness
At most one accepted current Product Brain version should be current for a given project at a time.

---

## 13. Change proposal validity requirements

A change proposal is valid only if it has:
- at least one source message link
- at least one affected document section and one affected brain node
- old understanding or enough context to infer what is changing
- proposed new understanding or decision statement

The system should reject “accepted” proposals that lack enough provenance.

---

## 14. Role and authority rules

## Manager role
Can:
- accept/reject authoritative changes
- accept/reject authoritative decisions
- trigger rebuild of current truth

## Dev role
Can:
- inspect proposals and decisions
- potentially create notes/proposals if product allows
- never accept/reject authoritative truth updates

## Client role
Can:
- view filtered accepted current truth
- never create or accept authoritative internal truth changes in the MVP

---

## 15. Dashboard update rules

Accepted changes should influence dashboard state.

After applying accepted change:
- project dashboard freshness should update
- recent change pressure should update
- unresolved proposal counts should update
- “projects needing attention” may update

Dashboard is not the source of truth, but it must reflect truth movement.

---

## 16. Socrates rules for living truth

When answering from current truth, Socrates must:
- prefer accepted current truth over stale raw text
- still cite the exact accepted change/decision when relevant
- allow the user to inspect the original source section/message

When answering from original text, Socrates must:
- not silently replace it with current truth
- explain that the current understanding has changed if relevant

---

## 17. Rejection and supersession rules

## 17.1 Rejected proposal
- does not affect current truth
- remains in history for audit
- may still be useful as evidence for later discussions

## 17.2 Superseded proposal
- was replaced by a later better proposal
- remains in history
- must not affect the current accepted truth directly anymore

## 17.3 Superseded decision
- remains queryable
- must no longer be treated as the active accepted decision

---

## 18. Rollback semantics

Rollback should never mean deleting history.

If a later accepted change effectively undoes an earlier one:
- create a new accepted change
- create a new current truth version
- keep earlier accepted versions and earlier accepted changes intact in history

---

## 19. Minimum implementation checklist

The update engine is not complete unless it can do all of the following:

- ingest immutable source messages
- detect change candidates
- link candidates to source evidence
- review/accept/reject candidates
- create new current truth version on acceptance
- link accepted changes to affected doc sections and brain nodes
- show change markers in the Live Doc Viewer
- let Socrates answer from current truth and original provenance
- preserve old versions and old accepted changes

---

## 20. Final rule

The system must never “quietly rewrite the PRD.”

It must maintain a **living accepted truth on top of immutable sources**, with every meaningful change linked to the exact evidence that caused it.

## Agent Context Pack Step 1

Feature 11 Step 1 adds project-scoped Agent Context Packs. Packs are derived, citation-backed, token-estimated artifacts available through `/v1/projects/:projectId/agent-context-packs`; they can be created, listed, viewed, refreshed, archived, and soft-deleted. Feature 11 Step 2 exports existing packs as copy-friendly Markdown, Claude, Codex, Cursor, AGENTS.md, JSON, GitHub issue brief, and GitHub PR brief content. Exports do not execute agents, create MCP tools, store agent runs, call GitHub APIs, mutate Product Brain or Live Doc truth, accept/reject proposals, or rewrite original PRD/SRS bytes. In `mvp-v0`, communication evidence defaults to manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams; disabled providers are filtered again at export time. See `docs/AGENT_CONTEXT_LAYER.md`.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import` or `fireflies_ai`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Slack, ClickUp, Granola, and Microsoft Teams are read-first MVP evidence providers; Gmail/Outlook/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.

## GitHub Evidence Rule

Feature 13 GitHub evidence is not a spec update mechanism. Webhooks, backfills, PRs, commits, reviews, checks, and deployment metadata may support future review findings or proposals, but they must not directly mutate Product Brain truth, Live Doc current truth, accepted changes, accepted decisions, source documents, or proposal status. Any future truth update must pass through the existing accepted-change/decision workflow.
