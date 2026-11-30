import { describe, expect, it, vi } from 'vitest';
import { SocratesWorkspaceService, socratesDraftSchema } from '../src/modules/socrates/workspace.js';
import { socratesChatMetadata, withSocratesChatMetadata } from '../shared/socrates-session.js';

const updatedAt = new Date('2026-11-30T01:00:00Z');
function fixture() {
  const context = {
    env: {}, services: { projectService: { ensureProjectMemberCanUseSocrates: vi.fn().mockResolvedValue({ projectRole: 'manager' }) } },
    prisma: {
      document: { count: vi.fn().mockResolvedValue(2) }, projectContextEntry: { count: vi.fn().mockResolvedValue(3) },
      projectResponsibility: { count: vi.fn().mockResolvedValue(4) }, projectRelationship: { count: vi.fn().mockResolvedValue(5) }, projectEvent: { count: vi.fn().mockResolvedValue(6) },
      socratesSession: { findFirst: vi.fn().mockResolvedValue({ id: 'session', updatedAt, viewerStateJson: { workspace: { page: 'socrates' } } }), updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    },
  };
  return { context, service: new SocratesWorkspaceService(context as any) };
}
describe('Socrates workspace preparation', () => {
  it('reports real workspace counts and API-pending state without exposing configuration', async () => {
    const { service, context } = fixture();
    const status = await service.status('project', 'prabh');
    expect(status.ai).toMatchObject({ available: false, provider: null, embeddings: false, state: 'awaiting_api_key' });
    expect(status.sources).toEqual({ documents: 2, notes: 3, tasks: 4, leads: 5, meetings: 6 });
    expect(status.features).toMatchObject({ drafts: true, history: true, approvalRequired: true, webResearch: false });
    expect(context.services.projectService.ensureProjectMemberCanUseSocrates).toHaveBeenCalledWith('project', 'prabh');
    expect(context.prisma.projectContextEntry.count).toHaveBeenCalledWith({ where: { projectId: 'project', deletedAt: null } });
    expect(JSON.stringify(status)).not.toContain('OPENAI_API_KEY');
  });
  it('reports Groq generation without exposing the credential or claiming vector search', async () => {
    const { service, context } = fixture();
    Object.assign(context.env, { GROQ_API_KEY: 'test-groq-secret' });
    const status = await service.status('project', 'prabh');
    expect(status.ai).toEqual({ available: true, provider: 'groq', embeddings: false, reason: null, state: 'connected' });
    expect(JSON.stringify(status)).not.toContain('test-groq-secret');
  });
  it('checks project authorization before querying workspace data', async () => {
    const { context, service } = fixture(); context.services.projectService.ensureProjectMemberCanUseSocrates.mockRejectedValue(new Error('Access denied'));
    await expect(service.status('other-project', 'prabh')).rejects.toThrow('Access denied');
    expect(context.prisma.document.count).not.toHaveBeenCalled();
  });
  it('saves a private draft while retaining selected workspace context', async () => {
    const { context, service } = fixture();
    const saved = await service.draft('project', 'session', 'prabh', { content: 'Prepare our team meeting', revision: 0 });
    expect(saved).toMatchObject({ title: 'Prepare our team meeting', draft: 'Prepare our team meeting', revision: 1 });
    expect(context.prisma.socratesSession.findFirst).toHaveBeenCalledWith({ where: { id: 'session', projectId: 'project', userId: 'prabh' } });
    expect(context.prisma.socratesSession.updateMany).toHaveBeenCalledWith({ where: { id: 'session', projectId: 'project', userId: 'prabh', updatedAt }, data: { viewerStateJson: { workspace: { page: 'socrates' }, chat: saved } } });
  });
  it('does not reveal another person’s draft', async () => {
    const { context, service } = fixture(); context.prisma.socratesSession.findFirst.mockResolvedValue(null as any);
    await expect(service.draft('project', 'session', 'veer')).rejects.toMatchObject({ statusCode: 404 });
    expect(context.prisma.socratesSession.updateMany).not.toHaveBeenCalled();
  });
  it('rejects stale revisions without overwriting the saved draft', async () => {
    const { context, service } = fixture(); context.prisma.socratesSession.findFirst.mockResolvedValue({ id: 'session', updatedAt, viewerStateJson: { chat: { title: 'Meeting', draft: 'Newer draft', revision: 2, savedAt: updatedAt.toISOString() } } } as any);
    await expect(service.draft('project', 'session', 'prabh', { content: 'Older draft', revision: 1 })).rejects.toMatchObject({ statusCode: 409 });
    expect(context.prisma.socratesSession.updateMany).not.toHaveBeenCalled();
  });
  it('rejects a concurrent write and reads without creating messages or calling AI', async () => {
    const { context, service } = fixture(); context.prisma.socratesSession.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.draft('project', 'session', 'prabh', { content: 'Draft', revision: 0 })).rejects.toMatchObject({ statusCode: 409 });
    expect(await service.draft('project', 'session', 'prabh')).toEqual({ title: '', draft: '', revision: 0, savedAt: null });
    expect(context.prisma.socratesSession.updateMany).toHaveBeenCalledTimes(1);
  });
  it('validates draft limits and keeps saved metadata across page context changes', () => {
    expect(socratesDraftSchema.safeParse({ content: 'x'.repeat(8001), revision: 0 }).success).toBe(false);
    expect(socratesDraftSchema.safeParse({ content: 'Draft', revision: -1 }).success).toBe(false);
    expect(socratesDraftSchema.safeParse({ content: 'Draft', revision: 0, userId: 'other-person' }).success).toBe(false);
    const previous = { chat: { title: 'Meeting', draft: 'Agenda', revision: 1, savedAt: updatedAt.toISOString() } };
    expect(withSocratesChatMetadata({ workspace: { page: 'tasks' } }, previous)).toEqual({ workspace: { page: 'tasks' }, chat: previous.chat });
    expect(withSocratesChatMetadata(null, previous)).toEqual(previous);
    expect(socratesChatMetadata(null).draft).toBe('');
  });
});
