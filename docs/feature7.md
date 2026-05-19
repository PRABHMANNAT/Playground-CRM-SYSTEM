# Feature 7: Project Ops Extension

## 1. Feature name and purpose
Feature 7 is `Project Ops Extension`.

Part 9 MVP profile note: simple manual meetings/calendar events and deadlines remain available in MVP mode, but finance and subscription surfaces are disabled by default unless `MVP_ENABLE_PROJECT_FINANCE=true` or `MVP_ENABLE_PROJECT_SUBSCRIPTIONS=true`.

It adds a narrow, manual-first operational backend for project-scoped:

- meetings / calendar events
- deadlines / milestones
- project budget + spent summary
- project subscriptions / recurring services

Its purpose is to support the existing dashboard and shell without changing Orchestra's center of gravity away from current truth, evidence, provenance, Product Brain, Live Doc, Socrates, and communication review.

## 2. Product role of Feature 7 in Orchestra
Feature 7 is a deliberate scope expansion beyond the earlier MVP. It is secondary to the core Orchestra product. It exists to give managers and developers enough project-ops visibility to support delivery decisions in the dashboard, not to turn Orchestra into a finance suite, calendar suite, or analytics platform.

## 3. Exact scope
Implemented:

- manual project meeting/event CRUD
- grouped calendar read model by date range or month
- manual project deadline/milestone CRUD
- project financial summary read/update
- project subscription CRUD
- minimal dashboard integration for meetings, deadlines, financials, and subscriptions
- manager-only mutation authz
- manager and assigned dev read access
- client blocking
- audit events and dashboard refresh hooks

Not implemented:

- recurring meeting engine
- attendee management / invites / RSVP
- Google Calendar or Outlook Calendar sync
- payroll, invoicing, tax, ledger, banking, reconciliation
- expense approval workflows
- timesheets
- forecasting / BI-heavy financial analytics
- customer-facing finance or internal-ops exposure in client routes

## 4. What Feature 7 is NOT
Feature 7 is not:

- an accounting system
- a calendar suite
- an HR system
- a booking platform
- a forecasting engine
- a customer-facing ops portal

## 5. User-facing outcomes
Managers can:

- add and manage project meetings
- manage deadlines and milestone states
- maintain a single project-level budget/spent summary
- manage recurring project subscriptions and services
- see these summaries in the dashboard

Developers can:

- read project-scoped meetings
- read project-scoped deadlines
- read project financial summary
- read project subscriptions

Clients cannot access Feature 7 surfaces.

## 6. Core internal objects
- `ProjectEvent`
- `ProjectDeadline`
- `ProjectFinancialSummary`
- `ProjectSubscription`

## 7. Data model
Enums:

- `ProjectEventType`
- `ProjectEventSource`
- `DeadlineStatus`
- `BillingType`
- `SubscriptionStatus`

Models:

- `ProjectEvent`
- `ProjectDeadline`
- `ProjectFinancialSummary`
- `ProjectSubscription`

All models are org-scoped and project-scoped and use explicit foreign keys to `organizations`, `projects`, and `users`.

## 8. API routes
Meetings:

- `GET /v1/projects/:projectId/meetings`
- `POST /v1/projects/:projectId/meetings`
- `GET /v1/projects/:projectId/meetings/:meetingId`
- `PATCH /v1/projects/:projectId/meetings/:meetingId`
- `DELETE /v1/projects/:projectId/meetings/:meetingId`

Calendar:

- `GET /v1/calendar?month=YYYY-MM`
- `GET /v1/calendar?from=...&to=...`
- optional `projectId` query for project-scoped grouped calendar reads

Deadlines:

- `GET /v1/projects/:projectId/deadlines`
- `POST /v1/projects/:projectId/deadlines`
- `GET /v1/projects/:projectId/deadlines/:deadlineId`
- `PATCH /v1/projects/:projectId/deadlines/:deadlineId`
- `DELETE /v1/projects/:projectId/deadlines/:deadlineId`

Financials:

- `GET /v1/projects/:projectId/financials`
- `PUT /v1/projects/:projectId/financials`

Subscriptions:

- `GET /v1/projects/:projectId/subscriptions`
- `POST /v1/projects/:projectId/subscriptions`
- `GET /v1/projects/:projectId/subscriptions/:subscriptionId`
- `PATCH /v1/projects/:projectId/subscriptions/:subscriptionId`
- `DELETE /v1/projects/:projectId/subscriptions/:subscriptionId`

## 9. Meetings / calendar model
Meetings are lightweight metadata-only operational events. They support:

- title
- optional description
- event type
- start/end timestamps
- optional timezone
- all-day flag
- optional future-linked refs

No attendee or invitation workflow exists in Feature 7.

Validation rules:

- `startsAt` is required
- `endsAt`, if present, must be after `startsAt`
- list/calendar ranges must be chronological
- explicit `from/to` ranges are capped to prevent abusive wide reads
- empty update payloads are rejected

## 10. Deadlines / milestones model
Deadlines support:

- title
- optional description
- due date/time
- state
- optional linked refs
- completion timestamp

`completedAt` is set automatically when a deadline moves to `completed` and cleared if it is reopened.

Dashboard summaries intentionally include overdue open deadlines so critical missed dates are still visible.

## 11. Financial summary model
Feature 7 intentionally keeps finances simple:

