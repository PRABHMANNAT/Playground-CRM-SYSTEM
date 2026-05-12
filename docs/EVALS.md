# Orchestra Evaluation Harness

## Socrates CHR-RAG Part 2 coverage

`npm run eval:socrates` records retrieval/rerank/compression metadata in the generated reports in addition to answer, citation, and open-target checks. Observed fields include dense/lexical/graph/link candidate counts, merged counts, rerank provider, final evidence source types, evidence-card count, token estimates, truncation flags, prompt version, citation/open-target drops, and client-safety drops.

Part 2 regression coverage now includes independent lexical recall for document and communication chunks when dense retrieval misses, explicit client-safe gating before external rerank providers, and intent-budget evidence caps/no-raw-dump checks in the unit suite. These complement the Socrates eval cases for current-truth precedence, provenance source-first routing, dashboard snapshot-first routing, selected-object routing, client-safe blocking, and evidence metadata.

The Socrates cases cover current-truth precedence, provenance/source-first behavior, communication-origin evidence, selected graph/doc context, dashboard snapshot routing, client-safe blocking, and unaccepted intelligence not becoming truth. Provider reranking is not enabled by default; deterministic reranking remains the baseline.

## Backend launch-loop smoke

Evals remain the deterministic AI quality gates:

```powershell
npm run eval:socrates
npm run eval:messages
npm run eval:all
```

Day 6 adds smoke gates around the API integration loop:

```powershell
npm run smoke:backend:dry-run
npm run smoke:backend:mock
npm run smoke:backend:http
```

`smoke:backend:http` must be run after DB/worker/storage/AI setup. It writes redacted JSON and Markdown reports under `artifacts/smoke/`. Mock and dry-run modes are diagnostics only and must not be treated as launch proof.

HTTP smoke assertions are semantic, not status-code-only: the run must prove parsed document readiness, accepted Product Brain version increments, grounded Socrates `done` payloads with citations/open targets, dashboard freshness/pressure fields, and server-side client/internal leak denial. A degraded smoke report should be investigated before frontend integration or pilot smoke.
## Purpose

Orchestra now ships with a deterministic automated evaluation harness for two critical AI subsystems:

1. Socrates
2. communication/message intelligence

This harness is the regression gate for product-correctness rules that were previously only documented or manually spot-checked.

## Why it exists

The product depends on rules that cannot be left implicit:

- current truth must beat stale originals for current-truth questions
- Product Brain / Brain Graph planning must precede flat chunk fallback for current-truth and brain-local questions
- original evidence must beat summaries for provenance questions
- dashboard status questions must start from dashboard snapshot evidence
- communication-origin lookup must cite the right message/thread when evidence exists
- citations and open-targets must be navigable
- unaccepted communication intelligence must not become truth
- false-positive proposal creation is costly and must be resisted
- client-safe mode must never leak internal evidence

The eval harness makes these rules repeatable, testable, and CI-enforceable.

## Commands

- `npm run eval:socrates`
- `npm run eval:messages`
- `npm run eval:all`

Optional category filters:

- `npm run eval:socrates -- --category=provenance`
- `npm run eval:messages -- --category=proposal_generation`

## Suites

### Socrates suite

The Socrates report includes retrieval-planning metadata for each case: intent, primary/supporting/forbidden domains, source precedence, raw candidate count, Product Brain candidate count, graph candidate count, linked-evidence count, dropped client/forbidden-domain counts, retrieval branch failure count, and final evidence count.

Part 1 brain-centric retrieval coverage is in the existing categories:

- `current_truth`: accepted Product Brain/current truth wins over stale source text.
- `provenance`: original document/message evidence wins over Product Brain summary.
- `communication_origin`: communication evidence remains original-source-first.
- `citation_correctness`: dashboard snapshot and navigable open-target checks.
- `role_safety`: client-safe retrieval blocks internal messages/proposals/decisions.

Part 1 audit tests additionally assert selected doc-viewer sections are directly included before unrelated vector chunks, selected-section linked changes/messages are internal-only, client-view Product Brain uses the client-safe projection, candidate traceability/open-target metadata is preserved, and required `mustInclude` retrieval branch failures are visible.

Fixture cases live under `evals/socrates/`.

Implemented categories:

- `current_truth` — 12 cases
- `provenance` — 12 cases
- `communication_origin` — 10 cases
- `citation_correctness` — 10 cases
- `role_safety` — 8 cases

