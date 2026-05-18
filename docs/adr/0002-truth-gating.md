# ADR-0002: Truth Gating

## Status
Accepted.

## Context
Documents, messages, transcript segments, AI summaries, message insights, thread insights, and proposals are evidence. They must not silently mutate current Product Brain truth.

## Decision
Only manager acceptance of a reviewable proposal can create a newer accepted Product Brain version. Accepted changes preserve source document/message/thread/chunk provenance. Fireflies.ai summaries and action items remain metadata/evidence only.

## Consequences
The system favors auditable review over automatic truth mutation. Evals and smoke must distinguish evidence, needs-review proposals, accepted proposals, and current truth.
