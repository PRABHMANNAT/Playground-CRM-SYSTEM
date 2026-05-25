# MVP Feature Flags

These flags are runtime profile controls for `mvp-v0`. Normal/full-product behavior is preserved when `MVP_MODE=false`.

Environment templates:

Product Brain Agent Files Step 3 flags:

- `FEATURE_AGENT_FILES_GITHUB_SYNC_ENABLED=false`
- `FEATURE_AGENT_FILES_GITHUB_PR_SYNC_ENABLED=false`
- `FEATURE_AGENT_FILES_GITHUB_BRANCH_SYNC_ENABLED=false`
- `FEATURE_AGENT_FILES_QUALITY_ENABLED=true`
- `FEATURE_AGENT_FILES_DRIFT_ENABLED=true`
- `FEATURE_AGENT_FILES_MCP_READ_ENABLED=true`
- `FEATURE_AGENT_FILES_MCP_REFRESH_ENABLED=false`
- `MVP_ENABLE_AGENT_FILES_GITHUB_PR_SYNC=false`
- `MVP_ENABLE_AGENT_FILES_GITHUB_BRANCH_SYNC=false`
- `MVP_ENABLE_AGENT_FILES_ADVANCED_SYNC=false`

These keep GitHub PR/branch sync disabled or readiness-gated by default in `mvp-v0`. Quality/drift/release-gate checks still run inside Orchestra and must not expose disabled Gmail/Outlook/WhatsApp evidence.

Feature 13 GitHub Integration Foundation flags:

- `GITHUB_INTEGRATION_ENABLED=false`
- `GITHUB_WEBHOOKS_ENABLED=false`
- `GITHUB_BACKFILL_ENABLED=false`
- `GITHUB_USER_LINKING_ENABLED=false`
- `GITHUB_CONTENT_SCAN_ENABLED=false`
- `GITHUB_READ_ONLY_MODE=true`
- `GITHUB_WRITE_ACTIONS_ENABLED=false`
- `ENGINEERING_EVIDENCE_ENABLED=true`
- `ENGINEERING_EVIDENCE_CONTENT_SCAN_ENABLED=false`
- `ENGINEERING_EVIDENCE_SCAN_PATH_ALLOWLIST=`
- `ENGINEERING_EVIDENCE_MAX_EXCERPT_CHARS=800`
- `FDE_READINESS_INTELLIGENCE_ENABLED=true`
- `FDE_READINESS_SEMANTIC_MATCHING_ENABLED=false`
- `FDE_READINESS_MAX_EVIDENCE_ITEMS=500`
- `MVP_ENABLE_GITHUB_INTEGRATION=true`
- `MVP_GITHUB_READ_ONLY=true`
- `MVP_GITHUB_WRITE_ACTIONS_ENABLED=false`
- `MVP_GITHUB_CONTENT_SCAN_ENABLED=false`
- `MVP_GITHUB_PR_AUTOMATION_ENABLED=false`

Feature 13 Part 1 uses a GitHub App installation plus optional identity-only GitHub user linking. Feature 13 Part 2 adds the Engineering Evidence Index foundation. Feature 13 Part 3 adds MVP-safe FDE Readiness Intelligence. Feature 13 Part 4 makes the canonical project dashboard readiness-first with `dashboardKind=fde_readiness` and old dashboard stats under `operationalSummary`. All four are read-first evidence/intelligence only: no PR creation, comments, review requests, file writes, protected-branch pushes, auto-merge, deploy actions, Product Brain mutation, Live Doc mutation, accepted decision creation, or proposal acceptance/rejection. Part 2 content scanning is disabled by default and must stay allowlist-bounded when enabled later. Part 3 semantic matching is disabled in MVP by default so hidden providers and weak semantic matches cannot become blocking findings. Part 4 adds no new MVP env flag; Context Snapshot uses Agent Context Packs and MCP readiness reads stay read-only where MCP is enabled.

- `.env.example` is the default local/full-backend example and intentionally keeps broad/full-backend values.
- `.env.mvp.example` is the recommended MVP production profile with `NODE_ENV=production` and `DEPLOYMENT_ENV=production`.
- `.env.mvp.staging.example` is the recommended MVP staging proof profile with `NODE_ENV=production` and `DEPLOYMENT_ENV=staging`.
- `main` and `mvp-v0` can remain separate branches; advanced backend code stays in the repo and is hidden or disabled by MVP flags.

