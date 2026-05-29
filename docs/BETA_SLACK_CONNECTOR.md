# Beta Slack Connector

Orchestra Beta exposes Slack as communication memory only. Selected Slack channel messages are indexed as project evidence so Socrates can answer from uploaded documents and synced Slack discussions.

Slack evidence is not truth by itself. It may be classified into manager-review candidates, but Product Brain mutation is disabled in beta and only a manager or delegated truth approver can accept a proposal into LiveDoc backend markers.

## Scope

Enabled:

- Slack OAuth connect
- selected public/private channel listing, depending on granted Slack scopes
- selected-channel backfill/manual sync
- Slack message chunks as communication memory
- Socrates citations to Slack messages

Disabled:

- Slack write actions
- Slack DMs by default
- Slack file ingestion by default
- all-workspace auto-sync
- webhooks/events for first beta unless explicitly enabled and tested
- non-Slack communication providers
- automatic proposal creation, automatic approval, and Product Brain mutation from Slack evidence

## Runtime Env

Set these on the beta API service:

```bash
BETA_COMMUNICATION_MEMORY_ENABLED=true
BETA_SLACK_CONNECTOR_ENABLED=true
BETA_SLACK_OAUTH_ENABLED=true
BETA_SLACK_WEBHOOKS_ENABLED=false
BETA_COMMUNICATION_CHANGE_DETECTION_ENABLED=true
BETA_COMMUNICATION_AUTO_CLASSIFY_ENABLED=true
BETA_COMMUNICATION_AUTO_CANDIDATES_ENABLED=false
BETA_COMMUNICATION_AUTO_PROPOSALS_ENABLED=false
BETA_COMMUNICATION_AUTO_APPLY_ENABLED=false
BETA_REQUIRE_TRUTH_APPROVER_FOR_ACCEPT=true
BETA_LIVEDOC_MARKERS_ENABLED=true
BETA_PRODUCT_BRAIN_MUTATION_FROM_COMMUNICATIONS=false
SLACK_CONNECTOR_ENABLED=true
SLACK_CLIENT_ID=<from Slack app>
SLACK_CLIENT_SECRET=<from Slack app>
SLACK_SIGNING_SECRET=<from Slack app>
SLACK_REDIRECT_URI=https://orchestrav2-production.up.railway.app/v1/oauth/slack/callback
SLACK_BACKFILL_ENABLED=true
SLACK_WEBHOOKS_ENABLED=false
SLACK_WRITE_ACTIONS_ENABLED=false
SLACK_FILE_INGESTION_ENABLED=false
SLACK_INCLUDE_DMS_DEFAULT=false
SLACK_INCLUDE_BOT_MESSAGES_DEFAULT=false
MVP_ENABLED_COMMUNICATION_PROVIDERS=slack
```

Do not commit real Slack credentials.

## Verification

1. Open `https://beta.orchestraos.dev/connectors`.
2. Confirm the only external communication card shown is Slack.
3. Click Connect Slack.
4. Authorize the Orchestra Beta Slack app.
5. Select channels.
6. Sync selected channels.
7. Open Memory -> Communications.
8. Ask Socrates a question that compares uploaded docs and Slack discussion.

Expected behavior: Socrates cites uploaded docs and Slack messages separately, non-Slack providers remain hidden, and Slack-derived changes stay pending until explicitly accepted by a manager or delegated approver.
