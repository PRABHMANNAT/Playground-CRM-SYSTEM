# Slack + ClickUp Communication Provider Scope Foundation

Step 1 locks provider scope and communication-model fit. Step 2 enables Slack as a read-only MVP communication provider. It does not implement full ClickUp OAuth, ClickUp backfill/sync, ClickUp webhooks, or any new task-management subsystem.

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
- Neither provider writes provider data back to Slack or ClickUp in Step 1.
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

## MVP Profile

The MVP communication provider profile is:

- `manual_import`
- `fireflies_ai`
- `slack`
- `clickup`

Gmail, Outlook, Microsoft Teams, and WhatsApp Business remain hidden/disabled in MVP unless explicitly enabled by `MVP_ENABLED_COMMUNICATION_PROVIDERS`.

Slack appears in MVP readiness but is `readiness_gated` when Slack env is missing. ClickUp appears in MVP readiness as a Step 1 foundation provider and remains `readiness_gated`; OAuth, sync/backfill, and webhooks are deferred to later steps and must not return fake data.

## Database Safety

The Step 1 schema change is additive: `clickup` is added to the existing `CommunicationProvider` enum. No provider-specific tables are introduced, and no credential fields are added. Raw Slack tokens, ClickUp tokens, OAuth client secrets, webhook secrets, and provider credentials must remain outside Prisma rows and use the existing vault/managed-secret pattern when later steps implement live connectivity.
