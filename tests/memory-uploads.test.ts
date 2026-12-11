import Fastify from 'fastify';
import fastifyJwt from '@fastify/jwt';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerMemoryUploadRoutes } from '../src/modules/documents/uploads.js';
import { AppError } from '../src/app/errors.js';

const mocks = vi.hoisted(() => ({ head: vi.fn(), del: vi.fn(), policy: vi.fn() }));
vi.mock('@vercel/blob', () => ({ head: mocks.head, del: mocks.del }));
vi.mock('@vercel/blob/client', () => ({ handleUpload: async ({ body, onBeforeGenerateToken }: any) => {
  mocks.policy(await onBeforeGenerateToken(body.pathname, body.clientPayload));
  return { type: 'blob.generate-client-token', clientToken: 'fixture-token' };
} }));
const projectId = '11111111-1111-4111-8111-111111111111';
const secret = 'memory-upload-test-secret-with-at-least-32-characters';
async function server() {
  const app = Fastify();
  await app.register(fastifyJwt, { secret });
  const uploadFile = vi.fn().mockResolvedValue({ documentId: 'document-fixture' });
  const access = vi.fn().mockResolvedValue({ projectRole: 'manager' });
  const buffer = Buffer.from('private document');
  app.decorate('appContext', { env: { JWT_ACCESS_SECRET: secret, STORAGE_DRIVER: 'vercel_blob' },
    prisma: { user: { findFirst: vi.fn().mockImplementation(({ where }) => ({ id: where.id, orgId: where.orgId, isActive: true, sessionVersion: 0, workspaceRoleDefault: 'manager', globalRole: 'member' })) } },
    services: { projectService: { ensureProjectMemberCanUploadContext: access }, documentService: { uploadFile } }, storage: { getObject: vi.fn().mockResolvedValue(buffer) },
  } as any);
  app.addHook('onRequest', async (request) => { request.appContext = app.appContext; });
  app.setErrorHandler((error, _request, reply) => reply.code(error instanceof AppError ? error.statusCode : 400).send({ error: { message: error instanceof Error ? error.message : String(error) } }));
  await registerMemoryUploadRoutes(app);
  const token = (actor: string) => app.jwt.sign({ userId: actor, orgId: 'org-fixture', typ: 'access' });
  return { app, uploadFile, access, buffer, headers: (actor = 'prabh') => ({ authorization: `Bearer ${token(actor)}` }) };
}
afterEach(() => vi.clearAllMocks());
describe('private Memory direct uploads', () => {
  it('binds tokens to the uploader, project, exact path, MIME and size', async () => {
    const { app, headers, buffer } = await server();
    try {
      const path = `/projects/${projectId}/documents/uploads`;
      const start = await app.inject({ method: 'POST', url: path, headers: headers(), payload: { name: '../notes.txt', size: buffer.length, mime: 'text/plain' } });
      expect(start.statusCode).toBe(200);
      const grant = start.json().data;
      const request = (actor: string, pathname = grant.objectKey) => app.inject({ method: 'POST', url: `${path}/token`, headers: headers(actor), payload: { pathname, clientPayload: JSON.stringify({ grant: grant.grant }) } });
      expect((await request('veer')).statusCode).toBe(403);
      expect((await request('prabh', `${grant.objectKey}-other`)).statusCode).toBe(403);
      expect((await request('prabh')).statusCode).toBe(200);
      expect(mocks.policy).toHaveBeenCalledWith(expect.objectContaining({ allowedContentTypes: ['text/plain'], maximumSizeInBytes: buffer.length, allowOverwrite: false, addRandomSuffix: false }));
      expect((await app.inject({ method: 'POST', url: path, headers: { authorization: `Bearer ${grant.grant}` }, payload: { name: 'notes.txt', size: 10, mime: 'text/plain' } })).statusCode).toBe(401);
    } finally { await app.close(); }
  });
  it('verifies stored bytes and current permissions before completing a document', async () => {
    const { app, headers, buffer, uploadFile, access } = await server();
    try {
      const path = `/projects/${projectId}/documents/uploads`;
      const started = await app.inject({ method: 'POST', url: path, headers: headers(), payload: { name: 'notes.txt', size: buffer.length, mime: 'text/plain' } });
      const grant = started.json().data.grant;
      const complete = () => app.inject({ method: 'POST', url: `${path}/complete`, headers: headers(), payload: { grant } });
      mocks.head.mockResolvedValue({ size: 999, contentType: 'text/plain' });
      expect((await complete()).statusCode).toBe(422); expect(uploadFile).not.toHaveBeenCalled();
      mocks.head.mockResolvedValue({ size: buffer.length, contentType: 'text/plain' }); mocks.del.mockResolvedValue(undefined);
      expect((await complete()).statusCode).toBe(200);
      expect(uploadFile).toHaveBeenCalledWith(expect.objectContaining({ projectId, actorUserId: 'prabh', kind: 'reference', visibility: 'internal', fileName: 'notes.txt', contentType: 'text/plain', buffer }));
      expect(mocks.del).toHaveBeenCalledOnce();
      access.mockRejectedValueOnce(new AppError(403, 'Membership removed', 'forbidden'));
      expect((await complete()).statusCode).toBe(403); expect(uploadFile).toHaveBeenCalledTimes(1);
    } finally { await app.close(); }
  });
});
