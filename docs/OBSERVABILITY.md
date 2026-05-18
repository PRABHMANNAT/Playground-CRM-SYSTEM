# Observability

The backend exposes Prometheus-style metrics at `/metrics`. Production requires `METRICS_TOKEN`; callers must provide `x-metrics-token`.

## Metric Inventory

| Metric | Purpose |
| --- | --- |
| `orchestra_http_requests_total` | API request volume by method/route/status |
| `orchestra_http_request_duration_ms` | API latency histogram |
| `orchestra_jobs_total` | worker job completion/failure count |
| `orchestra_job_duration_ms` | worker job duration histogram |
| `communication_sync_runs_total` | connector sync run outcomes |
| `communication_sync_failures_total` | connector sync failures |
| `communication_provider_rate_limited_total` | provider rate-limit events |
| `communication_webhook_events_total` | verified webhook event processing |
| `communication_webhook_duplicates_total` | webhook dedupe events |
| `orchestra_ai_socrates_answers_total` | Socrates answer generation count |
| `orchestra_ai_socrates_latency_ms` | Socrates latency histogram |
| `orchestra_ai_limit_hits_total` | AI budget/rate-limit hits |
| `orchestra_dashboard_snapshots_total` | dashboard snapshot generation |
| `orchestra_dashboard_snapshot_fallback_total` | dashboard fallback reads |
| `orchestra_viewer_requests_total` | document viewer request volume |
| `orchestra_document_parse_duration_ms` | document parse duration |

## Alert Thresholds

- API 5xx rate above 2% for 5 minutes.
- p95 API latency above 2 seconds for 10 minutes.
- Job failures above 5% for 10 minutes.
- Worker queue depth increasing for 15 minutes.
- Connector sync failures above 3 consecutive runs for one connector.
- Webhook signature failures spike above expected baseline.
- Socrates degraded-mode answers above 20% for 10 minutes.
- Dashboard snapshot fallback in production for more than 5 minutes.
- `/metrics` reachable without `x-metrics-token` in production.

## Dashboard Spec

Minimum production dashboard panels:

- API request rate, error rate, and p95 latency.
- Worker queue depth, job successes/failures, and p95 job duration.
- Connector sync status by provider and project.
- Fireflies readiness/sync status when enabled.
- Socrates answer count, latency, degraded-mode count, and cost gauges.
- Dashboard snapshot freshness and fallback count.
- Document upload/parse throughput and failures.

## Traces, Error Aggregation, And Uptime

Production must configure:

- `TRACE_EXPORTER_OTLP_ENDPOINT` for request/job trace export to the deployment observability platform.
- `ERROR_AGGREGATION_DSN` for request, worker, AI, storage, and connector failures.
- `UPTIME_CHECK_URLS` for external uptime checks covering `/health`, authenticated smoke entrypoints where supported, and `/metrics` with the token supplied by the monitoring platform.

Trace spans should carry request ID, route, method, status, org/project IDs when safe, job name, connector provider, syncRunId, and AI operation name. Error aggregation must redact tokens, client-share URLs, provider credentials, transcript bodies, and credential refs before export. Uptime checks are not launch proof by themselves; they are continuous monitoring after `smoke:backend:http` passes.

## Log Correlation

Logs must include request IDs, route/method/status, user/org/project identifiers when safe, job name, connector provider, syncRunId, and redacted provider errors. Logs must never include raw tokens, secrets, provider credentials, raw transcript bodies, client-share tokens, or credential vault payloads.

## Dry-Run Proof

Run:

```powershell
npm run ops:metrics:dry-run
npm run ops:worker:dry-run
npm run ops:db:static-audit
npm run ops:release-rehearsal:dry-run
```

These verify metric rendering, metrics-token protection, worker dashboard contracts, static DB/index checklist coverage, SLO coverage, and release rehearsal docs without contacting a live API, Redis, or Postgres. [SLOs](SLOS.md) is the production alert target source.
