# FDE Readiness Dashboard

Feature 13 Part 1 implements only the GitHub Integration Foundation for the future FDE Readiness Dashboard.

Implemented now:

- GitHub App installation metadata.
- Repository metadata.
- Repository-to-project mapping.
- Optional GitHub user identity linking.
- Webhook signature verification and dedupe.
- Read-only backfill/sync-run foundation.
- Normalized GitHub engineering evidence records.
- Frontend/API readiness contracts for future setup screens.

Not implemented in Part 1:

- Live Working Map.
- Conflict Radar.
- Safe-to-Touch scoring.
- Branch & Deploy Truth panels.
- Rationale Trace.
- Agent Activity dashboard intelligence.
- TODO/FIXME aggregation.
- Mock vs Real Registry.
- Integration Seam detection.
- GitHub write automation.

GitHub data is engineering evidence, not Product Brain truth. Future dashboard findings must remain review aids unless they pass through Orchestra's existing truth-gated workflow.

MVP note: `mvp-v0` includes only the read-only foundation needed for future FDE setup screens and evidence ingestion. It does not expose client GitHub views, PR automation, repo writes, content scanning, or dashboard intelligence beyond readiness/sync status contracts.
