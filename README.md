# Playground CRM

Playground CRM includes the company workspace in apps/beta-web and the Fastify API, PostgreSQL database, audit/approval services, and background worker. Adhiraj, Veer, and Prabh have individual authenticated accounts. Tasks retain creator and assignment history; profiles and team conversations persist in the shared database.

## Run and deploy

The self-hosted target is [one Oracle Cloud Always Free Linux ARM64 VM](deploy/oracle/README.md). See [Shared CRM backend](docs/CRM_BACKEND.md) for local development and the existing Vercel setup.

Root vercel.json deploys the frontend, API, and worker together in Singapore. Hosted resources are Neon PostgreSQL, Upstash Redis, and private Vercel Blob storage. Server secrets and founder account seeds are excluded from Git.

The browser-only preview remains an optional development mode; its configuration is archived at deploy/vercel.ui-only.json. Browser-local records are retained on their original device and are not automatically copied into the shared workspace.

AI generation and external OAuth integrations require their own provider credentials. Without an AI key, Socrates displays an unavailable state. Core CRM records, task assignment, calendars, chat, profiles, and private file storage operate independently of AI.

Team chat has founder direct messages, a **Both** group, and the shared **Leads**, **Product**, and **Events** channels. Unread counts and recent messages appear on Overview and in workspace notifications. Attachments support images, audio, video, PDF, DOCX, spreadsheets, presentations, and text, up to 25 MiB each. Images can be cropped before upload; DOCX previews show extracted text. Spreadsheets and presentations can be downloaded. Retrieving uploads requires conversation access.

Tag `@Socrates` in team chat to choose three fixed Playground questions: what Playground is, five relevant competitors, and how it works. These short preset answers use founder-supplied context, include official competitor links, and work without an AI key. They appear alongside the stored question for all conversation members; other questions still require an API connection.

Scheduled messages persist in PostgreSQL and are delivered by the Redis worker, with a recovery scan for overdue messages. Senders can cancel pending messages. The browser-only preview supports files up to 1 MB and does not deliver scheduled messages.

Memory accepts PDF, DOCX, PPT/PPTX, XLSX, ODT/ODP/ODS, RTF, CSV, Markdown and text files up to 25 MiB. Previews stay inside the CRM: PDF page/zoom controls, Office document and spreadsheet previews, and readable slide previews for legacy PPT. Original downloads and source-text citations remain available. The Oracle setup stores uploads in a private volume. Document parsing and lexical search work without an AI key.

Memory also supports image uploads, shared notes, and named sections. Move or copy items between sections without changing their original files or citations. Image assets includes the Playground harbor artwork; Important files includes downloadable logos and copyable company context.

Use **Ask Socrates** from Memory or enable **Memory documents** in Socrates to ask a question about the current workspace’s uploaded files. PostgreSQL ranks matching passages from the latest parsed document versions. Answers link to the cited sections. The search uses the existing database and works without an embedding service or API key. It searches extracted text and file titles. Images and scans without extracted text can only be found by title, and saved links are bookmarks.

For AI synthesis on Vercel, set the server-side `GROQ_API_KEY` in the Production environment and redeploy, unless it is already configured. `GROQ_GENERATION_MODEL` is optional and defaults to `openai/gpt-oss-20b`. Groq's free tier has usage limits. If the model is unavailable, Socrates can still return cited passages from Memory.

Groq is the default. OpenAI generation and transcription require `AI_PROVIDER=openai` and a server-side `OPENAI_API_KEY`. OpenAI embeddings require the independent `OPENAI_EMBEDDINGS_ENABLED=true` opt-in and a key. No automatic switch to OpenAI occurs when Groq is unavailable.

### Desktop alerts

In Chrome, open the workspace bell and choose **Enable desktop alerts**. Incoming chat messages and tasks assigned to you open directly from their desktop alerts. The workspace plays a distinct chime for each event after a click or keypress enables audio. The bell also lets you mute in-app sound.

Open-tab alerts use the CRM database and work without extra credentials. For delivery after closing the tab, generate one VAPID key pair with `npx web-push generate-vapid-keys`. In the Vercel Production environment set `DESKTOP_PUSH_VAPID_PUBLIC_KEY`, the sensitive `DESKTOP_PUSH_VAPID_PRIVATE_KEY`, and `DESKTOP_PUSH_VAPID_SUBJECT` to an HTTPS contact URL or a `mailto:` address. Make the variables available to the API and worker, redeploy, then enable desktop alerts in Chrome. Chrome and the operating system control sound for closed-tab notifications.

