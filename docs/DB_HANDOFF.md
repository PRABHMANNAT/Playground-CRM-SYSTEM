# Database Handoff Requirements for Day 6 Launch Loop

The DB/infra owner owns provisioning. Backend Day 6 provides the smoke harness that proves the launch loop once the environment is ready.

For the full MVP DB/runtime owner handoff on `mvp-v0`, see [MVP_DAtabase.md](MVP_DAtabase.md).

## Required Proofs

1. Migrations apply from zero.
2. `pgvector` extension is enabled.
3. `npx prisma validate` passes.
4. `npm run prisma:generate` passes.
5. `npm run seed` passes and creates same-org smoke users: `manager@orchestra.local`, `dev@orchestra.local`, and `client@orchestra.local`.
6. API can connect to the database.
7. Worker can connect to the database.
8. Redis/BullMQ connectivity works when `QUEUE_MODE=bullmq`.
9. Object storage access works for document uploads.
10. Public-launch env keeps `SECURITY_HEADERS_ENABLED=true` and `RATE_LIMIT_ENABLED=true`; gateway/WAF shared limits are configured for multi-instance deployments.
11. Public-launch env keeps `SIGNUP_MODE=invite_only` with allowed domains or `SIGNUP_MODE=disabled`.
12. `CLIENT_PORTAL_BASE_URL` or `FRONTEND_BASE_URL` points to the frontend/client portal domain used in generated share links.
13. `CONNECTOR_CREDENTIAL_ENCRYPTION_KEY` is strong and separate from `CONNECTOR_OAUTH_STATE_SECRET`.
14. Production connector credentials use `CONNECTOR_CREDENTIAL_VAULT_MODE=managed_reference` with platform-managed secret storage/KMS; local encrypted files are dev/pilot-only.
15. Document chunk vector indexes exist.
16. Communication message chunk vector indexes exist.
17. Document lexical indexes exist.
18. Communication lexical indexes exist.
19. Communication connector/sync indexes exist.
20. `CommunicationProvider` enum includes `fireflies_ai`.
21. Fireflies.ai transcript evidence uses existing communication tables; no Fireflies-specific primary tables are required.
22. Dashboard snapshot indexes exist.
23. Project Ops Feature 7 indexes exist.
24. Feature 8 calendar/cost/recurrence indexes exist.
25. `job_runs` indexes exist.
26. `audit_events` indexes exist.
27. Client portal token/share indexes exist.
28. Backup/restore smoke is complete.
29. A fresh DB can run `npm run smoke:backend:http` successfully.
30. A fresh MVP-profile DB can run `npm run smoke:mvp:http` successfully after `MVP_MODE=true` and the MVP flags are configured.

Dry-run and mock smoke reports are DB/route diagnostics only. DB handoff is not complete until `npm run smoke:backend:http` writes `artifacts/smoke/backend-launch-loop-http-report.*` with `mode=http`, `proofLevel=http`, `status=passed`, `launchLoopProven=true`, `canBeUsedForLaunchProof=true`, non-zero executed HTTP requests, created IDs, Product Brain version increment, Socrates citations/open targets, dashboard proof, and client leak-denial proof.

MVP handoff is not complete until `npm run smoke:mvp:http` writes `artifacts/smoke/mvp-http-report.*` with `mode=http`, `proofLevel=http`, `status=passed`, `launchLoopProven=true`, `canBeUsedForLaunchProof=true`, non-zero executed HTTP requests, required MVP created IDs, Socrates citations/open targets, provider-gating proof, advanced-ops denial proof, project-scope proof, and client/internal leak-denial proof.

## Expected Commands

```powershell
npm ci
npx prisma validate
npm run prisma:generate
npm run prisma:deploy
npm run seed
npm run typecheck
npm run build
npm test
npm run eval:socrates
npm run eval:messages
npm run eval:all
npm run ops:db:static-audit
npm run ops:worker:dry-run
npm run ops:staging-seed:dry-run
npm run ops:release-rehearsal:dry-run
npm run ops:load:dry-run
npm run smoke:backend:http
npm run smoke:mvp:http
```

`npm run prisma:deploy` wraps `prisma migrate deploy`; attach both command output and `_prisma_migrations` proof to the handoff packet.

## Expected Evidence From DB Owner

