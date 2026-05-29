# Beta Change Review Backend

Slack messages are communication evidence, not accepted truth. In beta, message indexing can classify Slack messages into `message_insights`, but automatic candidate/proposal creation is disabled by default.

## Manager Flow

1. A manager or delegated truth approver classifies a Slack message or thread.
2. Eligible insights can be manually converted into `spec_change_proposals`.
3. Proposals start as `needs_review`.
4. Only a manager or project member with `canApproveTruthChanges=true` can accept or reject.
5. Accepted communication-derived proposals create LiveDoc backend markers/revisions and do not mutate Product Brain while `BETA_PRODUCT_BRAIN_MUTATION_FROM_COMMUNICATIONS=false`.

## APIs

- `GET /v1/projects/:projectId/communication-review`
- `GET /v1/projects/:projectId/message-insights`
- `GET /v1/projects/:projectId/message-insights/:insightId`
- `POST /v1/projects/:projectId/messages/:messageId/classify`
- `POST /v1/projects/:projectId/threads/:threadId/classify`
- `POST /v1/projects/:projectId/message-insights/:insightId/create-proposal`
- `GET /v1/projects/:projectId/change-proposals`
- `GET /v1/projects/:projectId/change-proposals/:proposalId`
- `POST /v1/projects/:projectId/change-proposals/:proposalId/accept`
- `POST /v1/projects/:projectId/change-proposals/:proposalId/reject`

## Safety Defaults

- `BETA_COMMUNICATION_AUTO_CANDIDATES_ENABLED=false`
- `BETA_COMMUNICATION_AUTO_PROPOSALS_ENABLED=false`
- `BETA_COMMUNICATION_AUTO_APPLY_ENABLED=false`
- `BETA_PRODUCT_BRAIN_MUTATION_FROM_COMMUNICATIONS=false`
