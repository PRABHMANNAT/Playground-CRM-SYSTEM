# Product Brain Agent Files

Feature 12 Step 1 adds the MVP-safe backend foundation for Product Brain Agent Files. Step 2 makes those files self-updating inside Orchestra with staleness checks, refresh, diff, download bundle, local CLI sync contract APIs, generated/manual zone markers, conflict reporting, and MCP read access.

Step 2 still does not write to GitHub, commit files, open PRs, create GitHub branches, create a local CLI binary, auto-merge, or write local files from the backend. Generated files are derived projections only; they are not Product Brain truth.

## Default MVP File Set

The default file set contains exactly seven Markdown files:

- `AGENTS.md`
- `ORCHESTRA_CONTEXT.md`
- `docs/orchestra/PRODUCT_BRAIN.md`
- `docs/orchestra/CODING_REQUIREMENTS.md`
- `docs/orchestra/OPEN_QUESTIONS.md`
- `docs/orchestra/AGENT_MEMORY.md`
- `docs/orchestra/DRIFT_AND_REVIEW.md`

Each file records generated metadata, Product Brain/Live Doc version metadata where available, citations, openTargets, limitations, warnings, stale-reason metadata, content hashes, and generated/manual zone hashes where available.

Generated Markdown is wrapped with:

- `<!-- ORCHESTRA BEGIN generated -->`
- `<!-- ORCHESTRA END generated -->`
- `<!-- ORCHESTRA BEGIN manual-notes -->`
- `<!-- ORCHESTRA END manual-notes -->`

Future local tools must update only the generated zone and preserve manual notes. Missing or modified markers are reported as sync conflicts, not silently overwritten.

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
- `POST /v1/projects/:projectId/agent-files/file-sets/:fileSetId/refresh`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/staleness`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/diff`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/download`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/manifest`
- `POST /v1/projects/:projectId/agent-files/file-sets/:fileSetId/conflicts`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/files/:fileId/latest`
- `POST /v1/projects/:projectId/agent-files/file-sets/:fileSetId/sync-runs`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/sync-runs`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/sync-runs/:syncRunId`
- `PATCH /v1/projects/:projectId/agent-files/file-sets/:fileSetId/sync-runs/:syncRunId`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/files/:fileId`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/files/:fileId/versions`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/files/:fileId/versions/:versionId`

Preview returns generated Markdown without final file-version persistence. Generate and refresh persist file versions inside Orchestra only and return `noRepoWrite: true`. Diff and staleness are deterministic operational metadata. Download returns a JSON bundle containing all seven Markdown files, `manifest.json`, and `README_GENERATED_BY_ORCHESTRA.md`; it does not create a repository artifact or PR.

## MCP Read Access

MCP exposes read-only MVP-safe agent-file resources and tools where MCP is enabled:

- Resources under `orchestra://projects/:projectId/agent-files/...`
- `orchestra.list_agent_files`
- `orchestra.get_agent_file`
- `orchestra.get_agent_file_status`
- `orchestra.get_stale_agent_files`

`orchestra.refresh_agent_files` is optional and controlled-write gated. It only regenerates versions inside Orchestra and cannot mutate Product Brain, Live Doc, proposals, accepted decisions, GitHub, or repository files.

## Truth And Safety

Agent files must not mutate Product Brain, Live Doc, source documents, proposals, accepted decisions, evidence, GitHub, or repository files. Pending proposals and rejected proposals are not current truth. Agent runs are implementation evidence. Quality/drift reviews are review aids. Generated Markdown labels these boundaries directly for downstream coding agents.

The generator redacts secret-like strings before returning or persisting Markdown and writes audit events for file set creation, preview, generation, staleness, refresh, diff, manifest, latest fetch, download, conflict, sync run lifecycle, disabled-provider exclusions, and generation failures.

## Database

The Step 1 migration is additive. It adds `agent_markdown_file_sets`, `agent_markdown_files`, `agent_markdown_file_versions`, `agent_markdown_sync_runs`, and supporting enums/indexes. Step 2 adds enum values for file status and sync modes only. It stores no GitHub tokens, provider credentials, OAuth tokens, raw MCP tokens, or signed URLs.
