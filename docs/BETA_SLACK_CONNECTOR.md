# Beta Slack Connector

Orchestra Beta exposes Slack as communication memory only. Selected Slack channel messages are indexed as project evidence so Socrates can answer from uploaded documents and synced Slack discussions.

Slack evidence does not mutate Product Brain, Live Docs, decisions, proposals, or any review queue in this beta.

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
- communication proposal/review/truth mutation flows

## Runtime Env

Set these on the beta API service:

```bash
BETA_COMMUNICATION_MEMORY_ENABLED=true
BETA_SLACK_CONNECTOR_ENABLED=true
BETA_SLACK_OAUTH_ENABLED=true
BETA_SLACK_WEBHOOKS_ENABLED=false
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

Expected behavior: Socrates cites uploaded docs and Slack messages separately, and non-Slack providers remain hidden.
