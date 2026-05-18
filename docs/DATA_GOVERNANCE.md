# Data Governance

This repo keeps source evidence separate from current truth. Retention and deletion work must preserve auditability unless a legal/privacy deletion request requires stronger removal.

## Retention Matrix

| Data class | Default retention | Deletion behavior |
| --- | --- | --- |
| Documents | Retain while project is active | Soft-delete metadata first; object deletion requires DB owner/storage owner checklist |
| Product Brain versions | Retain as truth history | Do not delete accepted-truth history without explicit admin/legal approval |
| Communication messages | Retain as internal evidence | Provider-deleted messages should be soft-marked and excluded from normal citations |
| Communication chunks | Retain with parent message | Delete or suppress with parent message state |
| Fireflies.ai transcripts | Retain as communication evidence only | Raw transcript evidence is internal-only; provider URLs/recordings remain suppressed by default |
| Fireflies.ai summaries/action items | Metadata only, not truth | Never promote directly to Product Brain truth |
| Client shares | Retain audit trail | Revoke/rotate token; raw token is not stored |
| Provider credentials | CredentialVault only; production uses managed secret references | Revoke connector and remove/rotate managed secret reference |
| Audit logs | Retain for launch investigation | Append-only unless legal/privacy process requires redaction |
| Smoke/eval artifacts | Local generated artifacts ignored by git | Do not commit live artifacts containing IDs, tokens, or customer data |

## Deletion Rules

- No retention script may delete data unless it has a separate non-dry-run mode reviewed by the DB owner.
- Current `npm run ops:retention:dry-run` only reports policy coverage and performs zero database calls.
- Destructive transcript/document/provider-data deletion remains disabled until the DB owner approves live retention SQL, backup/restore proof, and legal/privacy signoff.
- Client-safe projections must continue to strip provider refs, transcript internals, message/thread IDs, connector metadata, raw proposals, and internal decisions.

## Audit Requirements

Record who performed:

- proposal acceptance/rejection
- client-share creation/rotation/revocation
- connector connect/revoke/sync
- manual transcript import
- document upload/reprocess
- production data retention or deletion action

The manager-only audit visibility endpoint returns redacted project audit events for these checks. Payload redaction strips token, secret, credential, raw transcript/body, and provider authorization fields before API response.
