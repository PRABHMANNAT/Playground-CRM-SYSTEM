# Beta Slack App Setup

Do not use Slack CLI for beta app creation.

Private pilots need one Orchestra Beta Slack app. Slack Marketplace approval is not required for private pilot installs, but OAuth still requires a real Slack app with client credentials and redirect URLs.

## App Manifest API

If an app configuration token is available, create the app with Slack's App Manifest API:

```bash
$env:SLACK_APP_CONFIG_TOKEN="<Slack app configuration token>"
npx tsx scripts/slack/create-beta-app.ts
```

The script calls `apps.manifest.create` and redacts returned secrets in logs. Copy returned app credentials from Slack's response/dashboard into Railway; do not commit them.

Optional:

```bash
$env:SLACK_APP_CREATE_TEAM_ID="<workspace/team id>"
```

## Manual Dashboard Fallback

If `SLACK_APP_CONFIG_TOKEN` is not available:

1. Open Slack API app dashboard.
2. Create a new app from manifest.
3. Use `slack/apps/orchestra-beta/manifest.json`.
4. Confirm redirect URL:
   `https://orchestrav2-production.up.railway.app/v1/oauth/slack/callback`
5. Install the app to the pilot workspace.
6. Copy `client_id`, `client_secret`, and `signing_secret` into Railway beta API variables.
7. Keep webhooks disabled for first beta unless signature verification and live event delivery are tested.

## Scopes

Bot scopes:

- `channels:read`
- `channels:history`
- `groups:read`
- `groups:history`

Do not request write/admin scopes for beta.

## Webhooks

Initial beta default:

```bash
SLACK_WEBHOOKS_ENABLED=false
BETA_SLACK_WEBHOOKS_ENABLED=false
```

If webhooks are enabled later, event URL is:

`https://orchestrav2-production.up.railway.app/v1/webhooks/slack`

Slack request verification must use the raw body, `X-Slack-Request-Timestamp`, and `X-Slack-Signature`.