- Migration log from a fresh database.
- `pgvector` proof query, for example `select extname from pg_extension where extname = 'vector';`.
- Index listing for document chunks, communication chunks, connector syncs, dashboard snapshots, job runs, audit events, project ops, Feature 8, and client shares.
- Static local index audit report from `npm run ops:db:static-audit`, plus live `EXPLAIN`/slow-query evidence from the target database.
- P2 dry-run reports from `npm run ops:staging-seed:dry-run` and `npm run ops:release-rehearsal:dry-run`; these validate the seed/rehearsal contract but do not apply data.
- Load dry-run report from `npm run ops:load:dry-run`, plus teammate-run live load evidence from [LOAD_TESTING.md](LOAD_TESTING.md) after HTTP smoke passes.
- Seed output showing the demo org, three smoke users, and sample project.
- API `/health` proof.
- Worker startup proof and at least one completed `job_runs` row.
- Smoke JSON and Markdown reports from `artifacts/smoke/`.

## Proof SQL

Run these against the target database and attach output to the DB handoff.

```sql
-- pgvector must be installed before vector search smoke can be trusted.
select extname from pg_extension where extname = 'vector';

-- Prisma migration state must show the current migration chain applied.
select migration_name, finished_at, rolled_back_at
from "_prisma_migrations"
order by finished_at desc nulls last
limit 10;

-- Seed proof: same-org smoke users and at least one project/membership set.
select o.name as org_name, count(u.id) as user_count
from organizations o
join users u on u.org_id = o.id
where u.email in ('manager@orchestra.local', 'dev@orchestra.local', 'client@orchestra.local')
group by o.name;

select p.name as project_name, count(pm.id) as member_count
from projects p
join project_members pm on pm.project_id = p.id
where p.name in ('Sample Product')
group by p.name;

-- Vector and lexical index proof for source evidence.
select tablename, indexname, indexdef
from pg_indexes
where tablename in ('document_chunks', 'communication_message_chunks')
order by tablename, indexname;

-- Operational index proof for launch-loop reliability.
select tablename, indexname, indexdef
from pg_indexes
where tablename in (
  'communication_connectors',
  'communication_sync_runs',
  'provider_webhook_events',
  'dashboard_snapshots',
  'job_runs',
  'audit_events',
  'project_client_shares',
  'project_events',
  'project_event_series',
  'project_deadlines',
  'project_financial_summaries',
  'project_subscriptions',
  'project_calendar_connections',
  'project_calendar_sync_runs',
  'project_cost_entries'
)
order by tablename, indexname;

-- Communication provider enum must include Fireflies.ai after the Fireflies migration.
select enumlabel
from pg_enum e
join pg_type t on t.oid = e.enumtypid
where t.typname = 'CommunicationProvider'
order by enumsortorder;

-- Fireflies.ai uses provider-agnostic communication rows and chunk metadata.
select provider, count(*) as connector_count
from communication_connectors
where provider = 'fireflies_ai'
group by provider;

-- Post-seed smoke tables should be non-empty after a successful HTTP smoke.
select 'documents' as table_name, count(*) from documents
union all select 'document_versions', count(*) from document_versions
union all select 'document_sections', count(*) from document_sections
union all select 'artifact_versions', count(*) from artifact_versions
union all select 'communication_threads', count(*) from communication_threads
union all select 'communication_messages', count(*) from communication_messages
union all select 'spec_change_proposals', count(*) from spec_change_proposals
union all select 'dashboard_snapshots', count(*) from dashboard_snapshots
union all select 'job_runs', count(*) from job_runs
union all select 'audit_events', count(*) from audit_events;
```

Backup/restore proof can use the provider-native backup tooling, but the DB owner must document the exact backup identifier, restore target, restore timestamp, and the API `/health` plus `npm run smoke:backend:http` result after restore.

## Smoke Environment

Defaults match the seeded local users.

```powershell
$env:SMOKE_BASE_URL="https://staging-api.example.com"
$env:SMOKE_MANAGER_EMAIL="manager@orchestra.local"
$env:SMOKE_MANAGER_PASSWORD="Password123!"
$env:SMOKE_DEV_EMAIL="dev@orchestra.local"
$env:SMOKE_DEV_PASSWORD="Password123!"
$env:SMOKE_CLIENT_EMAIL="client@orchestra.local"
$env:SMOKE_CLIENT_PASSWORD="Password123!"
$env:SMOKE_EXPECT_WORKER="true"
$env:SMOKE_EXPECT_AI="true"
npm run smoke:http:preflight
npm run smoke:backend:http
npm run smoke:mvp:http
```

If AI provider credentials are not configured, set `SMOKE_EXPECT_AI=false`; the run may be degraded but must not be reported as full launch proof. If preflight reports missing API, DB, fixture, credential, or localhost blockers, mark the smoke handoff environment-blocked until the owning team fixes them.

HTTP smoke now fails on missing required IDs/statuses, failed document processing, missing Product Brain version increments, malformed Socrates `done` payloads, missing citations/open targets when AI is expected, and any client-safe response containing internal communication/proposal/provider fields.
