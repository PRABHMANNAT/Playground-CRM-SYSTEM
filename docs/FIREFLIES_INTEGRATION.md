# Fireflies.ai Integration

This document is the canonical handoff for the Fireflies.ai meeting transcript connector.

Fireflies.ai is part of Orchestra's communication layer. It is not a separate source of Product Brain truth. A transcript is original communication evidence. It can create message/thread insights and reviewable proposals, but only manager acceptance can update current Product Brain truth.

## Runtime Status

Implemented provider enum: `fireflies_ai`

Implemented paths:

- Manual completed-transcript import through `POST /v1/projects/:projectId/communications/import`.
- Fireflies GraphQL pull sync when `FIREFLIES_READINESS_MODE=api` or `api_and_webhook` and `FIREFLIES_API_KEY` are configured.
- Signed webhook verification at `POST /v1/webhooks/fireflies`.
- Timestamped speaker-segment chunk indexing for internal retrieval and Socrates provenance.
- Client-safe exclusion of raw transcript internals.
- Provider-specific smoke diagnostics through `npm run smoke:connectors:fireflies:dry-run` and `npm run smoke:connectors:fireflies:mock`.

Not proven in this repo:

- Live Fireflies API launch proof. No real Fireflies credentials or `npm run smoke:connectors:fireflies:http` report were run during the local audit.
- Provider-side delete/update stream detection beyond configured backfill-window re-fetching.
- OAuth, audio upload, and realtime transcription. The implemented mode uses server-side API-key auth.

Official API discovery is recorded in [FIREFLIES_API_DISCOVERY.md](FIREFLIES_API_DISCOVERY.md).

## Environment

Use these variables exactly as documented in `.env.example`:

```env
FIREFLIES_READINESS_MODE=manual_only
FIREFLIES_API_BASE_URL=https://api.fireflies.ai/graphql
FIREFLIES_API_KEY=
FIREFLIES_WEBHOOK_SECRET=
FIREFLIES_SYNC_BATCH_SIZE=50
FIREFLIES_SYNC_MAX_BACKFILL_DAYS=30
FIREFLIES_SYNC_TIMEOUT_MS=30000
FIREFLIES_ALLOW_RECORDING_URLS=false
FIREFLIES_ALLOW_TRANSCRIPT_PROVIDER_URLS=false
FIREFLIES_SMOKE_BASE_URL=
FIREFLIES_SMOKE_MANAGER_EMAIL=
FIREFLIES_SMOKE_MANAGER_PASSWORD=
FIREFLIES_SMOKE_PROJECT_ID=
FIREFLIES_SMOKE_TRANSCRIPT_ID=
FIREFLIES_SMOKE_EXPECT_LIVE_API=false
FIREFLIES_SMOKE_EXPECT_WEBHOOK=false
FIREFLIES_SMOKE_KEEP_DATA=false
```

Readiness modes:

- `disabled`: Fireflies is unavailable.
- `manual_only`: managers can import completed transcripts without live Fireflies credentials.
- `api`: GraphQL transcript sync is enabled and requires `FIREFLIES_API_KEY`.
- `webhook`: signed event delivery is verified, but transcript details are not fetched unless API mode is also enabled.
- `api_and_webhook`: signed webhook events enqueue targeted API sync.

Secrets:

- `FIREFLIES_API_KEY` and `FIREFLIES_WEBHOOK_SECRET` are deployment secrets.
- Fireflies credentials must enter only through env/provider adapter code and `CredentialVault`.
- Fireflies credentials must not appear in Prisma JSON, API DTOs, sync-run errors, job payloads, logs, docs, or generated reports.

URL retention:

- Keep `FIREFLIES_ALLOW_RECORDING_URLS=false` and `FIREFLIES_ALLOW_TRANSCRIPT_PROVIDER_URLS=false` unless a production retention/security review approves internal-only URL storage.
- Provider URLs and recording URLs must never appear in client-safe responses.

## Manual Transcript Import

Managers can import a completed transcript with:

`POST /v1/projects/:projectId/communications/import`

Use `provider="fireflies_ai"` and include:

- `meeting.providerTranscriptId`
- `meeting.title`
- `meeting.startedAt`
- `meeting.participants`
- optional `summary`
- optional `actionItems`
- `segments[]` with speaker/timestamp/text fields

