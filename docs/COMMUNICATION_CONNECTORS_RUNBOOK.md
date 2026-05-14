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
- manual import

It focuses on setup, callback/webhook routing, sync troubleshooting, revocation, and safe backfills.

## Required environment

Slack:
- `SLACK_CLIENT_ID`
- `SLACK_CLIENT_SECRET`
- `SLACK_SIGNING_SECRET`
- `SLACK_REDIRECT_URI`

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
- `CONNECTOR_OAUTH_STATE_SECRET`
- `CONNECTOR_SYNC_BATCH_SIZE`
- `CONNECTOR_SYNC_MAX_BACKFILL_DAYS`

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

## Provider readiness model

Connector list/detail/readiness payloads expose a derived readiness object:

- `state`: `enabled | disabled | readiness_gated | error | revoked`
- `canConnect`
- `canSync`
- non-secret `reasons`
- non-secret `missingConfig`
- `deferredFeatures`

Provider rules:

| Provider | Pilot readiness |
|---|---|
| `manual_import` | enabled whenever the backend is running; no external credentials required |
| `slack` | enabled only with Slack client id, client secret, redirect URI, and signing secret |
| `gmail` | enabled only with Google client id, client secret, and redirect URI; push/watch remains deferred unless configured later |
| `outlook` | enabled only with Microsoft client id, client secret, redirect URI, and tenant id |
| `microsoft_teams` | enabled with Microsoft OAuth env; sync still depends on connector config for teams/channels |
| `whatsapp_business` | disabled when `WHATSAPP_READINESS_MODE=disabled`; enabled for inbound webhook only when verify token is configured |

Readiness responses intentionally do not include secret values, OAuth tokens, webhook secrets, vault references, or raw provider request payloads.

## Callback and webhook URLs

Use environment-specific HTTPS URLs in staging/production.

OAuth callbacks:
- Slack: `/v1/oauth/slack/callback`
- Gmail: `/v1/oauth/google/callback`
- Microsoft: `/v1/oauth/microsoft/callback`

Webhooks:
- Slack: `/v1/webhooks/slack`
- Outlook: `/v1/webhooks/outlook`
- Teams: `/v1/webhooks/teams`
- WhatsApp verify: `GET /v1/webhooks/whatsapp-business`
- WhatsApp inbound: `POST /v1/webhooks/whatsapp-business`

## Vault rules

- Never store raw provider tokens in Prisma rows.
- `communication_connectors.credentials_ref` is a vault pointer only.
- Connector API responses must never expose `credentialsRef`; list/detail/update/revoke routes return DTO-sanitized connector payloads.
- Connector config patches are metadata-only; token/secret/credential/password keys and obvious OAuth/Bearer token values are rejected before Prisma persistence.
- Provider sync failure text is redacted before persistence to `communication_sync_runs.error_message`, `communication_connectors.last_error`, `job_runs.last_error`, and sync-failure audit payloads.
- Production must use `CONNECTOR_CREDENTIAL_VAULT_MODE=encrypted_file`.
- `memory` mode is dev/test only.

## Safe connect flow

1. Manager calls `POST /v1/projects/:projectId/connectors/:provider/connect`.
2. Orchestra creates signed one-time OAuth state where applicable.
3. Provider redirects back to Orchestra callback.
4. Orchestra verifies and consumes state.
5. Credentials are written through `CredentialVault`.
6. Initial backfill sync is enqueued.

## Safe sync flow

1. Manager triggers manual sync or webhook enqueue occurs.
2. `sync_communication_connector` checks for revoked connector.
3. Runtime lock rejects concurrent active sync for the same connector.
4. Provider credentials load from `CredentialVault`.
5. Provider adapter syncs and returns normalized batches.
6. Ingestion persists threads/messages/revisions/attachments.
7. Indexing and classification continue through existing jobs.
8. Cursor advances only after persistence succeeds.
9. Dashboard refresh is enqueued.

## Manual import fallback

Manual import is the pilot fallback and should be exercised before live provider rollout.

- It creates or reuses a connected `manual_import` connector.
- Re-importing the same provider thread/message is idempotent.
- Changed message bodies create `communication_message_revisions` before the current body is updated.
- Attachments are metadata-only and upserted by provider attachment id.
- If an attachment arrives without a provider attachment id, the backend generates a deterministic id from message and attachment metadata.
- Message indexing/classification uses the standard job path, so proposal generation stays `needs_review` and never accepted truth.
- Client routes cannot access raw imported communication evidence.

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

### WhatsApp Business
- Readiness-gated by `WHATSAPP_READINESS_MODE`.
- Webhook-first only in current implementation.
- Status events do not create user messages.
# Part 5 AI Ops For Communication Intelligence

Message and thread classification emits `message_intelligence_ai_telemetry` audit events with classifier model/tier, token/cost estimates, latency, invalid affected refs dropped, truth-policy decisions, fallback status, and duplicate outcome. Connector OAuth and provider credentials are never included in AI ops telemetry.
