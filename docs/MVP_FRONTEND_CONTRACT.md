# MVP Frontend Contract

This contract describes the `mvp-v0` runtime profile on the same Orchestra backend. It is not a separate backend repo, stripped schema, or forked migration set.

## Part 2 Team And Responsibilities

Part 2 adds lightweight project responsibility context for MVP team setup. It is not Jira, Linear, a sprint board, or rollback/history restore.

Routes:

- `GET /v1/projects/:projectId/responsibilities`
- `POST /v1/projects/:projectId/responsibilities`
- `GET /v1/projects/:projectId/responsibilities/:responsibilityId`
- `PATCH /v1/projects/:projectId/responsibilities/:responsibilityId`
- `DELETE /v1/projects/:projectId/responsibilities/:responsibilityId`

Create body:

```json
{
  "memberId": "optional-project-member-uuid",
  "assigneeName": "optional manual assignee label",
  "title": "Own frontend onboarding",
  "description": "Build the MVP onboarding screens.",
  "area": "frontend",
  "status": "open",
  "source": "manual"
}
```

At least one of `memberId` or `assigneeName` is required. PATCH requests cannot clear both fields. `source=socrates` is reserved for future Socrates-created suggestions; Part 2 does not add Socrates action creation.

Response DTOs expose only safe fields: responsibility IDs, project/member IDs, assignee display data, title, description, area, status, source, created/updated actor IDs, and timestamps. They do not expose passwords, connector credentials, provider refs, audit internals, or client-token state.

## Dashboard

Project dashboard payloads include a bounded `responsibilities` block with active/blocked counts, counts by area/status, top member highlights, and `quickLinks.responsibilitiesPath`.

The frontend should render this as a simple team/responsibility summary, not a task-management board.

## Socrates

Socrates can use responsibilities as internal project evidence for questions like “Who owns frontend?”, “What is Sara working on?”, and “Which tasks are blocked?”.

Citation/open-target type:

```json
{
  "targetType": "project_responsibility",
  "targetRef": {
    "projectId": "project-uuid",
    "responsibilityId": "responsibility-uuid"
  }
}
```

Responsibilities are team context only. They do not become Product Brain truth, proposals, or accepted requirements automatically.

## Auth

Normal mode keeps manager-only responsibility mutations. In MVP mode with `MVP_EQUAL_PROJECT_ACCESS=true`, active internal `manager` and `dev` project members can create/update/delete responsibility rows. JWT workspace clients, project-role clients, inactive members, non-members, wrong-project users, and tokenized client-share routes remain blocked.
