import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import type { AppContext } from '../../types/index.js';
import { AppError } from '../../app/errors.js';
import { internalAuthGuard } from '../../app/auth.js';
import { rateLimitRouteOptions } from '../../app/security.js';
import { projectParamsSchema, sessionParamsSchema } from './schemas.js';
import { socratesChatMetadata } from '../../../shared/socrates-session.js';
import { aiConnectionStatus } from '../../lib/ai/providers.js';

export const socratesDraftSchema = z.object({ content: z.string().max(8000), title: z.string().trim().min(1).max(120).optional(), revision: z.number().int().min(0) }).strict();
export class SocratesWorkspaceService {
  constructor(private readonly context: Pick<AppContext, 'prisma' | 'env' | 'services'>) {}
  async status(projectId: string, actor: string) {
    const { prisma, services, env } = this.context;
    await services.projectService.ensureProjectMemberCanUseSocrates(projectId, actor);
    const [documents, notes, tasks, leads, meetings] = await Promise.all([
      prisma.document.count({ where: { projectId } }),
      prisma.projectContextEntry.count({ where: { projectId, deletedAt: null } }),
      prisma.projectResponsibility.count({ where: { projectId, deletedAt: null } }),
      prisma.projectRelationship.count({ where: { projectId, deletedAt: null } }),
      prisma.projectEvent.count({ where: { projectId } }),
    ]);
    const ai = aiConnectionStatus(env);
    return { ai: { ...ai, state: ai.available ? 'connected' : 'awaiting_api_key' }, features: { drafts: true, history: true, citations: true, approvalRequired: true, webResearch: false }, sources: { documents, notes, tasks, leads, meetings } };
  }
  async draft(projectId: string, id: string, actor: string, input?: z.infer<typeof socratesDraftSchema>) {
    await this.context.services.projectService.ensureProjectMemberCanUseSocrates(projectId, actor);
    const session = await this.context.prisma.socratesSession.findFirst({ where: { id, projectId, userId: actor } });
    if (!session) throw new AppError(404, 'Conversation not found', 'session_not_found');
    const current = socratesChatMetadata(session.viewerStateJson);
    if (!input) return current;
    if (current.revision !== input.revision) throw new AppError(409, 'This draft changed in another window. Reopen the conversation before saving.', 'socrates_draft_conflict');
    const chat = { title: input.title ?? (current.title || input.content.trim().split('\n')[0].slice(0, 120) || 'New conversation'), draft: input.content, revision: current.revision + 1, savedAt: new Date().toISOString() };
    const state = session.viewerStateJson && typeof session.viewerStateJson === 'object' && !Array.isArray(session.viewerStateJson) ? session.viewerStateJson : {};
    const result = await this.context.prisma.socratesSession.updateMany({ where: { id, projectId, userId: actor, updatedAt: session.updatedAt }, data: { viewerStateJson: { ...state, chat } } });
    if (!result.count) throw new AppError(409, 'This conversation changed. Reopen it before saving.', 'socrates_draft_conflict');
    return chat;
  }
}
export async function registerSocratesWorkspaceRoutes(app: FastifyInstance) {
  const service = new SocratesWorkspaceService(app.appContext);
  app.get('/projects/:projectId/socrates/status', internalAuthGuard(async (request, reply) => {
    const { projectId } = projectParamsSchema.parse(request.params);
    return reply.header('cache-control', 'private, no-store').send({ data: await service.status(projectId, request.authUser!.userId), meta: null, error: null });
  }));
  app.get('/projects/:projectId/socrates/sessions/:sessionId/draft', internalAuthGuard(async (request, reply) => {
    const { projectId, sessionId } = sessionParamsSchema.parse(request.params);
    return reply.header('cache-control', 'private, no-store').send({ data: await service.draft(projectId, sessionId, request.authUser!.userId), meta: null, error: null });
  }));
  app.put('/projects/:projectId/socrates/sessions/:sessionId/draft', rateLimitRouteOptions(app.appContext.env, 'socratesStream'), internalAuthGuard(async (request) => {
    const { projectId, sessionId } = sessionParamsSchema.parse(request.params);
    return { data: await service.draft(projectId, sessionId, request.authUser!.userId, socratesDraftSchema.parse(request.body)), meta: null, error: null };
  }));
}
