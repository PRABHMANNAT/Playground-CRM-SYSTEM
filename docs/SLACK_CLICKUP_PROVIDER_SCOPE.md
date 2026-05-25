# Slack + ClickUp Communication Provider Scope Foundation

Step 1 locks provider scope and communication-model fit. It does not implement full ClickUp OAuth, ClickUp backfill/sync, ClickUp webhooks, or any new task-management subsystem.

## Official Docs Consulted

- Slack OAuth install: `https://docs.slack.dev/authentication/installing-with-oauth/`
- Slack request verification: `https://docs.slack.dev/authentication/verifying-requests-from-slack/`
- Slack `conversations.history`: `https://docs.slack.dev/reference/methods/conversations.history/`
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
