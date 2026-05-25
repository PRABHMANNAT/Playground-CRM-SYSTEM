# Orchestra Role Capabilities

## 1. Purpose

This document defines the **authorization and product-capability model** for the current Orchestra.

It should be used by:
- backend engineers
- frontend engineers
- product/design
- QA and contract-test authors

It covers the three current role families:
- **Manager** (`PM / CEO / CTO / Manager`)
- **Dev**
- **Client**

This document is intentionally server-first.
The frontend may hide actions for usability, but the backend must enforce these rules.

Internal product routes use the backend `internalAuthGuard`. A normal JWT user with `workspaceRoleDefault="client"` is rejected from internal app routes before service dispatch with `403 client_internal_access_forbidden`. Client access must use the tokenized `/v1/client/:token/*` projection routes.

Part 4 eval gates include materialized client-safe leakage cases. These cases run Socrates as a client/client-view context and fail if public answer payloads expose internal messages, threads, proposal IDs, provider refs, connector refs, internal decisions, or unsafe open targets.

---

## 2. Role philosophy

## 2.1 Manager role is the authoritative workspace role
Managers are the people allowed to shape current truth.
They can:
- ingest docs
- manage connectors
- review and accept/reject changes
- manage memberships
- access all manager-facing surfaces

## 2.2 Dev role is almost full-read, limited-control
Developers should not be blind.
They need most read surfaces, but not authority over client-originated accepted truth.

## 2.3 Client role is a filtered read-only projection
Client view is **not** the manager view with buttons hidden.
It is a separate filtered read model.

---

## 3. Role families

## 3.1 Manager
Applies to:
- PM
- CEO
- CTO
- Manager

For the first implementation, these can share one backend permission family.

## 3.2 Dev
Applies to:
- engineer
- engineering lead if not using manager privileges
- technical contributor

## 3.3 Client
Applies to:
- client stakeholders
- external reviewers
- anyone using a shared client-safe link/tokenized view

---

## 4. Permission scopes

There are three levels of permission:

1. **organization scope**
2. **project scope**
3. **surface/action scope**

A user may have:
- high org-level privilege but no project membership
- project membership but limited workspace role
- client-safe access without a normal logged-in account

---

## Project Ops capability summary (Features 7 + 8)

### Feature 7 (manual-first ops)

Manager:
- full CRUD for project meetings/events
- full CRUD for project deadlines
- read/update project financial summary
- full CRUD for project subscriptions
- org-wide grouped calendar access

Dev:
- read-only project-scoped access for assigned projects
- no mutation rights
- no org-wide grouped calendar access

Client:
- no access to project meetings, deadlines, financial summary, subscriptions, or internal grouped calendar views

### Feature 8 (automation + integrations)

Manager:
- full CRUD for recurring event series
- initiate / sync / revoke calendar connections (Google Calendar, Outlook)
- full CRUD for cost entries
- read financial breakdowns, renewals, ops summary

Dev:
- read-only: recurring series list/detail, calendar connection list/detail, cost entry list/detail, financial breakdown, renewals, ops summary
- no OAuth initiation, no cost entry mutations

Client:
- blocked from all Feature 8 routes (403 `project_ops_access_forbidden`)

---

## 5. Access matrix by surface

## 5.1 Dashboard

| Capability | Manager | Dev | Client |
|---|---:|---:|---:|
| View general dashboard | Yes | No | No |
| View project dashboard | Yes | Yes (assigned projects only) | Not currently shipped |
| View team headcount and role breakdown | Yes | Yes (project-scoped only) | Not currently shipped |
| View workload/pressure indicators | Yes | Yes (project-scoped only) | No |
| View internal change pressure | Yes | Yes | No |
| Trigger snapshot refresh | Yes | No | No |

### Notes
- General dashboard is manager-only.
- Devs can see project-level dashboard data only for projects they belong to.
- Client-safe dashboard projections are intentionally deferred in the current implementation.

---

## 5.2 Product Brain

| Capability | Manager | Dev | Client |
|---|---:|---:|---:|
| View current Product Brain | Yes | Yes | Filtered shared-only |
| View graph/project map | Yes | Yes | Filtered shared-only |
| View unresolved areas | Yes | Yes | Optional filtered summary |
| View accepted changes | Yes | Yes | Filtered shared-only |
| View internal-only source clusters | Yes | Yes | No |
| Rebuild Product Brain | Yes | No | No |
| Mark version accepted/current | Yes | No | No |

### Notes
- Devs should be able to read the Brain because they need current truth.
- Clients should only see the shared/client-safe projection.

---

## 5.3 Live Doc Viewer and Live Doc

