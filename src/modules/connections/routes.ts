import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { internalAuthGuard } from '../../app/auth.js';
import { rateLimitRouteOptions } from '../../app/security.js';
import { CONNECTION_OWNERS, normalizeLinkedinUrl } from '../../../shared/connections.js';
import { ConnectionsService } from './service.js';

const field = (max: number) => z.string().trim().max(max);
const fields = z.object({ firstName: field(120), lastName: field(120), email: z.union([z.literal(''), z.string().trim().email().max(254)]), linkedinUrl: field(1000).transform((value, ctx) => { try { return normalizeLinkedinUrl(value); } catch { ctx.addIssue({ code: 'custom', message: 'Use a LinkedIn profile URL.' }); return z.NEVER; } }), company: field(300), position: field(300), phone: field(80), location: field(200), notes: field(8000), relationship: field(100), isImportant: z.boolean() });
const params = z.object({ projectId: z.string().uuid(), id: z.string().uuid().optional() });
export const registerConnectionsRoutes: FastifyPluginAsync = async (app) => {
  const service = new ConnectionsService(app.appContext.prisma, app.appContext.services.projectService);
  const base = '/projects/:projectId/connections';
  const data = (value: unknown) => ({ data: value, meta: null, error: null });
  app.get(base, internalAuthGuard(async (request, reply) => {
    const { projectId } = params.parse(request.params);
    const query = z.object({ owner: z.enum(CONNECTION_OWNERS).optional(), important: z.enum(['true', 'false']).optional().transform((value) => value === 'true'), q: field(200).optional(), page: z.coerce.number().int().min(1).max(10000).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(50) }).parse(request.query);
    return reply.header('cache-control', 'private, no-store').send(data(await service.list(projectId, request.authUser!.userId, query)));
  }));
  app.post(base, internalAuthGuard(async (request) => {
    const { projectId } = params.parse(request.params);
    const input = fields.extend({ ownerKey: z.enum(CONNECTION_OWNERS).optional() }).strict().refine((row) => Boolean(row.firstName || row.lastName), 'Add a first or last name.').parse(request.body);
    return data(await service.create(projectId, request.authUser!.userId, input));
  }));
  app.patch(`${base}/:id`, internalAuthGuard(async (request) => {
    const { projectId, id } = params.parse(request.params);
    const { version, ...changes } = fields.partial().extend({ version: z.number().int().positive() }).strict().parse(request.body);
    return data(await service.update(projectId, request.authUser!.userId, id!, version, changes));
  }));
  app.post(`${base}/import`, { ...rateLimitRouteOptions(app.appContext.env, 'upload'), bodyLimit: 8 * 1024 * 1024 }, internalAuthGuard(async (request) => {
    const { projectId } = params.parse(request.params);
    const { csv } = z.object({ csv: z.string().min(1).max(5 * 1024 * 1024) }).strict().parse(request.body);
    return data(await service.import(projectId, request.authUser!.userId, csv));
  }));
};
