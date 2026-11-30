import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { CHAT_STICKERS, chatSticker, stickerAttachment, stickerPunchline } from '../shared/chat-stickers.js';
import { attachmentSummary } from '../shared/chat-media.js';
import { TeamChatService } from '../src/modules/team-chat/service.js';
import type { PrismaClient } from '@prisma/client';
import type { ProjectService } from '../src/modules/projects/service.js';

describe('bundled chat stickers', () => {
  it('ships all 924 active stickers with valid image bytes and unique ids', () => {
    expect(CHAT_STICKERS).toHaveLength(924);
    expect(new Set(CHAT_STICKERS.map((sticker) => sticker.id)).size).toBe(924);
    for (const sticker of CHAT_STICKERS) {
      expect(sticker.file).toMatch(/^[a-z0-9-]+\.(webp|svg)$/);
      const bytes = readFileSync(new URL(`../apps/beta-web/src/assets/chat-stickers/${sticker.file}`, import.meta.url));
      expect(bytes.length).toBe(sticker.size);
      expect(sticker.categories.length).toBeGreaterThan(0);
    }
  });
  it('includes exactly 54 new reactions and visible captions for every people sticker', () => {
    const fresh = CHAT_STICKERS.filter(sticker => sticker.categories.includes('Founder reactions'));
    expect(fresh).toHaveLength(54);
    expect(chatSticker('reaction-ship-it')?.name).toBe('SHIP IT!');
    const people = CHAT_STICKERS.filter(sticker => sticker.categories.includes('People & punchlines'));
    expect(people).toHaveLength(53);
    expect(people.every(sticker => stickerPunchline(sticker).length > 0)).toBe(true);
    expect(stickerPunchline(chatSticker('photo-charlie-chaplin-you-re-on-mute')!)).toBe("You're on mute");
    expect(stickerPunchline(chatSticker('reaction-ship-it')!)).toBe('');
  });
  it('only resolves trusted ids, and labels previews as stickers', () => {
    for (const id of ['../../image', 'https://example.com/image', '__proto__', 'unknown']) {
      expect(chatSticker(id)).toBeUndefined();
      expect(() => stickerAttachment(id)).toThrow('Choose a sticker');
    }
    expect(attachmentSummary(stickerAttachment('jensen'))).toBe('Sticker: Jensen Huang approves');
  });
  function fixture() {
    const create = vi.fn(async ({ data }) => ({ id: 'message-id', ...data }));
    const upload = vi.fn();
    const prisma = { teamThread: { findUnique: vi.fn(async () => ({ id: 'thread-id', kind: 'direct', memberIds: ['alice', 'bob'] })) }, teamMessage: { create }, teamChatUpload: { findFirst: upload } };
    const projects = { ensureProjectMemberCanUseSocrates: vi.fn(async () => undefined) };
    const service = new TeamChatService(prisma as unknown as PrismaClient, projects as unknown as ProjectService);
    return { service, create, upload };
  }
  it('persists canonical metadata without uploading sticker media', async () => {
    const { service, create, upload } = fixture();
    await service.send('project', 'alice', 'dm:alice:bob', '', { stickerId: 'reaction-ship-it' });
    expect(create).toHaveBeenCalledWith({ data: expect.objectContaining({ text: '', attachment: stickerAttachment('reaction-ship-it'), deliveryStatus: 'sent' }) });
    expect(upload).not.toHaveBeenCalled();
  });
  it('supports captions and scheduled delivery with the same sticker reference', async () => {
    const { service, create } = fixture();
    const due = new Date(Date.now() + 60_000).toISOString();
    await service.send('project', 'alice', 'dm:alice:bob', '  Nice work  ', { stickerId: 'meme-ship-it' }, due);
    expect(create).toHaveBeenCalledWith({ data: expect.objectContaining({ text: 'Nice work', attachment: stickerAttachment('meme-ship-it'), deliveryStatus: 'pending', scheduledFor: new Date(due) }) });
  });
  it('rejects unknown stickers and non-members before saving', async () => {
    const { service, create } = fixture();
    await expect(service.send('project', 'alice', 'dm:alice:bob', '', { stickerId: 'unknown' })).rejects.toMatchObject({ statusCode: 422 });
    await expect(service.send('project', 'mallory', 'dm:alice:bob', '', { stickerId: 'jensen' })).rejects.toThrow('Conversation not found');
    expect(create).not.toHaveBeenCalled();
  });
});
