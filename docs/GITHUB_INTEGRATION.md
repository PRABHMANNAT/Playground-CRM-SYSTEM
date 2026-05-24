# GitHub Integration Foundation

Feature 13 Part 1 adds a read-first GitHub integration foundation for Orchestra. It maps GitHub App installations, repositories, repository-project links, optional GitHub user identities, webhook deliveries, sync runs, and normalized engineering evidence.

GitHub evidence is not Product Brain truth. PRs, commits, branches, reviews, check runs, and deployment events are project-scoped engineering evidence that can support future dashboard readiness and reviewed truth workflows. They do not mutate Product Brain, Live Doc, accepted decisions, accepted changes, proposals, or source evidence.

## Safety Model

- Uses GitHub App installation metadata and optional GitHub user linking.
- Does not use personal access tokens as product architecture.
- Does not store raw GitHub tokens, private keys, webhook secrets, OAuth secrets, MCP tokens, provider credentials, or unbounded repository contents in Prisma.
- Installation callbacks verify installation metadata with the GitHub App API outside test mode before persisting.
- Repository/project links verify installation-scoped repository access outside test mode before persisting.
- Direct `github_user_id`/`github_login` identity callbacks are test-mode only; production user linking requires OAuth code exchange.
- Verifies webhook signatures with `GITHUB_APP_WEBHOOK_SECRET`.
- Dedupes webhook deliveries by GitHub delivery ID, event type, and installation.
- Stores bounded, redacted webhook metadata and normalized evidence only.
- Keeps `GITHUB_READ_ONLY_MODE=true`.
- Rejects `GITHUB_WRITE_ACTIONS_ENABLED=true`.
- Keeps `GITHUB_CONTENT_SCAN_ENABLED=false` for Part 1.
- Does not create PRs, comments, review requests, branches, commits, deploys, or auto-merges.

## API Contract

Routes are under `/v1`:

- `GET /github/readiness`
- `GET /github/install-url`
- `GET /github/callback?installation_id=...&setup_action=...`
- `GET /github/installations`
- `GET /github/installations/:installationId/repositories`
- `GET /github/user-link`
- `GET /github/user-link/start`
- `GET /github/user-link/callback`
- `POST /github/user-link/revoke`
- `POST /webhooks/github`
- `GET /projects/:projectId/github`
- `POST /projects/:projectId/github/repositories/link`
- `POST /projects/:projectId/github/backfill`
- `GET /projects/:projectId/github/sync-runs`
- `POST /projects/:projectId/github/repositories/:repoLinkId/archive`

Internal routes require authenticated non-client users. Project routes enforce active project membership; repository linking, archive, and backfill require project setup/manager access. In `mvp-v0`, safe read/status routes are available to active internal project members under the MVP equal-access profile, while setup/backfill actions remain server-side guarded and all GitHub write actions remain unavailable.

Backfill is read-only. In incremental/full mode it pulls bounded repository metadata, branches, pull requests, PR changed files, commits, commit changed files, PR reviews, and PR review comments. It stores normalized engineering evidence only and does not fetch or store unbounded repository contents.

## Data Model

New additive models:

- `GitHubInstallation`
- `GitHubRepository`
- `GitHubRepositoryProjectLink`
- `GitHubUserLink`
- `GitHubWebhookEvent`
- `GitHubSyncRun`
- `GitHubEngineeringEvidence`

The migration is additive and does not drop tables, columns, enum values, or existing data.

## Webhooks

Supported events:

- `installation`
- `installation_repositories`
- `pull_request`
- `pull_request_review`
- `pull_request_review_comment`
- `push`
- `check_suite`
- `check_run`
- `deployment`
- `deployment_status`
- `issue_comment`

Unsupported events are ignored safely after signature verification. Webhook payloads are never trusted for project IDs; the service resolves installation and repository mapping server-side.

Invalid-signature deliveries are stored as bounded redacted metadata and deduped by delivery ID/event before any processing. Null installation values are not relied on for database uniqueness.

## Environment

GitHub integration is disabled unless configured:

```env
GITHUB_INTEGRATION_ENABLED=false
GITHUB_WEBHOOKS_ENABLED=false
GITHUB_BACKFILL_ENABLED=false
GITHUB_USER_LINKING_ENABLED=false
GITHUB_CONTENT_SCAN_ENABLED=false
GITHUB_READ_ONLY_MODE=true
GITHUB_WRITE_ACTIONS_ENABLED=false
```

Production deployments that enable GitHub integration must configure the GitHub App ID, private key, setup URL, and webhook secret if webhooks are enabled. Secret values must remain in managed environment/secret infrastructure, not database rows.

## Engineering Evidence Index dependency

Feature 13 Part 2 consumes Part 1 `GitHubEngineeringEvidence` records through the Engineering Evidence Index. It does not reimplement GitHub App installation, webhooks, user linking, or backfill. It normalizes existing GitHub evidence into provider-neutral `EngineeringEvidenceItem` rows and MVP-safe foundation views. GitHub remains read-first; Part 2 does not write to GitHub, create PRs/comments/branches/commits, auto-merge, mutate Product Brain, mutate Live Doc, or accept/reject proposals.

## MVP Profile

`mvp-v0` uses the same read-first contract but keeps GitHub as project engineering evidence only. `MVP_ENABLE_GITHUB_INTEGRATION=true` may expose readiness/status when configured, `MVP_GITHUB_READ_ONLY=true` is required, and `MVP_GITHUB_WRITE_ACTIONS_ENABLED=false`, `MVP_GITHUB_CONTENT_SCAN_ENABLED=false`, and `MVP_GITHUB_PR_AUTOMATION_ENABLED=false` are enforced. There is no client-facing GitHub integration, no PR creation, no repo mutation, no auto-merge, and no Product Brain/Live Doc/proposal truth mutation.