## Backend Defaults

```env
MVP_MODE=false
MVP_EQUAL_PROJECT_ACCESS=false
MVP_ENABLED_COMMUNICATION_PROVIDERS=manual_import,fireflies_ai,slack,clickup,granola,microsoft_teams
MVP_ENABLE_ADVANCED_CONNECTORS=false
MVP_ENABLE_CLIENT_PORTAL=true
MVP_ENABLE_AUDIO_TRANSCRIPTION=false
MVP_ENABLE_PROJECT_FINANCE=false
MVP_ENABLE_PROJECT_SUBSCRIPTIONS=false
MVP_ENABLE_CALENDAR_SYNC=false
MVP_ENABLE_CALENDLY=false
MVP_SIMPLE_CHANGE_APPLY=false
MVP_REQUIRE_MANAGER_APPROVAL=true
MVP_SHOW_VERSION_HISTORY=true
MVP_ENABLE_IMAGE_CONTEXT=true
MVP_ENABLE_IMAGE_VISION_SUMMARY=false
MVP_IMAGE_CONTEXT_MAX_FILE_SIZE_BYTES=10485760
MVP_CONTEXT_ATTACHMENT_MAX_FILE_SIZE_BYTES=26214400
MVP_IMAGE_CONTEXT_ALLOWED_MIME_TYPES=image/png,image/jpeg,image/webp
MVP_CONTEXT_ALLOWED_FILE_MIME_TYPES=application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown
```

## Recommended MVP Deployment Profile

```env
MVP_MODE=true
MVP_EQUAL_PROJECT_ACCESS=true
MVP_ENABLED_COMMUNICATION_PROVIDERS=manual_import,fireflies_ai,slack,clickup,granola,microsoft_teams
MVP_ENABLE_ADVANCED_CONNECTORS=false
MVP_ENABLE_CLIENT_PORTAL=false
MVP_ENABLE_AUDIO_TRANSCRIPTION=false
MVP_ENABLE_PROJECT_FINANCE=false
MVP_ENABLE_PROJECT_SUBSCRIPTIONS=false
MVP_ENABLE_CALENDAR_SYNC=false
MVP_ENABLE_CALENDLY=false
MVP_SIMPLE_CHANGE_APPLY=true
MVP_REQUIRE_MANAGER_APPROVAL=false
MVP_SHOW_VERSION_HISTORY=false
MVP_ENABLE_IMAGE_CONTEXT=true
MVP_ENABLE_IMAGE_VISION_SUMMARY=false
```

Use `.env.mvp.example` for production and `.env.mvp.staging.example` for staging HTTP proof. Both keep `FIREFLIES_READINESS_MODE=manual_only`, `SIGNUP_MODE=invite_only`, `SECURITY_HEADERS_ENABLED=true`, and `RATE_LIMIT_ENABLED=true`; staging relaxes production-only observability/cost/vault/storage validation while preserving security basics.

## Provider Rules

- Product/display providers for MVP: manual transcript import, Fireflies.ai, Slack, ClickUp, Granola, and Microsoft Teams.
- Provider enum values: `manual_import`, `fireflies_ai`, `slack`, `clickup`, `granola`, `microsoft_teams`.
- Slack, ClickUp, Granola, and Microsoft Teams are intentionally allowed in the MVP provider profile. Granola uses API-key polling/sync for read-first meeting evidence; OAuth, webhooks, write actions, and direct truth mutation are not supported. Direct Gmail, Outlook, and WhatsApp Business providers are disabled in MVP mode unless explicitly listed in `MVP_ENABLED_COMMUNICATION_PROVIDERS`.
- Microsoft Teams uses Microsoft Graph OAuth and selected team/channel configuration before sync. It is read-first and does not send Teams messages or mutate Product Brain/Live Doc truth.
- Disabled provider connect/sync/update/webhook attempts return `communication_provider_disabled_in_mvp`.
- WhatsApp screenshots and text exports are manual context/import evidence, not direct `whatsapp_business` provider ingestion in MVP mode.

## Feature Visibility Rules

