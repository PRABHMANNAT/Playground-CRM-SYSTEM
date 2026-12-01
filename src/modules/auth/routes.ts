import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { AppError } from "../../app/errors.js";
import { publicAuthUser } from "./profiles.js";
import { authGuard, internalAuthGuard, requireAuth } from "../../app/auth.js";
import { rateLimitRouteOptions } from "../../app/security.js";

const signupSchema = z.object({
  orgName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  displayName: z.string().min(2)
});

const loginSchema = z.object({
  email: z.string().trim().min(3).max(254).refine((value) => /^[a-z0-9][a-z0-9._-]{2,31}$/i.test(value) || z.string().email().safeParse(value).success, "Enter a username or email address"),
  password: z.string().min(8)
});

const joinWorkspaceSchema = z.object({
  email: z.string().email(),
  code: z.string().trim().regex(/^ORCH-[A-Z0-9]{6}-[A-Z0-9]{6}$/i, "Enter a valid OrchestraOS workspace code")
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1)
});

const REFRESH_COOKIE = "playground_refresh";

function isBrowserSession(request: FastifyRequest) {
  if (request.headers["x-playground-session"] !== "browser") return false;
  const site = request.headers["sec-fetch-site"];
  if (site && site !== "same-origin") throw new AppError(403, "Browser sessions require a same-origin request", "browser_session_origin");
  return true;
}

function browserRefreshToken(request: FastifyRequest) {
  return request.headers.cookie?.match(/(?:^|;\s*)playground_refresh=([A-Za-z0-9_.-]+)(?:;|$)/)?.[1];
}

function setRefreshCookie(request: FastifyRequest, reply: FastifyReply, token = "") {
  const claims = token ? jwt.decode(token) : null;
  const maxAge = claims && typeof claims === "object" && claims.exp ? Math.max(0, claims.exp - Math.floor(Date.now() / 1000)) : 0;
  const env = request.appContext.env;
  const secure = request.protocol === "https" || env.FRONTEND_BASE_URL?.startsWith("https:") || env.DEPLOYMENT_ENV === "production" || env.DEPLOYMENT_ENV === "staging";
  reply.header("set-cookie", `${REFRESH_COOKIE}=${token}; Path=/v1/auth; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure ? "; Secure" : ""}`);
}

function sessionResponse<T extends { refreshToken: string }>(request: FastifyRequest, reply: FastifyReply, browser: boolean, result: T) {
  reply.header("cache-control", "no-store");
  if (!browser) return { data: result, meta: null, error: null };
  const { refreshToken, ...publicSession } = result;
  setRefreshCookie(request, reply, refreshToken);
  return { data: publicSession, meta: null, error: null };
}

export const registerAuthRoutes: FastifyPluginAsync = async (app) => {
  const authRateLimit = rateLimitRouteOptions(app.appContext.env, "auth");

  app.get("/directory", internalAuthGuard(async (request) => ({ data: await request.appContext.services.authService.directory(request.authUser!.userId), meta: null, error: null })));
  app.patch("/me", { bodyLimit: 500000 }, authGuard(async (request) => ({ data: await request.appContext.services.authService.updateProfile(request.authUser!.userId, request.body), meta: null, error: null })));
  app.post("/password", authRateLimit, authGuard(async (request) => {
    const body = z.object({ currentPassword: z.string().min(1).max(256), newPassword: z.string().min(12).max(128) }).strict().parse(request.body);
    return { data: await request.appContext.services.authService.changePassword(request.authUser!.userId, body.currentPassword, body.newPassword), meta: null, error: null };
  }));

  app.post("/signup", authRateLimit, async (request, reply) => {
    const browser = isBrowserSession(request);
    const body = signupSchema.parse(request.body);
    const result = await request.appContext.services.authService.signup(body);
    return sessionResponse(request, reply, browser, { ...result, user: publicAuthUser(result.user) });
  });

  app.post("/login", authRateLimit, async (request, reply) => {
    const browser = isBrowserSession(request);
    const body = loginSchema.parse(request.body);
    const result = await request.appContext.services.authService.login(body);
    return sessionResponse(request, reply, browser, { ...result, user: publicAuthUser(result.user) });
  });

  app.post("/join-workspace", authRateLimit, async (request, reply) => {
    const browser = isBrowserSession(request);
    const body = joinWorkspaceSchema.parse(request.body);
    const result = await request.appContext.services.authService.joinWorkspace(body);
    return sessionResponse(request, reply, browser, { ...result, user: publicAuthUser(result.user) });
  });

  app.post("/refresh", authRateLimit, async (request, reply) => {
    const browser = isBrowserSession(request);
    const token = browser
      ? browserRefreshToken(request) ?? refreshSchema.partial().parse(request.body ?? {}).refreshToken
      : refreshSchema.parse(request.body).refreshToken;
    if (!token) return reply.header("cache-control", "no-store").send({ data: { accessToken: null }, meta: null, error: null });
    const result = await request.appContext.services.authService.refresh(token);
    return sessionResponse(request, reply, browser, result);
  });

  app.post("/logout", async (request, reply) => {
    const browser = isBrowserSession(request);
    if (!browser) await requireAuth(request);
    const token = browser
      ? browserRefreshToken(request) ?? refreshSchema.partial().parse(request.body ?? {}).refreshToken
      : refreshSchema.parse(request.body).refreshToken;
    if (token) await request.appContext.services.authService.logout(token);
    if (browser) setRefreshCookie(request, reply);
    return reply.header("cache-control", "no-store").send({ data: { ok: true }, meta: null, error: null });
  });

  app.get(
    "/me",
    authGuard(async (request) => {
      const user = await request.appContext.services.authService.getMe(request.authUser!.userId);
      return { data: user, meta: null, error: null };
    })
  );
};
