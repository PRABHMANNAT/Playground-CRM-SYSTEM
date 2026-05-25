# Agent Context Layer

Feature 11 Step 1 adds Agent Context Packs. Feature 11 Step 2 adds copy-friendly Agent Export Templates for existing packs. Step 3 adds manual Agent Run Memory. Step 4 adds a read-first MVP Orchestra MCP server for scoped context retrieval.

An Agent Context Pack is a project-scoped, citation-backed, token-budgeted bundle of accepted current truth and relevant evidence for a specific task. It is designed to be pasted into Claude, Codex, Cursor, GitHub agents, or future MCP clients by a human operator.

Step 1 is intentionally limited:

- It creates, lists, views, refreshes, archives, and soft-deletes context packs.
- It does not execute agents.
- It does not store agent runs or agent memory.
- It does not build MCP.
- It does not perform drift detection.
- It does not create GitHub issues, PRs, commits, or repo mutations.
- It does not accept or reject Product Brain proposals.

Step 2 is intentionally limited:

- It exports an existing context pack as Markdown, Claude prompt, Codex prompt, Cursor context, AGENTS.md content, JSON, GitHub issue brief, or GitHub PR brief.
- It supports compact, normal, and detailed export budgets.
- It supports internal and implementation-only redaction. Client-safe export is readiness-gated unless a server-side projection is proven.
- It does not execute agents, send prompts to external tools, create GitHub issues or PRs, write AGENTS.md to disk, store agent runs, build MCP, perform drift detection, or mutate truth.

## Truth Model

Context packs are derived artifacts. They package truth and evidence, but they do not become truth.

The pack builder preserves these boundaries:

- Accepted Product Brain, accepted changes, accepted decisions, current Live Doc sections, and current coding requirements may appear as current accepted truth.
- Original PRD/SRS sections, uploaded documents, manual context, transcripts, and communication messages are source evidence.
- Pending proposals, raw communication insights, rejected proposals, and unreviewed notes are not current truth.
- Original uploaded or generated PRD/SRS bytes remain immutable.
- Pack refresh does not mutate Product Brain, Live Doc current truth, source documents, proposals, diagrams, or responsibilities.

## API

Project-scoped internal routes:

- `POST /v1/projects/:projectId/agent-context-packs`
- `GET /v1/projects/:projectId/agent-context-packs`
- `GET /v1/projects/:projectId/agent-context-packs/:packId`
- `GET /v1/projects/:projectId/agent-context-packs/:packId/export-formats`
- `POST /v1/projects/:projectId/agent-context-packs/:packId/exports/preview`
- `POST /v1/projects/:projectId/agent-context-packs/:packId/exports`
- `POST /v1/projects/:projectId/agent-context-packs/:packId/refresh`
- `POST /v1/projects/:projectId/agent-context-packs/:packId/archive`
- `DELETE /v1/projects/:projectId/agent-context-packs/:packId`

Create requests include `taskPrompt`, `taskType`, `sourceMode`, optional `seedReference`, optional target-agent metadata, `budgetPreset`, `maxTokenBudget`, and `visibility`.

Responses include structured sections, a neutral Markdown body, citations, open targets, source references, token estimate, source/evidence counts, version metadata, warnings, and limitations.

Export requests include `format`, `budgetPreset`, `redactionMode`, optional title/filename overrides, include/exclude evidence-domain filters, and citation/open-target/limitation toggles. Export responses include `content`, `copyText`, content type, suggested filename, token estimate, source/evidence/citation/open-target counts, pack/version metadata, warnings, and limitations.

Every export includes the rule: "This context is generated from Orchestra. If anything conflicts with the repo, product code, or implementation reality, inspect and report the conflict instead of guessing."

Exports revalidate persisted citations and open targets at render time. Invalid or unsafe references are excluded with warnings, and source titles/excerpts/summaries are redacted again for secret-like text before any template is rendered.

## MVP Provider Gating

In `mvp-v0`, communication evidence defaults to:

- `manual_import`
- `fireflies_ai`
- `slack`
- `clickup`

