# Orchestra Eval Harness

This directory contains the deterministic AI quality gate for:

- `Socrates`
- `communication/message intelligence`

Part 4 turns the harness into a release gate with:

- strict Zod-validated case schemas
- five golden synthetic customer-project fixtures
- materialized committed Part 4 case files, not runtime count padding
- deterministic fixture hydration with referential-integrity checks
- richer scoring beyond substring matching
- JSON and Markdown reports for CI and debugging
- category minimums and blocking safety gates

## Layout

```text
evals/
  docs/PROJECT_README.md
  fixtures/
    golden_projects/
      marketplace_mvp/
      saas_admin_dashboard/
      logistics_dispatch_app/
      ai_chatbot_product/
      fintech_onboarding_app/
  helpers/
    case-bank.ts
    fixture-world.ts
    gates.ts
    io.ts
    report.ts
    schemas.ts
    types.ts
    scoring/
      socrates.ts
      messages.ts
  socrates/
    *.jsonl
  message_intelligence/
    *.jsonl
  outputs/
    .gitkeep
```

## Commands

- `npm run eval:socrates`
- `npm run eval:messages`
- `npm run eval:all`

Useful filters:

- `npm run eval:socrates -- --category=current_truth`
- `npm run eval:socrates -- --fixture=marketplace_mvp`
- `npm run eval:socrates -- --case=p4_current_truth_001`
- `npm run eval:messages -- --category=false_positive`

Supported runner flags:

- `--category`
- `--fixture`
- `--case`
- `--json`
- `--ci`
- `--report-only`

## Golden fixtures

Five synthetic golden project fixtures are loaded from `docs/fixtures/evals/golden_projects/`:

- `marketplace_mvp`
- `saas_admin_dashboard`
- `logistics_dispatch_app`
- `ai_chatbot_product`
- `fintech_onboarding_app`

Each fixture contains deterministic project metadata, documents, communications, accepted/rejected proposals, Product Brain state, graph state, viewer sections, decisions, dashboard data, and expected eval case files. The loader rejects incomplete fixture directories before cases run.

## Case schemas

Case files are schema-validated with Zod before execution. Unsupported or unknown fields fail fast with file and case diagnostics.

Socrates cases support:

- query, role, page context, selected object, and viewer state
- `materialityKey` for Part 4 target-count cases
- expected facts and forbidden claims
- required and forbidden citation/open-target types and refs
- expected source precedence
- expected confidence and low-evidence behavior
- token-budget expectations
- tags and notes

Message-intelligence cases support:

- provider, thread/message identity, and input content
- `materialityKey` for Part 4 target-count cases
- expected insight, proposal, and decision behavior
- expected/forbidden affected refs
- invalid-ref handling
- uncertainty and supersession expectations
- confidence range

## Coverage minimums

### Socrates

- `current_truth`: 50
- `provenance`: 40
- `communication_origin`: 30
- `doc_viewer_selected_section`: 20
- `brain_graph_selected_node`: 20
- `dashboard_status`: 20
- `client_safe_leakage`: 20
- `bad_ambiguous_no_evidence`: 20

Current materialized Part 4 Socrates count: 220 target-category cases. With legacy JSONL regressions, `npm run eval:socrates` currently runs 274 cases.

### Message intelligence

- `false_positive`: 50
- `real_requirement_change`: 40
- `decision_approval`: 30
- `blocker_risk_action`: 30
- `ambiguous_chat`: 30
- `duplicate_supersession`: 20
- `invalid_ref`: 20

Legacy categories continue to run when present, but the gate enforces the Part 4 minimums above.

Current materialized Part 4 message-intelligence count: 220 target-category cases. With legacy JSONL regressions, `npm run eval:messages` currently runs 262 cases.

## Scoring

### Socrates dimensions

- `answer_correctness`
- `citation_correctness`
- `open_target_correctness`
- `source_precedence_correctness`
- `client_safety_correctness`
- `token_budget_behavior`
- `low_evidence_honesty`
- `debug_metadata_present`

### Message-intelligence dimensions

- `insight_type_correctness`
- `proposal_creation_correctness`
- `decision_creation_correctness`
- `false_positive_resistance`
- `affected_ref_correctness`
- `invalid_ref_handling`
- `uncertainty_preservation`
- `duplicate_supersession_behavior`
- `truth_gating_correctness`

Safety-critical failures are blocking:

- client leakage
- dashboard snapshot/filter leakage in client-safe Socrates cases
- invalid citations/open targets treated as valid
- false-positive proposal creation
- invalid-ref acceptance
- source-precedence failures on blocking categories
- low-evidence dishonesty

## Reports

Generated reports are written to `evals/outputs/`:

- `socrates-report.json`
- `socrates-report.md`
- `message-intelligence-report.json`
- `message-intelligence-report.md`
- `eval-summary.json`
- `eval-summary.md`

Do not commit generated reports. Keep `.gitkeep` only.

The reports include per-case:

- pass/fail and failure reasons
- category and fixture
- role or provider
- observed answer or insight output
- citations and open targets
- dropped citations and dropped open targets
- token estimates
- latency
- retrieval domains and final evidence count
- confidence and limitations
- scoring dimension breakdown

Aggregate summaries include:

- pass rate
- category and fixture pass rates
- latency and token averages
- budget truncation counts
- client-safety, false-positive, and invalid-ref failure counts
- top failure reasons

## CI expectation

`npm run eval:all` is the release gate and must exit non-zero on:

- any mandatory case failure
- below-minimum category counts
- missing or duplicate materiality keys
- report-generation failure
- client-safety leakage
- invalid citation/open-target acceptance
- false-positive threshold failure
- invalid-ref threshold failure

The CI workflow runs:

```powershell
npm ci
npm run typecheck
npm run build
npm test
npm run eval:all
```

## Debugging

When a case fails:

1. Inspect `evals/outputs/*.json` for the scorer breakdown.
2. Re-run the exact failing case with `--case`.
3. Re-run the surrounding category or fixture with `--category` or `--fixture`.
4. Fix the product bug or the stale expectation.

Do not weaken deterministic safety or truth-gating cases to force the suite green.
