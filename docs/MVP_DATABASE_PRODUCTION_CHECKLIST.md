# MVP Database Production Checklist

Use this checklist for `mvp-v0` database release work against Supabase project `ntpfbyeneihrdqknwhym`.

## Required Checks

```powershell
npm ci
npm run prisma:generate
npx prisma validate
npx prisma migrate status
npm run ops:mvp:supabase-alignment
npm run typecheck
npm run build
npm test
npm run eval:all
npm run smoke:backend:dry-run
npm run smoke:backend:mock
npm run smoke:mvp:dry-run
npm run smoke:mvp:mock
```

`DATABASE_URL` must be provided privately for connected Prisma and alignment checks. Do not print it in logs, commit it, or place it in docs.

## Migration Safety

- Prisma migrations are canonical.
- `public._prisma_migrations` must match `prisma/migrations`.
- `supabase_migrations.schema_migrations` is not required for the MVP app while Prisma is canonical.
- `prisma migrate deploy` is the production migration command.
- `prisma db push` is not a production strategy.
- Any new database change must be additive and migration-backed.

Stop and review if any check shows:

- pending Prisma migrations that were not intentionally prepared
- missing required tables/columns/enums
- destructive migration SQL
- raw token/secret/provider credential columns
- RLS policies that expose internal data directly to `anon` or `authenticated`
- direct frontend Supabase table access requirements

## RLS Safety

The MVP frontend must use backend API routes, not direct Supabase table reads. RLS enabled with no public policies is acceptable only because direct table access is intentionally denied and backend scoping is enforced in the API.

Before launch, verify:

- non-members are denied by API
- inactive members are denied by API
- client-token users cannot access internal data
- wrong project/org is denied by API
- `anon` and `authenticated` direct table reads expose no project rows unless a future scoped RLS design is intentionally implemented

## Accepted Warnings

The following warnings are accepted only with documentation and follow-up plans:

- `vector` and `pg_trgm` in `public`, until a branch/staging rehearsal proves extension movement is safe.
- duplicate indexes, until a reviewed migration plan proves one can be dropped without query regressions.

## Launch Proof

Dry-run, mock smoke, Prisma validation, and read-only Supabase checks do not prove launch readiness. Launch proof requires deployed HTTP smoke against API, migrated DB, worker, storage, AI, auth, and smoke users.
