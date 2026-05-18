# Auth Runtime Contract

This file documents the implemented backend auth behavior. It is not an invitation or SSO design.

## Routes

- `POST /v1/auth/signup`: creates an organization and first manager/owner user.
- `POST /v1/auth/login`: validates email/password for one active user and returns access and refresh tokens.
- `POST /v1/auth/refresh`: rotates a valid refresh token and returns a new access/refresh token pair.
- `POST /v1/auth/logout`: authenticated route that revokes the supplied refresh token hash.
- `GET /v1/auth/me`: authenticated route that returns the safe current-user payload.

Auth responses return safe user fields only: `id`, `orgId`, `email`, `displayName`, `globalRole`, and `workspaceRoleDefault`. They do not return `passwordHash` or stored refresh-token hashes.

Signup and login canonicalize email addresses with trim + lowercase before allowlist checks, duplicate checks, persistence, and login lookup.

## Token Storage

- Access tokens are JWTs signed with `JWT_ACCESS_SECRET`.
- Refresh tokens are JWTs signed with `JWT_REFRESH_SECRET`.
- Authenticated routes verify the JWT signature and then rehydrate the current active user from the database before service dispatch. Stale access-token role claims are replaced with current `users.workspace_role_default` / `global_role`, and inactive users receive `401 auth_user_inactive`.
- Only `refresh_tokens.token_hash` is persisted. Raw refresh tokens are never stored in Prisma rows.
- Refresh token use is single-rotation: a valid token is marked revoked before a replacement is issued.
- Malformed or unverifiable refresh tokens return `401 refresh_invalid`; expired/revoked tokens return `401 refresh_expired`.

## Roles

The JWT payload carries `userId`, `orgId`, `workspaceRoleDefault`, and `globalRole`. The role claims are a signed hint only; the backend authorizes with the current active user record on each authenticated request.

- `manager`: can create projects, manage members, upload/reprocess source documents, rebuild Product Brain, manage connectors, run review actions, accept/reject proposals, manage client shares, view redacted project audit events, and mutate Project Ops.
- `dev`: can read assigned internal project surfaces where documented, use Socrates on internal surfaces, and write Live Doc drafts/comments, but cannot mutate authoritative truth, source documents, connectors, project membership, client shares, or Project Ops.
- `client`: cannot use internal authenticated project routes. Clients must use tokenized `/v1/client/:token/*` routes, which return server-filtered projections only.

## Project Membership

Project access is enforced through active `project_members` rows. Service methods own project/org scoping for resources, and route handlers use `internalAuthGuard` to block client workspace-role tokens from internal routes before service dispatch.

Manager-only routes also call `requireManager` in the route layer and/or `ProjectService.ensureProjectManager` in the service layer.

## Client Tokens

Client portal shares use `ProjectClientShare.token_hash`. Raw share tokens are returned only on create/rotate responses and are not returned by list/detail/bootstrap/read routes.
