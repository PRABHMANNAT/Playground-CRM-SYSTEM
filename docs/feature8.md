# Feature 8: Project Ops Automation + Integrations

## Day 6 DB handoff coverage

Feature 8 is included in the DB-owner handoff because staging must prove calendar/cost/recurrence tables and indexes before pilot smoke. Day 6 does not expand Feature 8 product scope; it records the required index and migration proofs in `DB_HANDOFF.md`. Day 7 tightened calendar credential handling: Google/Outlook calendar access and refresh tokens are stored through the credential vault and Prisma rows store only `credentialsRef` plus non-secret OAuth metadata.
## 1. Feature name and purpose

Feature 8 is `Project Ops Automation + Integrations`.

Part 9 MVP profile note: recurring event series, external calendar connections/sync, cost ledger, renewals, and ops-summary automation are advanced/full-product surfaces. They return `feature_disabled` in MVP mode unless the relevant runtime flags explicitly expose them.

It extends Feature 7 with:

- recurring event series (recurrence rules + materialized occurrences)
- external calendar integrations (Google Calendar and Outlook, read-only OAuth + incremental sync)
- cost-entry ledger (CRUD, category-based, cursor pagination)
- financial rollups: monthly/category breakdown, renewal signals
- ops summary endpoint

Its purpose is to reduce manual coordination overhead by keeping the project calendar and cost ledger automatically synchronized with external systems, and to give managers a single-page ops summary for rapid project health assessment.

---

## 2. Product role in Orchestra

Feature 8 is a deliberate extension of Feature 7's ops foundation. It does not change Orchestra's center of gravity — core Product Brain, Socrates, Live Doc Viewer, and Communication Review are the primary surfaces. Feature 8 exists to answer: *"When is the next client meeting? What did this project cost last month? Which subscriptions are renewing soon?"*

---

## 3. Exact scope

Implemented:

- **Recurring event series** — full CRUD with recurrence rules (`daily`, `weekly`, `monthly`), bounded 90-day occurrence materialization into `ProjectEvent` rows, series pause/end/delete lifecycle with occurrence pruning
- **Calendar connections** — Google Calendar and Outlook (via Microsoft Graph) OAuth 2.0 initiating, HMAC-SHA256 signed state, callback handling, backfill (30 days back, 90 days forward), incremental sync using provider cursors (`syncToken` / `$deltatoken`), revoke, sync-run history
- **Cost entry ledger** — CRUD (`infrastructure`, `software`, `contractor`, `tools`, `cloud`, `communication`, `design`, `misc` categories), strict validation (non-negative amounts, 2 decimal max, 3-letter ISO currency), cursor pagination, audit events
- **Financial breakdown** — monthly and category grouping via `prisma.$queryRaw`
- **Renewal signals** — upcoming subscriptions with `daysUntilRenewal`, configurable window (default 30 days)
- **Ops summary** — parallel aggregation of recurring meetings, imported meetings, open deadlines, urgent renewals, financial summary vs ledger reconciliation, 6-month spend trend
- **Dashboard refresh** on all mutations (same hook pattern as F7)
- **Manager-only mutation authz**, dev/manager read, client blocked (inherits F7 authz)
- **Worker + InlineJobDispatcher** wired for `sync_calendar_connection` job
- **15 Feature 8 unit/authz tests** (230 total across 24 test files)

Not implemented:

- attendee management / RSVP / invites
- write-back to external calendars (read-only sync only)
- payroll, invoicing, bank reconciliation
- expense approval workflows
- timesheets
- BI-heavy financial forecasting
- webhook-based calendar push subscriptions (polls only)

---

## 4. Schema additions

Migration: `prisma/migrations/0013_feature8_project_ops_automation/migration.sql`

New enums: `EventRecurrenceFrequency`, `EventRecurrenceStatus`, `ProjectCalendarProvider`, `CalendarConnectionStatus`, `CalendarSyncType`, `CalendarSyncStatus`, `CostEntryCategory`

Extended: `project_events` (added `series_id`, `is_generated_occurrence`, `external_calendar_ref`, `provider_calendar_id`)

New tables:
- `project_event_series` — recurrence rules, series lifecycle
- `project_calendar_connections` — OAuth connection state + cursors
- `project_calendar_sync_runs` — sync run history per connection
- `project_cost_entries` — cost ledger with decimal precision

---

