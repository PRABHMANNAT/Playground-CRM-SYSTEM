# Feature 5: Communication Layer (C1 + C2 + C3 + C4 + C5)

## Part 3 Communication Evidence Rules

Original communication messages remain immutable evidence. Provider-deleted messages are soft-deleted and cannot be cited or opened by Socrates. Communication insights and needs-review proposals are not current truth; only accepted manager-reviewed proposals may be cited as truth and propagated into Product Brain, LiveDoc, Viewer overlays, and Dashboard freshness.

## Part 4 Message-Intelligence Quality Gate

Feature 5 now has a deterministic release gate for communication/message intelligence. The harness uses strict case schemas, golden synthetic project fixtures, and real message/thread/proposal services to score:

- insight type correctness
- proposal creation correctness
- decision creation correctness
- false-positive resistance
- affected-ref correctness
- invalid-ref handling
- uncertainty preservation
- duplicate/supersession behavior
- truth-gating correctness

Blocking categories are:
- `false_positive`
- `real_requirement_change`
- `decision_approval`
- `blocker_risk_action`
- `ambiguous_chat`
- `duplicate_supersession`
- `invalid_ref`

The gate fails if false positives, unsafe proposal creation, invalid affected refs, or truth-gating violations occur.

## Purpose

Feature 5 turns external project communication into immutable, provider-agnostic project evidence, then layers conservative AI interpretation and manager-reviewed truth updates on top of that evidence.

Fireflies.ai provider details are maintained in [FIREFLIES_INTEGRATION.md](FIREFLIES_INTEGRATION.md). That document is the handoff for Fireflies env modes, manual transcript import, GraphQL sync, webhook verification, timestamped segment metadata, client-safe exclusions, and deferred live-provider risks.

## Completed builds

- `C1`: connector and ingestion foundation
- `C2`: insight classification, impact resolution, review queue, and communication-driven proposal generation
- `C3`: production-safe credential vault, Slack OAuth/sync/webhooks, and Gmail OAuth/polling sync
- `C4`: Outlook + Microsoft Teams connectors, WhatsApp Business inbound/webhook support, sync locking, retry/backoff, observability, and dashboard communication summary integration
- `C5`: Fireflies.ai completed meeting transcript connector, manual transcript import, GraphQL pull sync when configured, signed webhook enqueue, timestamped speaker-segment chunks, and meeting-specific truth-governance rules
- `Day 4 hardening`: conservative communication truth policy, no fallback ref hydration, same-body insight history preservation, all thread source-message links, and dashboard refresh on review-pressure changes
- `Day 5 hardening`: heuristic classifier fallbacks now require lexical grounding before nominating resolver candidate refs, and filtered communication timelines scan a bounded candidate window so proposal/decision/blocker filters do not under-return sparse matches.
- `Second-pass audit hardening`: fallback grounding now ignores generic product/action tokens such as client/user/settings/update/change before nominating affected refs, and provider sync failure strings are redacted before they are persisted to sync runs, connector `lastError`, job runs, or audit payloads.

## What the current implementation covers

- provider-agnostic connectors and sync runs
- manual import for normalized threads/messages
- managed-reference, encrypted-file, or in-memory credential vaulting behind `CredentialVault`; production requires managed references
- one-time OAuth state verification
- Slack OAuth callback handling
- verified Slack webhook handling
- Slack history + replies sync
- Gmail OAuth callback handling
- Gmail polling/incremental sync
- Outlook OAuth callback handling through Microsoft identity
- Outlook message sync through Microsoft Graph
- Microsoft Teams OAuth callback handling through Microsoft identity
- Microsoft Teams channel + reply sync through Microsoft Graph
- WhatsApp Business webhook challenge/signature verification and inbound normalization
- Fireflies.ai completed transcript import through the existing communication import route
- Fireflies.ai GraphQL transcript sync and HMAC-verified webhook handling; signed webhooks enqueue transcript sync only when API mode is enabled
- immutable normalized messages plus revision history for edits
- attachment metadata capture
- provider-aware message chunking and embeddings
- timeline, thread, and message evidence APIs
- message insight classification
- optional thread insight classification
- product-aware impact resolution against current Product Brain, graph nodes, doc sections, accepted changes, and accepted decisions
- conservative generation of reviewable `spec_change_proposals` only when backend truth policy confirms strong evidence
- open decision candidate generation
- dedupe / supersession handling
- manager review routes
- preservation of provenance into Product Brain, Viewer, Socrates, and Dashboard
- provider sync runtime locking
- provider rate-limit retry/backoff handling
- dashboard communication summary contribution

## What it does not do yet

