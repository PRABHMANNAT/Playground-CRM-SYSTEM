# Workers Threat Model

## Assets
- Job payloads, idempotency keys, parser/indexing/classification state, sync runs, dashboard snapshots.

## Trust Boundaries
- API enqueue to BullMQ/Redis.
- Worker payload validation to service execution.
- Provider/AI/storage failures to retry and dead-letter behavior.

## Attacker-Controlled Inputs
- Indirectly attacker-controlled document/message/webhook content, job IDs from route actions, provider refs.

## Required Controls
- UUID validation for internal DB IDs at queue boundary.
- Stable idempotency keys and duplicate suppression.
- Production `QUEUE_MODE=bullmq`, configured attempts/backoff, and worker concurrency.
- No raw secrets or transcript bodies in job payloads.
- Metrics for queue depth, retries, stalled jobs, and failures.

## Residual Risks
- Live Redis/BullMQ behavior, dead-letter handling, and worker freshness require deployed-worker proof by the infrastructure owner.