Direct Gmail, Outlook, and WhatsApp Business evidence is excluded from context packs and exports in MVP mode unless MVP feature flags explicitly enable those providers. Microsoft Teams is MVP-visible read-first conversation evidence when the Teams provider is enabled and project access permits it. Excluded provider evidence is reported as a warning or limitation without leaking hidden provider content.

## Security And Redaction

Agent Context Pack routes use internal authentication and project membership authorization. Client-token users cannot access these internal routes.

Packs must not include provider credentials, OAuth values, signed URLs, access tokens, refresh tokens, service-role keys, or raw secrets in content, source refs, logs, docs, or responses.

`visibility=redacted` keeps the pack internal but strips raw excerpts from the API response while preserving titles, citations, open targets, counts, and limitations.

`redactionMode=implementation_only` keeps implementation constraints, surfaces, accepted truth, citations, and safe summaries while suppressing raw internal communication/transcript bodies and provider metadata. `redactionMode=client_safe` currently fails closed unless a proven client-safe projection exists.

## Token Estimates

Token estimates are approximate and use the `chars_div_4` method. They are planning estimates only, not model-billing measurements.

## Seed Reference Validation

Seeded source modes validate that `seedReference` belongs to the same project before generation. `document_section`, `live_doc_section`, `brain_node`, `coding_requirement`, `diagram`, `manual_context`, and `responsibility_or_task` modes require a matching project-scoped seed. Invalid, wrong-type, wrong-project, or unsupported seed references fail before pack content is generated or persisted.

## Database Migration

This feature is delivered through normal Prisma migrations only. For Supabase/Postgres deployments, apply the branch migration with Prisma migration deploy before using the API (`0024_agent_context_pack_step1` on main-derived deployments, `0025_agent_context_pack_step1` on `mvp-v0` deployments). No `db push` state is required.

Step 2 adds no database migration. Exports are generated statelessly from existing `AgentContextPack` and `AgentContextPackSource` rows and audited through normal audit events.

## Step 3: Agent Run Memory

Step 3 records external agent work manually. It answers what Claude, Codex, Cursor, GitHub agents, or another external agent did with an Orchestra context pack or exported prompt.

Step 3 is intentionally limited:

- It creates, lists, views, updates, reviews, archives, and soft-deletes manual Agent Run records.
- It can link an Agent Context Pack and optional stateless export metadata.
- It stores agent/provider metadata, task title/type/description, prompt source, prompt hash, output summary, files/modules touched, branch/commit/PR metadata, tests/docs updated, risks, follow-up questions, possible Product Brain implications, and human review result.
- In MVP mode it remains manual: no direct Claude/Codex/Cursor calls, no automatic GitHub PR ingestion, no repo scanning, no MCP, no drift detection, no truth mutation, and no hidden provider exposure.

Agent runs are implementation evidence, not accepted Product Brain truth. `accepted` means a human accepted the agent output as useful implementation work or useful evidence; it does not mean Product Brain truth changed. `rejected` preserves historical evidence without deleting source context. `needs_follow_up` records unresolved risk, tests, questions, or possible Product Brain implications.

Additional project-scoped internal routes:

- `POST /v1/projects/:projectId/agent-runs`
- `GET /v1/projects/:projectId/agent-runs`
- `GET /v1/projects/:projectId/agent-runs/:runId`
- `PATCH /v1/projects/:projectId/agent-runs/:runId`
- `POST /v1/projects/:projectId/agent-runs/:runId/status`
- `POST /v1/projects/:projectId/agent-runs/:runId/review`
- `POST /v1/projects/:projectId/agent-runs/:runId/archive`
- `DELETE /v1/projects/:projectId/agent-runs/:runId`

`PATCH` updates run metadata only. Lifecycle changes must use `/status` or `/review` so accepted, rejected, failed, and needs-follow-up states record reviewer metadata and audit events.

Socrates can answer internal agent-memory questions such as "what did Codex do last?" by citing `agent_run` evidence and opening the Agent Run record. Socrates labels the result as implementation evidence and warns when agent claims are unverified. Client-safe Socrates contexts do not retrieve internal agent runs unless a future explicit safe projection exists.

