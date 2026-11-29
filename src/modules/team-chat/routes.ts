import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { internalAuthGuard } from "../../app/auth.js";
import { TeamChatService } from "./service.js";

const params = z.object({ projectId: z.string().uuid(), conversationId: z.string().min(1).max(160).optional(), messageId: z.string().uuid().optional() });
export const registerTeamChatRoutes: FastifyPluginAsync = async (app) => {
  const service = new TeamChatService(app.appContext.prisma, app.appContext.services.projectService);
  const base = "/projects/:projectId/team-chat";
  app.get(base, internalAuthGuard(async (request) => ({ data: await service.list(params.parse(request.params).projectId, request.authUser!.userId), meta: null, error: null })));
  app.post(`${base}/channels`, internalAuthGuard(async (request) => {
    const { projectId } = params.parse(request.params);
    const body = z.object({ name: z.string().min(2).max(32), description: z.string().max(240).default("") }).strict().parse(request.body);
    return { data: await service.createChannel(projectId, request.authUser!.userId, body.name, body.description), meta: null, error: null };
  }));
  app.post(`${base}/:conversationId/messages`, { bodyLimit: 1500000 }, internalAuthGuard(async (request) => {
    const { projectId, conversationId } = params.parse(request.params);
    const body = z.object({ text: z.string().max(4000), attachment: z.object({ name: z.string().min(1).max(255), size: z.number().int().min(0).max(1000000), dataUrl: z.string().max(1400000) }).strict().optional() }).strict().parse(request.body);
    return { data: await service.send(projectId, request.authUser!.userId, conversationId!, body.text, body.attachment), meta: null, error: null };
  }));
  for (const action of ["pin", "reaction"] as const) app.post(`${base}/:conversationId/messages/:messageId/${action}`, internalAuthGuard(async (request) => {
    const { projectId, conversationId, messageId } = params.parse(request.params);
    const emoji = action === "reaction" ? z.object({ emoji: z.enum(["👍", "❤️", "🙌", "🎉", "👀", "✅"]) }).strict().parse(request.body).emoji : undefined;
    return { data: await service.mutateMessage(projectId, request.authUser!.userId, conversationId!, messageId!, emoji), meta: null, error: null };
  }));
};
