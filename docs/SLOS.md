# SLOs

These SLOs define production targets and alert ownership. They are not proven until live metrics exist.

| Surface | SLO | Measurement | Initial alert |
| --- | --- | --- | --- |
| API latency | 95% of non-streaming requests under 2s | `orchestra_http_request_duration_ms` | p95 > 2s for 10 minutes |
| API availability | 99.5% successful non-5xx responses | `orchestra_http_requests_total` | 5xx > 2% for 5 minutes |
| worker freshness | critical jobs start within 5 minutes of enqueue | queue age / job timestamps | queue depth or oldest age grows for 15 minutes |
| Socrates response time | 95% of non-streamed answers under 30s; stream starts under 5s | Socrates latency telemetry | p95 > target for 10 minutes |
| dashboard freshness | project snapshots refresh within 5 minutes of accepted changes/imports | dashboard snapshot timestamps | stale snapshot > 10 minutes after triggering event |
| connector sync delay | connected providers sync within configured interval/backfill window | sync run status + lastSyncedAt | 3 consecutive sync failures or delay > 2x target |
| client-safe leakage | zero known leakage events | smoke/evals/security reports | any client-safe leak is P0 |

## Live Proof

The teammate running staging must attach Prometheus screenshots or exported metric samples for API, worker, Socrates, dashboard, and connector surfaces. Dry-run scripts validate only that the contracts and docs exist.

Load proof must follow [LOAD_TESTING.md](LOAD_TESTING.md) after HTTP smoke passes. Dry-run load validation confirms coverage only; it is not capacity proof.
