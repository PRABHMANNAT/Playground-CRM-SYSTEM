# MVP Supabase Production Alignment

This document records the production database posture for the `mvp-v0` backend and the connected Supabase project:

- Project name: Orchestra MVP
- Project ref: `ntpfbyeneihrdqknwhym`
- Region: `ap-southeast-2`
- Postgres: Supabase-managed Postgres with `pgvector`
- Application migration system: Prisma migrations in `prisma/migrations`

Do not commit `.env`, Supabase CLI temp files, database URLs, service-role keys, provider credentials, GitHub secrets, MCP tokens, or generated smoke/alignment reports.

## Migration Source Of Truth

Prisma is the MVP application migration source of truth. The production command is:

```powershell
npm run prisma:deploy
```

which wraps:

```powershell
prisma migrate deploy
```

The authoritative migration state is `public._prisma_migrations`. Supabase-native migration tracking (`supabase_migrations.schema_migrations` and `supabase migration list`) is not the MVP application migration system unless the deployment architecture is explicitly changed and rehearsed.

Current connected-project audit findings:

- `public._prisma_migrations` exists.
- 36 Prisma migrations are applied, through `0036_mvp_fde_readiness_intelligence`.
- Supabase-native migration listing is empty.
- `supabase_migrations.schema_migrations` is absent.
- Postgres logs can show `relation "supabase_migrations.schema_migrations" does not exist` when Supabase migration tooling checks its native history table.

That log entry is a tooling/history mismatch, not application schema drift, while Prisma remains canonical and `prisma migrate status` is clean. Do not manufacture Supabase migration history rows or mark migrations applied unless a staged rehearsal proves an official baseline/repair plan.

Safe checks:

```powershell
npm run prisma:generate
npx prisma validate
npx prisma migrate status
npm run ops:mvp:supabase-alignment
supabase db push --linked --dry-run
```

`supabase db push --linked --dry-run` may be used as an inspection aid only. Do not use `prisma db push` or a Supabase push as the production migration source of truth.

Never run destructive database commands for this MVP alignment work:

- `prisma migrate reset`
- `prisma db push` as final production strategy
- `DROP TABLE`
- `DROP COLUMN`
- `DROP TYPE`
- `TRUNCATE`
- production data deletes
- destructive enum rewrites
- Supabase database reset or branch reset

## RLS And Direct Supabase Access

The MVP architecture is backend-server-only for application data:

- The frontend calls the Orchestra backend API.
- The backend uses Prisma through server-side `DATABASE_URL`.
- Direct Supabase JS table access from the frontend is not part of MVP.
- Auth, org scoping, project scoping, internal/client filtering, MVP provider gating, and audit behavior live in the backend.

The intended MVP posture is RLS enabled on every public table plus one explicit restrictive deny policy per table:

```sql
backend_api_only_no_direct_client_access
FOR ALL TO anon, authenticated
USING (false)
WITH CHECK (false)
```

An audit query using `set local role anon` and `set local role authenticated` must return zero visible projects for both roles. This is the intended hard-deny posture for direct Supabase table reads in MVP.

Do not silence RLS advisors by adding permissive policies such as `using (true)`. Add scoped RLS policies only if a future architecture intentionally supports direct Supabase client reads, and rehearse that change with explicit org/project/client-safe tests.

## Extensions

After `0038_supabase_advisor_backend_only_hardening`, the connected project should have:

- `vector` installed in `extensions`
- `pg_trgm` installed in `extensions`

Supabase advisors warn about extensions in the `public` schema. Do not move these extensions casually outside the migration: existing vector columns, trigram/vector indexes, Prisma unsupported vector fields, and retrieval behavior must be rehearsed with schema-qualified vector casts.

If a staging rehearsal shows pgvector or trigram resolution issues, stop and fix SQL qualification before applying to production.

## Duplicate Index Advisors

`0038_supabase_advisor_backend_only_hardening` removes confirmed duplicate indexes by dropping:

- `dashboard_snapshots_project_idx`
- `socrates_citations_project_ref_idx`

The retained indexes are `dashboard_snapshots_project_scope_idx` and `socrates_citations_project_id_citation_type_ref_id_idx`.

## Release Gate

Run the MVP Supabase alignment gate before release:

```powershell
npm run ops:mvp:supabase-alignment
```

When `DATABASE_URL` is set, the gate performs read-only connected-DB checks for:

- Prisma migration rows vs repo migration directories
- required MVP/Product Brain/Agent/MCP/Feature 13 table families
- RLS hard-deny posture for `anon` and `authenticated`
- extension placement
- duplicate index warnings
- secret-like columns restricted to hashes, prefixes, vault refs, storage keys, token counts, and password hashes

The report is written to `artifacts/ops/mvp-supabase-alignment-report.*` and must not be committed.

## Launch Proof Boundary

Passing Prisma checks, Supabase read-only checks, dry-run smoke, and mock smoke proves alignment diagnostics only. Real launch proof still requires HTTP smoke against a deployed API connected to the migrated Supabase database, worker, storage, AI provider configuration, auth, and smoke users:

```powershell
npm run smoke:http:preflight
npm run smoke:backend:http
npm run smoke:mvp:http
```

Do not claim production launch readiness until the HTTP reports pass with `proofLevel=http`, real requests executed, and `canBeUsedForLaunchProof=true`.
