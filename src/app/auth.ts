import type { FastifyReply, FastifyRequest } from "fastify";
import { AppError } from "./errors.js";

export async function requireAuth(request: FastifyRequest) {
  const workspace = request.appContext.env?.AUTH_MODE === "workspace" ? request.appContext.workspaceAccess : undefined;
  if (!workspace) await request.jwtVerify();
  const signedUser = workspace
    ? { userId: workspace.user.id, orgId: workspace.user.orgId, typ: "access" }
    : request.user as (typeof request.authUser & { typ?: string }) | undefined;
  if (!signedUser) {
    throw new AppError(401, "Authentication required", "auth_required");
  }
  if (signedUser.typ !== "access") {
    throw new AppError(401, "Invalid token type", "auth_invalid_token_type");
  }

  const currentUser = await request.appContext.prisma.user.findFirst({
    where: {
      id: signedUser.userId,
      orgId: signedUser.orgId,
      isActive: true
    },
    select: {
      id: true,
      orgId: true,
      workspaceRoleDefault: true,
      globalRole: true,
      sessionVersion: true
    }
  });

  if (!currentUser) {
    throw new AppError(401, "Authenticated user is inactive", "auth_user_inactive");
  }
  if (((signedUser as { sessionVersion?: number }).sessionVersion ?? 0) !== (currentUser.sessionVersion ?? 0)) {
    throw new AppError(401, "Session expired. Sign in again", "session_expired");
  }

  request.authUser = {
    userId: currentUser.id,
    orgId: currentUser.orgId,
    workspaceRoleDefault: currentUser.workspaceRoleDefault,
    globalRole: currentUser.globalRole
  };
}

export function requireWorkspaceRole(request: FastifyRequest, roles: Array<"manager" | "dev" | "client">) {
  const role = request.authUser?.workspaceRoleDefault;
  if (!role || !roles.includes(role)) {
    throw new AppError(403, "Forbidden", "forbidden");
  }
}

export function requireManager(request: FastifyRequest) {
  requireWorkspaceRole(request, ["manager"]);
}

export function blockClientInternalAccess(request: FastifyRequest) {
  if (request.authUser?.workspaceRoleDefault === "client") {
    throw new AppError(403, "Client users must use the client portal", "client_internal_access_forbidden");
  }
}

export function authGuard(handler: (request: FastifyRequest, reply: FastifyReply) => Promise<unknown>) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    await requireAuth(request);
    return handler(request, reply);
  };
}

export function internalAuthGuard(handler: (request: FastifyRequest, reply: FastifyReply) => Promise<unknown>) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    await requireAuth(request);
    blockClientInternalAccess(request);
    return handler(request, reply);
  };
}
