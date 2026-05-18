# ADR-0005: Fireflies.ai Readiness Gating

## Status
Accepted.

## Context
Fireflies.ai transcripts are meeting evidence. Manual import can be launch-ready without live credentials, while live GraphQL sync/webhooks require external Fireflies configuration and proof.

## Decision
`fireflies_ai` remains inside the communication layer. Manual transcript import is supported in `manual_only` mode. API sync and webhook behavior are readiness-gated unless the matching env secrets and live provider smoke are configured. Dry-run/mock smoke cannot claim live provider launch proof.

## Consequences
Fireflies pilot fallback remains available without provider credentials. Live Fireflies launch claims require `smoke:connectors:fireflies:http` with full-proof checklist and real credentials.
