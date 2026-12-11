import Fastify from 'fastify';
import jwt from '@fastify/jwt';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerProgressRoutes } from '../src/modules/workspace/progress.js';
import { AppError } from '../src/app/errors.js';

const projectId = '11111111-1111-4111-8111-111111111111';
const userId = '22222222-2222-4222-8222-222222222222';
const requestId = '33333333-3333-4333-8333-333333333333';
const otherProject = '44444444-4444-4444-8444-444444444444';
const apps: ReturnType<typeof Fastify>[] = [];
afterEach(async () => { await Promise.all(apps.splice(0).map((app) => app.close())); });

async function fixture(role = 'dev') {
  const app = Fastify(); apps.push(app);
  await app.register(jwt, { secret: 'progress-updates-test-only-secret' });
  const rows = new Map<string, any>();
  const upsert = vi.fn(async ({ create }: any) => {
    if (!rows.has(create.requestId)) rows.set(create.requestId, { ...create, id: requestId,
      createdAt: new Date('2026-12-11T00:00:00Z'), user: { displayName: 'Teammate', founderKey: null } });
    return rows.get(create.requestId);
  });
  const findMany = vi.fn().mockResolvedValue([]);
  const summary = { userId, name: 'Teammate', founderKey: null, totalTasks: 0, doneTasks: 0, blockedTasks: 0, id: null };
  const raw = vi.fn().mockResolvedValue([summary]);
  const permission = vi.fn(async (project: string) => {
    if (project !== projectId) throw new AppError(403, 'Project access denied', 'project_access_denied');
  });
  const context = { env: { AUTH_MODE: 'required' }, prisma: {
    user: { findFirst: vi.fn().mockResolvedValue({ id: userId, orgId: projectId, workspaceRoleDefault: role, globalRole: 'member', sessionVersion: 0 }) },
    progressUpdate: { upsert, findMany }, $queryRaw: raw,
  }, services: { projectService: { ensureProjectMemberCanUseSocrates: permission } } };
  app.decorate('appContext', context as any);
  app.addHook('onRequest', async (request) => { request.appContext = context as any; });
  app.setErrorHandler((error, _request, reply) => reply.code(error instanceof AppError ? error.statusCode : (error as { statusCode?: number }).statusCode ?? 400).send({ error: String(error) }));
  await registerProgressRoutes(app);
  const headers = { authorization: 'Bearer ' + app.jwt.sign({ userId, orgId: projectId, typ: 'access' }) };
  return { app, headers, upsert, findMany, raw, permission, summary };
}
const body = { requestId, status: 'on_track', completed: 'Shipped the first milestone', nextSteps: 'Review feedback', blockers: '' };

describe('shared progress updates', () => {
  it('lets an internal developer post as themselves and safely retry the same submission', async () => {
    const { app, headers, upsert } = await fixture();
    const url = `/projects/${projectId}/workspace/progress`;
    const first = await app.inject({ method: 'POST', url, headers, payload: body });
    const retry = await app.inject({ method: 'POST', url, headers, payload: body });
    expect(first.statusCode).toBe(200);
    expect(retry.json().data.id).toBe(first.json().data.id);
    expect(first.json().data.userId).toBe(userId);
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ create: expect.objectContaining({ projectId, userId }) }));
  });
  it('rejects anonymous, client and unrelated-project access before querying progress', async () => {
    const { app, headers, findMany } = await fixture();
    expect((await app.inject({ url: `/projects/${projectId}/workspace/progress` })).statusCode).toBe(401);
    expect((await app.inject({ url: `/projects/${otherProject}/workspace/progress`, headers })).statusCode).toBe(403);
    expect(findMany).not.toHaveBeenCalled();
    const client = await fixture('client');
    expect((await client.app.inject({ method: 'POST', url: `/projects/${projectId}/workspace/progress`, headers: client.headers, payload: body })).statusCode).toBe(403);
    expect(client.upsert).not.toHaveBeenCalled();
  });
  it('rejects forged authorship, blank updates, invalid status and oversized text', async () => {
    const { app, headers, upsert } = await fixture();
    for (const payload of [{ ...body, userId: otherProject }, { ...body, completed: '  ' }, { ...body, status: 'invalid' }, { ...body, completed: 'x'.repeat(4001) }]) {
      expect((await app.inject({ method: 'POST', url: `/projects/${projectId}/workspace/progress`, headers, payload })).statusCode).toBe(400);
    }
    expect(upsert).not.toHaveBeenCalled();
  });
  it('bounds the feed, scopes member filters and exposes a cursor without caching private data', async () => {
    const { app, headers, findMany } = await fixture();
    findMany.mockResolvedValue(Array.from({ length: 51 }, (_, index) => ({
      id: String(index), userId, status: 'on_track', completed: 'Update', nextSteps: '', blockers: '',
      createdAt: new Date(), user: { displayName: 'Teammate', founderKey: null },
    })));
    const response = await app.inject({ url: `/projects/${projectId}/workspace/progress?userId=${userId}&cursor=${requestId}`, headers });
    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.json().data.items).toHaveLength(50);
    expect(response.json().data.nextCursor).toBe('49');
    expect(response.json().data.members[0].latest).toBeNull();
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { projectId, userId }, take: 51, cursor: { id: requestId }, skip: 1 }));
  });
});
