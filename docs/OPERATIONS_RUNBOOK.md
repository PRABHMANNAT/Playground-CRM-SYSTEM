# Operations Runbook

This runbook is provider-neutral. Adapt alert routing and infrastructure commands to the deployment platform.

## Incident Classes

| Incident | First checks | Immediate action | Recovery proof |
| --- | --- | --- | --- |
| Auth outage | `/health`, auth error rate, JWT/env deployment diff | Disable open signup, verify JWT secrets, roll back bad auth deploy | Login/refresh/me smoke passes |
| DB outage | DB connectivity, migration status, connection pool, slow queries | Freeze deploys, fail over or restore, stop destructive jobs | `prisma migrate status`, HTTP smoke DB steps pass |
| Worker backlog | Redis health, queue depth, failed jobs, worker logs | Scale workers, pause noisy connector, inspect dead-letter failures | backlog drains and job metrics recover |
| AI provider degradation | AI limit hits, provider errors, Socrates degraded-mode logs | Enable fallback/evidence-only mode, lower concurrency if needed | Socrates eval/smoke returns grounded degraded answer |
| Storage failure | upload failures, signed URL errors, bucket permissions | stop uploads if needed, verify object-store credentials and bucket policy | upload/view smoke passes |
| Connector revocation | connector status, provider 401/403, vault ref exists | revoke connector, rotate provider credential, trigger manual reconnect | readiness and sync run show safe state |
| Managed secret/KMS outage | connector sync 503, managed secret provider errors, missing external reference | keep connector revoked or paused, rotate/repoint external secret ref, do not fall back to local files in production | connector reconnect/sync succeeds with managed ref only |
| Webhook replay/noise | webhook duplicate metric, event table status, signature failures | keep signature enforcement, suppress noisy connector if needed | duplicate events do not enqueue duplicate sync |
| Failed migration | migration logs, `prisma migrate status`, app boot errors | stop rollout, restore DB if required, deploy known-good image | migration status clean and app starts |
| Client-share leak suspicion | audit events, share status, tokenPrefix, access logs | revoke/rotate affected share tokens and review projections | client-safe leak checks pass |

## Rollback Procedure

1. Stop new deploys and identify the last known-good image/commit.
2. Confirm whether a Prisma migration ran. If yes, decide restore/forward-fix with the DB owner before app rollback.
3. Roll back API and worker together so job payload/schema expectations stay aligned.
4. Run `npm run smoke:backend:http` against the rolled-back deployment if live infra is available.
5. Record incident summary, root cause, and follow-up test/runbook changes.

## Escalation Rules

- Credential leak, client-safe leak, or unintended Product Brain truth mutation is P0.
- DB restore, migration failure, or auth outage is P0.
- Worker backlog, AI degradation, and connector failures are P1 unless they block the launch loop.
- Production fallback from managed secret references to local encrypted files is not allowed without a security-owner exception and rollback plan.
