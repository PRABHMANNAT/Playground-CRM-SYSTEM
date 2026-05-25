# Communication Connectors Runbook

## Part 3 Accepted Communication Update Proof

After a communication-derived proposal is accepted, verify the `apply_accepted_change` job creates a new accepted Product Brain version, triggers LiveDoc regeneration, refreshes dashboard freshness/review pressure, and invalidates Socrates suggestions. Provider-deleted messages remain soft-deleted evidence and must not be returned as Socrates citations or message open targets.

## Backend launch-loop smoke and manual import

Manual import is the Day 6 pilot fallback used by `npm run smoke:backend:http`.

The smoke posts `scripts/smoke/fixtures/manual-import-requirement-change.json` to `/v1/projects/:projectId/communications/import`, then verifies timeline/thread/message reads, message classification, review queue visibility, proposal creation, proposal acceptance, dashboard refresh, Socrates provenance, and client/internal leak denial.

Provider credentials are not required for the manual import smoke. Live provider smoke remains separate and requires provider-specific readiness gates and credentials.
## Scope

This runbook covers the currently implemented production connector paths in Orchestra:

- Slack
- Gmail
- Outlook
- Microsoft Teams
- WhatsApp Business inbound
- Fireflies.ai completed meeting transcripts
- ClickUp read-first task/comment/work-status evidence
- manual import

It focuses on setup, callback/webhook routing, sync troubleshooting, revocation, and safe backfills.

## Required environment

Slack:
- `SLACK_CLIENT_ID`
- `SLACK_CLIENT_SECRET`
- `SLACK_SIGNING_SECRET`
- `SLACK_REDIRECT_URI`
- `SLACK_CONNECTOR_ENABLED=true`
- `SLACK_WEBHOOKS_ENABLED=true`
- `SLACK_BACKFILL_ENABLED=true`
- `SLACK_SCOPES=channels:read,channels:history,groups:read,groups:history`
- `SLACK_SYNC_BATCH_SIZE`
- `SLACK_MAX_BACKFILL_DAYS`
- `SLACK_INCLUDE_PRIVATE_CHANNELS_DEFAULT=false`
- `SLACK_INCLUDE_DMS_DEFAULT=false`
- `SLACK_INCLUDE_BOT_MESSAGES_DEFAULT=false`
- `SLACK_FILE_INGESTION_ENABLED=false`
- `SLACK_WRITE_ACTIONS_ENABLED=false`

Google:
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI`

Microsoft:
- `MICROSOFT_CLIENT_ID`
- `MICROSOFT_CLIENT_SECRET`
- `MICROSOFT_REDIRECT_URI`
- `MICROSOFT_TENANT_ID`

Connector security:
- `CONNECTOR_CREDENTIAL_VAULT_MODE`
- `CONNECTOR_MANAGED_SECRET_PROVIDER`
- `CONNECTOR_MANAGED_SECRET_PREFIX`
- `CONNECTOR_OAUTH_STATE_SECRET`
- `CONNECTOR_CREDENTIAL_ENCRYPTION_KEY`
- `CONNECTOR_SYNC_BATCH_SIZE`
- `CONNECTOR_SYNC_MAX_BACKFILL_DAYS`

`CONNECTOR_OAUTH_STATE_SECRET` signs OAuth state. `CONNECTOR_CREDENTIAL_ENCRYPTION_KEY` encrypts local CredentialVault payloads for dev/pilot only. Production must use `CONNECTOR_CREDENTIAL_VAULT_MODE=managed_reference` so Prisma rows store only external managed-secret references.

Worker/queue:
- `QUEUE_MODE`
- `REDIS_URL`
- `WORKER_CONCURRENCY`
- `JOB_DEFAULT_ATTEMPTS`
- `JOB_DEFAULT_BACKOFF_MS`

WhatsApp:
- `WHATSAPP_WEBHOOK_VERIFY_TOKEN`
- `WHATSAPP_APP_SECRET` optional but recommended
- `WHATSAPP_READINESS_MODE`

Fireflies.ai:
- `FIREFLIES_READINESS_MODE=disabled|manual_only|api|webhook|api_and_webhook`
- `FIREFLIES_API_BASE_URL=https://api.fireflies.ai/graphql`
- `FIREFLIES_API_KEY` required only for API sync modes
- `FIREFLIES_WEBHOOK_SECRET` required only for webhook modes
- `FIREFLIES_SYNC_BATCH_SIZE` max `50`
- `FIREFLIES_SYNC_MAX_BACKFILL_DAYS`
- `FIREFLIES_SYNC_TIMEOUT_MS`
- `FIREFLIES_ALLOW_RECORDING_URLS=false`
- `FIREFLIES_ALLOW_TRANSCRIPT_PROVIDER_URLS=false`
- `FIREFLIES_SMOKE_*` variables only for optional provider-specific HTTP smoke

