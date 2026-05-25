# ClickUp Connector

ClickUp is a read-first communication/project-work evidence provider. It is not a task-management replacement and does not write to ClickUp.

Implemented Step 3 behavior:

- OAuth connect/callback uses ClickUp authorization-code OAuth.
- Access tokens and webhook shared secrets stay in the connector credential vault/managed-secret path.
- Selected ClickUp tasks normalize to `CommunicationThread`.
- Task descriptions, comments, and task status/assignee/due-date/priority/move history items normalize to `CommunicationMessage` evidence.
- Backfill and incremental sync use selected task/list config and respect configured sync limits.
- Webhook registration is explicit and audited; incoming webhooks verify the webhook-specific shared secret and dedupe by `webhook_id:history_item_id` when available.
- ClickUp evidence can feed chunks, retrieval, Socrates citations, dashboard/review pressure, insights, and pending proposal candidates only through the existing truth-gated pipeline.

Out of scope and disabled:

- Task creation/update/delete.
- Comment creation/update.
- Status, assignee, due-date, priority, custom-field, or list mutation.
- Attachment/Docs ingestion by default.
- Automations and outbound ClickUp writes.
- Direct Product Brain or Live Doc mutation.
- Proposal accept/reject or accepted decision creation.

Official docs consulted:

- `https://developer.clickup.com/docs/authentication`
- `https://developer.clickup.com/docs/webhooks`
- `https://developer.clickup.com/docs/rate-limits`
- `https://developer.clickup.com/reference/gettask`
- `https://developer.clickup.com/reference/gettaskcomments`
