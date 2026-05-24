# Product Brain Agent Files

Feature 12 Step 1 adds the MVP-safe backend foundation for Product Brain Agent Files. These are generated Markdown projections stored inside Orchestra so coding agents can later receive persistent repo-context files without copy-pasting from the app.

Step 1 does not write to GitHub, commit files, open PRs, create a local CLI, run automatic sync, expose MCP resources for these files, or overwrite repository `AGENTS.md`. Generated files are derived projections only; they are not Product Brain truth.

## Default MVP File Set

The default file set contains exactly seven Markdown files:

- `AGENTS.md`
- `ORCHESTRA_CONTEXT.md`
- `docs/orchestra/PRODUCT_BRAIN.md`
- `docs/orchestra/CODING_REQUIREMENTS.md`
- `docs/orchestra/OPEN_QUESTIONS.md`
- `docs/orchestra/AGENT_MEMORY.md`
- `docs/orchestra/DRIFT_AND_REVIEW.md`

Each file records generated metadata, Product Brain/Live Doc version metadata where available, citations, openTargets, limitations, warnings, stale-reason metadata, and a content hash.

## MVP Provider Gating

MVP agent files include only MVP-safe communication evidence. Manual import and Fireflies are allowed by default. Slack, Gmail, Outlook, Microsoft Teams, and WhatsApp Business are excluded unless MVP flags explicitly enable them. Excluded evidence produces generic limitations/warnings and must not leak hidden provider thread names, message IDs, raw transcript bodies, or provider metadata.

## API

- `GET /v1/projects/:projectId/agent-files`
- `POST /v1/projects/:projectId/agent-files/file-sets`
- `GET /v1/projects/:projectId/agent-files/default`
- `POST /v1/projects/:projectId/agent-files/default/preview`
- `POST /v1/projects/:projectId/agent-files/default/generate`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId`
- `POST /v1/projects/:projectId/agent-files/file-sets/:fileSetId/preview`
- `POST /v1/projects/:projectId/agent-files/file-sets/:fileSetId/generate`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/files/:fileId`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/files/:fileId/versions`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/files/:fileId/versions/:versionId`

Preview returns generated Markdown without final file-version persistence. Generate persists file versions inside Orchestra only and returns `noRepoWrite: true`.

## Truth And Safety

Agent files must not mutate Product Brain, Live Doc, source documents, proposals, accepted decisions, evidence, GitHub, or repository files. Pending proposals and rejected proposals are not current truth. Agent runs are implementation evidence. Quality/drift reviews are review aids. Generated Markdown labels these boundaries directly for downstream coding agents.

The generator redacts secret-like strings before returning or persisting Markdown and writes audit events for file set creation, preview, generation, version creation, disabled-provider exclusions, and generation failures.

## Database

The Step 1 migration is additive. It adds `agent_markdown_file_sets`, `agent_markdown_files`, `agent_markdown_file_versions`, `agent_markdown_sync_runs`, and supporting enums/indexes. It stores no GitHub tokens, provider credentials, OAuth tokens, raw MCP tokens, or signed URLs.