ClickUp read-first provider:
- `CLICKUP_CLIENT_ID`
- `CLICKUP_CLIENT_SECRET`
- `CLICKUP_REDIRECT_URI`
- `CLICKUP_WEBHOOK_SECRET`
- `CLICKUP_WEBHOOK_SECRET_STORAGE_MODE=connector_vault`
- `CLICKUP_API_BASE_URL=https://api.clickup.com/api/v2`
- `CLICKUP_WEBHOOK_BASE_URL`
- `CLICKUP_CONNECTOR_ENABLED=true`
- `CLICKUP_WEBHOOKS_ENABLED=true`
- `CLICKUP_BACKFILL_ENABLED=true`
- `CLICKUP_SYNC_BATCH_SIZE`
- `CLICKUP_MAX_BACKFILL_DAYS`
- `CLICKUP_MAX_TASKS_PER_SYNC`
- `CLICKUP_ATTACHMENT_INGESTION_ENABLED=false`
- `CLICKUP_WRITE_ACTIONS_ENABLED=false`

ClickUp OAuth, selected task/comment/event backfill, incremental sync hooks, webhook registration, and webhook verification are implemented as read-first evidence ingestion. Task writes, comment writes, attachment ingestion, Docs ingestion, and automations remain disabled/out of scope.

Dry-run/mock Slack and ClickUp smoke is diagnostic only. It verifies local routing, readiness, signature rejection, provider gating, read-only behavior, communication ingestion, Socrates/review/dashboard wiring, and truth-model guardrails without proving a live provider installation. HTTP smoke is the only launch-proof class and requires deployed API, migrated database, worker/storage/AI infrastructure, real Slack app credentials, real ClickUp OAuth/webhook credentials, and passing reports that explicitly set launch-proof fields.

Run `npm run communications:release-gate:dry-run` before deployment review. The non-dry release gate remains blocked until live Supabase schema/drift verification and deployed HTTP Slack/ClickUp smoke have passed; it must not be cited as launch proof by itself.

## Provider readiness model

Connector list/detail/readiness payloads expose a derived readiness object:

- `state`: `enabled | disabled | readiness_gated | error | revoked`
- `canConnect`
- `canSync`
- non-secret `reasons`
- non-secret `missingConfig`
- `deferredFeatures`

Provider rules:

MVP mode exposes `manual_import`, `fireflies_ai`, `slack`, `clickup`, `granola`, and `microsoft_teams` as communication providers by default. Gmail, Outlook, and WhatsApp Business remain implemented for normal/full-product mode but connect/sync/webhook ingestion returns `communication_provider_disabled_in_mvp` in MVP mode unless explicitly listed in `MVP_ENABLED_COMMUNICATION_PROVIDERS`. WhatsApp screenshots and text exports are manual context/import evidence in MVP mode, not direct `whatsapp_business` ingestion.

