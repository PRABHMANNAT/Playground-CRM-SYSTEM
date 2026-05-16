# Fireflies.ai API Discovery

Discovery date: 2026-05-16

This document records the official Fireflies.ai API behavior used by the Orchestra `fireflies_ai` communication connector. It is a launch-readiness reference, not a proof that a live Fireflies provider smoke has passed.

## Official Sources

- Authorization: <https://docs.fireflies.ai/fundamentals/authorization>
- API limits: <https://docs.fireflies.ai/fundamentals/limits>
- Transcript list query: <https://docs.fireflies.ai/graphql-api/query/transcripts>
- Transcript detail query: <https://docs.fireflies.ai/graphql-api/query/transcript>
- Sentence schema: <https://docs.fireflies.ai/schema/sentence>
- Summary schema: <https://docs.fireflies.ai/schema/summary>
- Webhooks V2: <https://docs.fireflies.ai/graphql-api/webhooks-v2>

## API Contract Confirmed

Fireflies.ai exposes the completed-transcript API as GraphQL at `https://api.fireflies.ai/graphql`.

Authentication is API-key bearer-token auth. Requests must send:

```http
Authorization: Bearer <api_key>
Content-Type: application/json
```

The transcript list operation is the GraphQL `transcripts` query. The docs support `fromDate`, `toDate`, `limit`, and `skip`; `limit` is capped at `50`. The reviewed docs do not guarantee a durable ordering contract for this list, so Orchestra caps detail fan-out, fetches details with bounded concurrency, and only advances the persisted pull cursor after persistence succeeds. Full/capped pages persist a Fireflies continuation cursor with the same `fromDate`/`toDate` window and next `skip` offset so later runs continue without skipping unprocessed transcript evidence.

The transcript detail operation is the GraphQL `transcript(id: $transcriptId)` query.

Supported transcript detail fields relevant to Orchestra include:

- `id`, `title`, `dateString`, `date`, `duration`
- `host_email`, `organizer_email`, `participants`, `meeting_attendees`, `speakers`
- `sentences { index, speaker_name, speaker_id, text, raw_text, start_time, end_time }`
- `summary { keywords, action_items, outline, overview, gist, bullet_gist, short_summary, short_overview, meeting_type, topics_discussed, transcript_chapters }`
- `transcript_url`, `audio_url`, `video_url`, `meeting_link`, `calendar_id`, `cal_id`, `calendar_type`

Sentence timestamps are documented as strings. The connector accepts documented string values and tolerates numeric second values for defensive compatibility with provider responses.

## Rate Limits

Fireflies.ai documents plan-based API rate limits. Free/Pro plans are documented at a low daily request cap, while Business/Enterprise plans are documented at a per-minute rate. Orchestra therefore keeps Fireflies batch size capped at `50`, caps transcript-detail fan-out per sync run to the configured Fireflies batch size, fetches transcript details with bounded concurrency, honors `Retry-After` on HTTP `429`, retries through the existing provider retry policy, and keeps live Fireflies smoke outside baseline CI.

## Webhooks V2

Fireflies Webhooks V2 send HTTP `POST` requests. The supported event names used by Orchestra are:

- `meeting.transcribed`
- `meeting.summarized`
- legacy `Transcription completed`

The V2 payload format includes `meeting_id`, `event`, and `timestamp`. Legacy payloads may include `meetingId` and `eventType`.

When a signing secret is configured, Fireflies sends `X-Hub-Signature`. Verification must compute HMAC-SHA256 over the raw request body, prefix the hex digest with `sha256=`, and compare using timing-safe equality. Orchestra must reject Fireflies webhook requests when the raw body is unavailable, because reconstructed JSON is not a valid signature base.

Webhook-only mode proves event delivery only. Fireflies webhook payloads are not ingested inline as transcript evidence; transcript detail fetch requires API mode plus `FIREFLIES_API_KEY`. Because the reviewed Fireflies webhook payload does not include an Orchestra project/account binding, API-dependent Fireflies webhook sync requires an explicit connector scope such as `?connectorId=<communicationConnectorId>` on the configured webhook URL. Unscoped or unknown connector deliveries are signature-verified but ignored safely.

## Unsupported Or Deferred Provider Behavior

The official docs reviewed for this implementation do not expose a durable deleted-transcript feed or a durable updated-transcript cursor. Orchestra therefore treats update/delete detection as limited to the configured backfill window and any future provider/admin events.

Fireflies OAuth, upload-audio, realtime transcription, meeting analytics, sentiment scoring, talk-time analytics, and productivity analytics are out of scope for Orchestra launch readiness. The connector imports completed transcripts only.

## Privacy And Retention Notes

Fireflies transcript text is communication evidence, not Product Brain truth. Fireflies summaries and action items are AI-generated metadata and are marked `notTruth`.

Provider transcript URLs and recording URLs are suppressed by default through `FIREFLIES_ALLOW_TRANSCRIPT_PROVIDER_URLS=false` and `FIREFLIES_ALLOW_RECORDING_URLS=false`. If a production deployment enables either flag after a retention review, those URLs remain internal-only and must never appear in client-safe routes.

## Launch-Proof Status

Manual transcript import can be launch-ready without live Fireflies credentials. Live Fireflies provider proof requires `npm run smoke:connectors:fireflies:http` against real backend infrastructure and real Fireflies credentials. Dry-run and mock Fireflies smoke reports are diagnostics only.