Connections is a shared, authenticated directory with Prabh, Adi, Veer and Important people views. Each founder imports their own LinkedIn Connections.csv (up to 5 MB); all workspace founders can view every network and maintain contact details. Imports deduplicate within each network and retain notes and important flags. CSV contents and personal contact data stay in the database, not in Git.

## Start Here

- [Project README](docs/PROJECT_README.md)
- [Documentation Index](docs/README.md)
- [Frontend and DB Launch Guide](docs/FRONTEND_DB_LAUNCH_GUIDE.md)
- [Frontend Handoff](docs/FRONTEND_HANDOFF.md)
- [Frontend Contract](docs/FRONTEND_CONTRACT.md)
- [MVP Scope](docs/MVP_SCOPE.md)
- [MVP Feature Flags](docs/MVP_FEATURE_FLAGS.md)
- [MVP Backend Plan](docs/MVP_BACKEND_PLAN.md)
- [MVP Frontend Contract](docs/MVP_FRONTEND_CONTRACT.md)
- [MVP Frontend Handoff](docs/MVP_frontend.md)
- [MVP Supabase Production Alignment](docs/MVP_SUPABASE_PRODUCTION_ALIGNMENT.md)
- [MVP Database Production Checklist](docs/MVP_DATABASE_PRODUCTION_CHECKLIST.md)
- [MVP Smoke](docs/MVP_SMOKE.md)
- [MVP HTTP Smoke Secrets](docs/MVP_HTTP_SMOKE_SECRETS.md)
- [MVP Release Checklist](docs/MVP_RELEASE_CHECKLIST.md)
- [Fireflies Integration](docs/FIREFLIES_INTEGRATION.md)
- [Fireflies API Discovery](docs/FIREFLIES_API_DISCOVERY.md)
- [GitHub Integration Foundation](docs/GITHUB_INTEGRATION.md)
- [FDE Readiness Dashboard](docs/FDE_READINESS_DASHBOARD.md)
- [Engineering Evidence Index](docs/ENGINEERING_EVIDENCE_INDEX.md)
- [API Specification](docs/API_SPEC.md)
- [API Endpoint Guide](docs/api_point.md)
- [Schema Source of Truth](docs/schema.md)
- [DB Handoff](docs/DB_HANDOFF.md)
- [MVP Database Handoff](docs/MVP_DAtabase.md)
- [Environment and Deployment](docs/ENV_AND_DEPLOYMENT.md)
- [Backend Launch Contract](docs/BACKEND_LAUNCH_CONTRACT.md)
- [Production Readiness](docs/PRODUCTION_READINESS.md)
- [Operations Runbook](docs/OPERATIONS_RUNBOOK.md)
- [Observability](docs/OBSERVABILITY.md)
- [Data Governance](docs/DATA_GOVERNANCE.md)
- [API Compatibility](docs/API_COMPATIBILITY.md)
- [Worker Reliability](docs/WORKER_RELIABILITY.md)
- [SLOs](docs/SLOS.md)
- [Load Testing](docs/LOAD_TESTING.md)
- [Staging Release Rehearsal](docs/STAGING_RELEASE_REHEARSAL.md)

## Quick Rules

