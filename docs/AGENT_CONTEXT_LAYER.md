# Agent Context Layer

Feature 11 Step 1 adds Agent Context Packs.

An Agent Context Pack is a project-scoped, citation-backed, token-budgeted bundle of accepted current truth and relevant evidence for a specific task. It is designed to be pasted into Claude, Codex, Cursor, GitHub agents, or future MCP clients by a human operator.

Step 1 is intentionally limited:

- It creates, lists, views, refreshes, archives, and soft-deletes context packs.
- It does not execute agents.
- It does not store agent runs or agent memory.
- It does not build MCP.
- It does not perform drift detection.
- It does not create Claude/Codex/Cursor export templates.
- It does not create GitHub issues, PRs, commits, or repo mutations.
- It does not accept or reject Product Brain proposals.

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
- `POST /v1/projects/:projectId/agent-context-packs/:packId/refresh`
- `POST /v1/projects/:projectId/agent-context-packs/:packId/archive`
- `DELETE /v1/projects/:projectId/agent-context-packs/:packId`

Create requests include `taskPrompt`, `taskType`, `sourceMode`, optional `seedReference`, optional target-agent metadata, `budgetPreset`, `maxTokenBudget`, and `visibility`.

Responses include structured sections, a neutral Markdown body, citations, open targets, source references, token estimate, source/evidence counts, version metadata, warnings, and limitations.

## MVP Provider Gating

In `mvp-v0`, communication evidence defaults to:

- `manual_import`
- `fireflies_ai`

Direct Slack, Gmail, Outlook, Microsoft Teams, and WhatsApp Business evidence is excluded from context packs unless MVP feature flags explicitly enable those providers. Excluded provider evidence is reported as a warning or limitation without leaking hidden provider content.

## Security And Redaction

Agent Context Pack routes use internal authentication and project membership authorization. Client-token users cannot access these internal routes.

Packs must not include provider credentials, OAuth values, signed URLs, access tokens, refresh tokens, service-role keys, or raw secrets in content, source refs, logs, docs, or responses.

`visibility=redacted` keeps the pack internal but strips raw excerpts from the API response while preserving titles, citations, open targets, counts, and limitations.

## Token Estimates

Token estimates are approximate and use the `chars_div_4` method. They are planning estimates only, not model-billing measurements.

## Seed Reference Validation

Seeded source modes validate that `seedReference` belongs to the same project before generation. `document_section`, `live_doc_section`, `brain_node`, `coding_requirement`, `diagram`, `manual_context`, and `responsibility_or_task` modes require a matching project-scoped seed. Invalid, wrong-type, wrong-project, or unsupported seed references fail before pack content is generated or persisted.

## Database Migration

This feature is delivered through normal Prisma migrations only. For Supabase/Postgres deployments, apply the branch migration with Prisma migration deploy before using the API (`0024_agent_context_pack_step1` on main-derived deployments, `0025_agent_context_pack_step1` on `mvp-v0` deployments). No `db push` state is required.
