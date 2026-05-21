# MVP HTTP Smoke GitHub Secrets Setup

## 1. Purpose

Manual HTTP smoke is the real staging proof path for the MVP backend. Dry-run, mock, and preflight reports are diagnostics only. The GitHub Actions workflow `.github/workflows/http-smoke.yml` is intentionally `workflow_dispatch` only and must run against a real deployed API, migrated database, worker, Redis/BullMQ, storage, AI providers, smoke users, and MVP runtime profile.

This document explains exactly which GitHub Environment secrets and variables must exist before running the manual workflow. Do not commit `.env` files, real passwords, provider tokens, database URLs, smoke reports containing secrets, or customer data.

## 2. Required GitHub Environment

Create a GitHub Environment named exactly:

```text
staging
```

Put HTTP smoke values under repository settings:

```text
Settings -> Environments -> staging -> Environment secrets
Settings -> Environments -> staging -> Environment variables
```

Do not put real staging credentials in repo files. `.env.mvp.staging.example` is only an operator reference.

## 3. Required Staging Secrets

| Name | Required? | Used By | Example / Format | Notes |
|---|---:|---|---|---|
| `STAGING_DATABASE_URL` | Yes | `npx prisma validate` | `postgresql://...` | Use the staging database URL. Do not print it in logs. |
| `STAGING_SMOKE_BASE_URL` | Yes, unless `SMOKE_BASE_URL` exists | Backend smoke and preflight | `https://staging-api.example.com` | Preferred staging API base URL secret. |
| `SMOKE_BASE_URL` | Fallback | Backend smoke and preflight | `https://staging-api.example.com` | Repository/environment fallback only. Prefer `STAGING_SMOKE_BASE_URL`. |
| `STAGING_MVP_SMOKE_BASE_URL` | Yes, unless MVP/base fallback exists | MVP smoke and preflight | `https://staging-api.example.com` | Preferred MVP API base URL secret. |
| `MVP_SMOKE_BASE_URL` | Fallback | MVP smoke and preflight | `https://staging-api.example.com` | Fallback if staging-specific name is not set. |
| `SMOKE_MANAGER_EMAIL` | Yes | Backend/MVP auth | smoke manager email | Smoke-only account. |
| `SMOKE_MANAGER_PASSWORD` | Yes | Backend/MVP auth | generated password | Secret. Rotate if exposed. |
| `SMOKE_DEV_EMAIL` | Yes | Equal access proof | smoke dev email | Smoke-only account. |
| `SMOKE_DEV_PASSWORD` | Yes | Equal access proof | generated password | Secret. |
| `SMOKE_CLIENT_EMAIL` | Yes | Client/internal leak checks | smoke client email | Required for leak-denial proof. |
| `SMOKE_CLIENT_PASSWORD` | Yes | Client/internal leak checks | generated password | Secret. |
| `METRICS_TOKEN` | Yes | Preflight `/metrics` probe | 32+ chars | Secret. The workflow checks presence only. |

## 4. Optional / Fallback Secrets

These are optional because MVP smoke falls back to the base smoke users above.

| Name | Required? | Used By | Notes |
|---|---:|---|---|
| `MVP_SMOKE_MANAGER_EMAIL` | No | MVP auth override | Use only if MVP smoke needs different users. |
| `MVP_SMOKE_MANAGER_PASSWORD` | No | MVP auth override | Secret. |
| `MVP_SMOKE_DEV_EMAIL` | No | MVP equal access override | Use only if needed. |
| `MVP_SMOKE_DEV_PASSWORD` | No | MVP equal access override | Secret. |
| `MVP_SMOKE_CLIENT_EMAIL` | No | MVP leak-check override | Use only if needed. |
| `MVP_SMOKE_CLIENT_PASSWORD` | No | MVP leak-check override | Secret. |

Fireflies live-provider proof secrets are required only when live Fireflies proof is requested by `MVP_SMOKE_EXPECT_FIREFLIES_LIVE=true`, `FIREFLIES_SMOKE_EXPECT_LIVE_API=true`, or `FIREFLIES_SMOKE_EXPECT_WEBHOOK=true`.

| Name | Required? | Used By | Notes |
|---|---:|---|---|
| `FIREFLIES_API_KEY` | Live Fireflies only | Fireflies API proof | Secret. |
| `FIREFLIES_WEBHOOK_SECRET` | Live Fireflies only | Fireflies webhook proof | Secret. |
| `FIREFLIES_SMOKE_MANAGER_EMAIL` | Live Fireflies only | Fireflies smoke auth | Smoke-only account. |
| `FIREFLIES_SMOKE_MANAGER_PASSWORD` | Live Fireflies only | Fireflies smoke auth | Secret. |
| `FIREFLIES_SMOKE_PROJECT_ID` | Live Fireflies only | Fireflies smoke project | Staging smoke project ID. |
| `FIREFLIES_SMOKE_TRANSCRIPT_ID` | Live Fireflies only | Fireflies transcript proof | Staging-safe transcript ID. |

## 5. Required Staging Variables

| Name | Required? | Recommended Value | Notes |
|---|---:|---|---|
| `SMOKE_EXPECT_AI` | Yes | `true` | Set `false` only for degraded diagnostics, not launch proof. |
| `SMOKE_EXPECT_WORKER` | Yes | `true` | Set `false` only for degraded diagnostics. |
| `SMOKE_CLIENT_PORTAL` | Yes | `true` or `false` | Must match staging client-leak proof expectations. |
| `MVP_SMOKE_EXPECT_AI` | Yes | `true` | Required for launch-quality MVP proof. |
| `MVP_SMOKE_EXPECT_WORKER` | Yes | `true` | Required for launch-quality MVP proof. |
| `MVP_SMOKE_EXPECT_FIREFLIES_LIVE` | Yes | `false` | Set `true` only when live Fireflies proof is intentionally required. |
| `SMOKE_ALLOW_LOCALHOST_HTTP` | Yes | `false` | Keep `false` for staging. |

