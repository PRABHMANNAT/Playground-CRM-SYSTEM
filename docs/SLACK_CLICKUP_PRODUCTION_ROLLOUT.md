# Slack + ClickUp Production Rollout

Slack and ClickUp are read-first communication evidence connectors. Slack is human conversation evidence. ClickUp is task, comment, and work-status evidence. Neither provider is Product Brain truth, neither provider mutates Live Doc directly, and neither provider can accept or reject proposals. Accepted truth changes must still pass through the existing reviewed accepted-change flow.

## Branch Provider Matrix

| Branch/profile | Enabled communication providers | Hidden/disabled by default |
| --- | --- | --- |
| `mvp-v0` | `manual_import`, `fireflies_ai`, `slack`, `clickup`, `granola`, `microsoft_teams` | `gmail`, `outlook`, `whatsapp_business`, client portal if disabled, finance, subscriptions, advanced provider ops |
| `main` | Full-product provider set, including Slack and ClickUp where configured | Controlled by full-product provider readiness and authorization rules |

MVP outputs must enforce the provider profile across readiness, connector lists, OAuth/connect, callbacks, webhook handling, sync/backfill, timeline, review queue, insights, proposals, Socrates retrieval/citations, Live Doc markers, dashboard summaries, Agent/FDE projections, eval fixtures, smoke, and docs. Hidden provider evidence must be excluded generically without leaking thread titles, snippets, channel/list ids, or message content.

## Provider Contract

- Slack OAuth uses Slack OAuth v2 with `state`, `redirect_uri`, requested read scopes, and code exchange through Slack's OAuth access endpoint.
- Slack request verification uses the raw request body, `x-slack-request-timestamp`, `x-slack-signature`, signing secret verification, and stale timestamp rejection.
- Slack backfill uses `conversations.history` and `conversations.replies`; channel listing uses `conversations.list`.
- ClickUp production auth uses OAuth authorization code flow with `client_id`, `redirect_uri`, `state`, and token exchange through `https://api.clickup.com/api/v2/oauth/token`.
- ClickUp API calls use bearer tokens stored through the connector credential vault path.
- ClickUp task/comment reads use `GET /api/v2/task/{task_id}` and `GET /api/v2/task/{task_id}/comment`; comments paginate with `start` plus `start_id`.
- ClickUp webhooks are provider infrastructure for read ingestion. Webhook ids and webhook-specific shared secrets must be stored through the approved credential/vault path; `CLICKUP_WEBHOOK_SECRET` is only a fallback/diagnostic mode when explicitly approved.
- Slack and ClickUp write actions, file/attachment ingestion, task creation/update, Slack posting, ClickUp comments, and automation actions are disabled/out of scope by default.

## Environment Gate

Required Slack variables:

- `SLACK_CLIENT_ID`
- `SLACK_CLIENT_SECRET`
- `SLACK_REDIRECT_URI`
- `SLACK_SIGNING_SECRET`
- `SLACK_CONNECTOR_ENABLED=true`
- `SLACK_BACKFILL_ENABLED=true`
- `SLACK_WEBHOOKS_ENABLED=true`
- `SLACK_SCOPES=channels:read,channels:history,groups:read,groups:history`
- `SLACK_FILE_INGESTION_ENABLED=false`
- `SLACK_WRITE_ACTIONS_ENABLED=false`

Required ClickUp variables:

- `CLICKUP_CLIENT_ID`
- `CLICKUP_CLIENT_SECRET`
- `CLICKUP_REDIRECT_URI`
- `CLICKUP_WEBHOOK_BASE_URL`
- `CLICKUP_WEBHOOK_SECRET_STORAGE_MODE=connector_vault`
- `CLICKUP_CONNECTOR_ENABLED=true`
- `CLICKUP_BACKFILL_ENABLED=true`
- `CLICKUP_WEBHOOKS_ENABLED=true`
- `CLICKUP_ATTACHMENT_INGESTION_ENABLED=false`
- `CLICKUP_WRITE_ACTIONS_ENABLED=false`

Production must use `CONNECTOR_CREDENTIAL_VAULT_MODE=managed_reference`. Raw Slack or ClickUp tokens, personal tokens, OAuth client secrets, signing secrets, webhook secrets, vault refs, and provider credentials must not appear in Prisma rows, API responses, logs, audit events, citations, openTargets, dashboard payloads, fixtures, or docs.

## Release Gates

Run the normal backend gates plus:

```powershell
npm run communications:release-gate:dry-run
```

The communication release gate fails static checks if:

- Slack or ClickUp is missing from the provider enum/metadata.
- MVP provider profile is not exactly `manual_import,fireflies_ai,slack,clickup,granola,microsoft_teams` after the Microsoft Teams MVP enablement.
- Gmail/Outlook/WhatsApp leak into MVP as enabled providers.
- Webhook verification no longer rejects missing raw bodies, invalid signatures, or unsupported ids.
- Provider write actions or direct Product Brain/Live Doc/proposal mutation patterns appear in provider surfaces.
- Env examples omit read-only flags or include high-confidence raw token patterns.
- Docs overclaim dry-run/mock smoke as launch proof.

The gate is diagnostic unless live Supabase schema/drift and deployed HTTP smoke with real Slack and ClickUp credentials have both been recorded. Dry-run/mock smoke are diagnostics only.

## Operational Checklist

Before MVP rollout:

- Confirm `MVP_ENABLED_COMMUNICATION_PROVIDERS=manual_import,fireflies_ai,slack,clickup,granola,microsoft_teams`.
- Confirm `MVP_ENABLE_ADVANCED_CONNECTORS=false` unless a scoped staging test intentionally changes it.
- Configure Slack app read scopes and redirect URL.
- Configure Slack Events API URL and signing secret.
- Configure ClickUp OAuth app redirect URL.
- Configure ClickUp webhook base URL and approved webhook secret storage mode.
- Run Prisma generate/validate and migration status against the target DB.
- Run dry-run/mock backend, MVP, Fireflies, and communication release gates.
- Run HTTP smoke only against deployed API, migrated DB, worker, storage, AI/mock config, and real provider credentials.
- Record worker connectivity and provider sync job processing.
- Verify rollback: disable `SLACK_CONNECTOR_ENABLED` or `CLICKUP_CONNECTOR_ENABLED`, archive affected connectors, preserve source evidence, and keep accepted truth unchanged.
- Rotate any provider secret immediately if it is accidentally logged or committed.

## Official Docs Consulted

- Slack OAuth: https://docs.slack.dev/authentication/installing-with-oauth/
- Slack request signing: https://docs.slack.dev/authentication/verifying-requests-from-slack/
- Slack `conversations.history`: https://docs.slack.dev/reference/methods/conversations.history/
- Slack `conversations.replies`: https://docs.slack.dev/reference/methods/conversations.replies/
- Slack `conversations.list`: https://docs.slack.dev/reference/methods/conversations.list/
- Slack Events API: https://docs.slack.dev/apis/events-api/
- ClickUp authentication: https://developer.clickup.com/docs/authentication
- ClickUp webhooks: https://developer.clickup.com/docs/webhooks
- ClickUp rate limits: https://developer.clickup.com/docs/rate-limits
- ClickUp Get Task: https://developer.clickup.com/reference/gettask
- ClickUp Get Task Comments: https://developer.clickup.com/reference/gettaskcomments