- Backend code, Prisma schema, route schemas, and generated `docs/schema.md` are authoritative.
- The main Live Doc is PRD/SRS-backed: `/live-doc/current` renders the current layer over the primary uploaded/generated PRD/SRS, while the document viewer remains immutable source/provenance.
- Accepted changes update Live Doc overlays/revisions and Product Brain truth; pending proposals/drafts are internal markers and never rewrite original PRD/SRS bytes.
- `mvp-v0` is the same backend codebase with an opt-in runtime profile, not a separate backend repo or stripped file copy.
- `.env.example` is the default local/full-backend example. Use `.env.mvp.example` for MVP production and `.env.mvp.staging.example` for staging HTTP proof. `NODE_ENV` controls Node runtime behavior; `DEPLOYMENT_ENV` controls app validation strictness. Omitting `DEPLOYMENT_ENV` preserves old behavior, so `NODE_ENV=production` remains fully strict.
- `MVP_MODE=true` with `MVP_EQUAL_PROJECT_ACCESS=true` lets active internal `manager`/`dev` project members share selected MVP-safe actions; normal mode keeps the existing role model unchanged.
- MVP mode keeps role fields, migrations, Product Brain versioning, audit, and truth-gating internals; it hides advanced surfaces through feature flags instead of deleting code.
- Part 2 adds lightweight team responsibility context through `ProjectResponsibility`; it is internal project context for dashboard/Socrates, not a full task-management system.
- Part 3 adds generated PRD/SRS documents that persist as normal immutable source documents with `sourceLabel=generated_by_socrates`.
- Part 4 adds internal manual context entries for notes, decisions, meeting notes, chat exports, manual transcripts, and team/task notes. Part 5 adds stored captioned image/chart/screenshot context through multipart `/context` uploads. Part 6 adds persisted Mermaid diagrams and Live Doc section embedding. Part 7 adds coding requirements extraction. Part 8 adds persisted Socrates action proposals with explicit Apply/Reject. These artifacts are source evidence/internal workflow state; they are not accepted Product Brain truth by themselves.
- OCR-heavy behavior, AI vision summaries by default, raw audio transcription, direct WhatsApp integration, server-side Mermaid rendering, image/PDF diagram export, and autonomous Socrates execution without user apply remain deferred. MVP smoke exists now; dry-run/mock are diagnostics and HTTP smoke is the real staging proof once deployed infrastructure is ready.
- Fireflies.ai meeting transcripts are communication evidence under provider enum `fireflies_ai`; they do not become Product Brain truth automatically.
- Feature 13 Part 1 adds a read-first GitHub App integration foundation for installation/repo mapping, optional identity linking, verified webhooks, backfill sync runs, and normalized engineering evidence. It does not write to GitHub, create PRs, comment, auto-merge, mutate Product Brain, mutate Live Doc, or accept/reject proposals.
- Feature 13 Part 2 adds the MVP-safe Engineering Evidence Index foundation for GitHub records, Agent Runs, route metadata, manual registry notes, Mock vs Real, seams, branch/deploy, and TODO/FIXME evidence. It is read-first, internal-only by default, and does not implement the final dashboard intelligence layer or GitHub writes.
- Fireflies-derived proposals require manager acceptance before they can create a newer Product Brain version.
- Manual Fireflies transcript import can be available while live Fireflies API sync remains readiness-gated.
- MVP mode exposes `manual_import`, `fireflies_ai`, `slack`, `clickup`, `granola`, and `microsoft_teams` as direct communication providers; Gmail, Outlook, and WhatsApp Business remain hidden unless explicitly enabled.
- MVP mode keeps simple manual calendar/meeting display available while external calendar sync, finance, subscriptions, cost ledger, renewals, and advanced recurring ops are disabled by default.
- Fireflies dry-run/mock connector smoke is diagnostic only; live provider proof requires `npm run smoke:connectors:fireflies:http` with real Fireflies credentials, backend infrastructure, and the full-proof checklist exercised.
- Production requires backend security headers and generic route rate limiting enabled (`SECURITY_HEADERS_ENABLED=true`, `RATE_LIMIT_ENABLED=true`); auth, client portal, webhooks, upload, and Socrates stream routes have stricter profiles.
- Production must use `SIGNUP_MODE=invite_only` with allowed domains or `SIGNUP_MODE=disabled`; open signup is local/dev only.
- Configure `CLIENT_PORTAL_BASE_URL` or `FRONTEND_BASE_URL` before sending client share links.
- Keep `CONNECTOR_CREDENTIAL_ENCRYPTION_KEY` separate from `CONNECTOR_OAUTH_STATE_SECRET`.
- Client portal work must use tokenized `/v1/client/:token/*` routes only.
- Dry-run/mock smoke is diagnostic only.
- MVP dry-run/mock smoke (`smoke:mvp:dry-run`, `smoke:mvp:mock`) is diagnostic only.
- Real launch proof starts with `npm run smoke:http:preflight`, then requires HTTP smoke against ready API, DB, worker, storage, and AI infrastructure.
- Manual GitHub HTTP smoke requires Environment `staging` secrets and variables; see [MVP HTTP Smoke Secrets](docs/MVP_HTTP_SMOKE_SECRETS.md).
- Real MVP proof requires `npm run smoke:backend:http` and `npm run smoke:mvp:http` against the deployed MVP profile; do not claim launch readiness from dry-run/mock/preflight reports.
- Provider-neutral ops dry-runs (`ops:readiness:dry-run`, `ops:retention:dry-run`, `ops:metrics:dry-run`, `ops:db:static-audit`, `ops:worker:dry-run`, `ops:staging-seed:dry-run`, `ops:release-rehearsal:dry-run`, `ops:load:dry-run`) are handoff diagnostics only; your DB/infrastructure owner must still run real migration, backup/restore, worker, storage, AI, HTTP smoke, and load proof.
- Production connector credentials require managed secret references (`CONNECTOR_CREDENTIAL_VAULT_MODE=managed_reference`); local encrypted credential files are dev/pilot-only.
- Architecture decisions live under `docs/adr/`, surface threat models live under `docs/threat-models/`, and SLO/rehearsal docs define what the teammate must prove once live infrastructure exists.

## Agent Context Pack Step 1