## 6. Setup Through GitHub UI

1. Open the GitHub repository.
2. Go to `Settings -> Environments`.
3. Create or open the `staging` environment.
4. Add each required item from the secrets table under `Environment secrets`.
5. Add each required item from the variables table under `Environment variables`.
6. Keep production credentials separate from staging smoke credentials.
7. Do not paste secret values into issues, pull requests, workflow logs, or docs.

## 7. Setup Through GitHub CLI

Authenticate first:

```powershell
gh auth status
```

Set required secrets:

```powershell
gh secret set --env staging STAGING_DATABASE_URL --repo KarthikRamesh9149/orchestrav2
gh secret set --env staging STAGING_SMOKE_BASE_URL --repo KarthikRamesh9149/orchestrav2
gh secret set --env staging STAGING_MVP_SMOKE_BASE_URL --repo KarthikRamesh9149/orchestrav2
gh secret set --env staging SMOKE_MANAGER_EMAIL --repo KarthikRamesh9149/orchestrav2
gh secret set --env staging SMOKE_MANAGER_PASSWORD --repo KarthikRamesh9149/orchestrav2
gh secret set --env staging SMOKE_DEV_EMAIL --repo KarthikRamesh9149/orchestrav2
gh secret set --env staging SMOKE_DEV_PASSWORD --repo KarthikRamesh9149/orchestrav2
gh secret set --env staging SMOKE_CLIENT_EMAIL --repo KarthikRamesh9149/orchestrav2
gh secret set --env staging SMOKE_CLIENT_PASSWORD --repo KarthikRamesh9149/orchestrav2
gh secret set --env staging METRICS_TOKEN --repo KarthikRamesh9149/orchestrav2
```

Set required variables:

```powershell
gh variable set --env staging SMOKE_EXPECT_AI --body true --repo KarthikRamesh9149/orchestrav2
gh variable set --env staging SMOKE_EXPECT_WORKER --body true --repo KarthikRamesh9149/orchestrav2
gh variable set --env staging SMOKE_CLIENT_PORTAL --body true --repo KarthikRamesh9149/orchestrav2
gh variable set --env staging MVP_SMOKE_EXPECT_AI --body true --repo KarthikRamesh9149/orchestrav2
gh variable set --env staging MVP_SMOKE_EXPECT_WORKER --body true --repo KarthikRamesh9149/orchestrav2
gh variable set --env staging MVP_SMOKE_EXPECT_FIREFLIES_LIVE --body false --repo KarthikRamesh9149/orchestrav2
gh variable set --env staging SMOKE_ALLOW_LOCALHOST_HTTP --body false --repo KarthikRamesh9149/orchestrav2
```

## 8. Verify Setup

Run the local readiness helper before triggering the manual workflow:

```powershell
npm run ops:github-secrets:check -- --env staging --repo KarthikRamesh9149/orchestrav2
```

If live Fireflies proof is required:

```powershell
npm run ops:github-secrets:check -- --env staging --repo KarthikRamesh9149/orchestrav2 --require-fireflies-live
```

Then trigger:

```text
GitHub -> Actions -> Manual HTTP Smoke -> Run workflow
```

## 9. Expected Workflow Order

1. Checkout.
2. Setup Node.
3. `npm ci`.
4. `npm run prisma:generate`.
5. Validate required staging secrets and variables.
6. `npx prisma validate` using `STAGING_DATABASE_URL`.
7. `npm run smoke:http:preflight -- --json`.
8. `npm run smoke:backend:http`.
9. `npm run smoke:mvp:http`.
10. Upload smoke reports as artifacts.

## 10. Failure Modes

| Failure | Meaning | Owner Action |
|---|---|---|
| Missing staging secrets | Workflow cannot safely run proof | Add missing Environment secrets under `staging`. |
| Missing staging variables | Proof expectations are ambiguous | Add required Environment variables under `staging`. |
| Invalid DB URL | Prisma cannot validate schema against staging DB | DB owner fixes `STAGING_DATABASE_URL`. |
| API not reachable | Deployed backend is unavailable or URL is wrong | Backend/infra owner checks service and base URL. |
| Smoke users missing | Auth/equal-access proof cannot run | Backend/DB owner seeds or creates smoke users. |
| Worker unavailable | Worker-dependent MVP loop cannot complete | Infra/backend owner starts worker and Redis/BullMQ. |
| AI unavailable | Socrates/Product Brain proof degrades or fails | Backend/AI owner configures provider credentials. |
| Provider readiness gated | Live provider proof is not configured | Connector owner configures Fireflies only if required. |
| Client leak check failed | Internal/client boundary is unsafe | Backend/security owner investigates before release. |

## 11. Security Rules

- Never commit `.env`.
- Never paste secret values into docs, issues, PRs, or workflow logs.
- Rotate smoke passwords if leaked.
- Keep staging and production credentials separate.
- Use GitHub Environment secrets for manual HTTP smoke.
- Prefer OIDC or managed secret references where the hosting platform supports them.
- Dry-run/mock/preflight are not launch proof.
- HTTP smoke is launch proof only when both backend and MVP HTTP reports pass with `proofLevel=http`, `status=passed`, and real HTTP requests executed.