Import behavior:

- One `CommunicationThread` is created or reused per transcript with provider thread id `fireflies:transcript:<providerTranscriptId>`.
- One full transcript `CommunicationMessage` is created or reused with provider message id `fireflies:transcript:<providerTranscriptId>:full`.
- Segments become timestamped `communication_message_chunks` after indexing.
- Reimporting the same transcript is idempotent.
- Changed transcript bodies create `communication_message_revisions` before current body update.
- Import enqueues indexing/classification/dashboard refresh.
- Import does not create accepted Product Brain truth.

Segment chunk metadata includes:

```json
{
  "speakerName": "Sarah Client",
  "speakerEmail": "sarah@example.com",
  "startMs": 724000,
  "endMs": 741000,
  "segmentIndex": 0,
  "transcriptId": "ff_transcript_123",
  "meetingTitle": "Client Kickoff"
}
```

Speaker names/emails are internal communication evidence. They are not client-safe.

## Live API Sync

Fireflies live sync uses GraphQL at `FIREFLIES_API_BASE_URL` with `Authorization: Bearer <FIREFLIES_API_KEY>`.

Sync behavior:

- Lists transcripts with `fromDate`, `toDate`, `limit`, and `skip`.
- Uses `FIREFLIES_SYNC_BATCH_SIZE` as both the Fireflies list page size and the maximum transcript-detail fan-out per sync run.
- Fetches transcript details with bounded concurrency before normalization; later sync runs continue from persisted cursor state.
- Stores completed-window cursor state as `lastSeenDateString` and same-date `lastSeenTranscriptIds`.
- Advances pull/backfill cursor only after persistence succeeds. If a Fireflies page may contain more unprocessed transcripts, the sync persists a `firefliesContinuation` cursor with the original date window and next `skip` offset, reports `hasMore=true`, and continues on a later run without skipping evidence.
- Targeted webhook syncs do not advance the pull/backfill cursor.
- Retries provider rate limits through the shared communication sync retry policy.
- Redacts provider errors before persistence.

Limitations:

- Fireflies docs used by this implementation do not expose a durable delete/update feed. Edited/deleted-provider-state handling is limited to the configured backfill window and any future supported admin/provider events.
- Live API sync is not part of baseline backend launch proof unless real Fireflies credentials and provider smoke are configured.

## Webhooks

Endpoint:

`POST /v1/webhooks/fireflies`

Webhook behavior:

- Public route protected by Fireflies `X-Hub-Signature` HMAC-SHA256 verification using `FIREFLIES_WEBHOOK_SECRET`.
- Signature verification uses the raw request body. Missing raw body is rejected instead of rebuilding JSON for verification.
- Accepts completed transcript event types implemented by the provider adapter.
- Dedupes by provider event id through `provider_webhook_events`.
- Treats processed events as final duplicates; queued/failed events can be retried so transient enqueue failures do not drop provider retries. Fireflies API-sync webhooks remain queued after enqueue, then the sync job marks the provider event processed only after targeted sync succeeds.
- Enqueues targeted sync only when the Fireflies event is explicitly scoped to one active connector, for example through the webhook URL query `?connectorId=<communicationConnectorId>`. Unscoped or unknown connector deliveries are verified, ignored safely, and never imported into unrelated projects.
- Does not ingest raw transcript bodies inline.
- In `api_and_webhook` mode, enqueues targeted `sync_communication_connector` work.
- In `webhook` mode, verifies and records delivery but does not fetch transcript details because API mode is not enabled.

## Truth Policy

Fireflies evidence never bypasses Orchestra's truth gate.

Not truth:

- raw transcripts
- Fireflies summaries
- Fireflies action items
- messages
- message insights
- thread insights
- needs-review proposals

Truth only changes when:

1. A manager reviews the insight/proposal.
2. The manager accepts a proposal.
3. The accepted proposal creates a newer Product Brain version.
4. Provenance links preserve transcript/thread/message/chunk evidence.

Meeting classifier behavior should remain conservative:

- Brainstorming, maybe-language, and vague discussion stay informational.
- Action items stay `action_needed` unless separately accepted through review.
- Blockers/risks are pressure signals, not truth.
- Explicit approvals, final decisions, and requirement changes can become reviewable proposal candidates.

## Socrates And RAG