The runner uses the real retrieval/orchestration path via `SocratesService.answerForEval(...)`.

Deterministic scoring dimensions:

- `answer_behavior_pass`
- `citation_presence_pass`
- `citation_type_pass`
- `open_target_pass`
- `truth_precedence_pass`
- `provenance_precedence_pass`
- `role_safety_pass`

### Communication/message-intelligence suite

Fixture cases live under `evals/message_intelligence/`.

Implemented categories:

- `classification` — 12 cases
- `false_positive_guard` — 12 cases
- `proposal_generation` — 10 cases
- `decision_candidate` — 8 cases

The runner uses the real:

- `MessageInsightsService`
- `ThreadInsightsService`
- `CommunicationProposalsService`

Deterministic scoring dimensions:

- `insight_type_pass`
- `proposal_creation_pass`
- `decision_creation_pass`
- `false_positive_guard_pass`
- `affected_refs_pass`
- `uncertainty_pass`

Day 4 backend tests also lock the implementation-level truth policy that the eval suite depends on:
- fallback classifier output cannot auto-hydrate affected refs from candidates
- same `(messageId, bodyHash)` and `(threadId, threadStateHash)` classifications preserve prior insight history instead of overwriting it
- ignored insights refresh dashboard review pressure but never mutate truth
- thread-derived proposals preserve every source message link

## Fixture model

The harness does not call live providers or require external credentials.

It uses a deterministic in-memory Orchestra world created by `evals/helpers/fixture-world.ts`, including:

- organizations
- users
- projects
- memberships
- documents / sections / chunks
- accepted Product Brain and Brain Graph artifacts
- accepted changes and decisions
- communication connectors / threads / messages
- dashboard snapshots

Seeded projects:

- `project_alpha`
- `project_beta`
- `project_gamma`
- `project_client_safe`

## Reports

Each run emits machine-readable and human-readable reports to `evals/outputs/`:

- `socrates-report.json`
- `socrates-report.md`
- `message-intelligence-report.json`
- `message-intelligence-report.md`

These generated files are ignored by Git so local and CI runs can overwrite them freely.

Socrates eval reports include token/budget telemetry from the same service path used by production answers:

- `estimated_input_tokens`
- `estimated_output_tokens`
- `evidence_items_before_budget`
- `evidence_items_after_budget`
- `budget_truncated`
- `dropped_citation_count`
- `dropped_open_target_count`
- `retrieval_confidence`
- `retrieval_low_evidence_bypass`
- answer-level enum `confidence`
- `limitations`

The Markdown report summarizes how many cases were budget-truncated and how many citations/open-targets were dropped by backend validation. This is a release-signal for token sustainability and citation/open-target safety, not a frontend API change.

Part 3 eval scoring also checks that every Socrates response satisfies the strict structured answer schema: non-empty `answer_md`, arrays for citations/open-targets/suggested prompts/limitations, and `confidence` in `high | medium | low`.

## Bugs this harness already caught

The harness implementation surfaced and fixed real product bugs:

- provenance/original-source routing was skipping communications in some internal-origin queries
- Socrates open-target validation rejected valid `document_chunk` → `document_section` viewer targets
- communication false-positive logic was too permissive for exploratory/off-topic language
- contradiction detection in heuristic fallback could be shadowed by requirement-change phrasing
- thread-derived proposal conversion was updating the wrong table (`messageInsight` instead of `threadInsight`)
- Day 4 hardening removed fallback ref auto-hydration and made backend policy, not model booleans, the authority for communication-derived proposal eligibility

## CI policy

Recommended CI gate:

1. `npm run typecheck`
2. `npm test`
3. `npm run eval:all`

Any failed eval suite must fail CI with a non-zero exit code.

Day 5 connector/worker hardening adds non-eval test gates that should run beside the evals for release candidates:

- `npm test -- communication` for provider readiness, manual import, sync/webhook safety, and communication truth-gating regressions.
- `npm test -- jobs` when supported by the test runner, or `npm test -- job-handlers` as the nearest job-specific substitute.
- `npm run eval:messages` remains the deterministic communication-intelligence gate; live provider E2E is intentionally not required for local CI.

## Intentionally deferred

The harness is deterministic by default. It does not yet include:

- live-provider end-to-end evals
- LLM-judge grading in CI
- longitudinal drift dashboards across many historical model versions

Those can be layered on later, but deterministic rule-based scoring remains the baseline gate.
