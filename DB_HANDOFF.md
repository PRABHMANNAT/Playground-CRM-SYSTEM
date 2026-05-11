# Database Handoff Requirements for Day 6 Launch Loop

The DB/infra owner owns provisioning. Backend Day 6 provides the smoke harness that proves the launch loop once the environment is ready.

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
10. Document chunk vector indexes exist.
11. Communication message chunk vector indexes exist.
12. Document lexical indexes exist.
13. Communication lexical indexes exist.
14. Communication connector/sync indexes exist.
15. Dashboard snapshot indexes exist.
16. Project Ops Feature 7 indexes exist.
17. Feature 8 calendar/cost/recurrence indexes exist.
18. `job_runs` indexes exist.
19. `audit_events` indexes exist.
20. Client portal token/share indexes exist.
21. Backup/restore smoke is complete.
22. A fresh DB can run `npm run smoke:backend:http` successfully.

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
npm run smoke:backend:http
```

## Expected Evidence From DB Owner

- Migration log from a fresh database.
- `pgvector` proof query, for example `select extname from pg_extension where extname = 'vector';`.
- Index listing for document chunks, communication chunks, connector syncs, dashboard snapshots, job runs, audit events, project ops, Feature 8, and client shares.
- Seed output showing the demo org, three smoke users, and sample project.
- API `/health` proof.
- Worker startup proof and at least one completed `job_runs` row.
- Smoke JSON and Markdown reports from `artifacts/smoke/`.

## Smoke Environment

Defaults match the seeded local users.

```powershell
$env:SMOKE_BASE_URL="http://127.0.0.1:3000"
$env:SMOKE_MANAGER_EMAIL="manager@orchestra.local"
$env:SMOKE_MANAGER_PASSWORD="Password123!"
$env:SMOKE_DEV_EMAIL="dev@orchestra.local"
$env:SMOKE_DEV_PASSWORD="Password123!"
$env:SMOKE_CLIENT_EMAIL="client@orchestra.local"
$env:SMOKE_CLIENT_PASSWORD="Password123!"
$env:SMOKE_EXPECT_WORKER="true"
$env:SMOKE_EXPECT_AI="true"
npm run smoke:backend:http
```

If AI provider credentials are not configured, set `SMOKE_EXPECT_AI=false`; the run may be degraded but must not be reported as full launch proof.
