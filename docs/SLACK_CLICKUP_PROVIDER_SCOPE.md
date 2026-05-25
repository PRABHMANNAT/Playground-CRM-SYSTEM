# Slack + ClickUp Communication Provider Scope Foundation

Step 1 locked provider scope and communication-model fit. Step 2 enabled Slack as a read-only MVP communication provider. Step 3 implements ClickUp as a read-first communication/project-work evidence provider: OAuth, task/comment backfill, incremental sync hooks, webhook registration/verification, and task event normalization are available through the existing connector pipeline. It still does not implement ClickUp write actions, task creation/update, attachments/docs ingestion, automations, or a new task-management subsystem.

## Official Docs Consulted

- Slack OAuth install: `https://docs.slack.dev/authentication/installing-with-oauth/`
- Slack request verification: `https://docs.slack.dev/authentication/verifying-requests-from-slack/`
- Slack `conversations.history`: `https://docs.slack.dev/reference/methods/conversations.history/`
- Slack `conversations.replies`: `https://docs.slack.dev/reference/methods/conversations.replies/`
- Slack `conversations.list`: `https://docs.slack.dev/reference/methods/conversations.list/`
- Slack Events API: `https://docs.slack.dev/apis/events-api/`
- ClickUp authentication: `https://developer.clickup.com/docs/authentication`
- ClickUp webhooks: `https://developer.clickup.com/docs/webhooks`
- ClickUp rate limits: `https://developer.clickup.com/docs/rate-limits`
- ClickUp task read: `https://developer.clickup.com/reference/gettask`
- ClickUp task comments: `https://developer.clickup.com/reference/gettaskcomments`

## Contract

- Slack is human conversation evidence: workspace, channel, thread, message, reply, sender, timestamp, permalink/open target, and bounded attachment metadata.
- ClickUp is task/comment/work-status evidence: workspace, space/folder/list, task, task comments, status/assignee/due-date/priority updates, blockers, approvals, acceptance notes, implementation notes, and handoff context.
- ClickUp task maps to `CommunicationThread`.
- ClickUp task comment maps to `CommunicationMessage`.
- ClickUp task update/status/assignee/due-date/priority event maps to communication evidence as a provider-neutral message/event.
- Slack and ClickUp both feed the existing connector/thread/message/chunk/insight/proposal pipeline.
- Neither provider writes provider data back to Slack or ClickUp.
- Neither provider mutates Product Brain, Live Doc, proposals, accepted decisions, source documents, or accepted truth.
- Provider evidence may create insights or proposal candidates only through existing review and truth gates.

## Slack Step 2 Runtime Contract

- Slack OAuth uses Slack OAuth v2 with signed one-time state and the same redirect URI in authorize and token exchange.
- Slack tokens are stored only through the connector credential vault/managed-secret reference path, never in connector config or API responses.
- Slack backfill and incremental sync use `conversations.history` for roots and `conversations.replies` for thread replies.
- Slack channel selection uses `conversations.list`; private channels are included only when config and scopes allow it.
- Slack Events API requests must verify `X-Slack-Signature` against the raw body, reject stale timestamps, handle URL verification, and dedupe provider event IDs.
- Slack provider IDs are channel-scoped (`channelId:ts`) to avoid cross-channel timestamp collisions.
- Slack edits create communication message revisions through the existing ingestion layer; deletes mark evidence unavailable instead of deleting provenance.
- Slack file attachments are metadata-only by default; Slack private file URLs are not persisted unless `SLACK_FILE_INGESTION_ENABLED=true` is explicitly enabled for a controlled environment.
- Slack stays read-only: no posting, reactions, file uploads, channel mutations, workflow triggers, DMs, or auto-replies are exposed.

## ClickUp Step 3 Runtime Contract

- ClickUp OAuth uses the official authorization-code flow: `https://app.clickup.com/api` for authorization and `https://api.clickup.com/api/v2/oauth/token` for token exchange.
- ClickUp access tokens and webhook shared secrets are stored only through the connector credential vault/managed-secret path, never in connector config, openTargets, logs, docs, or API responses.
- Authorized Workspaces/Teams are discovered through the ClickUp API and stored as bounded connector metadata.
- ClickUp task descriptions use `GET /task/{task_id}?include_markdown_description=true`; task comments use `GET /task/{task_id}/comment` with `start` and `start_id` pagination.
- ClickUp tasks normalize to `CommunicationThread`; task descriptions/comments/status/assignee/due-date/priority/move updates normalize to provider-neutral `CommunicationMessage` evidence.
- ClickUp webhook registration is explicit and audited. Webhook events are verified with the webhook-specific shared secret returned by ClickUp, and `webhook_id:history_item_id` is used for idempotency when available.
- ClickUp 429 responses are surfaced as retryable provider rate limits using ClickUp rate-limit headers where available.
- ClickUp stays read-only: no task creation, task update, comment creation/update, status changes, assignment changes, list moves, attachment upload, Docs ingestion, automations, or outbound writes are exposed.

## MVP Profile

The MVP communication provider profile is:

- `manual_import`
- `fireflies_ai`
- `slack`
- `clickup`

Gmail, Outlook, and WhatsApp Business remain hidden/disabled in MVP unless explicitly enabled by `MVP_ENABLED_COMMUNICATION_PROVIDERS`; Microsoft Teams is now intentionally MVP-visible as read-first conversation evidence.

Slack and ClickUp appear in MVP readiness. Missing provider env returns `readiness_gated`/not configured, not a 500. When ClickUp OAuth env is present, the backend can generate a connect URL, handle callback, create/update a connector, list authorized Workspaces/Teams, sync selected tasks/comments/events, verify webhooks, and queue provider-neutral ingestion. No fake ClickUp data is returned.

## Database Safety

The schema posture remains additive: `clickup` is part of the existing `CommunicationProvider` enum. No provider-specific task/message tables are introduced, and no credential fields are added. Raw Slack tokens, ClickUp tokens, OAuth client secrets, webhook secrets, and provider credentials remain outside Prisma rows and use the existing vault/managed-secret pattern.