| Provider | Pilot readiness |
|---|---|
| `manual_import` | enabled whenever the backend is running; no external credentials required |
| `fireflies_ai` | `manual_only` allows manager transcript import without live credentials; API/webhook modes require the matching `FIREFLIES_*` secrets and still return no secret values |
| `slack` | MVP-enabled conversation evidence provider; enabled only with Slack client id, client secret, redirect URI, signing secret, and `SLACK_CONNECTOR_ENABLED=true` |
| `clickup` | MVP-enabled task/comment/work-status evidence provider; enabled with ClickUp client id, client secret, redirect URI, and webhook secret; sync/webhooks remain read-only |
| `granola` | MVP-enabled meeting-evidence provider; API-key or managed-secret connector setup, folder listing, and read-first note/summary/transcript sync use the provider-neutral communication pipeline. Current official Granola docs do not document OAuth or webhooks. |
| `gmail` | enabled only with Google client id, client secret, and redirect URI; push/watch remains deferred unless configured later |
| `outlook` | enabled only with Microsoft client id, client secret, redirect URI, and tenant id |
| `microsoft_teams` | MVP-enabled conversation evidence provider; enabled with Microsoft OAuth env, may require tenant admin consent, and sync still depends on selected teams/channels |
| `whatsapp_business` | disabled when `WHATSAPP_READINESS_MODE=disabled`; enabled for inbound webhook only when verify token is configured |

Readiness responses intentionally do not include secret values, OAuth tokens, webhook secrets, vault references, or raw provider request payloads.

## Callback and webhook URLs

Use environment-specific HTTPS URLs in staging/production.

OAuth callbacks:
- Slack: `/v1/oauth/slack/callback`
- ClickUp: `/v1/oauth/clickup/callback`
- Granola: no OAuth callback. API keys are created in the Granola desktop app under Settings -> Connectors -> API keys.
- Gmail: `/v1/oauth/google/callback`
- Microsoft: `/v1/oauth/microsoft/callback`

Webhooks:
- Slack: `/v1/webhooks/slack`
- Outlook: `/v1/webhooks/outlook`
- Teams: `/v1/webhooks/teams` exists for provider callbacks/change-notification handling, but MVP launch does not claim production webhook subscription lifecycle unless it is separately configured and smoke-tested.
- WhatsApp verify: `GET /v1/webhooks/whatsapp-business`
- WhatsApp inbound: `POST /v1/webhooks/whatsapp-business`
- Fireflies.ai: `POST /v1/webhooks/fireflies`
- ClickUp: `POST /v1/webhooks/clickup` verifies the webhook-specific shared secret, dedupes by webhook/history id where available, and queues provider-neutral communication ingestion.
- Granola: no webhook route is implemented because current official Granola docs do not document webhook support.

## Slack + ClickUp provider contract

See `docs/SLACK_CLICKUP_PROVIDER_SCOPE.md`. Slack is now the MVP conversation evidence provider: OAuth uses Slack OAuth v2, backfill uses `conversations.history` plus `conversations.replies`, channel selection uses `conversations.list`, and Events API requests require Slack signing-secret verification over the raw body. Slack messages normalize into `CommunicationThread`, `CommunicationMessage`, chunks, insights, pending proposals, Socrates citations, and dashboard/review pressure through the existing communication pipeline. ClickUp is task/comment/work-status evidence normalized into the shared communication model: task as thread, description/comment/history item as message/event. Neither provider creates a side task-management system, mutates Product Brain, mutates Live Doc, accepts/rejects proposals, creates accepted decisions, or writes back to the provider.

Slack Step 2 remains read-only. The MVP backend does not post messages, add reactions, create/archive/rename channels, upload files, send DMs, trigger Slack workflows, or auto-reply. Missing scopes return `slack_missing_scope` or partial sync summaries instead of fake evidence. Unsupported Events API callbacks are acknowledged and ignored safely.

Step 4 communication intelligence uses the same provider-neutral read models for Slack and ClickUp. Timeline and review queue queries support provider, connector, source subtype, insight status, proposal status, search, and existing proposal/decision/blocker filters. Timeline message summaries include safe provider open targets with provider, connector, thread/message refs, source subtype, provider permalink/task URL when available, visibility, and unavailable/deleted state. They never expose OAuth tokens, signing secrets, webhook secrets, vault refs, or disabled-provider details.