| Capability | Manager | Dev | Client |
|---|---:|---:|---:|
| View parsed docs | Yes | Yes | Shared docs only |
| Open exact anchors | Yes | Yes | Shared docs only |
| View accepted live doc | Yes | Yes | No |
| Save live-doc section draft | Yes | Yes | No |
| View live-doc edit history | Yes | Yes | No |
| Add live-doc review comment | Yes | Yes | No |
| Generate live-doc diagram | Yes | Yes | No |
| See citation highlights | Yes | Yes | Yes (shared-safe only) |
| See accepted change markers | Yes | Yes | Filtered shared-only |
| See linked source messages | Yes | Yes | No unless explicitly shared |
| See internal-only decision metadata | Yes | Yes | No |
| Upload docs | Yes | No | No |
| Reprocess docs | Yes | No | No |

### Notes
- Client document view must be safe by projection, not by hiding buttons.
- If a doc or section is not explicitly shareable, the client route must reject it.
- Client document view, anchor, search, and provenance are pinned to the shared document's current `ready|partial` parsed version and matching parse revision.
- Client-safe viewer/provenance strips message ids, thread ids, provider refs, proposal ids, acceptedBy/internal users, internal decisions, comments, and ops metadata.
- Live-doc saves do not change accepted truth directly. They create drafts/review artifacts only.

---

## 5.4 Socrates

| Capability | Manager | Dev | Client |
|---|---:|---:|---:|
| Use Socrates on manager/dev surfaces | Yes | Yes | No |
| Use client-safe Socrates in client view | Configurable | N/A | Configurable yes |
| Ask provenance questions | Yes | Yes | Limited shared-safe only |
| Receive citations | Yes | Yes | Shared-safe only |
| Open document targets | Yes | Yes | Shared-safe only |
| Open internal message/change targets | Yes | Yes | No |
| Ask about dashboard internals | Yes | Yes (project-scoped only) | No |
| Use Socrates `dashboard_general` context | Yes | No | No |

### Notes
- Client Socrates can exist, but only as a **client-safe mode**.
- If shipped later, it must use filtered retrieval, strict structured answers, and backend-validated citations/open-targets.
- Client-safe Socrates responses must not include message/thread targets, raw proposal ids, provider refs, connector metadata, internal decisions, or internal LiveDoc/provenance markers.

---

## 5.5 Communication and connector management

| Capability | Manager | Dev | Client |
|---|---:|---:|---:|
| View connector readiness | Yes | No | No |
| Connect Slack/Gmail/Outlook/Teams/WhatsApp Business/Fireflies.ai/ClickUp/Granola | Yes in normal/full mode; MVP exposes manual import, Fireflies, Slack, ClickUp, Granola, and Microsoft Teams by default | No | No |
| Trigger connector sync | Yes | No | No |
| View sync-run history | Yes | No | No |
| View sanitized project job-runs | Yes | No | No |
| View normalized threads/messages | Yes | Yes (project-scoped) | No by default |
| View internal communication metadata | Yes | Yes | No |
| View provider debug info | Yes | No | No |
| View communication review queue / message insights | Yes | Yes (project-scoped) | No |
| Ignore insights / create proposals from insights | Yes | No | No |

### Notes
- Connectors are sensitive and manager-only.
- Connector readiness and job-run visibility are manager-only operator surfaces and must not expose credentials, raw tokens, webhook secrets, or job payload bodies.
- Devs may view normalized communication for projects they belong to if product chooses to expose it.
- Message and thread insights are review signals only; manager acceptance of a proposal is still required before truth changes.
- Fireflies.ai follows the same boundary: managers can configure, sync, revoke, and manually import completed transcripts; devs may read internal transcript evidence only when communication reads are exposed to assigned project members; clients must never receive raw transcript text, speaker identities, transcript ids, provider URLs, recording URLs, connector metadata, message/thread ids, or raw proposal internals.

---

## 5.6 Changes and decisions

| Capability | Manager | Dev | Client |
|---|---:|---:|---:|
| View change proposals | Yes | Yes | No unless shared summary exists |
| View decisions | Yes | Yes | Filtered accepted shared-only |
| Accept/reject change proposals | Yes | No | No |
| Accept/reject decisions | Yes | No | No |
| Create manual review notes | Yes | Yes | No |
| View full provenance on accepted changes | Yes | Yes | Filtered/no internal message ids |

### Notes
- This is the most important authority boundary in the product.
- Only managers can change the accepted truth.

---

## 5.7 Membership and sharing

| Capability | Manager | Dev | Client |
|---|---:|---:|---:|
| Add/remove project members | Yes | No | No |
| Update project roles | Yes | No | No |
| Configure client sharing | Yes | No | No |
| Generate/rotate client access token | Yes | No | No |
| Use client tokenized view | No | No | Yes |

---

## 6. Endpoint access policy by route group

## 6.1 /v1/auth
- public for login/refresh/logout flows as appropriate
- `POST /v1/auth/signup` is public only when deployment policy allows it: production rejects `SIGNUP_MODE=open`, supports `SIGNUP_MODE=invite_only` with allowed domains, or disables signup entirely with `SIGNUP_MODE=disabled`
- authenticated `/me`

## 6.2 /v1/projects
- `GET /v1/projects`: manager/dev only for their org/project membership set
- `POST /v1/projects`: manager only
- `GET /v1/projects/:projectId`: manager/dev project member only
- `PATCH /v1/projects/:projectId`: manager only