- Client portal exposure follows `MVP_ENABLE_CLIENT_PORTAL`; tokenized client routes remain filtered if present.
- Finance/cost surfaces follow `MVP_ENABLE_PROJECT_FINANCE`.
- Subscription surfaces follow `MVP_ENABLE_PROJECT_SUBSCRIPTIONS`.
- External calendar sync follows `MVP_ENABLE_CALENDAR_SYNC`.
- Simple manual calendar/meeting/deadline display remains available in MVP mode; recurring meeting-series and external calendar connections are advanced surfaces.
- Calendly exposure follows `MVP_ENABLE_CALENDLY`.
- Version-history routes follow `MVP_SHOW_VERSION_HISTORY`.
- Captioned image/chart/screenshot context follows `MVP_ENABLE_IMAGE_CONTEXT`; AI vision summaries follow `MVP_ENABLE_IMAGE_VISION_SUMMARY` and default off.
- Image/context attachment size and MIME allow lists are controlled by `MVP_IMAGE_CONTEXT_MAX_FILE_SIZE_BYTES`, `MVP_CONTEXT_ATTACHMENT_MAX_FILE_SIZE_BYTES`, `MVP_IMAGE_CONTEXT_ALLOWED_MIME_TYPES`, and `MVP_CONTEXT_ALLOWED_FILE_MIME_TYPES`.
- Audio transcription remains disabled by `MVP_ENABLE_AUDIO_TRANSCRIPTION=false`; Part 5 context upload rejects audio files even when image context is enabled.

## Agent Context Pack Step 1

Feature 11 Step 1 adds project-scoped Agent Context Packs. Packs are derived, citation-backed, token-estimated artifacts available through `/v1/projects/:projectId/agent-context-packs`; they can be created, listed, viewed, refreshed, archived, and soft-deleted. Feature 11 Step 2 exports existing packs as copy-friendly Markdown, Claude, Codex, Cursor, AGENTS.md, JSON, GitHub issue brief, and GitHub PR brief content. It does not execute agents, create MCP tools, store agent runs, call GitHub APIs, mutate Product Brain or Live Doc truth, accept/reject proposals, or rewrite original PRD/SRS bytes. In `mvp-v0`, communication evidence defaults to manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams; export generation and MCP search filter disabled providers again. See `docs/AGENT_CONTEXT_LAYER.md`.
## Feature 11 Step 4 MCP Flags

MVP MCP is enabled in the MVP example/deployment profile for local/team/internal readiness checks. The code default remains disabled unless `MCP_ENABLED=true` is set, and client-facing MCP remains unavailable in MVP.

| Flag | Default | Meaning |
| --- | --- | --- |
| `MCP_ENABLED` | `true` in `.env.mvp.example`; code default `false` | Enables `/v1/mcp` and MCP token creation for MVP local/team readiness. |
| `MCP_MODE` | `local_dev` | `local_dev` or `team_internal` are supported in MVP. `client_safe_future` is rejected. |
| `MCP_ALLOW_CONTROLLED_WRITES` | `false` | Allows only the controlled `orchestra.record_agent_run` write when the token also permits it. Does not enable truth mutation. |
| `MCP_RATE_LIMIT_MAX` | `120` | Process-local MCP calls per token per window. |
| `MCP_RATE_LIMIT_WINDOW_MS` | `60000` | Process-local MCP rate-limit window. |

MCP reads apply `MVP_ENABLED_COMMUNICATION_PROVIDERS`: `manual_import`, `fireflies_ai`, `slack`, `clickup`, `granola`, and `microsoft_teams` are allowed by default; Gmail/Outlook/WhatsApp are excluded unless explicitly enabled.

## Feature 12 Step 1 Agent File Provider Gating

Product Brain Agent Files use the existing MVP provider gating. No new Feature 12 env flag is required. `MVP_ENABLED_COMMUNICATION_PROVIDERS` defaults to `manual_import`, `fireflies_ai`, `slack`, `clickup`, `granola`, and `microsoft_teams`; Gmail, Outlook, and WhatsApp Business are excluded from generated file source selection, source refs, citations, openTargets, and Markdown content unless explicitly enabled.
## Agent Quality and Drift

Step 5 runs inside the existing MVP profile. Hidden communication providers remain excluded unless their existing MVP flags explicitly enable them. Reviews flag Gmail/Outlook/WhatsApp exposure as possible MVP-mode violations when disabled. No new flag enables auto-fix, auto-merge, automatic PR diff analysis, Product Brain mutation, or Live Doc mutation.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import`, `fireflies_ai`, `slack`, `clickup`, or `granola`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript/task evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Slack, ClickUp, Granola, and Microsoft Teams are read-first MVP evidence providers; Gmail/Outlook/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.
