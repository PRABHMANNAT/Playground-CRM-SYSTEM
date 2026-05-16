# Orchestra Backend

This repository is backend/API/contracts only.

Production frontend source is intentionally not included here. The previous mock frontend was removed so frontend and database teams use the maintained backend contracts instead of stale UI code.

## Start Here

- [Project README](docs/PROJECT_README.md)
- [Documentation Index](docs/README.md)
- [Frontend and DB Launch Guide](docs/FRONTEND_DB_LAUNCH_GUIDE.md)
- [Frontend Handoff](docs/FRONTEND_HANDOFF.md)
- [Frontend Contract](docs/FRONTEND_CONTRACT.md)
- [Fireflies Integration](docs/FIREFLIES_INTEGRATION.md)
- [Fireflies API Discovery](docs/FIREFLIES_API_DISCOVERY.md)
- [API Specification](docs/API_SPEC.md)
- [API Endpoint Guide](docs/api_point.md)
- [Schema Source of Truth](docs/schema.md)
- [DB Handoff](docs/DB_HANDOFF.md)
- [Environment and Deployment](docs/ENV_AND_DEPLOYMENT.md)
- [Backend Launch Contract](docs/BACKEND_LAUNCH_CONTRACT.md)

## Quick Rules

- Backend code, Prisma schema, route schemas, and generated `docs/schema.md` are authoritative.
- Fireflies.ai meeting transcripts are communication evidence under provider enum `fireflies_ai`; they do not become Product Brain truth automatically.
- Fireflies-derived proposals require manager acceptance before they can create a newer Product Brain version.
- Manual Fireflies transcript import can be available while live Fireflies API sync remains readiness-gated.
- Fireflies dry-run/mock connector smoke is diagnostic only; live provider proof requires `npm run smoke:connectors:fireflies:http` with real Fireflies credentials, backend infrastructure, and the full-proof checklist exercised.
- Production requires backend security headers and generic route rate limiting enabled (`SECURITY_HEADERS_ENABLED=true`, `RATE_LIMIT_ENABLED=true`); auth, client portal, webhooks, upload, and Socrates stream routes have stricter profiles.
- Production must use `SIGNUP_MODE=invite_only` with allowed domains or `SIGNUP_MODE=disabled`; open signup is local/dev only.
- Configure `CLIENT_PORTAL_BASE_URL` or `FRONTEND_BASE_URL` before sending client share links.
- Keep `CONNECTOR_CREDENTIAL_ENCRYPTION_KEY` separate from `CONNECTOR_OAUTH_STATE_SECRET`.
- Client portal work must use tokenized `/v1/client/:token/*` routes only.
- Dry-run/mock smoke is diagnostic only.
- Real launch proof requires HTTP smoke against ready API, DB, worker, storage, and AI infrastructure.
