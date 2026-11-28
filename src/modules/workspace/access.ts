import type { PrismaClient } from "@prisma/client";
import type { FastifyRequest } from "fastify";
import fp from "fastify-plugin";
import type { AppEnv } from "../../config/env.js";
import { AppError } from "../../app/errors.js";

export type WorkspaceAccess = Awaited<ReturnType<typeof provisionWorkspace>>;

/** One persistent service identity keeps existing project scopes and audit trails. */
export async function provisionWorkspace(prisma: PrismaClient, env: Pick<AppEnv, "WORKSPACE_SLUG" | "WORKSPACE_NAME">) {
  return prisma.$transaction(async (tx) => {
    // Concurrent server starts must not create duplicate workspaces or identities.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`workspace:${env.WORKSPACE_SLUG}`}))`;
    const organization = await tx.organization.upsert({
      where: { slug: env.WORKSPACE_SLUG }, update: {},
      create: { name: env.WORKSPACE_NAME, slug: env.WORKSPACE_SLUG }
    });
    const user = await tx.user.upsert({
      where: { orgId_email: { orgId: organization.id, email: "workspace@playground.invalid" } }, update: {},
      create: { orgId: organization.id, email: "workspace@playground.invalid", displayName: "Shared workspace", globalRole: "owner", workspaceRoleDefault: "manager" },
      select: { id: true, orgId: true, email: true, displayName: true, globalRole: true, workspaceRoleDefault: true, isActive: true }
    });
    const project = await tx.project.upsert({
      where: { orgId_slug: { orgId: organization.id, slug: env.WORKSPACE_SLUG } }, update: {},
      create: { orgId: organization.id, slug: env.WORKSPACE_SLUG, name: env.WORKSPACE_NAME, status: "active", createdBy: user.id },
      select: { id: true, name: true, description: true }
    });
    const membership = await tx.projectMember.upsert({
      where: { projectId_userId: { projectId: project.id, userId: user.id } }, update: {},
      create: { projectId: project.id, userId: user.id, projectRole: "manager", roleInProject: "Shared workspace", canApproveTruthChanges: true }
    });
    if (!user.isActive || user.workspaceRoleDefault !== "manager" || !membership.isActive || membership.projectRole !== "manager") {
      throw new Error("The shared workspace identity is inactive or cannot manage this project.");
    }
    return { user, project: { ...project, projectRole: membership.projectRole } };
  });
}

export function checkWorkspaceRequest(request: FastifyRequest) {
  const { env, workspaceAccess } = request.appContext;
  const allowedOrigins = new Set(env.CORS_ALLOWED_ORIGINS.split(",").map((origin) => origin.trim()));
  allowedOrigins.add(new URL(env.APP_BASE_URL).origin);
  if (env.FRONTEND_BASE_URL) allowedOrigins.add(new URL(env.FRONTEND_BASE_URL).origin);
  const allowedHosts = new Set([...allowedOrigins].map((origin) => new URL(origin).host));
  if (!allowedHosts.has(request.headers.host ?? "")) {
    throw new AppError(403, "Unknown workspace host", "workspace_host_denied");
  }
  const origin = request.headers.origin;
  const path = request.url.split("?")[0];
  // These handlers independently validate a saved OAuth nonce before accepting a callback.
  const oauthCallback = request.method === "GET" && /^\/v1\/oauth\/(google-calendar|outlook-calendar|slack)\/callback$/.test(path);
  if (!oauthCallback && ((origin && !allowedOrigins.has(origin)) || (!origin && request.headers["sec-fetch-site"] === "cross-site"))) {
    throw new AppError(403, "This origin cannot access the workspace", "workspace_origin_denied");
  }
  const projectId = (request.params as { projectId?: string })?.projectId;
  if (projectId && projectId !== workspaceAccess?.project.id) {
    throw new AppError(403, "This project is outside the shared workspace", "workspace_scope_denied");
  }
  if ((request.method === "POST" && path === "/v1/projects") ||
      /\/projects\/[^/]+\/(join-codes|members|truth-approvers)(?:\/|$)/.test(path) && !["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    throw new AppError(403, "Accounts and invitations are disabled in this shared workspace", "workspace_accounts_disabled");
  }
}

export const registerWorkspaceAccess = fp(async (app) => {
  const context = app.appContext;
  if (context.env.AUTH_MODE !== "workspace") return;
  context.workspaceAccess = await provisionWorkspace(context.prisma, context.env);
  app.addHook("preHandler", async (request) => checkWorkspaceRequest(request));
  app.get("/v1/workspace/bootstrap", async () => {
    // A real read makes connection failures visible instead of opening a demo.
    await context.prisma.$queryRaw`SELECT 1`;
    return { data: {
      ...context.workspaceAccess, accessMode: "workspace",
      capabilities: {
        database: "connected", storage: context.env.STORAGE_DRIVER,
        ai: { available: Boolean(context.env.OPENAI_API_KEY), reason: context.env.OPENAI_API_KEY ? null : "Connect an OpenAI API key to enable Socrates." },
        calendar: { configured: Boolean(context.env.GOOGLE_CLIENT_ID && context.env.GOOGLE_CLIENT_SECRET) }
      }
    }, meta: null, error: null };
  });
});
