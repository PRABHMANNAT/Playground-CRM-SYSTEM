# Orchestra Beta Scope

Branch: `mvp-beta-beta`

Base branch: `mvp-v0`

Visible product surface:

- Project Memory
- Socrates side panel
- VS Code Connector

The beta promise is intentionally narrow:

```text
Upload docs. Ask Socrates. Use the same project memory from VS Code.
```

Out of scope and hidden/disabled:

- Slack, ClickUp, Granola, Fireflies, Microsoft Teams, Gmail, Outlook, WhatsApp
- communication intelligence and review queues
- dashboard intelligence
- Live Doc approval/update workflows
- GitHub/FDE
- agent context packs, agent runs, agent files
- MCP external product surface
- finance, calendar, subscriptions, client portal

Disabled backend feature routes return `feature_disabled_in_beta` in beta mode instead of exposing hidden provider metadata.

## Slack Communication Memory

Beta now includes a Slack connector for private pilots. Selected Slack channel messages are communication memory evidence only: Socrates may cite them, but Slack evidence does not create proposals, mutate Product Brain, mutate Live Docs, or expose non-Slack communication providers.