Feature 11 Step 1 adds project-scoped Agent Context Packs. Packs are derived, citation-backed, token-estimated artifacts available through `/v1/projects/:projectId/agent-context-packs`; they can be created, listed, viewed, refreshed, archived, and soft-deleted. Feature 11 Step 2 exports existing packs as copy-friendly Markdown, Claude, Codex, Cursor, AGENTS.md, JSON, GitHub issue brief, and GitHub PR brief content. Exports do not execute agents, create MCP tools, store agent runs, call GitHub APIs, mutate Product Brain or Live Doc truth, accept/reject proposals, or rewrite original PRD/SRS bytes. In `mvp-v0`, communication evidence defaults to manual import and Fireflies only unless MVP flags explicitly enable more providers, and disabled providers are filtered again at export time. See `docs/AGENT_CONTEXT_LAYER.md`.

## Communication-Led Live Doc Review Flow

Communication-derived product changes are reviewable Live Doc markers, not automatic truth. When an MVP-enabled communication path (`manual_import` or `fireflies_ai`) produces a strong requirement or decision change, the backend creates or updates a `spec_change_proposal` linked to the exact PRD/SRS-backed `document_section`, affected brain nodes, and source message/thread/transcript evidence. `GET /v1/projects/:projectId/live-doc/current` exposes pending internal markers on the mapped `doc:<documentSectionId>` Live Doc section without changing `originalText`, `currentText`, or `effectiveText`.

Managers, or active project members explicitly delegated truth-approval authority by a manager through `/v1/projects/:projectId/truth-approvers`, can accept or reject these review items. MVP equal project access still does not make every member an authority for Product Brain truth acceptance. Live Doc review routes delegate to the existing change proposal pipeline: `GET /v1/projects/:projectId/live-doc/review-items`, `GET /v1/projects/:projectId/live-doc/sections/:sectionKey/review-items`, `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/accept`, and `POST /v1/projects/:projectId/live-doc/review-items/:proposalId/reject`.

Accepted proposals update Product Brain/current truth through the accepted-change pipeline and appear as accepted Live Doc overlay markers. Pending proposals remain internal review markers and rejected/superseded proposals do not affect current truth. The original uploaded/generated PRD/SRS bytes and parsed source text remain immutable provenance; Socrates must distinguish current-truth answers from provenance/origin answers and cite backend-provided proposals, document sections, messages, threads, and brain nodes. Direct Slack/Gmail/Outlook/Teams/WhatsApp integrations remain hidden/disabled in MVP unless future flags explicitly enable them.
# mvp-beta-beta

`mvp-beta-beta` is a focused beta branch based on `mvp-v0`.

Visible beta features:

- Project Memory
- Socrates side panel
- VS Code Connector

Hidden/disabled in beta:

- communication providers
- dashboard intelligence
- Live Doc approval/update flow
- GitHub/FDE
- agent context/runs/files
- MCP external product surface
- finance/calendar/client portal

The beta uses the current Orchestra database. It adds one safe additive table, `project_editor_connectors`, for VS Code pairing and read-only connector tokens.

Run locally:

```bash
cp .env.beta.example .env
npm run prisma:generate
npm run build
npm run beta:web:build
npm run smoke:beta:dry-run
npm run smoke:beta:mock
```

## Resource usage

The visible team-chat page refreshes every four seconds. Other visible workspace pages refresh chat every 30 seconds, and hidden or offline tabs pause chat polling until they return. Local message actions refresh immediately. Unchanged chat responses retain their existing UI state.

Enabled desktop alerts check every ten seconds in a visible tab. Hidden tabs with background push rely on push delivery; those without push check every fifteen seconds. Failed checks back off for up to one minute. Meeting pins refresh every 30 seconds and immediately after a meeting alert.

The desktop-alert worker checks every ten seconds. Scheduled chat uses BullMQ delayed delivery with a one-minute recovery scan, or five-second scans in local inline mode. The queue waits up to 60 seconds when empty and wakes on new-job markers. These intervals reduce idle operations and can add the corresponding delay to fallback delivery.

Heavy workspace pages load on demand. Fingerprinted assets have a one-year immutable cache in both Vercel and Oracle nginx, and Oracle compresses text responses. Actual provider savings depend on traffic, subscriptions, and the running deployment.


## Progress updates

Open **Progress** to share completed work, next steps, blockers, and an On track, At risk, Blocked, or Completed status. Every active internal project member can post their own update and read the shared history. The server sets authorship from the authenticated session. Duplicate submission retries return the original update.

The team summary shows each active member's latest update and completion of tasks assigned to them. Unassigned tasks are excluded from that summary. Updates load in pages of 50 with a member filter and manual refresh. The page loads on demand and adds no polling, Redis jobs, or AI calls. Apply database migrations before running the updated API.
