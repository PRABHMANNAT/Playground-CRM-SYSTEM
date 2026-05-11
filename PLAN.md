# Orchestra Production Sprint Plan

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