## 5. API routes added

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/projects/:projectId/meeting-series` | manager/dev | List series |
| POST | `/projects/:projectId/meeting-series` | manager | Create series |
| GET | `/projects/:projectId/meeting-series/:seriesId` | manager/dev | Get series |
| PATCH | `/projects/:projectId/meeting-series/:seriesId` | manager | Update series |
| DELETE | `/projects/:projectId/meeting-series/:seriesId` | manager | Delete series |
| GET | `/projects/:projectId/calendar-connections` | manager/dev | List connections |
| GET | `/projects/:projectId/calendar-connections/:connectionId` | manager/dev | Get connection |
| POST | `/projects/:projectId/calendar-connections/:provider/connect` | manager | Initiate OAuth |
| POST | `/projects/:projectId/calendar-connections/:connectionId/sync` | manager | Trigger sync |
| POST | `/projects/:projectId/calendar-connections/:connectionId/revoke` | manager | Revoke connection |
| GET | `/projects/:projectId/calendar-connections/:connectionId/sync-runs` | manager/dev | List sync runs |
| GET | `/oauth/google-calendar/callback` | signed state | OAuth callback |
| GET | `/oauth/outlook-calendar/callback` | signed state | OAuth callback |
| GET | `/projects/:projectId/cost-entries` | manager/dev | List entries (paginated) |
| POST | `/projects/:projectId/cost-entries` | manager | Create entry |
| GET | `/projects/:projectId/cost-entries/:entryId` | manager/dev | Get entry |
| PATCH | `/projects/:projectId/cost-entries/:entryId` | manager | Update entry |
| DELETE | `/projects/:projectId/cost-entries/:entryId` | manager | Delete entry |
| GET | `/projects/:projectId/financials/breakdown` | manager/dev | Monthly or category breakdown |
| GET | `/projects/:projectId/subscriptions/renewals` | manager/dev | Upcoming renewals |
| GET | `/projects/:projectId/ops-summary` | manager/dev | Full ops summary |

---

## 6. Service files

| File | Service | Responsibility |
|------|---------|----------------|
| `src/modules/project-ops/recurring.service.ts` | `RecurringService` | Series CRUD, occurrence materialization |
| `src/modules/project-ops/calendar-connections.service.ts` | `CalendarConnectionsService` | OAuth, sync, revoke, sync-run history |
| `src/modules/project-ops/cost-entries.service.ts` | `CostEntriesService` | Ledger CRUD, validation, pagination |
| `src/modules/project-ops/rollups.service.ts` | `RollupsService` | Financial breakdowns, renewals, ops summary |

---

## 7. Key design decisions

### Materialized occurrences
Recurring events are materialized into concrete `ProjectEvent` rows within a 90-day forward window (max 200 per pass). This makes calendar queries trivially simple (no recurrence expansion at query time) at the cost of periodic re-materialization on rule change.

### Calendar sync is read-only
The system imports events as `ProjectEvent` rows with `source=imported`. It never writes back to the provider. This keeps the integration simple and avoids write-permission scope requests.

### HMAC-signed OAuth state
The OAuth state param contains `{ connectionId, nonce, sig }` as a base64url JSON blob. The HMAC-SHA256 sig uses `CONNECTOR_OAUTH_STATE_SECRET` so the callback can verify the request came from this server without a round-trip to the database. The nonce is stored in `configJson` and verified with length-checked timing-safe comparison to prevent reuse without allowing malformed signatures to crash the callback. Provider access/refresh tokens are never stored in `configJson`; they are written to the credential vault and referenced by `credentialsRef`. Provider error text is redacted before being stored on connection/sync rows.

### Ledger vs financial summary
`projectFinancialSummary.spentAmount` is a manager-maintained figure. `projectCostEntry` is the immutable ledger. Ops summary takes `max(spentAmount, ledgerTotal)` as the authoritative spent figure, ensuring the display never shows less than what is ledgered.

---

## 8. Environment variables required

```
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
MICROSOFT_CLIENT_ID=
MICROSOFT_CLIENT_SECRET=
MICROSOFT_TENANT_ID=common
CONNECTOR_OAUTH_STATE_SECRET=        # 32+ byte random secret for HMAC signing
CONNECTOR_CREDENTIAL_ENCRYPTION_KEY= # separate 32+ byte random secret for CredentialVault encryption
APP_BASE_URL=              # used for OAuth redirect_uri and post-auth redirects
```

---

## 9. Testing

- `tests/feature8-project-ops.test.ts` — 15 tests covering authz blocks, series CRUD, occurrence pruning, cost entry validation, ledger CRUD, rollup spentAmount reconciliation, renewals sort order, financial breakdown shape
- All 230 tests pass (`npx vitest run`)
- `npx tsc --noEmit` → 0 errors
