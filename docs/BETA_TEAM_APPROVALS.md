# Beta Team Approvals

Project creators are managers and truth approvers by default. Invite codes default to `dev` and do not grant approval unless a manager explicitly requests it.

## APIs

- `GET /v1/projects/:projectId/members`
- `POST /v1/projects/:projectId/join-codes`
- `GET /v1/projects/:projectId/join-codes`
- `POST /v1/projects/:projectId/join-codes/:codeId/revoke`
- `PATCH /v1/projects/:projectId/members/:memberId`
- `GET /v1/projects/:projectId/truth-approvers`
- `POST /v1/projects/:projectId/truth-approvers`
- `DELETE /v1/projects/:projectId/truth-approvers/:memberId`

Clients cannot approve truth changes. The backend blocks removing the final active manager or final active truth approver from a project.
