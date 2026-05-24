# FDE Readiness Dashboard

Feature 13 Part 1 implements only the GitHub Integration Foundation for the future FDE Readiness Dashboard. Feature 13 Part 2 adds the MVP-safe Engineering Evidence Index foundation that future FDE screens will read.

Implemented now:

- GitHub App installation metadata.
- Repository metadata.
- Repository-to-project mapping.
- Optional GitHub user identity linking.
- Webhook signature verification and dedupe.
- Read-only backfill/sync-run foundation.
- Normalized GitHub engineering evidence records.
- Provider-neutral engineering evidence records from GitHub, Agent Runs, route registry, and manual entries.
- Mock vs Real Registry foundation.
- Integration Seams foundation.
- Branch & Deploy Truth foundation.
- TODO/FIXME foundation.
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
- Full Conflict Radar.
- Full Safe-to-Touch scoring.
- Full Rationale Trace.
- Final dashboard intelligence.

GitHub data is engineering evidence, not Product Brain truth. Future dashboard findings must remain review aids unless they pass through Orchestra's existing truth-gated workflow.

MVP note: `mvp-v0` includes only the read-only foundation needed for future FDE setup screens and evidence ingestion. It does not expose client GitHub views, PR automation, repo writes, content scanning, or dashboard intelligence beyond readiness/sync status contracts.
