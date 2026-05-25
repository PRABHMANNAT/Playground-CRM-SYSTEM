# Product Brain Agent Files

Feature 12 Step 1 adds the MVP-safe backend foundation for Product Brain Agent Files. Step 2 makes those files self-updating inside Orchestra with staleness checks, refresh, diff, download bundle, local CLI sync contract APIs, generated/manual zone markers, conflict reporting, and MCP read access. Step 3 adds MVP-safe quality scoring, generated-file drift detection, release gates, dashboard/Socrates status integration, MCP quality/drift reads, and GitHub PR sync readiness. Feature 13 Part 4 adds Engineering Readiness projection lines to generated agent-memory/drift files when a readiness-first dashboard snapshot exists.

In `mvp-v0`, GitHub PR sync is disabled or readiness-gated by default. If enabled later, it may only include allowlisted generated Markdown files, never code files, and never auto-merges or pushes directly to protected branches. Generated files, quality reports, drift reports, sync runs, and PRs are derived projections or operational metadata only; they are not Product Brain truth.

Engineering Readiness content summarizes Mock vs Real coverage, open seams, blocking conflicts, unsafe-to-touch files, agent runs needing review, and branch/deploy truth. It is generated from dashboard evidence and remains projection-only. It does not mutate Product Brain, Live Doc, proposals, accepted decisions, GitHub, or repository files, and in MVP mode it excludes hidden provider evidence by default.

Step 3 also treats user-supplied PR metadata and local CLI sync metadata as untrusted. Secret-like values in PR titles/bodies, conflict summaries, sync summaries, or changed-file metadata are blocked or redacted before storage and audit.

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

MVP agent files include only MVP-safe communication evidence. Manual import, Fireflies, Slack, ClickUp, and Granola are allowed by default. Gmail, Outlook, Microsoft Teams, and WhatsApp Business are excluded unless MVP flags explicitly enable them. Excluded evidence produces generic limitations/warnings and must not leak hidden provider thread names, message IDs, raw transcript bodies, or provider metadata.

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
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/github-readiness`
- `POST /v1/projects/:projectId/agent-files/file-sets/:fileSetId/sync/github-pr`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/quality`
- `POST /v1/projects/:projectId/agent-files/file-sets/:fileSetId/quality/refresh`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/drift`
- `POST /v1/projects/:projectId/agent-files/file-sets/:fileSetId/drift/refresh`
- `GET /v1/projects/:projectId/agent-files/file-sets/:fileSetId/release-gate`
- `POST /v1/projects/:projectId/agent-files/file-sets/:fileSetId/release-gate/check`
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
- `orchestra.get_agent_file_quality`
- `orchestra.get_agent_file_drift`
- `orchestra.get_agent_file_sync_status`
- `orchestra.get_agent_file_github_readiness`

`orchestra.refresh_agent_files` is optional and controlled-write gated. It only regenerates versions inside Orchestra and cannot mutate Product Brain, Live Doc, proposals, accepted decisions, GitHub, or repository files.

## Truth And Safety

Agent files must not mutate Product Brain, Live Doc, source documents, proposals, accepted decisions, evidence, GitHub, or repository files. Pending proposals and rejected proposals are not current truth. Agent runs are implementation evidence. Quality/drift reviews are review aids. Generated Markdown labels these boundaries directly for downstream coding agents.

The generator redacts secret-like strings before returning or persisting Markdown and writes audit events for file set creation, preview, generation, staleness, refresh, diff, manifest, latest fetch, download, conflict, sync run lifecycle, disabled-provider exclusions, and generation failures.

## Database

The Step 1 migration is additive. It adds `agent_markdown_file_sets`, `agent_markdown_files`, `agent_markdown_file_versions`, `agent_markdown_sync_runs`, and supporting enums/indexes. Step 2 adds enum values for file status and sync modes only. Step 3 additively adds quality/drift report tables plus sync/citation enum values. It stores no GitHub tokens, provider credentials, OAuth tokens, raw MCP tokens, or signed URLs.

Quality and drift reports are deterministic release aids. They check all seven files, MVP provider gating, limitations/citations/openTargets, stale/conflict status, generated/manual markers, secret-like content, branch rules, truth-boundary wording, unsupported GitHub/MCP/auto-merge claims, and readiness for download/local sync/GitHub PR sync.
