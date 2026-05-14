# Orchestra Backend

This repository is backend/API/contracts only.

Production frontend source is intentionally not included here. The previous mock frontend was removed so frontend and database teams use the maintained backend contracts instead of stale UI code.

## Start Here

- [Project README](docs/PROJECT_README.md)
- [Documentation Index](docs/README.md)
- [Frontend and DB Launch Guide](docs/FRONTEND_DB_LAUNCH_GUIDE.md)
- [Frontend Handoff](docs/FRONTEND_HANDOFF.md)
- [Frontend Contract](docs/FRONTEND_CONTRACT.md)
- [API Specification](docs/API_SPEC.md)
- [API Endpoint Guide](docs/api_point.md)
- [Schema Source of Truth](docs/schema.md)
- [DB Handoff](docs/DB_HANDOFF.md)
- [Environment and Deployment](docs/ENV_AND_DEPLOYMENT.md)
- [Backend Launch Contract](docs/BACKEND_LAUNCH_CONTRACT.md)

## Quick Rules

- Backend code, Prisma schema, route schemas, and generated `docs/schema.md` are authoritative.
- Client portal work must use tokenized `/v1/client/:token/*` routes only.
- Dry-run/mock smoke is diagnostic only.
- Real launch proof requires HTTP smoke against ready API, DB, worker, storage, and AI infrastructure.
