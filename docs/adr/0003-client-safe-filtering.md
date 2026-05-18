# ADR-0003: Client-Safe Filtering

## Status
Accepted.

## Context
Client portal users need selected project truth without internal transcript, connector, proposal, decision, or message metadata.

## Decision
Client-safe routes expose only token-authorized projections. They must strip raw transcripts, speaker identities, provider refs, connector metadata, internal IDs, raw proposals, decision internals, job payloads, and internal open targets.

## Consequences
Frontend clients must not infer shareability client-side. Backend projection code and Socrates client-view retrieval own the trust boundary.
