import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { internalAuthGuard } from '../../app/auth.js';
import { AppError } from '../../app/errors.js';
import { rateLimitRouteOptions } from '../../app/security.js';
import { assertDocumentBufferSafe } from '../../lib/parsers/file-safety.js';
import { DISCUSSION_IMAGE_LIMIT, DISCUSSION_IMAGE_MIMES, DISCUSSION_KINDS } from '../../../shared/discussions.js';
import { DiscussionsService } from './service.js';

const projectParams = z.object({ projectId: z.string().uuid() });
const itemParams = projectParams.extend({ id: z.string().uuid() });
const inputSchema = z.object({
  kind: z.enum(DISCUSSION_KINDS),
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().max(6000).default(''),
  otherPartyId: z.string().uuid().optional(),
  options: z.array(z.string().trim().min(1).max(100)).min(2).max(5).optional(),
}).strict().superRefine((input, ctx) => {
  if (input.kind === 'poll' && (!input.options || new Set(input.options.map((option) => option.toLowerCase())).size !== input.options.length)) {
    ctx.addIssue({ code: 'custom', path: ['options'], message: 'Enter two to five distinct poll options.' });
  }
  if (input.kind !== 'poll' && input.options) ctx.addIssue({ code: 'custom', path: ['options'], message: 'Only polls have options.' });
  if (input.kind !== 'conflict' && input.otherPartyId) ctx.addIssue({ code: 'custom', path: ['otherPartyId'], message: 'Only conflicts have another participant.' });
});
const envelope = <T>(data: T) => ({ data, meta: null, error: null });
const guide = {
  doubt: ['Write the smallest question that needs an answer.', 'Share an example or source that each reviewer can check.', 'Ask reviewers to explain their answers before marking it resolved.'],
  conflict: ['Ask both people to describe what happened and the outcome they want.', 'Have the mediator identify the facts they agree on and the decision still open.', 'Record the agreed next step and who will follow up.'],
  poll: ['Agree on what a good outcome looks like before voting.', 'Check whether the choices overlap or a practical option is missing.', 'Record the result and any tie-breaking decision once voting closes.'],
};

export const registerDiscussionRoutes: FastifyPluginAsync = async (app) => {
  const { prisma, env, services } = app.appContext;
  const service = new DiscussionsService(prisma, services.projectService);
  const base = '/projects/:projectId/discussions';

  app.get(base, internalAuthGuard(async (request, reply) => {
    const { projectId } = projectParams.parse(request.params);
    const query = z.object({ kind: z.enum(DISCUSSION_KINDS).optional(), status: z.enum(['open', 'closed']).optional(), cursor: z.string().uuid().optional() }).parse(request.query);
    return reply.header('cache-control', 'private, no-store').send(envelope(await service.list(projectId, request.authUser!.userId, query)));
  }));

  app.get(`${base}/notices`, internalAuthGuard(async (request, reply) => {
    const { projectId } = projectParams.parse(request.params);
    return reply.header('cache-control', 'private, no-store').send(envelope(await service.notices(projectId, request.authUser!.userId)));
  }));

  app.post(base, rateLimitRouteOptions(env, 'upload'), internalAuthGuard(async (request, reply) => {
    const { projectId } = projectParams.parse(request.params);
    const actor = request.authUser!.userId;
    let raw = request.body;
    let image: { content: Buffer; mime: string } | undefined;
    if (request.isMultipart()) {
      await service.access(projectId, actor);
      for await (const part of request.parts({ limits: { files: 1, fields: 1, parts: 3, fileSize: DISCUSSION_IMAGE_LIMIT, fieldSize: 60_000 } })) {
        if (part.type === 'file') {
          if (part.fieldname !== 'image') throw new AppError(422, 'Choose one image.', 'invalid_discussion_image');
          const mime = z.enum(DISCUSSION_IMAGE_MIMES).parse(part.mimetype);
          const content = await part.toBuffer();
          if (part.file.truncated || content.length > DISCUSSION_IMAGE_LIMIT) throw new AppError(413, 'Images must be 3 MB or smaller.', 'discussion_image_too_large');
          assertDocumentBufferSafe(mime, content);
          image = { content, mime };
        } else if (part.fieldname === 'discussion' && typeof part.value === 'string' && !part.valueTruncated) {
          try { raw = JSON.parse(part.value); }
          catch { throw new AppError(422, 'Invalid discussion details.', 'invalid_discussion'); }
        }
      }
    }
    return reply.code(201).send(envelope(await service.create(projectId, actor, inputSchema.parse(raw), image)));
  }));

  app.get(`${base}/:id`, internalAuthGuard(async (request, reply) => {
    const { projectId, id } = itemParams.parse(request.params);
    return reply.header('cache-control', 'private, no-store').send(envelope(await service.detail(projectId, request.authUser!.userId, id)));
  }));

  app.get(`${base}/:id/image`, internalAuthGuard(async (request, reply) => {
    const { projectId, id } = itemParams.parse(request.params);
    const image = await service.image(projectId, request.authUser!.userId, id);
    return reply.header('cache-control', 'private, no-store').header('x-content-type-options', 'nosniff').type(image.mime).send(image.content);
  }));

  app.put(`${base}/:id/feedback`, internalAuthGuard(async (request) => {
    const { projectId, id } = itemParams.parse(request.params);
    const { body, resolved } = z.object({ body: z.string().trim().min(2).max(3000), resolved: z.boolean() }).strict().parse(request.body);
    return envelope(await service.feedback(projectId, request.authUser!.userId, id, body, resolved));
  }));

  app.put(`${base}/:id/vote`, internalAuthGuard(async (request) => {
    const { projectId, id } = itemParams.parse(request.params);
    const { optionIndex } = z.object({ optionIndex: z.number().int().min(0).max(4) }).strict().parse(request.body);
    return envelope(await service.vote(projectId, request.authUser!.userId, id, optionIndex));
  }));

  app.post(`${base}/:id/close`, internalAuthGuard(async (request) => {
    const { projectId, id } = itemParams.parse(request.params);
    return envelope(await service.closePoll(projectId, request.authUser!.userId, id));
  }));

  app.put(`${base}/:id/seen`, internalAuthGuard(async (request) => {
    const { projectId, id } = itemParams.parse(request.params);
    const { through } = z.object({ through: z.string().datetime() }).strict().parse(request.body);
    return envelope(await service.markSeen(projectId, request.authUser!.userId, id, new Date(through)));
  }));

  app.post(`${base}/:id/advice`, rateLimitRouteOptions(env, 'socratesStream'), internalAuthGuard(async (request) => {
    const { projectId, id } = itemParams.parse(request.params);
    const actor = request.authUser!.userId;
    const item = await service.detail(projectId, actor, id);
    const result = await services.socratesService.adviseOnDiscussion(projectId, actor, {
      kind: item.kind, title: item.title, body: item.body, options: item.options,
      feedback: item.feedback.slice(0, 8).map(({ body, userId }) => ({ role: userId === item.otherPartyId ? 'other participant' : 'reviewer', body: body.slice(0, 1200) })),
    }).catch((error: unknown) => {
      if (error instanceof AppError && error.code === 'ai_request_failed') return { advice: null };
      throw error;
    });
    return envelope({ generated: Boolean(result.advice), points: result.advice ?? guide[item.kind] });
  }));
};