- one summary row per project
- `currency`
- `budgetAmount`
- `spentAmount`
- derived `remainingAmount`
- optional notes

No cost-entry ledger or accounting workflow is included in this feature.

Validation rules:

- currency is a strict 3-letter uppercase code
- budget/spent cannot be negative
- money values are limited to 2 decimal places
- `remainingAmount` is derived and may be negative if spend exceeds budget

## 12. Subscription model
Subscriptions capture recurring project services/tools with:

- name
- category
- cost
- billing type
- status
- provider
- optional external reference
- renewal date

Validation rules:

- non-negative 2-decimal cost
- billing type and status are enum-backed
- empty update payloads are rejected

## 13. Dashboard integration rules
Feature 7 extends Feature 4 minimally.

General dashboard adds:

- upcoming meetings summary
- today/this week meeting counts
- urgent/critical deadline counts

Project dashboard adds:

- upcoming meetings
- nearest deadlines
- project financial summary
- subscription summary

No heavy charts or finance analytics are added.

## 14. Auth / role rules
Manager:

- full CRUD for all Feature 7 objects
- org-wide grouped calendar access

Dev:

- read-only access for assigned projects
- no mutation rights
- no org-wide grouped calendar access

Client:

- blocked from Feature 7 routes

## 15. Interaction with Feature 4
Feature 7 feeds Feature 4 dashboard snapshots through:

- `buildGeneralSummary(orgId)`
- `buildProjectSummary(projectId)`

All mutations enqueue dashboard refresh jobs so project and general snapshots stay aligned.

## 16. Interaction with frontend surfaces
Feature 7 is designed to support the existing shell/dashboard cards:

- `CalendarCard`
- `MeetingsCard`
- `DeadlinesCard`
- project dashboard budget/spent summary
- project subscription list

Read models avoid raw ORM exposure and are shaped for direct frontend consumption.

## 17. Tech stack used
- Fastify routes
- Prisma schema + SQL migration
- service-layer authz
- audit event recording
- existing dashboard snapshot refresh jobs

## 18. Validation and security rules
- ISO datetime validation
- 3-letter uppercase currency validation
- non-negative money values
- end time must not be before start time
- server-side project/org scoping
- server-side manager-only mutations
- client blocking at service level

## 19. Error handling and edge cases
- inaccessible project returns authz error
- missing meeting/deadline/subscription returns 404
- missing financial summary returns a safe default zero/null summary
- grouped calendar supports either `month` or explicit `from/to`
- dashboard refreshes are idempotently queued

## 20. Testing strategy
Feature 7 includes:

- route tests for meetings, deadlines, financials, subscriptions, and grouped calendar
- service tests for client blocking, manager-only mutation enforcement, direct-call validation, deadline completion behavior, calendar grouping, financial defaults, overdue deadline visibility, summary rollups, and dashboard refresh hooks

## 21. Production-readiness notes
- all core objects are indexed by org/project/time or project/state
- mutations are audited
- dashboard integration remains minimal
- no external provider sync is required for Feature 7

## 22. File / module map
- `src/modules/project-ops/routes.ts`
- `src/modules/project-ops/service.ts`
- `src/modules/project-ops/schemas.ts`
- `src/modules/project-ops/authz.ts`
- `src/modules/project-ops/read-models.ts`
- `prisma/migrations/0012_feature7_project_ops/migration.sql`
- `tests/project-ops.service.test.ts`

## 23. Known limitations / deferred items

These items were intentionally deferred from Feature 7 and are addressed in **Feature 8**:

- recurring event engine → **built in Feature 8** (`ProjectEventSeries`, `RecurringService`)
- cost-entry ledger → **built in Feature 8** (`ProjectCostEntry`, `CostEntriesService`)
- external calendar sync (Google Calendar, Outlook) → **built in Feature 8** (`ProjectCalendarConnection`, `CalendarConnectionsService`)
- financial rollup breakdowns (monthly/category) → **built in Feature 8** (`RollupsService`)
- renewal / due-soon ops signals → **built in Feature 8** (`getRenewals`, `getOpsSummary`)
- ops summary endpoint → **built in Feature 8** (`/v1/projects/:projectId/ops-summary`)

Still deferred (not in Feature 7 or Feature 8):
- notifications/reminders
- client-visible project ops projection
- pagination-heavy event history surface beyond bounded list filters
- write-back to external calendars (Feature 8 is read-only import)
- attendee/RSVP management

## 24. Feature 7 vs Feature 8 boundary

| Capability | Feature 7 | Feature 8 |
|-----------|-----------|-----------|
| Manual meeting CRUD | ✅ | — |
| Manual deadline CRUD | ✅ | — |
| Financial summary read/update | ✅ | — |
| Subscription CRUD | ✅ | — |
| Grouped calendar read model | ✅ | — |
| Dashboard integration (minimal) | ✅ | Extends |
| Recurring event series | ❌ | ✅ |
| Occurrence materialization | ❌ | ✅ |
| Google Calendar sync | ❌ | ✅ |
| Outlook Calendar sync | ❌ | ✅ |
| Cost-entry ledger | ❌ | ✅ |
| Monthly/category financial breakdown | ❌ | ✅ |
| Renewal / due-soon signals | ❌ | ✅ |
| Ops summary endpoint | ❌ | ✅ |

See `feature8.md` for the full Feature 8 specification.
