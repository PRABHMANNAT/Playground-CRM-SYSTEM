# Orchestra Production Sprint Plan

## Step 3: Live Doc Viewer / Evidence Surface

Step 3 is implemented as an evidence-first viewer surface, not a generic file preview. Document viewer, anchor, search, provenance, client-token document routes, and Live Doc routes are backed by parsed sections, stable anchors, page metadata, accepted overlays, and backend-validated open targets. Default viewer/client document reads are pinned to the document's current `ready|partial` parsed version and matching parse revision; unviewable current versions return explicit errors instead of falling back to historical parsed versions. Citation highlights cannot move the viewer onto stale chunks, provider-deleted messages are excluded from provenance refs, and client-safe routes strip internal proposal/message/thread/provider/decision/user metadata.

## AI Layer Part 3: Structured Socrates Evidence Validation

Part 3 is implemented as the structured answer and validation layer on top of Part 2 retrieval. Socrates answer payloads now validate against the required JSON contract, repair malformed model output once, degrade safely when repair fails, evaluate low retrieval confidence before answer synthesis, and persist the validated answer payload with backend-validated citations/open targets only. Live Doc provenance DTOs expose accepted, decision, superseded, pending-review, and conflict marker classes with client-safe stripping.

## AI Layer Part 2: Brain-Centric CHR-RAG Retrieval And Compression

Part 2 is complete for backend runtime scope: Product Brain remains the semantic spine, retrieval is plan-guided, hybrid retrieval runs independent dense/vector, lexical, graph, and linked-evidence branches, deterministic rerank remains the default, optional provider reranking is gated by env, final evidence is compressed into token-budgeted cards, and prompt construction uses a stable static prefix before variable context/evidence/query.

Future work remains provider calibration, deeper answer synthesis improvements, and production tuning against live DB/provider telemetry.

## AI Layer Part 1: Brain-Centric Retrieval Foundation

Part 1 is implemented as a backend retrieval foundation. Socrates now plans retrieval deterministically, uses accepted Product Brain / Brain Graph as the semantic spine for current-truth questions, directly loads selected doc-viewer sections plus nearby sections before vector chunks, expands selected graph/doc context through linked evidence, preserves source-first provenance routing, uses dashboard snapshots first for dashboard questions, and hard-filters client-view retrieval with client-safe projections before reranking. Required retrieval branch failures are surfaced in telemetry instead of silently degrading to a false-normal evidence pack.

Future work is Part 3-level provider calibration, deeper answer synthesis improvements, and live production tuning against DB/provider telemetry.

## Database handoff requirements for Day 6 launch loop

Day 6 backend proof is implemented through `scripts/smoke/backend-launch-loop.ts`.

- Run `npm run smoke:backend:dry-run` to inspect env vars, routes, payload expectations, and report paths.
- Run `npm run smoke:backend:mock` to validate fixtures, redaction, SSE parsing, report writing, and route-shape coverage without DB/API proof.
- Run `npm run smoke:backend:http` only after DB/Redis/storage/worker/AI setup is ready.
- Full DB-owner checklist lives in `DB_HANDOFF.md`.
- HTTP mode must not be reported as passed unless it actually completes against a real API.
- HTTP mode now performs strict semantic checks for response envelopes, Product Brain version increments, Socrates citations/open targets, dashboard freshness/pressure fields, and server-side client leak safety.
This file is the top-level pointer for the backend production sprint. The canonical Day 1 backend ownership and launch contract is:

- `docs/BACKEND_LAUNCH_CONTRACT.md`

## Day 1 Status

Day 1 freezes the backend baseline for Features 1-8:

- module ownership contracts
- route thinness findings
- service ownership findings
- cross-feature side-effect map
- job ownership and idempotency map
- DB owner handoff
- Day 2-7 hardening backlog
- launch gate commands

Audit status: rechecked against actual routes, services, jobs, evals, and stale docs on 2026-05-09. The hardened source of truth remains `docs/BACKEND_LAUNCH_CONTRACT.md`.

Use `docs/BACKEND_LAUNCH_CONTRACT.md` as the source of truth before starting Day 2 backend hardening.

## Sprint Sequence

| Day | Focus | Contract source |
| --- | --- | --- |
| Day 1 | Backend baseline, contracts, module ownership | `docs/BACKEND_LAUNCH_CONTRACT.md` |
| Day 2 | Auth, roles, memberships, client/internal route separation | Day 1 backlog |
| Day 3 | Socrates, RAG, citations, eval stability | Day 1 backlog and `docs/SOCRATES_RAG_SPEC.md` |
| Day 4 | Communication intelligence, proposals, truth gating | Day 1 backlog and communication docs |
| Day 5 | Connectors, workers, jobs, webhook/sync reliability | Day 1 job map and connector runbook |
| Day 6 | Launch-loop smoke, DB handoff, staging environment | Day 1 DB handoff |
| Day 7 | Final release, security, docs, eval gates | Day 1 launch gates |

## Day 5 Status

Day 5 hardens connector readiness, manual-import fallback behavior, webhook/sync reliability, job policy, and operator visibility. The implementation-backed contracts are `docs/COMMUNICATION_CONNECTORS_RUNBOOK.md`, `docs/API_SPEC.md`, `docs/ENV_AND_DEPLOYMENT.md`, and `docs/DATA_MODEL.md`.
