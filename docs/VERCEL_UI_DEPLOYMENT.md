> This is the optional browser-only preview. The active deployment uses [the shared CRM backend](CRM_BACKEND.md). Use `deploy/vercel.ui-only.json` for this preview configuration.

# Deploy the CRM UI to Vercel

This deploys the existing CRM interface, personal sign-ins, task assignment, profile settings, and internal chat preview. It does not start PostgreSQL, Redis, the API, or a worker. Data stays in each browser; separate devices do not share tasks, chats, or profile changes yet. The hosted sign-ins remain a UI preview rather than server-enforced authentication.

## Import settings

Import **PRABHMANNAT/Playground-CRM-SYSTEM** in Vercel and deploy the `main` branch.

| Setting | Value |
| --- | --- |
| Root Directory | Repository root (`.`), not `apps/beta-web` |
| Framework Preset | Vite |
| Install Command | `npm --prefix apps/beta-web ci --include=dev` |
| Build Command | `node scripts/build-vercel.mjs` |
| Output Directory | `apps/beta-web/dist` |
| Node.js | 22.x or newer supported LTS |

The commands, output directory, route fallback, and response headers are already defined in the root `vercel.json`. Remove old overrides that reference Docker, services, or workers if reusing an existing Vercel project.

## Configure the preview accounts before deploying

1. On your computer, run `node scripts/setup-local-accounts.mjs` if local accounts have not been generated yet. Existing accounts are preserved.
2. In Vercel → Project Settings → Environment Variables, add **`PLAYGROUND_PREVIEW_ACCOUNTS_JSON`**. Its value is the complete JSON text in **`apps/beta-web/public/local-accounts.json`** on your computer. Include the Production and Preview environments you intend to deploy.
3. Deploy. Use the usernames and passwords in **`.playground/local-login-credentials.txt`**. The default usernames are `adi`, `veer`, and `prabh`.

Do not put this variable under a `VITE_` prefix. The build script validates the seed, strips unrelated fields, and emits only initial profiles and salted password verifiers in `local-accounts.json`. That file is downloadable by the preview browser, so these preview credentials must not be reused for other services. Plaintext passwords, local environment files, browser edits, and the credentials text file are not uploaded or committed.

The build enables `VITE_PREVIEW_MODE=true` explicitly for the UI deployment. No API keys, database URLs, or Redis credentials are needed. A hosted build without the account variable fails with a setup message instead of deploying an unusable login screen. The seed is consistent across rebuilds when the variable stays the same.

Local password/profile changes are browser-specific and do not update the deployment seed. The hosted domain starts with its own browser storage; localhost data is not transferred. Clearing that domain's site data restores the initial accounts and clears local workspace changes.

## Verify before deploying

From the repository root:

```sh
npm --prefix apps/beta-web ci --include=dev
node scripts/setup-local-accounts.mjs
npm run build:vercel
npm --prefix apps/beta-web run preview -- --host 127.0.0.1 --port 5179 --strictPort
```

Local builds can use the ignored local account seed. Vercel builds always require the environment variable. Check `/login`, sign in, then refresh `/tasks`, `/calendar`, and `/settings/profile`. Founder images and the account seed must load, and the UI should report that changes stay in the browser.

The SPA routing follows the [Vercel Vite guide](https://vercel.com/docs/frameworks/frontend/vite#using-vite-to-make-spas). The previous full-backend configuration is retained in `deploy/vercel.full-backend.json` for later setup; it is not active. When the backend is ready, disable preview mode and configure real API/auth/storage connections before changing deployment architecture.
