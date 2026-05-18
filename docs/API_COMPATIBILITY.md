# API Compatibility Policy

The backend is the source of truth for frontend and DB handoff contracts.

## Stable DTO Rules

- Do not remove response fields used by `docs/FRONTEND_CONTRACT.md` without a documented migration.
- Do not expose internal fields to client-safe routes to preserve compatibility.
- Additive nullable fields are allowed when they do not change existing semantics.
- Route params, enum values, and role requirements must stay aligned across code, `API_SPEC.md`, `api_point.md`, and generated `schema.md`.

## Versioning And Deprecation

- Existing `/v1/*` routes remain stable through the current launch.
- Breaking route changes require a new route version or a documented compatibility window.
- Deprecated fields must remain readable until the frontend and DB owners confirm migration.

## Change Checklist

Before merging an API-affecting change:

- Update Zod schemas and route tests.
- Update `API_SPEC.md`, `api_point.md`, `FRONTEND_CONTRACT.md`, and `ROLE_CAPABILITIES.md` when behavior changes.
- Regenerate `docs/schema.md` with `npm run docs:generate:schema`.
- Run typecheck, build, tests, evals, and dry-run/mock smoke.
- Confirm client-safe routes do not expose new internal fields.

## Changelog Template

```md
## <date> <route or DTO>

- Change:
- Compatibility impact:
- Frontend action:
- DB action:
- Smoke/eval proof:
```
