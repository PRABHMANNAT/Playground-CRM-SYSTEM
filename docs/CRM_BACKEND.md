# Shared CRM backend

The CRM uses Fastify, PostgreSQL/Prisma, and authenticated founder accounts. Tasks, assignment history, meetings, pipeline records, notes, personal profiles, and team conversations persist in PostgreSQL. Direct conversations require project membership and are visible only to their participants. Shared channels support attachments up to 1 MB, reactions, and pins; the UI refreshes chat every four seconds and shows the latest 200 messages per conversation.

## Accounts

Initial usernames are `adi`, `veer`, and `prabh`. The private initial passwords remain in `.playground/local-login-credentials.txt` on the setup computer. Passwords and account verifiers must never be committed. Change a password in **Settings → Personal settings**; this invalidates the account's existing sessions. The server derives the acting user from their session, including task creators, assigners, and message senders.

Meet schedules native shared-calendar events and opens rooms on Playground Meet. Meeting times are stored as UTC instants and displayed for India (`Asia/Kolkata`) and Sydney (`Australia/Sydney`), including Sydney daylight saving and different local dates. Notes, pasted summaries, recording links, and imported TXT/MD/SRT/VTT transcripts save as shared project context in Memory, with tags linking them to the selected meeting. Text imports are limited to 200 KB and 60,000 characters. The calendar and dashboard also show both meeting time zones.

`scripts/seed-founders.ts` creates the founder accounts and shared Playground HQ project once. Subsequent runs preserve passwords, usernames, profiles, and records, including renamed usernames. Hosted setup reads `PLAYGROUND_FOUNDER_SEED_JSON`, a server-only Secret containing the generated account seed. Live builds never publish `local-accounts.json`.

## Local development

Install Node.js 22 and PostgreSQL with pgcrypto and a compatible pgvector extension. On Windows, `PG_BIN` can point to the official PostgreSQL binaries; the setup also recognizes `.playground/postgres-official/pgsql/bin`.

```powershell
npm ci
npm --prefix apps/beta-web ci
npm run backend:setup
node --env-file=.playground/backend.env --import tsx src/server.ts
```

This setup operates only on its dedicated PostgreSQL database at `127.0.0.1:55432/playground_hq`. It creates private credentials in `.playground/backend.env`. Local jobs run inline and file storage stays local.

For the frontend, put the following in the ignored `apps/beta-web/.env.local`, then run Vite on port 5178:

```dotenv
VITE_PREVIEW_MODE=false
VITE_AUTH_MODE=required
PLAYGROUND_API_ORIGIN=http://127.0.0.1:5177
```

```powershell
npm --prefix apps/beta-web run dev -- --host 127.0.0.1 --port 5178 --strictPort
```

The previous browser-only preview remains available through `scripts/build-vercel.mjs` and `deploy/vercel.ui-only.json`. Browser preview data is retained on the original device; it is not automatically imported into the shared workspace.

## Vercel

`vercel.json` deploys the web UI, container API, and BullMQ worker together in Singapore using Vercel Services and Daemons (currently public beta). The web build generates Prisma, applies migrations with the unpooled database URL, seeds missing founder accounts, and builds the authenticated UI. Production uses Neon Postgres, an Upstash Redis queue with eviction disabled, and private Vercel Blob file storage. Secrets belong in Vercel environment variables.

Required server configuration includes `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `REDIS_URL`, `BLOB_READ_WRITE_TOKEN`, `PLAYGROUND_STORAGE_DRIVER=vercel_blob`, `QUEUE_MODE=bullmq`, `AUTH_MODE=required`, `SIGNUP_MODE=disabled`, `DEPLOYMENT_ENV=production`, explicit HTTPS app/frontend/CORS URLs, strong independent JWT/token secrets, `CONNECTOR_CREDENTIAL_VAULT_MODE=managed_reference`, and `OBSERVABILITY_MODE=platform`.

Use `PLAYGROUND_STORAGE_DRIVER`, since `STORAGE_DRIVER` is also used by the container builder. Production credentials differ from preview credentials. Preview deployments use their Neon branch, private Blob storage, and inline jobs under staging validation; the continuous worker runs only in production. Free provider quotas still apply, including the worker's continuous memory usage.

AI and external calendar/communication integrations require their own provider credentials. Without an AI key, Socrates reports that generation is unavailable; it does not return mock answers. Paid AI configuration also requires explicit cost telemetry rates.

## Verification

```powershell
npx tsc -p tsconfig.runtime.json --noEmit
npx vitest run tests/auth-service.test.ts tests/env-config.test.ts tests/playground-records.test.ts tests/task-assignment.test.ts tests/team-chat-ui.test.ts
node --env-file=.playground/backend.env --import tsx scripts/smoke/crm-backend-http.ts
node scripts/build-cloud-web.mjs
```

The HTTP smoke script operates only against localhost. It checks the three logins, shared task assignment history, conflict detection, sender spoof rejection, channel/DM access, reactions/pins, profile persistence, and password/session revocation. It restores the original password/profile and removes its own test fixtures.