- Gmail push/watch webhook ingestion
- Outlook/Teams subscription lifecycle automation beyond provider-ready callback/webhook handling
- outbound messaging
- CRM/helpdesk workflows
- automatic acceptance of truth changes
- client-visible communication intelligence
- WhatsApp outbound send/reply
- Fireflies provider-side delete/update feed beyond the configured backfill window; Fireflies API docs do not currently expose a delete event stream used by this implementation

## Core invariants

- messages remain immutable source evidence
- edited provider messages create `communication_message_revisions`
- provider deletes do not delete evidence; they mark `isDeletedByProvider`
- insights are machine-derived and never count as accepted truth
- only manager acceptance of a proposal updates Product Brain
- accepted communication-derived truth changes still flow through the existing `apply_accepted_change` path
- raw OAuth tokens never live in Prisma rows
- Fireflies API keys and webhook secrets never live in Prisma rows, DTOs, logs, sync runs, or job payloads
- clients are blocked from internal communication, insights, and review queues
- provider sync is connector-locked and retry-safe

## Main schema objects

Connector/evidence objects:

- `communication_connectors`
- `communication_sync_runs`
- `oauth_states`
- `provider_webhook_events`
- `communication_threads`
- `communication_messages`
- `communication_message_revisions`
- `communication_attachments`
- `communication_message_chunks`

Intelligence/governance objects:

- `message_insights`
- `thread_insights`
- `spec_change_proposals`
- `spec_change_links`
- `decision_records`

## Main routes

Connector/OAuth/webhook:

- `GET /v1/projects/:projectId/connectors`
- `GET /v1/projects/:projectId/connectors/:connectorId`
- `PATCH /v1/projects/:projectId/connectors/:connectorId`
- `POST /v1/projects/:projectId/connectors/:provider/connect`
- `GET /v1/oauth/slack/callback`
- `GET /v1/oauth/google/callback`
- `GET /v1/oauth/microsoft/callback`
- `POST /v1/webhooks/slack`
- `POST /v1/webhooks/outlook`
- `POST /v1/webhooks/teams`
- `GET /v1/webhooks/whatsapp-business`
- `POST /v1/webhooks/whatsapp-business`
- `POST /v1/webhooks/fireflies`
- `POST /v1/projects/:projectId/connectors/:connectorId/sync`
- `POST /v1/projects/:projectId/connectors/:connectorId/revoke`
- `GET /v1/projects/:projectId/connectors/:connectorId/sync-runs`

Evidence/timeline:

- `POST /v1/projects/:projectId/communications/import`
- `GET /v1/projects/:projectId/communications/timeline`
- `GET /v1/projects/:projectId/threads`
- `GET /v1/projects/:projectId/threads/:threadId`
- `GET /v1/projects/:projectId/messages/:messageId`

Intelligence/review:

- `GET /v1/projects/:projectId/message-insights`
- `GET /v1/projects/:projectId/message-insights/:insightId`
- `POST /v1/projects/:projectId/message-insights/:insightId/ignore`
- `POST /v1/projects/:projectId/message-insights/:insightId/create-proposal`
- `POST /v1/projects/:projectId/messages/:messageId/classify`
- `POST /v1/projects/:projectId/threads/:threadId/classify`
- `GET /v1/projects/:projectId/communication-review`

## High-level flows

### C1 ingestion flow

1. A manager imports normalized thread/message payloads through `manual_import`.
2. The system creates or reuses a project `manual_import` connector.
3. Threads upsert by `(connectorId, providerThreadId)`.
4. Messages upsert by `(connectorId, providerMessageId)`.
5. If the body changed, the previous message body is copied to `communication_message_revisions`.
6. Attachment metadata is stored.
7. Message indexing jobs chunk and embed the message.
8. Dashboard refresh is enqueued.

### C2 classification and proposal flow

1. Message indexing completion enqueues `classify_message_insight`.
2. The impact resolver builds a targeted context pack from nearby messages, accepted Product Brain, likely sections/nodes, accepted changes, accepted decisions, and unresolved proposals.
3. The generation provider returns a strict-schema insight.
4. Affected refs are validated against the resolver candidate set; invalid refs are dropped and confidence is degraded.
5. The backend truth policy recomputes `shouldCreateProposal`, `shouldCreateDecision`, and `proposalType`; model booleans are hints only.
6. Threshold-satisfying truth-affecting insights enqueue `generate_change_proposal_from_insight`.
7. Dedupe/supersession prevents proposal spam by source message, affected refs, and decision statement overlap.
8. Managers still accept/reject through the existing change workflow.

### C3 Slack/Gmail provider flow

