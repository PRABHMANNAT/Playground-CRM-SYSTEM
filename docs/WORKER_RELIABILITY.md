# Worker Reliability

Production must use BullMQ workers with Redis. Inline jobs are development/test only.

## Queue Expectations

- `QUEUE_MODE=bullmq` in production.
- API and worker deploy from the same commit.
- Worker concurrency is controlled by `WORKER_CONCURRENCY`.
- Job attempts/backoff are controlled by `JOB_DEFAULT_ATTEMPTS` and `JOB_DEFAULT_BACKOFF_MS`, with policy overrides for specific job types.

## Critical Jobs

- document parse/chunk/embed
- Product Brain generation
- communication connector sync
- communication batch ingest
- message/thread classification
- change proposal generation
- accepted proposal application
- dashboard snapshot refresh
- calendar sync

## Reliability Checks

- Queue depth does not grow continuously for 15 minutes.
- Failed jobs remain below 5% of attempts over 10 minutes.
- Dead-letter or retained failed jobs are inspected before retry storms.
- Stalled jobs are treated as incidents until Redis/worker heartbeat health is confirmed.
- Connector sync idempotency keys prevent duplicate provider ingestion.
- Accepted proposal apply jobs are idempotent and do not double-apply Product Brain truth.
- Dashboard refresh jobs coalesce where possible and do not storm under transcript imports.

## Incident Response

1. Identify affected job names and failure reason.
2. Check whether the failure is transient provider/AI/storage/DB dependency failure.
3. Pause or revoke noisy connectors before retrying broad sync jobs.
4. Scale workers only after confirming DB/Redis can handle the load.
5. Re-run targeted smoke/eval checks after recovery.

## Metrics

Track:

- `orchestra_jobs_total`
- `orchestra_job_duration_ms`
- `communication_sync_runs_total`
- `communication_sync_failures_total`
- `communication_provider_rate_limited_total`
- dashboard snapshot/fallback metrics

Worker SLOs are defined in [SLOs](SLOS.md). Public launch proof must show worker freshness and stalled-job alerting against real Redis/BullMQ metrics; the dry-run only validates the contract.

## Dry-Run Diagnostic

Run:

```powershell
npm run ops:worker:dry-run
```

This confirms worker retry/backoff/idempotency documentation and job payload UUID validation without connecting to Redis. Live worker proof still requires BullMQ against real Redis, a deployed worker, and completed parse/brain/dashboard/connector jobs.
