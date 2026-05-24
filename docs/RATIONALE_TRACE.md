# Rationale Trace

Feature 13 Part 3 adds Rationale Trace as a portable provenance primitive for the future FDE Readiness Dashboard.

Rationale Trace answers why a file, route, PR, branch, decision, Product Brain node, Live Doc section, or claim may exist by linking ordered evidence hops. Supported hop domains include engineering evidence items, GitHub PR/commit/review/comment evidence, existing accepted decisions, Product Brain/Live Doc references where available, Agent Runs, context packs, and manual links.

Confidence labels:

- `exact_link`
- `strong_semantic`
- `weak_semantic`
- `manual_linked`
- `unverified`

Exact links beat semantic links. Weak semantic links are possible related rationale, not confirmed cause. Low-confidence traces can return partial or low-confidence results instead of overclaiming.

Rationale Trace does not mutate Product Brain, Live Doc, accepted decisions, accepted changes, proposals, documents, GitHub, or repositories. It does not create accepted decisions and does not accept or reject proposals.

`mvp-v0` starts with deterministic/read-first trace sources: engineering evidence, PR/commit/review evidence from the GitHub foundation, existing accepted decisions, Product Brain/Live Doc references where linked, Fireflies/manual transcripts, Agent Runs, context packs, and manual links. Hidden providers are excluded by default, and semantic matching is disabled unless a future MVP flag explicitly enables it.