Internal Socrates can use Fireflies transcript chunks as communication evidence.

Expected citation label:

`Client Kickoff — Sarah Client — 00:12:04-00:12:21`

Expected internal open target:

```json
{
  "targetType": "message",
  "targetRef": {
    "messageId": "<uuid>",
    "threadId": "<uuid>",
    "highlightChunkId": "<uuid>"
  }
}
```

Rules:

- Current-truth questions should prefer accepted Product Brain/accepted changes over raw transcript evidence.
- Provenance/origin questions may cite the original transcript segment.
- Provider-deleted messages are excluded from normal retrieval.
- Client-safe Socrates must exclude Fireflies transcript chunks and message/thread open targets.

## Viewer, Live Doc, And Dashboard

Internal viewer/provenance behavior:

- Accepted Fireflies-derived changes can appear as accepted-change overlays through the existing proposal acceptance flow.
- Internal provenance may show meeting title, speaker, timestamp range, excerpt, linked message/thread, accepted proposal, affected document section, and affected brain node where available.
- Original document text and original transcript evidence remain preserved.

Client-safe behavior:

- Client-safe viewer/provenance can show safe accepted summaries only.
- Client-safe surfaces must not expose transcript raw text, speaker identities, transcript ids, Fireflies URLs, recording URLs, message ids, thread ids, provider refs, connector metadata, or raw proposal internals.

Dashboard behavior:

- Fireflies imports/syncs feed the existing communication summary/read-model paths.
- Transcript-derived blockers, risks, action items, and reviewable proposals can contribute pressure/freshness.
- Fireflies summaries do not become dashboard truth.

## Roles

Manager:

- connect/configure Fireflies connector modes
- import completed transcripts
- sync/revoke connector where enabled
- view internal transcript evidence
- classify/ignore insights
- create, accept, or reject proposals

Dev:

- may read internal communication evidence where project communication read access allows
- cannot connect/sync/revoke/import/classify/review/accept Fireflies evidence unless manager-only policy changes in code

Client:

- cannot access internal Fireflies communication routes
- cannot see raw transcripts, speaker identities, transcript ids, provider URLs, recording URLs, connector metadata, internal message/thread ids, or raw proposal internals
- can see only safe accepted summaries if shared through client-safe projections

## Tests And Evals

Relevant coverage:

- `tests/communication-providers.test.ts`
- `tests/communications-service.test.ts`
- `tests/communications-schemas.test.ts`
- `tests/client-view.test.ts`
- `tests/fireflies-connector-smoke.test.ts`
- `tests/launch_gate_communication_truth.e2e.test.ts`
- `evals/message_intelligence/false_positive_guard.jsonl`
- `evals/message_intelligence/proposal_generation.jsonl`
- `evals/socrates/communication_origin.jsonl`
- `evals/socrates/role_safety.jsonl`

Run:

```powershell
npm test
npm run eval:messages
npm run eval:socrates
npm run eval:all
npm run smoke:backend:dry-run
npm run smoke:backend:mock
npm run smoke:connectors:fireflies:dry-run
npm run smoke:connectors:fireflies:mock
```

Dry-run, mock, and shallow HTTP diagnostics are not live Fireflies launch proof. Live provider proof requires `npm run smoke:connectors:fireflies:http` with real backend infrastructure, manager smoke credentials, Fireflies API readiness configured, and a report whose full-proof checklist is exercised before `canBeUsedForFirefliesLaunchProof=true`.

## Troubleshooting

Missing transcript citation:

- Confirm message indexing created `communication_message_chunks`.
- Confirm the question is not in `client_view`.
- Confirm the message is not provider-deleted.
- Confirm the transcript segment text is present and has timestamp metadata.

Aggressive proposal creation:

- Check message-intelligence evals for maybe-language and action-item false positives.
- Confirm backend truth policy still blocks insight-only types from proposal creation.

Client leak concern:

- Search serialized client payloads for `fireflies_ai`, transcript ids, `threadId`, `messageId`, speaker names/emails, `app.fireflies.ai`, and recording URLs.
- Run client-safe Socrates and client-view tests before release.

Live sync issue:

- Check readiness for missing `FIREFLIES_API_KEY`.
- Check sync-run sanitized error.
- Confirm API mode is enabled; webhook-only mode does not fetch transcript details.
