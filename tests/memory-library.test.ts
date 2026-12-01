import { describe, expect, it, vi } from 'vitest';
import { MemoryLibraryService } from '../src/modules/documents/library.js';
import { MEMORY_ASSETS, PLAYGROUND_COMPANY_CONTEXT, parseChatGptLink } from '../shared/memory-library.js';
import { memoryFileMetadata } from '../shared/document-files.js';
import { parseDocumentBuffer } from '../src/lib/parsers/index.js';
import { assertDocumentBufferSafe } from '../src/lib/parsers/file-safety.js';

function fixture() {
  const placements = [
    { id: 'one', projectId: 'project', sectionId: 'images', sourceKind: 'asset', sourceId: 'harbor-billboard' },
    { id: 'two', projectId: 'project', sectionId: 'other', sourceKind: 'asset', sourceId: 'harbor-billboard' },
  ];
  const db = {
    memorySection: {
      findFirst: vi.fn().mockImplementation(({ where }) => Promise.resolve(['images', 'important', 'other'].includes(where.id) && where.projectId === 'project' ? { id: where.id, systemKey: where.id === 'images' ? 'images' : null } : null)),
      update: vi.fn(), upsert: vi.fn().mockResolvedValue({}), findMany: vi.fn().mockResolvedValue([]),
    },
    memoryPlacement: {
      findMany: vi.fn().mockImplementation(({ where }) => Promise.resolve(placements.filter((row) => row.projectId === where.projectId && row.sourceKind === where.sourceKind && row.sourceId === where.sourceId))),
      createMany: vi.fn().mockImplementation(({ data }) => { for (const row of data) if (!placements.some((placement) => placement.sectionId === row.sectionId && placement.sourceKind === row.sourceKind && placement.sourceId === row.sourceId)) placements.push({ id: 'new', ...row }); return Promise.resolve({ count: 1 }); }),
      deleteMany: vi.fn().mockImplementation(({ where }) => { for (let index = placements.length - 1; index >= 0; index--) if (placements[index].sectionId === where.sectionId && placements[index].projectId === where.projectId && placements[index].sourceKind === where.sourceKind && placements[index].sourceId === where.sourceId) placements.splice(index, 1); return Promise.resolve({ count: 1 }); }),
    },
    document: { findFirst: vi.fn().mockResolvedValue(null), updateMany: vi.fn().mockResolvedValue({ count: 0 }) }, projectContextEntry: { findFirst: vi.fn().mockResolvedValue(null) },
    memoryAssetTitle: { findMany: vi.fn().mockResolvedValue([]), upsert: vi.fn() },
    memoryLink: { findMany: vi.fn().mockResolvedValue([]), findFirst: vi.fn().mockResolvedValue(null), create: vi.fn().mockResolvedValue({ id: 'new-link' }) },
    project: { findUniqueOrThrow: vi.fn().mockResolvedValue({ orgId: 'org' }) }, $transaction: vi.fn(),
  };
  db.$transaction.mockImplementation((action) => action(db));
  const permissions = { ensureProjectMemberCanUploadContext: vi.fn().mockResolvedValue({}), ensureProjectMemberCanUseSocrates: vi.fn().mockResolvedValue({}) };
  const audit = { recordWithClient: vi.fn().mockResolvedValue(undefined) };
  return { db, placements, permissions, audit, service: new MemoryLibraryService(db as any, permissions as any, audit as any) };
}
describe('shared Memory library', () => {
  it('stores a project-specific title for a bundled asset without changing the original file', async () => {
    const { db, service } = fixture();
    await service.renameItem('project', 'actor', { sourceKind: 'asset', sourceId: 'company-context' }, 'Team background');
    expect(db.memoryAssetTitle.upsert).toHaveBeenCalledWith(expect.objectContaining({ where: { projectId_assetId: { projectId: 'project', assetId: 'company-context' } } }));
    db.memoryAssetTitle.findMany.mockResolvedValueOnce([{ assetId: 'company-context', title: 'Team background' }]);
    expect((await service.list('project', 'actor')).assets.find((item) => item.id === 'company-context')).toMatchObject({
      name: 'Team background', body: PLAYGROUND_COMPANY_CONTEXT, fileName: 'playground-company-context.txt',
    });
  });

  it('scopes document renames to the authenticated workspace', async () => {
    const { db, service } = fixture();
    await expect(service.renameItem('project', 'actor', { sourceKind: 'document', sourceId: 'foreign' }, 'New name')).rejects.toMatchObject({ statusCode: 404 });
    expect(db.document.updateMany).toHaveBeenCalledWith({ where: { id: 'foreign', projectId: 'project' }, data: { title: 'New name' } });
  });
  it('accepts ChatGPT URLs and rejects impersonated sites, alternate schemes and credentials', () => {
    expect(parseChatGptLink(' https://chatgpt.com/share/example?x=24#message ')?.href).toBe('https://chatgpt.com/share/example?x=24#message');
    expect(parseChatGptLink('https://chat.openai.com/c/example')?.hostname).toBe('chat.openai.com');
    for (const invalid of ['https://chatgpt.com.other.test/path', 'https://chatgpt.com@other.test/', 'https://person@chatgpt.com/', 'https://chatgpt.com:3010/', 'http://chatgpt.com/', 'javascript:alert(1)']) expect(parseChatGptLink(invalid)).toBeNull();
  });
  it('checks membership and section ownership before saving links', async () => {
    const { service, db, permissions } = fixture();
    await expect(service.createLink('project', 'actor', { url: 'https://chatgpt.com/c/example', title: 'Example', sectionId: 'foreign' })).rejects.toMatchObject({ statusCode: 404 });
    permissions.ensureProjectMemberCanUploadContext.mockRejectedValueOnce(new Error('Access denied'));
    await expect(service.createLink('project', 'outsider', { url: 'https://chatgpt.com/c/example', title: '' })).rejects.toThrow('Access denied');
    await expect(service.organize('project', 'actor', { sourceKind: 'link', sourceId: 'foreign' }, 'images', 'copy', null)).rejects.toMatchObject({ statusCode: 404 });
    expect(db.$transaction).not.toHaveBeenCalled();
  });
  it('seeds named sections and starter assets only when the section is first created', async () => {
    const { service, db } = fixture(); await service.list('project', 'actor');
    expect(db.memorySection.upsert).toHaveBeenCalledWith(expect.objectContaining({ update: {}, create: expect.objectContaining({ name: 'Image assets', placements: { create: [{ projectId: 'project', sourceKind: 'asset', sourceId: 'harbor-billboard' }] } }) }));
    expect(db.memorySection.upsert).toHaveBeenCalledWith(expect.objectContaining({ update: {}, create: expect.objectContaining({ name: 'Important files' }) }));
    expect(MEMORY_ASSETS.find((asset) => asset.id === 'company-context')?.body).toBe(PLAYGROUND_COMPANY_CONTEXT);
    expect(MEMORY_ASSETS.filter((asset) => asset.kind === 'logo')).toHaveLength(2);
  });
  it('copies once while preserving every existing location', async () => {
    const { service, placements } = fixture(); const source = { sourceKind: 'asset' as const, sourceId: 'harbor-billboard' };
    await service.organize('project', 'actor', source, 'important', 'copy', null);
    await service.organize('project', 'actor', source, 'important', 'copy', null);
    expect(placements.map((placement) => placement.sectionId).sort()).toEqual(['images', 'important', 'other']);
  });
  it('handles concurrent first visits without duplicating or restoring moved assets', async () => {
    const { service, db } = fixture();
    db.memorySection.upsert.mockRejectedValueOnce({ code: 'P2002' });
    Object.assign(db.memorySection, { findUnique: vi.fn().mockResolvedValue({ id: 'already-created' }) });
    await expect(service.list('project', 'actor')).resolves.toHaveProperty('assets');
    expect(db.memoryPlacement.createMany).not.toHaveBeenCalled();
  });
  it('moves only the selected source location and keeps unrelated copies', async () => {
    const { service, placements, audit, db } = fixture();
    await service.organize('project', 'actor', { sourceKind: 'asset', sourceId: 'harbor-billboard' }, 'important', 'move', 'images');
    expect(placements.map((placement) => placement.sectionId).sort()).toEqual(['important', 'other']);
    expect(audit.recordWithClient).toHaveBeenCalledWith(db, expect.objectContaining({ eventType: 'memory_item_moved' }));
    expect(db.$transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: 'Serializable' });
  });
  it('rejects stale moves before changing any placements', async () => {
    const { service, db } = fixture();
    await expect(service.organize('project', 'actor', { sourceKind: 'asset', sourceId: 'harbor-billboard' }, 'important', 'move', null)).rejects.toMatchObject({ statusCode: 409 });
    expect(db.memoryPlacement.createMany).not.toHaveBeenCalled();
  });
  it('rejects foreign sections, unknown assets and documents/notes outside the project', async () => {
    const { service, db } = fixture();
    await expect(service.organize('project', 'actor', { sourceKind: 'asset', sourceId: 'harbor-billboard' }, 'foreign-section', 'copy', null)).rejects.toMatchObject({ statusCode: 404 });
    await expect(service.organize('project', 'actor', { sourceKind: 'asset', sourceId: 'not-an-asset' }, 'images', 'copy', null)).rejects.toMatchObject({ statusCode: 404 });
    for (const sourceKind of ['document', 'note'] as const) await expect(service.organize('project', 'actor', { sourceKind, sourceId: 'foreign-id' }, 'images', 'copy', null)).rejects.toMatchObject({ statusCode: 404 });
    expect(db.$transaction).not.toHaveBeenCalled();
  });
  it('checks permissions before writes and preserves default section names', async () => {
    const { service, db, permissions } = fixture();
    await expect(service.renameSection('project', 'actor', 'images', 'Other name')).rejects.toMatchObject({ statusCode: 422 });
    expect(db.memorySection.update).not.toHaveBeenCalled();
    permissions.ensureProjectMemberCanUploadContext.mockRejectedValueOnce(new Error('Access denied'));
    await expect(service.organize('project', 'outsider', { sourceKind: 'asset', sourceId: 'harbor-billboard' }, 'images', 'copy', null)).rejects.toThrow('Access denied');
    expect(db.$transaction).not.toHaveBeenCalled();
  });
  it('accepts raster images by signature and indexes their name without claiming OCR', async () => {
    const png = Buffer.from('89504e470d0a1a0a', 'hex');
    expect(memoryFileMetadata('picture.png', png.length, 'image/png').mime).toBe('image/png');
    expect(() => assertDocumentBufferSafe('image/png', Buffer.from('<script>not a PNG</script>'))).toThrow(/match/);
    expect(() => memoryFileMetadata('untrusted.svg', 20, 'image/svg+xml')).toThrow();
    const result = await parseDocumentBuffer('image/png', png, 'Product image');
    expect(result.text).toContain('Image file: Product image');
  });
});