## 6.3 /v1/projects/:projectId/members
- GET: manager and dev project member
- POST/PATCH: manager only

## 6.4 /v1/projects/:projectId/documents*
- manager: full project docs
- dev: assigned-project docs
- client: only via client-safe document routes or shared projections

## 6.4A /v1/projects/:projectId/live-doc*
- manager: full read/write draft/comment/history access
- dev: full read/write draft/comment/history access for assigned projects
- client: denied in the current implementation

## 6.5 /v1/projects/:projectId/brain*
- manager: full
- dev: read
- client: only via filtered client routes

## 6.6 /v1/projects/:projectId/connectors*
- manager only

## 6.7 /v1/projects/:projectId/change-proposals*
- manager: read/write review actions
- dev: read only
- client: not directly

## 6.8 /v1/projects/:projectId/decisions*
- manager: full read
- dev: read only
- client: filtered shared projection only if surfaced in client view

## 6.9 /v1/projects/:projectId/socrates*
- manager/dev: authenticated project members
- client: only via client-safe dedicated mode if enabled

## 6.10 /v1/dashboard/general
- manager only

## 6.11 /v1/projects/:projectId/dashboard
- manager/dev project members
- no client route in the current implementation

## 6.12 /v1/client/:token/*
- public-token authenticated only
- always filtered
- never returns internal-only data

---

## 7. Client-safe projection rules

Client-safe projection is not optional.

### Must always remove
- internal-only docs
- internal-only change proposals
- internal message ids/permalinks unless explicitly intended for client
- internal decision notes
- team allocation/workload data unless deliberately shared
- internal-only graph nodes and source clusters

### May include
- project title/summary
- current shared Product Brain / flowchart
- shared docs/sections
- preview URL if configured
- accepted client-safe changes
- high-level next-step or status summaries if later added

---

## 8. Dev-role policy details

Devs should have broad read access because they need context.

### Devs should be able to
- read current product truth
- inspect documents
- inspect accepted changes and decisions
- use Socrates
- view project dashboard

### Devs should not be able to
- upload source documents
- alter project membership
- manage communication connectors
- accept/reject authoritative spec changes
- publish client-safe views
- change what is considered the accepted current truth

### Why this matters
If devs cannot see enough, Orchestra becomes useless to them.
If devs can approve truth changes, authority becomes muddy.

---

## 9. Manager-role policy details

Managers are responsible for project truth governance.

### Managers must be able to
- create projects
- upload/manage docs
- connect communication providers
- rebuild source package/clarified brief/brain/graph
- review and accept/reject changes
- review and accept/reject decisions
- manage members and sharing
- view all dashboards
- use Socrates across all internal contexts

### Why this matters
The current truth of the product must be governed by a responsible role.

---

## 10. Client-role policy details

Clients are not second-class users, but they are intentionally sandboxed.

### Clients should be able to
- understand the product at a high level
- inspect shared source material
- see the current shared truth
- use preview if configured
- optionally use a client-safe Socrates mode

### Clients should not be able to
- view internal-only artifacts
- view unaccepted or under-review changes
- inspect internal communication
- inspect internal decisions not meant for them
- change any project state

---

## 11. Auditing requirements by role-sensitive action

The backend must log at least these actions:
- manager accepted change proposal
- manager rejected change proposal
- manager accepted decision
- manager updated project membership
- manager generated/rotated client token
- user opened client-safe doc/view if audit requirements call for it

These should land in `audit_events`.

---

## 12. Final authorization rule

If a role can change the accepted truth, it must be explicit in this document.

If it is not explicitly allowed here, it should be denied by default.

## MVP Runtime Role Profile

Normal mode keeps this manager/dev/client matrix unchanged.

When `MVP_MODE=true` and `MVP_EQUAL_PROJECT_ACCESS=true`, the backend may allow active internal project members with role `manager` or `dev` to perform selected MVP-safe actions equally. This is a runtime policy layer only: role fields stay in the database, audit still records actor/time/action, Product Brain truth-gating remains intact, and accepted truth still moves through the existing safe backend pathways.

MVP equal access does not apply to tokenized client-share routes, JWT users with `workspaceRoleDefault=client`, project-role `client`, inactive members, non-members, wrong-org users, or wrong-project users.

## MVP Part 2 Responsibility Roles

Normal mode keeps responsibility mutations manager-only, matching the existing full-backend role model.

When `MVP_MODE=true` and `MVP_EQUAL_PROJECT_ACCESS=true`, active internal `manager` and `dev` project members can create, update, and delete lightweight responsibility rows. Reads require active project membership. JWT workspace clients, project-role clients, tokenized client shares, inactive members, non-members, and wrong-project users remain denied.

Responsibility changes emit audit events with actor, project, entity id, before/after or deleted snapshot, and timestamp via `audit_events`. These rows are team context for dashboard/Socrates only and do not change accepted Product Brain truth.
