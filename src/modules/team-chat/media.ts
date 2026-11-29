import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import { head } from '@vercel/blob';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import type { FastifyRequest } from 'fastify';
import mammoth from 'mammoth';
import { AppError } from '../../app/errors.js';
import type { AppEnv } from '../../config/env.js';
import type { StorageDriver } from '../../lib/storage/types.js';
import { chatFileMetadata } from '../../../shared/chat-media.js';
import type { TeamChatService } from './service.js';

export function assertSmallDocx(buffer: Buffer) {
  let end = buffer.length - 22;
  for (; end >= Math.max(0, buffer.length - 65557); end--) if (buffer.readUInt32LE(end) === 0x06054b50) break;
  if (end < 0 || end + 22 > buffer.length || buffer.readUInt32LE(end) !== 0x06054b50) throw new AppError(422, 'This DOCX cannot be previewed', 'invalid_docx');
  const count = buffer.readUInt16LE(end + 10); let position = buffer.readUInt32LE(end + 16); let expanded = 0;
  if (count > 2000) throw new AppError(422, 'This DOCX is too large to preview. Download it to open it.', 'preview_limit');
  for (let i = 0; i < count; i++) {
    if (position + 46 > buffer.length || buffer.readUInt32LE(position) !== 0x02014b50) throw new AppError(422, 'This DOCX cannot be previewed', 'invalid_docx');
    expanded += buffer.readUInt32LE(position + 24);
    if (expanded > 10 * 1024 * 1024 || buffer.readUInt16LE(position + 8) & 1) throw new AppError(422, 'This DOCX is too large or encrypted. Download it to open it.', 'preview_limit');
    position += 46 + buffer.readUInt16LE(position + 28) + buffer.readUInt16LE(position + 30) + buffer.readUInt16LE(position + 32);
  }
}

export class TeamChatMediaService {
  constructor(private readonly prisma: PrismaClient, private readonly chat: TeamChatService, private readonly storage: StorageDriver, private readonly env: AppEnv) {}
  async begin(projectId: string, actor: string, key: string, input: { name: string; size: number; mime: string }) {
    const thread = await this.chat.thread(projectId, actor, key);
    let metadata: ReturnType<typeof chatFileMetadata>;
    try { metadata = chatFileMetadata(input.name, input.size, input.mime); } catch (error) { throw new AppError(422, (error as Error).message, 'invalid_attachment'); }
    const id = randomUUID(); const objectKey = `chat/${projectId}/${thread.id}/${id}/${metadata.name}`;
    const upload = await this.prisma.teamChatUpload.create({ data: { id, threadId: thread.id, userId: actor, objectKey, ...metadata } });
    return { id: upload.id, objectKey, strategy: this.env.STORAGE_DRIVER === 'vercel_blob' ? 'blob' : 'multipart', ...metadata };
  }
  async owned(projectId: string, actor: string, key: string, id: string, owner = false) {
    const thread = await this.chat.thread(projectId, actor, key);
    const upload = await this.prisma.teamChatUpload.findFirst({ where: { id, threadId: thread.id, ...(owner ? { userId: actor } : {}) } });
    if (!upload) throw new AppError(404, 'Attachment not found', 'attachment_not_found');
    // Pending uploads and scheduled attachments stay private to their sender.
    if (!owner && upload.userId !== actor && !await this.prisma.teamMessage.findFirst({ where: { threadId: thread.id, deliveryStatus: 'sent', attachment: { path: ['id'], equals: id } }, select: { id: true } })) throw new AppError(404, 'Attachment not found', 'attachment_not_found');
    return upload;
  }
  async token(projectId: string, actor: string, key: string, request: FastifyRequest) {
    if (this.env.STORAGE_DRIVER !== 'vercel_blob') throw new AppError(400, 'Direct uploads are not enabled locally', 'upload_mode');
    return handleUpload({ body: request.body as HandleUploadBody, request: request.raw,
      onBeforeGenerateToken: async (pathname, payload) => {
        const id = JSON.parse(payload ?? '{}').uploadId;
        if (typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id)) throw new AppError(422, 'Invalid upload', 'invalid_attachment');
        const upload = await this.owned(projectId, actor, key, id, true);
        if (upload.objectKey !== pathname || upload.status !== 'pending') throw new AppError(422, 'Invalid upload path', 'invalid_attachment');
        return { allowedContentTypes: [upload.mime], maximumSizeInBytes: upload.size, validUntil: Date.now() + 15 * 60000, addRandomSuffix: false, allowOverwrite: false };
      },
    });
  }
  async complete(projectId: string, actor: string, key: string, id: string) {
    const upload = await this.owned(projectId, actor, key, id, true);
    if (upload.status === 'ready') return { id };
    if (this.env.STORAGE_DRIVER !== 'vercel_blob') throw new AppError(422, 'Upload the file first', 'invalid_attachment');
    const metadata = await head(upload.objectKey);
    if (metadata.size !== upload.size || metadata.contentType.split(';')[0] !== upload.mime) throw new AppError(422, 'The uploaded file does not match its metadata', 'invalid_attachment');
    await this.prisma.teamChatUpload.update({ where: { id }, data: { status: 'ready' } }); return { id };
  }
  async receive(projectId: string, actor: string, key: string, id: string, buffer: Buffer) {
    const upload = await this.owned(projectId, actor, key, id, true);
    if (this.env.STORAGE_DRIVER === 'vercel_blob' || upload.status !== 'pending' || buffer.length !== upload.size) throw new AppError(422, 'The upload size or state changed', 'invalid_attachment');
    await this.storage.putObject({ key: upload.objectKey, body: buffer, contentType: upload.mime });
    await this.prisma.teamChatUpload.update({ where: { id }, data: { status: 'ready' } }); return { id };
  }
  async access(projectId: string, actor: string, key: string, id: string) {
    const upload = await this.owned(projectId, actor, key, id);
    if (upload.status !== 'ready') throw new AppError(404, 'Attachment not ready', 'attachment_not_found');
    return { ...upload, url: this.env.STORAGE_DRIVER === 'local' ? null : await this.storage.getSignedUrl(upload.objectKey) };
  }
  async preview(projectId: string, actor: string, key: string, id: string) {
    const upload = await this.owned(projectId, actor, key, id);
    if (upload.status !== 'ready') throw new AppError(404, 'Attachment not ready', 'attachment_not_found');
    if (upload.previewText !== null) return { text: upload.previewText };
    if (!upload.name.toLowerCase().endsWith('.docx') && !upload.mime.startsWith('text/')) return { text: null };
    const buffer = await this.storage.getObject(upload.objectKey);
    let text: string;
    if (upload.name.toLowerCase().endsWith('.docx')) { assertSmallDocx(buffer); text = (await mammoth.extractRawText({ buffer })).value; }
    else text = buffer.toString('utf8');
    text = text.slice(0, 60000);
    await this.prisma.teamChatUpload.update({ where: { id }, data: { previewText: text } });
    return { text };
  }
  async content(projectId: string, actor: string, key: string, id: string) {
    const upload = await this.owned(projectId, actor, key, id);
    if (upload.status !== 'ready') throw new AppError(404, 'Attachment not ready', 'attachment_not_found');
    return { buffer: await this.storage.getObject(upload.objectKey), mime: upload.mime, name: upload.name };
  }
}
