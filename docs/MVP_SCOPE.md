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
- New manual context model beyond Part 4.
- Image/chart/screenshot context model beyond the Part 5 stored captioned-context path.
- Mermaid diagram persistence.
- Coding requirements extraction.
- Socrates action layer.
- MVP smoke script.
- New calendar or Calendly integration.

These remain later MVP steps. The Part 1 branch only adds the runtime profile and policy foundation.

## Included Through Part 5 On `mvp-v0`

- Part 2: lightweight `ProjectResponsibility` rows for team ownership/task context, dashboard summaries, audit events, and Socrates `project_responsibility` evidence.
- Part 3: generated PRD/SRS documents persisted through immutable `Document`/`DocumentVersion` flow and normal parse/chunk/embed/Product Brain rebuild paths.
- Part 4: internal manual context entries (`ProjectContextEntry`) with dedicated chunks, metadata-only attachments, soft delete, audit/change tracking, Socrates `project_context` evidence, dashboard `manualContext` summary, and generated-document `context:<uuid>` refs.
- Part 5: multipart context uploads for charts, screenshots, WhatsApp screenshots, and PDF/DOCX/TXT/Markdown context files. Image bytes are stored safely but only caption/description/manual summary is indexed; audio transcription, OCR-heavy behavior, direct WhatsApp integration, and fake vision summaries remain out of scope.

Manual and image context remain source evidence only. They do not automatically mutate accepted Product Brain or Live Doc truth.

## Safety Boundaries

- Client-token routes remain separate and do not gain internal project access.
- JWT users with `workspaceRoleDefault=client` remain blocked from internal routes.
- Project-role `client`, inactive members, non-members, wrong-org users, and wrong-project users remain blocked.
- Client-safe projections remain filtered and must not expose internal communication, connector, proposal, or provider metadata.
- Fireflies.ai remains communication evidence, not Product Brain truth.
