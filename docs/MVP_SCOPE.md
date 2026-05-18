# MVP Scope

`mvp-v0` is a same-repo backend branch/profile, not a stripped backend or a copied repo. It keeps the full TypeScript/Fastify codebase, Prisma schema, migrations, role fields, Product Brain versioning, truth-gating internals, audit records, communication evidence, and future-ready modules.

MVP behavior is opt-in through runtime flags. With `MVP_MODE=true` and `MVP_EQUAL_PROJECT_ACCESS=true`, active internal project members with project role `manager` or `dev` can use selected MVP-safe project mutation paths equally. Normal mode keeps the existing manager/dev/client authorization model.

## Included In Part 1

- Central MVP feature flags in `src/config/env.ts`.
- Central policy helpers in `src/lib/mvp/policy.ts`.
- Equal active-internal-member access for selected existing MVP-safe actions.
- Provider gating that keeps `manual_import` and `fireflies_ai` visible while disabling direct Slack, Gmail, Outlook, Microsoft Teams, and WhatsApp providers in MVP mode by default.
- Feature-visibility gates for finance, subscriptions, external calendar sync, client portal exposure, audio transcription, Calendly, and version history.
- Documentation and tests for normal-mode compatibility and MVP behavior.

## Explicitly Not Included In Part 1

- New PRD/SRS generation flow.
- New manual context model.
- Image/chart/screenshot context model.
- Mermaid diagram persistence.
- Coding requirements extraction.
- Socrates action layer.
- MVP smoke script.
- New calendar or Calendly integration.

These remain later MVP steps. The Part 1 branch only adds the runtime profile and policy foundation.

## Safety Boundaries

- Client-token routes remain separate and do not gain internal project access.
- JWT users with `workspaceRoleDefault=client` remain blocked from internal routes.
- Project-role `client`, inactive members, non-members, wrong-org users, and wrong-project users remain blocked.
- Client-safe projections remain filtered and must not expose internal communication, connector, proposal, or provider metadata.
- Fireflies.ai remains communication evidence, not Product Brain truth.
