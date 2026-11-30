import { randomUUID } from 'node:crypto';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { head, del } from '@vercel/blob';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { internalAuthGuard, requireManager } from '../../app/auth.js';
import { AppError } from '../../app/errors.js';
import { rateLimitRouteOptions } from '../../app/security.js';
import { isMvpEqualProjectAccessEnabled } from '../../lib/mvp/policy.js';
import { memoryFileMetadata } from '../../../shared/document-files.js';
import { documentParamsSchema } from './schemas.js';

type Grant = { purpose: 'memory-upload'; projectId: string; actor: string; objectKey: string; fileName: string; size: number; mime: string; title: string };
export async function registerMemoryUploadRoutes(app: FastifyInstance) {
  const context = app.appContext;
  const authorize = async (request: FastifyRequest) => {
    if (!isMvpEqualProjectAccessEnabled(context.env)) requireManager(request);
    const projectId = documentParamsSchema.shape.projectId.parse((request.params as { projectId: string }).projectId);
    await context.services.projectService.ensureProjectMemberCanUploadContext(projectId, request.authUser!.userId);
    return { projectId, actor: request.authUser!.userId };
  };
  const verify = (token: string, scope: { projectId: string; actor: string }): Grant => {
    let grant: Grant;
    try { grant = jwt.verify(token, context.env.JWT_ACCESS_SECRET, { algorithms: ['HS256'], audience: 'memory-upload' }) as Grant; }
    catch { throw new AppError(403, 'This upload expired. Choose the file again.', 'invalid_upload'); }
    if (grant.purpose !== 'memory-upload' || grant.projectId !== scope.projectId || grant.actor !== scope.actor) throw new AppError(403, 'Invalid upload scope', 'invalid_upload');
    return grant;
  };
  app.post('/projects/:projectId/documents/uploads', rateLimitRouteOptions(context.env, 'upload'), internalAuthGuard(async (request) => {
    const scope = await authorize(request);
    const body = z.object({ name: z.string().max(240), size: z.number().int(), mime: z.string().max(160) }).parse(request.body);
    let file;
    try { file = memoryFileMetadata(body.name, body.size, body.mime); }
    catch (error) { throw new AppError(422, (error as Error).message, 'invalid_document'); }
    if (context.env.STORAGE_DRIVER !== 'vercel_blob') return { data: { strategy: 'multipart' }, meta: null, error: null };
    const objectKey = `memory-uploads/${scope.projectId}/${scope.actor}/${randomUUID()}/${file.fileName}`;
    const grant: Grant = { purpose: 'memory-upload', ...scope, objectKey, ...file, title: file.fileName.replace(/\.[^.]+$/, '') };
    const token = jwt.sign(grant, context.env.JWT_ACCESS_SECRET, { algorithm: 'HS256', expiresIn: '15m', audience: 'memory-upload' });
    return { data: { strategy: 'blob', objectKey, grant: token, mime: file.mime }, meta: null, error: null };
  }));
  app.post('/projects/:projectId/documents/uploads/token', rateLimitRouteOptions(context.env, 'upload'), internalAuthGuard(async (request) => {
    const scope = await authorize(request);
    if (context.env.STORAGE_DRIVER !== 'vercel_blob') throw new AppError(400, 'Direct uploads are not enabled locally', 'upload_mode');
    return handleUpload({ body: request.body as HandleUploadBody, request: request.raw,
      onBeforeGenerateToken: async (pathname, payload) => {
        const grant = verify(z.object({ grant: z.string() }).parse(JSON.parse(payload ?? '{}')).grant, scope);
        if (grant.objectKey !== pathname) throw new AppError(403, 'Invalid upload path', 'invalid_upload');
        return { allowedContentTypes: [grant.mime], maximumSizeInBytes: grant.size, validUntil: Date.now() + 10 * 60000, addRandomSuffix: false, allowOverwrite: false };
      },
    });
  }));
  app.post('/projects/:projectId/documents/uploads/complete', rateLimitRouteOptions(context.env, 'upload'), internalAuthGuard(async (request) => {
    const scope = await authorize(request);
    if (context.env.STORAGE_DRIVER !== 'vercel_blob') throw new AppError(400, 'Direct uploads are not enabled locally', 'upload_mode');
    const grant = verify(z.object({ grant: z.string() }).parse(request.body).grant, scope);
    const metadata = await head(grant.objectKey);
    if (metadata.size !== grant.size || metadata.contentType.split(';')[0] !== grant.mime) throw new AppError(422, 'The uploaded file does not match its metadata', 'invalid_document');
    const buffer = await context.storage.getObject(grant.objectKey);
    if (buffer.length !== grant.size) throw new AppError(422, 'The uploaded file size changed', 'invalid_document');
    const result = await context.services.documentService.uploadFile({ projectId: scope.projectId, actorUserId: scope.actor, kind: 'reference', visibility: 'internal', title: grant.title, fileName: grant.fileName, contentType: grant.mime, buffer });
    await del(grant.objectKey).catch(() => undefined);
    return { data: result, meta: null, error: null };
  }));
}