Message chunking now carries provider provenance into `communication_message_chunks.metadata_json`: provider, connector id, thread id, message id, provider message id, source subtype, provider permalink, timestamp, and unavailable state. Socrates and retrieval should use those fields to cite Slack messages/replies and ClickUp task comments/events while still distinguishing raw evidence, pending proposals, accepted changes, accepted decisions, Product Brain truth, and Live Doc current overlays. Provider-deleted or unavailable source rows must not be cited as active open targets.

Dashboard communication summaries expose provider pressure per visible provider: connector count, connected count, sync error count, last sync time, insight count, needs-review count, blocker/action-item counts, generated pending-proposal count, and health. In MVP mode only `manual_import`, `fireflies_ai`, `slack`, `clickup`, `granola`, and `microsoft_teams` provider evidence is visible by default; hidden provider evidence must be excluded without leaking names, thread titles, snippets, tokens, or credential error detail.

## Granola provider contract

Granola is read-first meeting evidence beside Fireflies. Official docs state the public API uses `Authorization: Bearer <token>` against `https://public-api.granola.ai/v1`, with `GET /notes`, `GET /notes/{note_id}?include=transcript`, and `GET /folders`. List endpoints support cursor/date filters, cap `page_size` at 30, and rate limits are 25 burst requests per 5-second window with sustained 5 requests/second.

Granola sync now uses the existing connector sync path: folders are listed as selectable provider scopes, backfill uses `created_after`, incremental sync uses `updated_after`, each note detail is fetched with `include=transcript`, and summaries/transcript segments normalize into `communication_threads`, `communication_messages`, `communication_message_chunks`, insights, review pressure, Socrates retrieval, and dashboard summaries through existing services. Granola note ids become `granola_note:{noteId}` threads; summaries use `granola_summary`; transcript segments use `granola_transcript_segment`. Speaker diarization labels such as `Speaker A` are preserved as labels only and are never converted into real attendee identity.

Unavailable or still-processing notes are recorded as sync warnings and skipped; the backend does not hallucinate messages for them. Granola does not provide official webhook or write APIs, and Orchestra does not sync raw audio. Granola evidence can inform insights or pending proposals only through the existing communication truth policy. It cannot mutate Product Brain, mutate Live Doc, accept/reject proposals, or create accepted decisions directly.

## Vault rules

- Never store raw provider tokens in Prisma rows.
- `communication_connectors.credentials_ref` is a vault pointer only.
- Connector API responses must never expose `credentialsRef`; list/detail/update/revoke routes return DTO-sanitized connector payloads.
- Granola API keys must enter only through the connector API-key connection body and be stored through `CredentialVault`. In `managed_reference` mode the request must provide `managedSecretRef`; raw `apiKey` is rejected. Granola connector `configJson` may contain only safe selection/cursor/include fields, never `apiKey`, `Authorization`, raw notes, raw summaries, raw transcripts, attendees, or calendar payloads.
- Connector config patches are metadata-only; token/secret/credential/password/API-key/authorization/private-key/signing-key fields and obvious OAuth/Bearer token values are rejected before Prisma persistence.
- Provider sync failure text is redacted before persistence to `communication_sync_runs.error_message`, `communication_connectors.last_error`, `job_runs.last_error`, and sync-failure audit payloads.
- Production must use `CONNECTOR_CREDENTIAL_VAULT_MODE=managed_reference`.
- `managed_reference` accepts only pre-provisioned references under `CONNECTOR_MANAGED_SECRET_PREFIX`; it rejects raw OAuth/API credentials because the platform secret manager/KMS must own the secret material.
- `encrypted_file` mode is local pilot/dev only.
- `memory` mode is dev/test only.

## Safe connect flow

