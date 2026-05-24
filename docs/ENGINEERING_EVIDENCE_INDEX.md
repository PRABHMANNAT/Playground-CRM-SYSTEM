# Engineering Evidence Index

Feature 13 Part 2 adds the Engineering Evidence Index foundation for the future GitHub-powered FDE Readiness Dashboard.

Engineering evidence is evidence, not Product Brain truth. GitHub records, backend route metadata, agent runs, manual registry notes, Mock vs Real entries, integration seams, branch/deploy records, and TODO/FIXME items do not mutate Product Brain, Live Doc, accepted changes, accepted decisions, source documents, communication messages, or proposals.

## Scope

Part 2 builds a provider-neutral evidence substrate:

- Normalizes GitHub Part 1 records into `EngineeringEvidenceItem`.
- Normalizes existing Agent Run Memory as unverified implementation evidence.
- Adds backend route registry evidence for known backend API surfaces.
- Adds manual engineering registry entries for internal project members.
- Provides foundation views for Mock vs Real, Integration Seams, Branch & Deploy Truth, and TODO/FIXME.
- Preserves citations, openTargets, source URLs, provider raw IDs, confidence, status, severity, actor metadata, and limitations where available.
- Keeps repo content scanning disabled by default and bounded by explicit allowlists when enabled later.

Part 2 does not implement full Conflict Radar, full Safe-to-Touch scoring, full Rationale Trace, semantic duplicate-work detection, final dashboard intelligence, frontend repository scanning unless a safe mapped repo and allowlist exist, GitHub writes, PR creation, comments, review requests, branch creation, commits, auto-merge, deployment actions, Product Brain mutation, Live Doc mutation, proposal acceptance/rejection, or accepted decision creation.

Part 2 does not write to GitHub.

## API

All routes are internal authenticated project routes and block client-token users by default:

- `GET /v1/projects/:projectId/engineering-evidence`
- `GET /v1/projects/:projectId/engineering-evidence/:evidenceId`
- `POST /v1/projects/:projectId/engineering-evidence/refresh`
- `GET /v1/projects/:projectId/engineering-evidence/sources`
- `POST /v1/projects/:projectId/engineering-evidence/manual`
- `GET /v1/projects/:projectId/mock-real-registry`
- `POST /v1/projects/:projectId/mock-real-registry/refresh`
- `POST /v1/projects/:projectId/mock-real-registry/manual`
- `GET /v1/projects/:projectId/integration-seams`
- `POST /v1/projects/:projectId/integration-seams/refresh`
- `POST /v1/projects/:projectId/integration-seams/manual`
- `GET /v1/projects/:projectId/branch-deploy-truth`
- `POST /v1/projects/:projectId/branch-deploy-truth/refresh`
- `POST /v1/projects/:projectId/branch-deploy-truth/manual`
- `GET /v1/projects/:projectId/todo-fixme`
- `POST /v1/projects/:projectId/todo-fixme/refresh`

Responses include `readOnly: true`, `truthMutationAllowed: false`, warnings, limitations, and evidence/open-target metadata where available.

## Data Model

Additive tables:

- `engineering_evidence_items`
- `engineering_evidence_refresh_runs`
- `engineering_evidence_manual_entries`

Queryable fields include project/org scope, provider, source type/subtype, repository link, repository owner/name, branch, SHA, PR number, file path, route method/path, environment, actor GitHub identity, mapped Orchestra user, status, confidence, severity, source URL, provider raw ID, title, summary, citations, openTargets, metadata, timestamps, and archive marker.

The schema does not store raw GitHub tokens, GitHub App private keys, webhook secrets, OAuth secrets, provider credentials, raw MCP tokens, raw `.env` values, or full unbounded repository contents.

## Foundation Views

Mock vs Real Registry classifies route/file evidence as `real`, `mocked`, or `unknown` from available evidence. It abstains when evidence is insufficient.

Integration Seams starts from backend route evidence, docs/manual entries, and future frontend evidence. If frontend source is unavailable, it returns `unknown` with explicit limitations.

Branch & Deploy Truth derives branch/PR/check/deployment state from GitHub evidence where present. It does not claim staging or production deployment truth without deployment evidence.

TODO/FIXME Aggregator detects bounded TODO/FIXME/HACK/TEMP/follow-up/risk/workaround/cleanup signals from normalized evidence and manual entries, redacting secret-like content.

## Configuration

Defaults are safe:

- `ENGINEERING_EVIDENCE_ENABLED=true`
- `ENGINEERING_EVIDENCE_CONTENT_SCAN_ENABLED=false`
- `ENGINEERING_EVIDENCE_SCAN_PATH_ALLOWLIST=`
- `ENGINEERING_EVIDENCE_MAX_EXCERPT_CHARS=800`

Content scanning remains disabled unless explicitly configured. Future scanning must be read-only, path-allowlisted, size-limited, binary-skipping, secret-redacted, and must store only bounded excerpts/metadata.

## Verification

Run:

- `npm run prisma:generate`
- `npx prisma validate`
- `npm test -- tests/engineering-evidence.test.ts`
- `npm test -- tests/routes.test.ts`
- `npm run eval:engineering-evidence`
- `npm run smoke:backend:dry-run`
- `npm run smoke:backend:mock`

Dry-run and mock smoke are diagnostic only. They are not HTTP launch proof.
