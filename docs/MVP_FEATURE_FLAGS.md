# MVP Feature Flags

These flags are runtime profile controls for `mvp-v0`. Defaults preserve the full backend profile when `MVP_MODE=false`.

## Full Backend Defaults

```env
MVP_MODE=false
MVP_EQUAL_PROJECT_ACCESS=false
MVP_ENABLED_COMMUNICATION_PROVIDERS=manual_import,fireflies_ai
MVP_ENABLE_ADVANCED_CONNECTORS=true
MVP_ENABLE_CLIENT_PORTAL=true
MVP_ENABLE_AUDIO_TRANSCRIPTION=false
MVP_ENABLE_PROJECT_FINANCE=true
MVP_ENABLE_PROJECT_SUBSCRIPTIONS=true
MVP_ENABLE_CALENDAR_SYNC=true
MVP_ENABLE_CALENDLY=false
MVP_SIMPLE_CHANGE_APPLY=false
MVP_REQUIRE_MANAGER_APPROVAL=true
MVP_SHOW_VERSION_HISTORY=true
```

## Recommended MVP Overrides

```env
MVP_MODE=true
MVP_EQUAL_PROJECT_ACCESS=true
MVP_ENABLED_COMMUNICATION_PROVIDERS=manual_import,fireflies_ai
MVP_ENABLE_ADVANCED_CONNECTORS=false
MVP_ENABLE_CLIENT_PORTAL=false
MVP_ENABLE_AUDIO_TRANSCRIPTION=false
MVP_ENABLE_PROJECT_FINANCE=false
MVP_ENABLE_PROJECT_SUBSCRIPTIONS=false
MVP_ENABLE_CALENDAR_SYNC=false
MVP_ENABLE_CALENDLY=false
MVP_SIMPLE_CHANGE_APPLY=false
MVP_REQUIRE_MANAGER_APPROVAL=true
MVP_SHOW_VERSION_HISTORY=false
```

`MVP_SIMPLE_CHANGE_APPLY` and `MVP_REQUIRE_MANAGER_APPROVAL` are parsed and exposed by policy in Part 1, but Part 1 does not add a new simple-apply route.

## Provider Rules

- Product/display providers for MVP: manual transcript import and Fireflies.ai.
- Provider enum values: `manual_import`, `fireflies_ai`.
- Direct Slack, Gmail, Outlook, Microsoft Teams, and WhatsApp Business providers are disabled in MVP mode unless explicitly listed in `MVP_ENABLED_COMMUNICATION_PROVIDERS`.
- Disabled provider connect/sync/update/revoke attempts return `communication_provider_disabled_in_mvp`.

## Feature Visibility Rules

- Client portal exposure follows `MVP_ENABLE_CLIENT_PORTAL`; tokenized client routes remain filtered if present.
- Finance/cost surfaces follow `MVP_ENABLE_PROJECT_FINANCE`.
- Subscription surfaces follow `MVP_ENABLE_PROJECT_SUBSCRIPTIONS`.
- External calendar sync follows `MVP_ENABLE_CALENDAR_SYNC`.
- Calendly exposure follows `MVP_ENABLE_CALENDLY`.
- Version-history routes follow `MVP_SHOW_VERSION_HISTORY`.