1. A manager starts Slack or Gmail connect.
2. Orchestra creates a short-lived, one-time OAuth state row.
3. The provider adapter returns an OAuth URL containing the signed state.
4. The callback verifies the state, exchanges the code, and stores credentials through `CredentialVault`.
5. The connector is moved to `connected`.
6. An initial `backfill` sync is enqueued.

### C4 Microsoft provider flow

1. A manager starts `outlook` or `microsoft_teams` connect.
2. Orchestra creates signed one-time OAuth state and redirects to Microsoft identity.
3. `/v1/oauth/microsoft/callback` verifies state and dispatches to the correct provider from the state payload.
4. Credentials are stored only through `CredentialVault`.
5. A connector is created or updated and initial backfill sync is enqueued.
6. Outlook sync normalizes email threads/messages and metadata-only attachments.
7. Teams sync normalizes channel roots and replies into shared thread/message models.

### C4 WhatsApp inbound flow

1. A manager creates or reuses a `whatsapp_business` connector.
2. Meta verifies the webhook challenge through `GET /v1/webhooks/whatsapp-business`.
3. Inbound POST payloads are signature-verified when `WHATSAPP_APP_SECRET` is configured.
4. Status-only events are ignored as user-message evidence.
5. Inbound text/media metadata normalizes into shared thread/message rows.
6. Existing indexing/classification/proposal flows continue on top of the normalized evidence.

### C5 Fireflies.ai meeting transcript flow

1. A manager imports a completed Fireflies transcript through `POST /v1/projects/:projectId/communications/import` with `provider="fireflies_ai"`, or a configured `api_and_webhook` Fireflies webhook enqueues targeted sync.
2. Orchestra creates or reuses a Fireflies connector and stores any live API key only through `CredentialVault`.
3. The transcript normalizes into one `communication_thread`, one full transcript `communication_message`, and timestamped `communication_message_chunks` for speaker segments.
4. Fireflies summaries and action items are stored as `rawMetadataJson.fireflies.aiGenerated.notTruth=true`; they are evidence signals, not accepted truth.
5. Provider URLs and recording URLs are suppressed by default and never appear in client-safe DTOs.
6. Indexing/classification/dashboard refresh jobs continue through the existing communication pipeline.
7. Strong transcript evidence may create a needs-review proposal, but only manager acceptance can create a newer Product Brain version.
8. Socrates provenance can cite exact internal transcript segments after backend target validation; client-safe routes exclude raw Fireflies transcript chunks and speaker/provider internals.

## Authorization

- manager:
  - full connector management
  - OAuth connect/revoke
  - manual import
  - sync/revoke
  - classify message/thread
  - ignore insights
  - create communication-derived proposals
  - full read access
- dev:
  - read-only timeline/thread/message access
  - read-only insight/review queue access
  - no connector management
  - no truth-changing actions
- client:
  - blocked from internal communication routes, insights, and review

## Jobs

- `sync_communication_connector`
- `index_communication_message`
- `classify_message_insight`
- `classify_thread_insight`
- `generate_change_proposal_from_insight`

## Connector security

- `CredentialVault` is the only storage path for live provider credentials
- development/test may use `memory` mode
- production requires `managed_reference` mode; local encrypted files are dev/pilot-only
- connector update config is metadata-only; token/secret/credential/password/API-key/authorization/private-key/signing-key fields and obvious OAuth/Bearer token values are rejected before Prisma persistence
- OAuth state is HMAC-signed, one-time-use, and expires quickly
- Slack webhook verification uses signed raw-body validation
- Gmail is currently implemented with safe polling/manual sync instead of push notifications
- Outlook and Teams are implemented through Microsoft Graph using the shared Microsoft OAuth callback route
- WhatsApp Business is inbound/webhook-first and can be readiness-gated with `WHATSAPP_READINESS_MODE`
- connector sync jobs reject revoked connectors, suppress duplicate active syncs, retry provider sync on rate limits, and update dashboard communication summary after connect/import/revoke/sync flows

## Integration points

- Feature 1:
  - communication-generated proposals still use `spec_change_links`
  - acceptance still creates new current Product Brain versions
- Feature 2:
  - Socrates continues retrieving `communication_message_chunks`
  - accepted communication-driven proposals affect current-truth answers through Product Brain
- Feature 3:
  - thread/message routes remain the evidence surface for communication provenance
  - linked document open-targets remain valid
- Feature 4:
  - connector/import/proposal creation and proposal acceptance refresh dashboard snapshots
  - dashboard snapshots now include communication provider counts, sync freshness, blockers, contradictions, and review pressure

## File map

