# AI Layer Part 1 Audit Remediation Report

## Executive Result

AI Layer Part 1 audit remediation is complete. The fixes harden the existing brain-centric Socrates retrieval implementation without changing public Socrates routes, SSE event names, citation types, open-target types, or Prisma schema.

## Bugs Found And Fixed

| Severity | Area | Finding | Fix |
| --- | --- | --- | --- |
| P1 | Doc-viewer retrieval | `doc_viewer` selected document sections were boosted only if retrieved by the normal retrieval path, so a vector miss could omit the selected section. | `hybridRetrieve` now directly loads the selected `document_section` plus nearby sections before vector retrieval and marks selected/neighbor metadata. |
| P1 | Client-safe retrieval | Client-view Product Brain retrieval could use raw accepted artifact summary text. | Client-view Product Brain evidence now uses the existing client-safe projection and strips linked message, proposal, decision, connector, and provider refs. |
| P2 | Traceability | Several candidate factories did not consistently carry IDs/open-target metadata for citations and audit traces. | Document chunks, messages, accepted changes, decisions, dashboard snapshots, Product Brain, graph, and linked evidence now carry domain, source precedence, evidence role, traceability IDs, and existing open-target payloads where available. |
| P2 | Required branch failures | Required retrieval branches could be indistinguishable from optional branch degradation. | Retrieval branch failures are counted in telemetry, and failed `mustInclude` branches surface a required retrieval branch error instead of producing a false-normal evidence pack. |

## Tests And Evals

| Command | Result | Notes |
| --- | --- | --- |
| `npm run typecheck` | Passed | TypeScript compile check clean. |
| `npm run build` | Passed | Build clean. |
| `npm test` | Passed | 302/302 tests passed. |
| `npm run eval:socrates` | Passed | 54/54 Socrates evals passed. |
| `npm run eval:messages` | Passed | 42/42 message-intelligence evals passed. |
| `npm run eval:all` | Passed | Aggregate Socrates + message evals passed. |
| `npx prisma validate` | Environment-blocked | Failed only because `DATABASE_URL` is not set in the local shell. |
| `$env:DATABASE_URL='postgresql://user:pass@localhost:5432/orchestra'; npx prisma validate` | Passed | Prisma schema validates with placeholder Postgres URL. |
| `npm run prisma:generate` | Passed | Prisma Client generated; Prisma warns that explicit generator output will be required in Prisma 7. |

## Retrieval Behavior Verified

- Current-truth retrieval starts with accepted Product Brain / accepted truth domains before flat chunks.
- Provenance retrieval prefers original document/message evidence before Product Brain explanations.
- Selected `brain_node` expansion includes selected node, direct edges, neighbors, linked sections, accepted changes, decisions, and internal linked messages.
- Selected `document_section` retrieval now directly includes the selected section and nearby sections before unrelated chunks.
- Dashboard-status retrieval ranks dashboard snapshots first.
- Client-view retrieval uses client-safe projections and excludes internal message/proposal/decision/provider evidence before reranking and citation validation.

## Remaining Risks

- Part 2 work remains future scope: context compression beyond the existing budget packer, provider-backed reranking, and any LLM-based retrieval planner.
- Live HTTP smoke remains environment-owned until DB/API/worker/storage/AI infrastructure is ready.
- Prisma 7 will require adding an explicit Prisma Client generator output path before upgrading.
