# MVP Orchestra MCP Server

Feature 11 Step 4 adds a read-first MCP surface for local/internal/team MVP use. MCP clients can retrieve scoped Orchestra context without copy-pasting, but MCP cannot become the truth authority.

## MVP Scope

Implemented:

- HTTP JSON-RPC MCP endpoint at `POST /v1/mcp`
- Readiness endpoint at `GET /v1/mcp/readiness`
- Internal token admin routes: `GET /v1/mcp/tokens`, `POST /v1/mcp/tokens`, `POST /v1/mcp/tokens/:tokenId/revoke`
- Hashed, revocable, project-scoped MCP tokens
- Read-only tools/resources/prompts for accessible projects, Product Brain, Live Doc, document sections, coding requirements, diagrams, responsibilities/tasks, context packs, agent runs, open questions, pending changes, accepted changes/decisions, dashboard summary, open-target metadata, and project context search
- Audit events for token lifecycle, token use, reads, tool calls, prompt fetches, denied scopes, denied controlled writes, rate limits, and errors
- Process-local MCP rate limiting through `MCP_RATE_LIMIT_MAX` and `MCP_RATE_LIMIT_WINDOW_MS`

MVP limits:

- Local/team/internal only
- Read-only by default
- No client-facing MCP
- No direct Claude/Codex/Cursor execution
- No Product Brain or Live Doc truth mutation
- No proposal acceptance/rejection
- No automatic GitHub PR ingestion
- No repo scanning
- No MCP-owned drift detection or truth mutation. Feature 12 MCP can read MVP-safe agent-file drift reports generated inside Orchestra, but MCP does not turn drift findings into Product Brain truth.

## MVP Provider Gating

MVP MCP search applies the same provider profile as Agent Context:

- Allowed by default: `manual_import`, `fireflies_ai`, `slack`, `clickup`, `granola`, `microsoft_teams`
- Disabled by default: Gmail, Outlook, WhatsApp Business

Disabled provider evidence is excluded server-side unless `MVP_ENABLED_COMMUNICATION_PROVIDERS` explicitly enables it. MCP never returns provider credentials, OAuth tokens, raw secrets, or long-lived signed URLs.

## Configuration

MCP is enabled in the MVP example/deployment profile for local/team readiness checks. The application code default remains disabled unless `MCP_ENABLED=true` is set.

```
MCP_ENABLED=true
MCP_MODE=local_dev
MCP_ALLOW_CONTROLLED_WRITES=false
MCP_RATE_LIMIT_MAX=120
MCP_RATE_LIMIT_WINDOW_MS=60000
```

MVP supports `local_dev` and `team_internal`. `client_safe_future` is rejected in MVP.

## Token Safety

Raw MCP tokens are generated as high-entropy `mcp_...` values and returned only once at creation. The database stores only `token_hash` and `token_prefix`; token listing never returns the secret.

MCP request validation and response serialization treat tool arguments, evidence excerpts, and resource payloads as untrusted. Script-like content and token-shaped values including GitHub tokens, MCP tokens, bearer tokens, AWS access keys, Postgres URLs, Supabase keys, and private keys are rejected at request boundaries where possible and redacted from MCP output.

MCP tokens are scoped to explicit project IDs and an allowlist of tool names. The token owner must still be an active internal user and an active project member at use time. Client users are denied from internal MCP.

## Database Safety

Step 4 adds migration `0027_orchestra_mcp_step4`, which creates only:

- enum `McpTokenMode`
- enum `McpTokenStatus`
- table `mcp_tokens`
- supporting indexes

The migration is additive. It does not drop, rename, truncate, or rewrite existing tables, columns, enums, constraints, or data. Invocation history uses existing `audit_events`; no high-volume MCP invocation table is added in Step 4.

Apply with normal Prisma migration deployment after database-owner review. Do not use `prisma db push` as the production path.

## Truth Model

MCP resources and tools label evidence categories. Accepted Product Brain, accepted Live Doc, accepted decisions, and accepted changes can be current truth. Source documents, communication messages, pending changes, and agent runs remain evidence. Agent runs are implementation evidence, not Product Brain truth.

Prompt names are allowlisted. Every prompt includes the rule: if Orchestra context conflicts with repository code or implementation reality, inspect and report the conflict instead of guessing.

## Controlled Write

`orchestra.record_agent_run` is the only Step 4 write tool. It is disabled unless both `MCP_ALLOW_CONTROLLED_WRITES=true` and the token has `allowControlledWrites=true`. When enabled, it records Agent Run Memory only. It cannot mutate Product Brain, Live Doc, proposals, accepted decisions, source documents, connectors, GitHub, or repository files.
## MVP Step 5 Review Resources

MVP MCP read-only tools include `orchestra.list_agent_quality_reviews`, `orchestra.get_agent_quality_review`, and `orchestra.get_project_review_pressure`. Project context search can return review evidence labeled as `quality_drift_review_aid_not_truth`. MCP remains local/team read-only by default and cannot use review reports to mutate Product Brain, Live Doc, proposals, accepted decisions, or source evidence.

## MVP Product Brain Agent Files

Feature 12 Step 3 keeps MCP read-only by default and adds MVP-safe read access to Product Brain Agent File quality, drift, sync status, and GitHub readiness through `orchestra.get_agent_file_quality`, `orchestra.get_agent_file_drift`, `orchestra.get_agent_file_sync_status`, and `orchestra.get_agent_file_github_readiness`. The optional `orchestra.refresh_agent_files` tool is controlled-write gated, additionally gated by `FEATURE_AGENT_FILES_MCP_REFRESH_ENABLED`, and only regenerates file versions inside Orchestra. MCP does not expose GitHub PR sync by default and cannot write to GitHub, write local files, create PRs, auto-merge, mutate Product Brain, mutate Live Doc, or accept/reject proposals. MVP provider gating remains server-side for all MCP output.

## Feature 13 Part 4 Readiness Dashboard Reads

Where MCP is enabled, Feature 13 Part 4 adds read-only readiness tools/resources such as `orchestra.get_readiness_dashboard`, `orchestra.get_conflict_radar`, `orchestra.get_safe_to_touch`, `orchestra.get_live_working_map`, and `orchestra.get_rationale_trace`, plus `orchestra://projects/:projectId/dashboard/readiness`. These return dashboard evidence with read-only/no-truth-mutation warnings. They cannot write GitHub, create PRs, write files, deploy, auto-merge, mutate Product Brain, mutate Live Doc, accept/reject proposals, or create accepted decisions. MVP provider gating and secret redaction apply before output serialization.