1. Manager calls `POST /v1/projects/:projectId/connectors/:provider/connect`.
2. OAuth providers create signed one-time state and complete provider callback verification. Granola does not use OAuth; it accepts either a submitted API key in non-production vault modes or a `managedSecretRef` in production managed-reference mode.
3. Credentials are written through `CredentialVault`; in production this must resolve to an external managed-secret reference, not a local encrypted file.
4. Connector config stores only safe selection/cursor/include fields.
5. Initial backfill sync is enqueued where the provider supports it.

## Safe sync flow

1. Manager triggers manual/backfill/incremental sync or a supported provider webhook enqueue occurs.
2. `sync_communication_connector` checks for revoked connector.
3. Runtime lock rejects concurrent active sync for the same connector.
4. Provider credentials load from `CredentialVault`.
5. Provider adapter syncs and returns normalized batches.
6. Ingestion persists threads/messages/revisions/attachments.
7. Indexing and classification continue through existing jobs.
8. Cursor advances only after persistence succeeds.
9. Dashboard refresh is enqueued.

For Granola, webhook sync is unsupported; `manual`, `backfill`, and `incremental` are the supported sync types. Sync summaries may include counts such as notes listed/fetched, unavailable notes, skipped folders, normalized summaries, transcript segments, messages queued for chunking, rate-limit count, warnings, and partial failure codes. They must not include API keys, Authorization headers, full raw transcripts, or raw provider payloads.

## Granola production rollout checklist

- Create a Granola API key in a non-production Granola workspace from the desktop app under Settings -> Connectors -> API keys, with the intended Personal/Public note access scopes.
- Set `GRANOLA_CONNECTOR_ENABLED=true`, keep `GRANOLA_API_BASE_URL=https://public-api.granola.ai/v1`, and keep `GRANOLA_WEBHOOKS_ENABLED=false`, `GRANOLA_WRITE_ACTIONS_ENABLED=false`, and `GRANOLA_ATTACHMENT_INGESTION_ENABLED=false`.
- Deploy the API and worker with `CONNECTOR_CREDENTIAL_VAULT_MODE=managed_reference`; use `managedSecretRef` for production rather than submitting raw API keys.
- Apply the additive Prisma migration that adds `granola` to `CommunicationProvider`; confirm `public._prisma_migrations` includes the repo migration and that `npx prisma migrate status` is clean against the target database.
- Run local gates: `npm run prisma:generate`, `npx prisma validate`, `npm run typecheck`, `npm run build`, `npm test`, `npm run eval:all`, `npm run smoke:backend:mock`, and `npm run communications:release-gate:dry-run`.
- Run deployed smoke with a real Granola key only after DB, worker, storage, and AI/mock config are live: connect Granola, list folders, select one folder/date range, run backfill, confirm timeline messages/chunks, confirm Socrates citations/openTargets, confirm review queue and dashboard pressure, and confirm no API key appears in responses, logs, audit, openTargets, MCP output, Agent Context Packs, or generated files.
- Confirm weak Granola evidence remains insight-only, strong evidence creates only pending proposals, pending proposals do not update current truth, and accepted Granola-derived changes use the existing accepted-change flow.
- Rollback by disabling `GRANOLA_CONNECTOR_ENABLED`, revoking/archiving affected connectors, pausing sync jobs, and rotating the Granola API key in Granola. Do not remove provider-neutral evidence rows unless a separate retention/deletion process is approved.

## Manual import fallback

Manual import is the pilot fallback and should be exercised before live provider rollout.

- It creates or reuses a connected `manual_import` connector.
- Re-importing the same provider thread/message is idempotent.
- Changed message bodies create `communication_message_revisions` before the current body is updated.
- Attachments are metadata-only and upserted by provider attachment id.
- If an attachment arrives without a provider attachment id, the backend generates a deterministic id from message and attachment metadata.
- Message indexing/classification uses the standard job path, so proposal generation stays `needs_review` and never accepted truth.
- Client routes cannot access raw imported communication evidence.

## Fireflies.ai transcript import

Fireflies.ai completed transcripts are communication evidence, not Product Brain truth. Use this path for meeting transcript handoff before enabling live provider sync.

