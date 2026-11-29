import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { publicAuthUser } from "./profiles.js";
import { authGuard, internalAuthGuard } from "../../app/auth.js";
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

export const registerAuthRoutes: FastifyPluginAsync = async (app) => {
  const authRateLimit = rateLimitRouteOptions(app.appContext.env, "auth");

  app.get("/directory", internalAuthGuard(async (request) => ({ data: await request.appContext.services.authService.directory(request.authUser!.userId), meta: null, error: null })));
  app.patch("/me", { bodyLimit: 500000 }, authGuard(async (request) => ({ data: await request.appContext.services.authService.updateProfile(request.authUser!.userId, request.body), meta: null, error: null })));
  app.post("/password", authRateLimit, authGuard(async (request) => {
    const body = z.object({ currentPassword: z.string().min(1).max(256), newPassword: z.string().min(12).max(128) }).strict().parse(request.body);
    return { data: await request.appContext.services.authService.changePassword(request.authUser!.userId, body.currentPassword, body.newPassword), meta: null, error: null };
  }));

  app.post("/signup", authRateLimit, async (request) => {
    const body = signupSchema.parse(request.body);
    const result = await request.appContext.services.authService.signup(body);
    return {
      data: {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        user: publicAuthUser(result.user)
      },
      meta: null,
      error: null
    };
  });

  app.post("/login", authRateLimit, async (request) => {
    const body = loginSchema.parse(request.body);
    const result = await request.appContext.services.authService.login(body);
    return {
      data: {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        user: publicAuthUser(result.user)
      },
      meta: null,
      error: null
    };
  });

  app.post("/join-workspace", authRateLimit, async (request) => {
    const body = joinWorkspaceSchema.parse(request.body);
    const result = await request.appContext.services.authService.joinWorkspace(body);
    return {
      data: {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        user: publicAuthUser(result.user)
      },
      meta: null,
      error: null
    };
  });

  app.post("/refresh", authRateLimit, async (request) => {
    const body = refreshSchema.parse(request.body);
    const result = await request.appContext.services.authService.refresh(body.refreshToken);
    return { data: result, meta: null, error: null };
  });

  app.post(
    "/logout",
    authGuard(async (request) => {
      const body = refreshSchema.parse(request.body);
      await request.appContext.services.authService.logout(body.refreshToken);
      return { data: { ok: true }, meta: null, error: null };
    })
  );

  app.get(
    "/me",
    authGuard(async (request) => {
      const user = await request.appContext.services.authService.getMe(request.authUser!.userId);
      return { data: user, meta: null, error: null };
    })
  );
};
