# FDE Readiness Dashboard

Feature 13 Part 1 implements the GitHub Integration Foundation. Feature 13 Part 2 adds the MVP-safe Engineering Evidence Index. Part 3 creates FDE Readiness Intelligence on top of that evidence for Conflict Radar, Safe-to-Touch, Duplicate Work Detection, Live Working Map, Rationale Trace, and decision engineering links.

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
- Conflict Radar findings from deterministic overlap, route, TODO/drift, and agent/PR evidence.
- Safe-to-Touch signals with `green`, `yellow`, `red`, and `unknown` status.
- Duplicate work findings from file/route overlap.
- Near-real-time Live Working Map signals from evidence, not true IDE live presence.
- Rationale Trace records and trace hops with confidence labels.
- Decision engineering links to existing accepted decisions.
- Frontend/API readiness contracts for future setup screens.

Not implemented in Part 3:

- Part 3 does not write to GitHub.
- Part 3 does not mutate Product Brain.
- GitHub write automation.
- GitHub PR creation, branch creation, comments, review requests, file writes, or auto-merge.
- Deploy actions.
- Context Snapshot Button.
- True VS Code/Cursor/IDE live presence.
- Part 3 does not implement the final full dashboard replacement.
- Product Brain mutation.
- Live Doc mutation.
- Proposal acceptance/rejection.
- Accepted decision creation.

GitHub data and FDE readiness findings are engineering evidence, not Product Brain truth. Readiness intelligence remains an operational warning/provenance layer unless a future reviewed workflow explicitly promotes a change through Orchestra's truth-gated path. Low-confidence rationale traces are possible related rationale, not confirmed truth.

MVP note: `mvp-v0` includes a read-first, MVP-safe intelligence layer. It excludes hidden communication providers by default, broad repo scanning, client-facing readiness output, PR automation, repo writes, auto-merge, true IDE presence, direct deploy actions, and any Product Brain/Live Doc/proposal mutation.