Canonical provider handoff: [FIREFLIES_INTEGRATION.md](FIREFLIES_INTEGRATION.md).
Official API discovery: [FIREFLIES_API_DISCOVERY.md](FIREFLIES_API_DISCOVERY.md).

- Import with `POST /v1/projects/:projectId/communications/import` and `provider="fireflies_ai"`.
- The transcript becomes one communication thread and one full transcript message.
- Speaker sentences become timestamped `communication_message_chunks` with `speakerName`, `speakerEmail`, `startMs`, `endMs`, `segmentIndex`, `transcriptId`, and `meetingTitle` metadata.
- Fireflies AI summaries and action items are stored under `rawMetadataJson.fireflies.aiGenerated` and marked `notTruth`; they must not be treated as accepted decisions.
- Provider transcript URLs and recording URLs are suppressed by default. Leave `FIREFLIES_ALLOW_RECORDING_URLS=false` and `FIREFLIES_ALLOW_TRANSCRIPT_PROVIDER_URLS=false` unless a production data-retention review approves internal-only storage.
- Re-importing the same transcript is idempotent; changed transcript bodies create `communication_message_revisions`.
- Import enqueues indexing/classification/dashboard refresh. It does not create Product Brain truth or accepted decisions directly.

## Fireflies.ai live sync and webhook

Live Fireflies integration is configured from server-side env only. Managers do not submit Fireflies API keys through API request bodies.

- API sync uses Fireflies GraphQL at `FIREFLIES_API_BASE_URL`, bearer API-key auth, transcript list/detail queries, `fromDate`/`toDate`, `limit`, and `skip`; each run caps transcript-detail fan-out to `FIREFLIES_SYNC_BATCH_SIZE` and fetches details with bounded concurrency.
- Cursor state stores either a completed-window cursor (`lastSeenDateString` plus same-date transcript ids) or a `firefliesContinuation` cursor for capped/full pages. Pull/backfill cursor advances only after transcript persistence succeeds; capped/full pages persist the same date window plus the next `skip` offset and report `hasMore=true`. Targeted webhook sync does not modify the pull cursor.
- Fireflies provider docs do not expose a delete/update event feed used by this implementation, so delete/update detection is limited to the configured backfill window.
- Webhook delivery verifies `X-Hub-Signature` over the raw request body with `FIREFLIES_WEBHOOK_SECRET`, dedupes processed provider events without mutating the original processed event row, retries queued/failed event rows, and enqueues targeted sync only when API mode is enabled and the webhook URL explicitly scopes the event to one active connector, for example `?connectorId=<communicationConnectorId>`. Queued Fireflies webhook rows are marked processed by the sync job after targeted sync succeeds. `FIREFLIES_READINESS_MODE=webhook` records verified event delivery but does not fetch transcripts because Fireflies webhook payloads are not treated as source evidence inline.
- Webhook handling never persists raw transcript bodies inline.

## Fireflies.ai provider smoke

- `npm run smoke:connectors:fireflies:dry-run` checks Fireflies env/docs/route-plan diagnostics without network calls.
- `npm run smoke:connectors:fireflies:mock` verifies Fireflies transcript normalization, GraphQL pagination/auth shape, HMAC webhook verification, unsupported event handling, and report redaction with mock provider responses.
- `npm run smoke:connectors:fireflies:http` is optional live diagnostics today and requires `FIREFLIES_SMOKE_BASE_URL`, manager smoke credentials, `FIREFLIES_SMOKE_PROJECT_ID`, backend infrastructure, and Fireflies API readiness.
- Only an HTTP Fireflies report whose full-proof checklist is exercised and whose output sets `firefliesLiveProviderProven=true` and `canBeUsedForFirefliesLaunchProof=true` can be cited as live Fireflies provider proof. Shallow HTTP diagnostics must not be cited as launch proof.

## Rate-limit handling

