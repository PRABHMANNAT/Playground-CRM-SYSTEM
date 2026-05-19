# MVP Feature Flags

These flags are runtime profile controls for `mvp-v0`. Part 9 defaults match the MVP communication/calendar profile while normal/full-product behavior is preserved when `MVP_MODE=false`.

## Backend Defaults

```env
MVP_MODE=false
MVP_EQUAL_PROJECT_ACCESS=false
MVP_ENABLED_COMMUNICATION_PROVIDERS=manual_import,fireflies_ai
MVP_ENABLE_ADVANCED_CONNECTORS=false
MVP_ENABLE_CLIENT_PORTAL=true
MVP_ENABLE_AUDIO_TRANSCRIPTION=false
MVP_ENABLE_PROJECT_FINANCE=false
MVP_ENABLE_PROJECT_SUBSCRIPTIONS=false
MVP_ENABLE_CALENDAR_SYNC=false
MVP_ENABLE_CALENDLY=false
MVP_SIMPLE_CHANGE_APPLY=false
MVP_REQUIRE_MANAGER_APPROVAL=true
MVP_SHOW_VERSION_HISTORY=true
MVP_ENABLE_IMAGE_CONTEXT=true
MVP_ENABLE_IMAGE_VISION_SUMMARY=false
MVP_IMAGE_CONTEXT_MAX_FILE_SIZE_BYTES=10485760
MVP_CONTEXT_ATTACHMENT_MAX_FILE_SIZE_BYTES=26214400
MVP_IMAGE_CONTEXT_ALLOWED_MIME_TYPES=image/png,image/jpeg,image/webp
MVP_CONTEXT_ALLOWED_FILE_MIME_TYPES=application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown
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
MVP_ENABLE_IMAGE_CONTEXT=true
MVP_ENABLE_IMAGE_VISION_SUMMARY=false
```

`MVP_SIMPLE_CHANGE_APPLY` and `MVP_REQUIRE_MANAGER_APPROVAL` are parsed and exposed by policy in Part 1, but Part 1 does not add a new simple-apply route.

## Provider Rules

- Product/display providers for MVP: manual transcript import and Fireflies.ai.
- Provider enum values: `manual_import`, `fireflies_ai`.
- Direct Slack, Gmail, Outlook, Microsoft Teams, and WhatsApp Business providers are disabled in MVP mode unless explicitly listed in `MVP_ENABLED_COMMUNICATION_PROVIDERS`.
- Disabled provider connect/sync/update/webhook attempts return `communication_provider_disabled_in_mvp`.
- WhatsApp screenshots and text exports are manual context/import evidence, not direct `whatsapp_business` provider ingestion in MVP mode.

## Feature Visibility Rules

- Client portal exposure follows `MVP_ENABLE_CLIENT_PORTAL`; tokenized client routes remain filtered if present.
- Finance/cost surfaces follow `MVP_ENABLE_PROJECT_FINANCE`.
- Subscription surfaces follow `MVP_ENABLE_PROJECT_SUBSCRIPTIONS`.
- External calendar sync follows `MVP_ENABLE_CALENDAR_SYNC`.
- Simple manual calendar/meeting/deadline display remains available in MVP mode; recurring meeting-series and external calendar connections are advanced surfaces.
- Calendly exposure follows `MVP_ENABLE_CALENDLY`.
- Version-history routes follow `MVP_SHOW_VERSION_HISTORY`.
- Captioned image/chart/screenshot context follows `MVP_ENABLE_IMAGE_CONTEXT`; AI vision summaries follow `MVP_ENABLE_IMAGE_VISION_SUMMARY` and default off.
- Image/context attachment size and MIME allow lists are controlled by `MVP_IMAGE_CONTEXT_MAX_FILE_SIZE_BYTES`, `MVP_CONTEXT_ATTACHMENT_MAX_FILE_SIZE_BYTES`, `MVP_IMAGE_CONTEXT_ALLOWED_MIME_TYPES`, and `MVP_CONTEXT_ALLOWED_FILE_MIME_TYPES`.
- Audio transcription remains disabled by `MVP_ENABLE_AUDIO_TRANSCRIPTION=false`; Part 5 context upload rejects audio files even when image context is enabled.
