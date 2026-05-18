# Staging Release Rehearsal

This checklist is repeatable and provider-neutral. It is designed for the teammate who owns live DB/API keys.

## Dry-Run Commands

```powershell
npm run ops:staging-seed:dry-run
npm run ops:release-rehearsal:dry-run
npm run ops:load:dry-run
```

These commands inspect fixtures, ADRs, threat models, SLOs, and rehearsal contracts. They perform no DB writes and are not launch proof.

## Live Rehearsal Sequence

1. Provision staging env and managed secrets.
2. Run `npm ci`, `npm run prisma:generate`, and `npm run prisma:deploy`.
3. Verify `pgvector`, migrations, audit indexes, and backup/restore.
4. Apply the staging seed dataset from `docs/fixtures/staging/release-rehearsal-seed.json` using a DB-owner reviewed importer or manual setup.
5. Start API and worker from the same commit.
6. Run `npm run smoke:backend:http`.
7. Run `npm run smoke:connectors:fireflies:http` only if Fireflies credentials and a safe test transcript exist.
8. Capture `/metrics` with `x-metrics-token`.
9. Verify SLO dashboards for API latency, worker freshness, Socrates response time, dashboard freshness, and connector sync delay.
10. Run the live load scenarios from [LOAD_TESTING.md](LOAD_TESTING.md) after HTTP smoke passes.
11. Run rollback rehearsal from the last known-good image. If a migration ran, coordinate restore/forward-fix before app rollback.

## Required Artifacts

- Migration log and `_prisma_migrations` query output.
- Backup/restore identifier and restore timestamp.
- Backend HTTP smoke JSON/Markdown report.
- Fireflies HTTP smoke report if live provider proof is in scope.
- Metrics samples or screenshots for SLO panels.
- Load-test report covering auth, document upload, Socrates SSE, connector sync, and client-token routes.
- Incident notes for any failed step and the final rollback decision.