- Provider adapters throw `communication_provider_rate_limited` with `retryAfterMs`.
- Sync service retries provider sync up to 3 times.
- Retry delay honors provider `Retry-After` where available.
- Metrics:
  - `communication_provider_rate_limited_total`
  - `communication_sync_duration_ms`
  - `communication_sync_failures_total`

## Troubleshooting

### Connector stuck in `error`
- Inspect the sanitized `lastError` on connector detail.
- Inspect sanitized `communication_sync_runs.error_message` for recent failures.
- Re-run manual sync after fixing provider config.

### Provider cannot connect
- Call `GET /v1/projects/:projectId/connectors/readiness`.
- Check `state`, `reasons`, and `missingConfig`.
- Do not add placeholder secrets just to pass readiness; leave providers readiness-gated and use manual import for pilot.

### Duplicate syncs
- Expected behavior is suppression/partial skip.
- Check sync run summary for `reason: "connector_locked"`.

### Job failures
- Managers can inspect sanitized project job status at `GET /v1/projects/:projectId/job-runs`.
- The route returns job type, status, attempts, timestamps, and last error.
- It never returns job payload bodies, provider credentials, raw tokens, or vault internals.
- Production must use `QUEUE_MODE=bullmq`; `QUEUE_MODE=inline` fails fast in production.

### Webhook accepted but no new messages
- Check `provider_webhook_events` for dedupe status.
- Verify connector config matches the inbound channel/folder/phone number.
- For WhatsApp, confirm inbound event is a `messages` event, not only `statuses`.

### Revocation
- Use `POST /v1/projects/:projectId/connectors/:connectorId/revoke`.
- Historical evidence stays intact.
- Revoked connectors cannot sync until reconnected.

## Safe backfills

- Backfills are bounded by `CONNECTOR_SYNC_MAX_BACKFILL_DAYS`.
- Re-running backfill is safe because message upserts are idempotent.
- Message edits create revisions instead of overwriting original evidence.
- Cursor advancement happens only after persistence succeeds.
- Provider rate limits are retried with provider `Retry-After` delays when supplied.

## Provider notes

### Outlook
- Thread id uses `conversationId` when present.
- Message id uses Graph message id.
- Attachments are metadata-only.

### Microsoft Teams
- Thread id uses `teamId:channelId:rootMessageId`.
- Message id uses `teamId:channelId:messageId`.
- Replies remain in the same normalized thread.
- Microsoft Teams uses Microsoft Graph OAuth with secure signed state, `offline_access` for refresh-token behavior, and selected team/channel scope before sync.
- Channel roots are read from `GET /teams/{team-id}/channels/{channel-id}/messages`; replies are read from the message replies endpoint; `$top` is capped at 50 and Graph pagination must follow `@odata.nextLink` where supported.
- Teams is read-first in MVP: Orchestra does not send messages, edit messages, modify channels, mutate Product Brain, mutate Live Doc, accept/reject proposals, or create accepted decisions from Teams routes or sync.

### WhatsApp Business
- Readiness-gated by `WHATSAPP_READINESS_MODE`.
- Webhook-first only in current implementation.
- Status events do not create user messages.

### Fireflies.ai
- `manual_only` supports manager import of completed transcripts without live credentials.
- API sync uses `FIREFLIES_API_BASE_URL` and server-side `FIREFLIES_API_KEY`; webhook delivery uses `FIREFLIES_WEBHOOK_SECRET`.
- Webhook-only mode verifies and records signed provider events but does not fetch transcript details unless API mode is also enabled.
- Transcript/provider URLs and recording URLs remain suppressed by default and are never client-safe.

# Part 5 AI Ops For Communication Intelligence

Message and thread classification emits `message_intelligence_ai_telemetry` audit events with classifier model/tier, token/cost estimates, latency, invalid affected refs dropped, truth-policy decisions, fallback status, and duplicate outcome. Connector OAuth and provider credentials are never included in AI ops telemetry.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import` or `fireflies_ai`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Slack, ClickUp, Granola, and Microsoft Teams are read-first MVP evidence providers; Gmail/Outlook/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.