Project dashboards include a lightweight Agent Run summary: recent runs, runs needing review, runs needing follow-up, accepted/rejected counts, latest run per provider, and a link to the Agent Runs surface. These dashboard signals are operational context, not Product Brain truth.

Step 3 adds the normal Prisma migration `0026_agent_run_memory_step3` on `mvp-v0`. It adds `agent_runs`, Agent Run lifecycle enums, and `agent_run` values for Socrates citation/open-target enums. Apply the migration with Prisma migrate deploy before using Agent Run Memory in the MVP Supabase/Postgres database.

## Step 4: MVP Orchestra MCP Server

Step 4 exposes safe, authenticated, project-scoped MCP resources/tools/prompts so MCP-compatible clients can retrieve MVP Orchestra context without copy-pasting.

Step 4 is intentionally limited:

- It is disabled unless `MCP_ENABLED=true`.
- It is local/team/internal only in MVP.
- It is read-only by default.
- It uses hashed, revocable, project-scoped MCP tokens.
- It exposes read-only resources/tools for accessible projects, Product Brain, Live Doc, document sections, coding requirements, diagrams, responsibilities/tasks, context packs, agent runs, pending changes read-only, accepted changes/decisions, dashboard summary, open-target metadata, and scoped context search.
- It applies MVP communication provider gating: manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams are allowed in the MVP provider profile; Gmail, Outlook, and WhatsApp Business are excluded unless explicit MVP flags enable them.
- It exposes prompt templates that include evidence rules, conflict-reporting rules, no-secrets rules, and truth-model warnings.
- It does not execute agents, expose client MCP, mutate Product Brain truth, mutate Live Doc truth, accept/reject proposals, create accepted decisions, expose connector credentials, ingest GitHub PRs, scan repos, or perform drift detection.

MCP token/admin routes:

- `GET /v1/mcp/readiness`
- `GET /v1/mcp/tokens`
- `POST /v1/mcp/tokens`
- `POST /v1/mcp/tokens/:tokenId/revoke`
- `POST /v1/mcp`

`POST /v1/mcp` accepts JSON-RPC style methods: `initialize`, `resources/list`, `resources/read`, `tools/list`, `tools/call`, `prompts/list`, and `prompts/get`.

`orchestra.record_agent_run` is the only controlled write tool. It is unavailable unless `MCP_ALLOW_CONTROLLED_WRITES=true` and the token explicitly allows controlled writes. When enabled, it records Agent Run Memory evidence only; it cannot mutate Product Brain, Live Doc, proposals, accepted decisions, GitHub, source evidence, or repository files.

Step 4 adds the normal Prisma migration `0027_orchestra_mcp_step4` on `mvp-v0`. It creates `mcp_tokens`, `McpTokenMode`, and `McpTokenStatus` only. The migration is additive and invocation history uses existing `audit_events`.

Feature 11 treats pack, export, run, review, and MCP text as untrusted input. Request validators reject script-like payloads and token-shaped secrets such as GitHub tokens, MCP tokens, bearer tokens, AWS access keys, Postgres URLs, Supabase keys, and private keys where those fields are accepted. Stored/output evidence and MCP responses run through the same redaction policy before being returned to agents.

See `docs/ORCHESTRA_MCP_SERVER.md` for MVP setup and database-safety notes.
## Feature 11 Step 5: MVP Agent Quality and Drift Detection

Step 5 adds MVP-compatible context-pack quality scoring and manual agent-run review. Reviews compare linked context packs, exports where available, pasted agent output summaries, files changed, tests run, docs updated, risks, follow-up questions, PR/branch/commit metadata, Product Brain, Live Doc, coding requirements, accepted decisions/changes, and MVP feature boundaries.

MVP Step 5 is manual and truth-safe. It does not execute agents, auto-fix code, auto-merge PRs, perform automatic PR diff analysis, mutate Product Brain truth, mutate Live Doc truth, accept/reject proposals, create accepted decisions, expose hidden providers, or act as a truth approver. Review reports are evidence and review aids only.
