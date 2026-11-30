import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { internalAuthGuard } from "../../app/auth.js";
import { AppError } from "../../app/errors.js";
import { chromePushEndpoint, desktopSubscription } from "./service.js";

export const registerDesktopAlertRoutes: FastifyPluginAsync = async (app) => {
  const { desktopAlerts, projectService } = app.appContext.services;
  app.get("/desktop-alerts/config", internalAuthGuard(async (_request, reply) => {
    reply.header("Cache-Control", "private, no-store");
    return { data: { publicKey: desktopAlerts.publicKey }, meta: null, error: null };
  }));
  app.post("/desktop-alerts/subscribe", internalAuthGuard(async (request) => {
    if (!desktopAlerts.publicKey) throw new AppError(503, "Background push is unavailable.", "desktop_push_unavailable");
    await desktopAlerts.subscribe(request.authUser!.userId, desktopSubscription.parse(request.body));
    return { data: { ok: true }, meta: null, error: null };
  }));
  app.post("/desktop-alerts/unsubscribe", internalAuthGuard(async (request) => {
    const { endpoint } = z.object({ endpoint: chromePushEndpoint }).strict().parse(request.body);
    await desktopAlerts.unsubscribe(request.authUser!.userId, endpoint);
    return { data: { ok: true }, meta: null, error: null };
  }));
  app.get("/projects/:projectId/desktop-alerts", internalAuthGuard(async (request, reply) => {
    const { projectId } = z.object({ projectId: z.string().uuid() }).parse(request.params);
    const userId = request.authUser!.userId;
    await projectService.ensureProjectMemberCanUseSocrates(projectId, userId);
    reply.header("Cache-Control", "private, no-store");
    return { data: await desktopAlerts.recent(projectId, userId), meta: null, error: null };
  }));
};
