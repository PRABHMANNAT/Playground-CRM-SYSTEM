import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { internalAuthGuard } from "../../app/auth.js";
import { TeamChatMediaService } from "./media.js";
import { rateLimitRouteOptions } from "../../app/security.js";
import { MAX_CHAT_UPLOAD_BYTES } from "../../../shared/chat-media.js";

const params = z.object({ projectId: z.string().uuid(), conversationId: z.string().min(1).max(160).optional(), messageId: z.string().uuid().optional() });
export const registerTeamChatRoutes: FastifyPluginAsync = async (app) => {
  const service = app.appContext.services.teamChatService;
  const media = new TeamChatMediaService(app.appContext.prisma, service, app.appContext.storage, app.appContext.env);
  const mediaParams = params.extend({ uploadId: z.string().uuid() });
  const base = "/projects/:projectId/team-chat";
  app.get(base, internalAuthGuard(async (request) => ({ data: await service.list(params.parse(request.params).projectId, request.authUser!.userId), meta: null, error: null })));
  app.get(`${base}/:conversationId/messages/:messageId`, internalAuthGuard(async (request) => {
    const { projectId, conversationId, messageId } = params.parse(request.params);
    return { data: await service.getMessage(projectId, request.authUser!.userId, conversationId!, messageId!), meta: null, error: null };
  }));
  app.post(`${base}/channels`, internalAuthGuard(async (request) => {
    const { projectId } = params.parse(request.params);
    const body = z.object({ name: z.string().min(2).max(32), description: z.string().max(240).default("") }).strict().parse(request.body);
    return { data: await service.createChannel(projectId, request.authUser!.userId, body.name, body.description), meta: null, error: null };
  }));
  app.post(`${base}/:conversationId/messages`, { bodyLimit: 1500000 }, internalAuthGuard(async (request) => {
    const { projectId, conversationId } = params.parse(request.params);
    const body = z.object({ text: z.string().max(4000), scheduledFor: z.string().datetime().optional(), attachment: z.union([z.object({ stickerId: z.string().min(1).max(100) }).strict(), z.object({ id: z.string().uuid() }).strict(), z.object({ name: z.string().min(1).max(255), size: z.number().int().min(0).max(1000000), dataUrl: z.string().max(1400000) }).strict()]).optional() }).strict().parse(request.body);
    return { data: await service.send(projectId, request.authUser!.userId, conversationId!, body.text, body.attachment, body.scheduledFor), meta: null, error: null };
  }));
  app.post(`${base}/:conversationId/read`, internalAuthGuard(async (request) => {
    const { projectId, conversationId } = params.parse(request.params);
    return { data: await service.markRead(projectId, request.authUser!.userId, conversationId!, z.object({ messageId: z.string().uuid() }).strict().parse(request.body).messageId), meta: null, error: null };
  }));
  app.post(`${base}/:conversationId/scheduled/:messageId/cancel`, internalAuthGuard(async (request) => {
    const { projectId, conversationId, messageId } = params.parse(request.params);
    return { data: await service.cancelScheduled(projectId, request.authUser!.userId, conversationId!, messageId!), meta: null, error: null };
  }));
  const uploadOptions = rateLimitRouteOptions(app.appContext.env, 'upload');
  app.post(`${base}/:conversationId/attachments`, uploadOptions, internalAuthGuard(async (request) => {
    const { projectId, conversationId } = params.parse(request.params);
    const body = z.object({ name: z.string().min(1).max(255), size: z.number().int().min(1).max(MAX_CHAT_UPLOAD_BYTES), mime: z.string().max(160) }).strict().parse(request.body);
    return { data: await media.begin(projectId, request.authUser!.userId, conversationId!, body), meta: null, error: null };
  }));
  app.post(`${base}/:conversationId/attachments/upload`, uploadOptions, internalAuthGuard(async (request) => {
    const { projectId, conversationId } = params.parse(request.params);
    return media.token(projectId, request.authUser!.userId, conversationId!, request);
  }));
  app.post(`${base}/:conversationId/attachments/:uploadId/complete`, internalAuthGuard(async (request) => {
    const { projectId, conversationId, uploadId } = mediaParams.parse(request.params);
    return { data: await media.complete(projectId, request.authUser!.userId, conversationId!, uploadId), meta: null, error: null };
  }));
  app.post(`${base}/:conversationId/attachments/:uploadId/content`, uploadOptions, internalAuthGuard(async (request) => {
    const { projectId, conversationId, uploadId } = mediaParams.parse(request.params);
    const file = await request.file({ limits: { fileSize: MAX_CHAT_UPLOAD_BYTES, files: 1 } });
    if (!file) throw new Error('Choose a file to upload');
    return { data: await media.receive(projectId, request.authUser!.userId, conversationId!, uploadId, await file.toBuffer()), meta: null, error: null };
  }));
  app.get(`${base}/:conversationId/attachments/:uploadId/access`, internalAuthGuard(async (request) => {
    const { projectId, conversationId, uploadId } = mediaParams.parse(request.params);
    const result = await media.access(projectId, request.authUser!.userId, conversationId!, uploadId);
    return { data: { url: result.url }, meta: null, error: null };
  }));
  app.get(`${base}/:conversationId/attachments/:uploadId/preview`, internalAuthGuard(async (request) => {
    const { projectId, conversationId, uploadId } = mediaParams.parse(request.params);
    return { data: await media.preview(projectId, request.authUser!.userId, conversationId!, uploadId), meta: null, error: null };
  }));
  app.get(`${base}/:conversationId/attachments/:uploadId/content`, internalAuthGuard(async (request, reply) => {
    const { projectId, conversationId, uploadId } = mediaParams.parse(request.params);
    const result = await media.content(projectId, request.authUser!.userId, conversationId!, uploadId);
    return reply.header('Cache-Control', 'private, no-store').header('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(result.name)}`).type(result.mime).send(result.buffer);
  }));
  app.post(`${base}/:conversationId/messages/:messageId/pin`, internalAuthGuard(async (request) => {
    const { projectId, conversationId, messageId } = params.parse(request.params);
    const { pinned } = z.object({ pinned: z.boolean().optional() }).strict().parse(request.body ?? {});
    const actor = request.authUser!.userId;
    const data = pinned === undefined
      ? await service.mutateMessage(projectId, actor, conversationId!, messageId!)
      : await service.setMessagePin(projectId, actor, conversationId!, messageId!, pinned);
    return { data, meta: null, error: null };
  }));
  app.post(`${base}/:conversationId/messages/:messageId/reaction`, internalAuthGuard(async (request) => {
    const { projectId, conversationId, messageId } = params.parse(request.params);
    const { emoji } = z.object({ emoji: z.enum(["👍", "❤️", "🙌", "🎉", "👀", "✅"]) }).strict().parse(request.body);
    return { data: await service.mutateMessage(projectId, request.authUser!.userId, conversationId!, messageId!, emoji), meta: null, error: null };
  }));
};