- `src/modules/communications/communications.service.ts`
- `src/modules/communications/communications.routes.ts`
- `src/modules/communications/connectors.service.ts`
- `src/modules/communications/sync.service.ts`
- `src/modules/communications/timeline.service.ts`
- `src/modules/communications/message-ingestion.service.ts`
- `src/modules/communications/message-indexing.service.ts`
- `src/modules/communications/message-insights.service.ts`
- `src/modules/communications/thread-insights.service.ts`
- `src/modules/communications/communication-truth-policy.ts`
- `src/modules/communications/impact-resolver.service.ts`
- `src/modules/communications/communication-proposals.service.ts`
- `src/modules/communications/insight-classifier.prompt.ts`
- `src/modules/communications/providers/slack.provider.ts`
- `src/modules/communications/providers/gmail.provider.ts`
- `src/modules/communications/providers/outlook.provider.ts`
- `src/modules/communications/providers/teams.provider.ts`
- `src/modules/communications/providers/whatsapp-business.provider.ts`
- `src/lib/communications/credential-vault.ts`
- `src/lib/communications/oauth-state.ts`
- `src/lib/communications/microsoft-graph.ts`
- `src/lib/communications/provider-http.ts`

## Testing status

The repo now includes coverage for:

- manual import idempotency
- revision creation on message edits
- attachment metadata
- message indexing and classification enqueue
- message insight classification thresholds
- no blind auto-hydration of affected refs; fallback nominations require lexical grounding, generic-token filtering, and backend validation
- same-body/same-thread-state insight history preservation
- blocker insight no-proposal behavior
- dedupe/supersession against existing proposals
- thread-derived proposal source-message preservation
- dashboard refresh after ignored insight
- Slack OAuth callback normalization
- Slack history/replies sync fixtures
- Slack webhook signature verification
- Gmail OAuth/token refresh and polling sync fixtures
- Gmail HTML cleanup and attachment metadata extraction
- Outlook OAuth callback and Graph sync fixtures
- Teams Graph sync fixtures
- WhatsApp challenge and inbound webhook fixtures
- OAuth callback connector bootstrap and initial backfill enqueue
- duplicate active sync reuse
- runtime connector lock handling
- provider rate-limit retry/backoff
- route-level callback/webhook contracts
- filtered timeline pagination for sparse proposal/decision/blocker/insight filters

## Automated evaluation harness

Feature 5 now has a deterministic automated evaluation harness for communication intelligence under `evals/message_intelligence/`.

Primary commands:

- `npm run eval:messages`
- `npm run eval:all`

The harness runs the real message/thread insight services against seeded Orchestra fixture worlds and scores deterministic dimensions for:

- insight type correctness
- proposal creation thresholds
- decision candidate behavior
- false-positive resistance
- affected-ref grounding
- uncertainty preservation

Implemented message-intelligence eval categories and case counts:

- `false_positive` — 50 materialized Part 4 cases
- `real_requirement_change` — 40 materialized Part 4 cases
- `decision_approval` — 30 materialized Part 4 cases
- `blocker_risk_action` — 30 materialized Part 4 cases
- `ambiguous_chat` — 30 materialized Part 4 cases
- `duplicate_supersession` — 20 materialized Part 4 cases
- `invalid_ref` — 20 materialized Part 4 cases
- legacy `classification`, `false_positive_guard`, `proposal_generation`, and `decision_candidate` JSONL cases still run as extra regressions

Current total: 262 message-intelligence cases. Target-count cases are committed under `docs/fixtures/evals/golden_projects/*/expected_message_intelligence.jsonl` and must carry unique `materialityKey` values.

The runner writes JSON and Markdown reports to `evals/outputs/`.

## Current documentation references

The active communication-layer contract is documented here and in `COMMUNICATION_CONNECTORS_RUNBOOK.md`, `API_SPEC.md`, `FRONTEND_CONTRACT.md`, `ROLE_CAPABILITIES.md`, and generated `schema.md`. Historical C1-C4 build notes were removed from the active tree so launch owners do not confuse implementation history with the current runtime contract.

## Audit Notes — 2026-04-21

Full adversarial production audit of the communication layer C1–C4. The following bugs were found and fixed:

### Bug C1 (HIGH) — Soft-deleted messages in hybrid retrieval
`src/lib/retrieval/hybrid.ts` `retrieveMessages()` did not filter `isDeletedByProvider = true` messages.
Fixed by adding `isDeletedByProvider: false` to the Prisma `findMany` and `AND cm.is_deleted_by_provider = false` to the raw SQL chunk query.

### Bug C2 (MEDIUM) — `needsReviewCount` used wrong predicate
`src/modules/dashboard/service.ts` `buildCommunicationSummary()` counted any insight without a `generatedProposalId` as "needing review", which incorrectly inflated counts for `converted_to_proposal` insights and any status. Fixed by filtering on `status === "detected"` only. Also added `status: true` to both insight select queries.

### Bug C3 (HIGH — security) — `.vault/` not in `.gitignore`
The encrypted credential vault writes to `.vault/connectors/`. This directory was missing from `.gitignore`. Added `.vault/` entry.

### Schema confirmed clean — no migration needed
- All 9 communication enums present and correct
- All 11 communication models present with correct constraints and indexes
- Migrations 0008 (C1 foundation) and 0009 (C2 intelligence) confirmed
- C3/C4 added no schema migrations (code-only changes) — correct per spec

### Provider implementation status confirmed
- MVP mode exposes `manual_import`, `fireflies_ai`, `slack`, `clickup`, `granola`, and `microsoft_teams` by default; Gmail, Outlook, and WhatsApp Business remain gated by `communication_provider_disabled_in_mvp` unless explicitly enabled.
- manual_import: full
- Slack: OAuth + sync + webhook — full
- Gmail: OAuth + polling sync — full (push/watch deferred)
- Outlook: OAuth + delta/backfill sync + webhook — full
- Teams: OAuth + channel sync + webhook — full
- WhatsApp: webhook-first with readiness gate — full
- Fireflies.ai: manual transcript import full; GraphQL sync and signed webhook handling full when `FIREFLIES_*` env readiness is configured

### False positive identified (Bug C4)
The plan identified `includeBotMessages` config as unenforced in Slack sync. On audit, `shouldIncludeMessage()` already correctly filters `bot_message` subtype and `bot_id` presence in both the main history loop and reply loop. No fix required.

### Intentionally deferred items (confirmed not bugs)
- Gmail push/watch webhook delivery
- Provider-side revoke() for Slack, Gmail, Outlook, Teams, WhatsApp; Fireflies.ai uses local/vault revoke because V1 uses server-side API-key credentials
- Outbound send/reply for any provider
- Outlook/Teams subscription renewal lifecycle automation
- WhatsApp media download (ephemeral URLs)
- Attachment extraction/OCR

### Tests added
- `tests/socrates-hybrid.test.ts`: soft-deleted messages excluded from indexing and chunk queries
- `tests/dashboard-service.test.ts`: `needsReviewCount` counts only `detected` insights, not `converted_to_proposal` or `converted_to_decision`
- `tests/communication-providers.test.ts`: Slack bot messages filtered when `includeBotMessages: false`

## Launch-Gate Loop — 2026-04-21

`tests/launch_gate_communication_truth.e2e.test.ts` proves the full end-to-end loop.

**LAUNCH LOOP PROVEN: YES**

Feature 5 integration confirmed across all 10 stages:
- Stage C: `ingestNormalizedBatch()` creates thread + message with `isDeletedByProvider: false`
- Stage D: `classifyMessage()` produces `requirement_change` insight with `affectedRefs` pointing at the seeded section and brain node
- Stage E: `autoCreateProposal()` creates proposal with `sourceMessageCount: 1` and all 4 link types (message/source, thread/evidence, document_section/affected, brain_node/affected)
- Stage F security: dev user `accept()` is correctly rejected with 403
- Stage F: manager `accept()` passes all three provenance validations (`sourceMessageCount > 0`, document_section link, brain_node link) and marks proposal accepted
- Stage G: `applyAcceptedProposal()` generates brain v2, supersedes v1, sets `acceptedBrainVersionId`
- Stage G immutability: original document section text is unchanged
- Stage H: `getViewerPayload()` returns `changeMarkers` on the affected section with `changeProposalId` set
- Stage I: `hybridRetrieve()` with `includeCommunications: true` returns the ingested message with `sourceType: "communication_message"`
- Stage J: `getProjectDashboard()` shows `acceptedRecentCount > 0`, `brain.latestVersionId = brainV2Id`, `brain.freshnessState = "current"`
# Part 5 AI Ops Update

Message and thread intelligence now records redacted AI telemetry for classifier model/tier, prompt/evidence/output token estimates, estimated cost, latency, invalid affected refs dropped, confidence before and after backend truth policy, proposal/decision model suggestions, backend truth-policy decisions, schema repair attempts, fallback usage, and duplicate/supersession outcome. Classification job caps are enforced through the shared AI limiter, using Redis in production when `REDIS_URL` is configured. These fields are used by message eval gates and do not allow AI insights to become accepted truth without the existing review/acceptance path.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import` or `fireflies_ai`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Slack and ClickUp are read-first MVP evidence providers; Gmail/Outlook/Teams/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.
