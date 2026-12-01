import type { PrismaClient } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { internalAuthGuard } from '../../app/auth.js';
import { AppError } from '../../app/errors.js';
import type { ProjectService } from '../projects/service.js';
import type { AuditService } from '../audit/service.js';
import { MEMORY_ASSETS, parseChatGptLink, type MemorySource } from '../../../shared/memory-library.js';

const sourceSchema = z.object({ sourceKind: z.enum(['document', 'note', 'asset', 'link']), sourceId: z.string().min(1).max(160) }).strict().superRefine((value, context) => {
  if (value.sourceKind !== 'asset' && !z.string().uuid().safeParse(value.sourceId).success) context.addIssue({ code: 'custom', message: 'Invalid source ID' });
});
const sectionName = z.string().trim().min(1).max(80).transform((value) => value.replace(/\s+/g, ' '));
const itemTitle = z.string().trim().min(1).max(160);
const linkInput = z.object({ url: z.string().trim().max(2048), title: z.string().trim().max(160).default(''), sectionId: z.string().uuid().optional() }).strict();
const linkFields = { id: true, title: true, url: true, createdAt: true } as const;

export class MemoryLibraryService {
  constructor(private readonly db: PrismaClient, private readonly projects: ProjectService, private readonly audit: AuditService) {}
  private async defaults(projectId: string, actor: string) {
    for (const section of [{ key: 'images', name: 'Image assets', assets: ['harbor-billboard'] }, { key: 'important', name: 'Important files', assets: ['logo-white', 'logo-green', 'company-context'] }]) {
      try { await this.db.memorySection.upsert({ where: { projectId_systemKey: { projectId, systemKey: section.key } }, update: {}, create: {
        projectId, name: section.name, nameKey: section.name.toLowerCase(), systemKey: section.key, createdByUserId: actor,
        placements: { create: section.assets.map((sourceId) => ({ projectId, sourceKind: 'asset', sourceId })) },
      } }); } catch (error) {
        // Concurrent first visits can race in Prisma's nested upsert. The winner
        // created both the section and its assets atomically; never seed them again.
        if ((error as { code?: string }).code !== 'P2002' || !await this.db.memorySection.findUnique({ where: { projectId_systemKey: { projectId, systemKey: section.key } }, select: { id: true } })) throw error;
      }
    }
  }
  async list(projectId: string, actor: string) {
    await this.projects.ensureProjectMemberCanUseSocrates(projectId, actor);
    await this.defaults(projectId, actor);
    const [sections, placements, links, titles] = await Promise.all([
      this.db.memorySection.findMany({ where: { projectId }, orderBy: { createdAt: 'asc' }, select: { id: true, name: true, systemKey: true } }),
      this.db.memoryPlacement.findMany({ where: { projectId }, select: { id: true, sectionId: true, sourceKind: true, sourceId: true } }),
      this.db.memoryLink.findMany({ where: { projectId }, orderBy: { createdAt: 'desc' }, select: linkFields }),
      this.db.memoryAssetTitle.findMany({ where: { projectId }, select: { assetId: true, title: true } }),
    ]);
    const names = new Map(titles.map(({ assetId, title }) => [assetId, title]));
    return { sections, placements, links, assets: MEMORY_ASSETS.map((asset) => ({ ...asset, name: names.get(asset.id) ?? asset.name })) };
  }
  async renameItem(projectId: string, actor: string, source: MemorySource, title: string) {
    await this.projects.ensureProjectMemberCanUploadContext(projectId, actor);
    if (source.sourceKind === 'asset' && MEMORY_ASSETS.some((asset) => asset.id === source.sourceId)) {
      const assetId = source.sourceId;
      await this.db.memoryAssetTitle.upsert({
        where: { projectId_assetId: { projectId, assetId } },
        create: { projectId, assetId, title }, update: { title },
      });
    } else if (source.sourceKind === 'document') {
      const result = await this.db.document.updateMany({ where: { id: source.sourceId, projectId }, data: { title } });
      if (!result.count) throw new AppError(404, 'Document not found.', 'memory_source_not_found');
    } else {
      throw new AppError(404, 'Memory item not found.', 'memory_source_not_found');
    }
    return { title };
  }
  async createLink(projectId: string, actor: string, input: z.infer<typeof linkInput>) {
    await this.projects.ensureProjectMemberCanUploadContext(projectId, actor);
    const url = parseChatGptLink(input.url);
    if (!url) throw new AppError(422, 'Paste an HTTPS link from ChatGPT.', 'invalid_chatgpt_link');
    const sectionId = input.sectionId;
    if (sectionId) await this.section(projectId, sectionId);
    try {
      return await this.db.$transaction(async (tx) => {
        const link = await tx.memoryLink.create({
          data: { projectId, createdByUserId: actor, title: input.title || (url.pathname.startsWith('/share/') ? 'Shared ChatGPT conversation' : 'ChatGPT link'), url: url.href },
          select: linkFields,
        });
        if (sectionId) await tx.memoryPlacement.create({ data: { projectId, sectionId, sourceKind: 'link', sourceId: link.id } });
        return link;
      });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') throw new AppError(409, 'This ChatGPT link is already saved in Memory.', 'memory_link_exists');
      throw error;
    }
  }
  async createSection(projectId: string, actor: string, name: string) {
    await this.projects.ensureProjectMemberCanUploadContext(projectId, actor);
    await this.defaults(projectId, actor);
    try {
      return await this.db.memorySection.create({ data: { projectId, name, nameKey: name.toLowerCase(), createdByUserId: actor }, select: { id: true, name: true, systemKey: true } });
    } catch (error) { if ((error as { code?: string }).code === 'P2002') throw new AppError(409, 'A section with this name already exists.', 'memory_section_exists'); throw error; }
  }
  private async section(projectId: string, id: string) {
    const section = await this.db.memorySection.findFirst({ where: { id, projectId } });
    if (!section) throw new AppError(404, 'Section not found.', 'memory_section_not_found');
    return section;
  }
  async renameSection(projectId: string, actor: string, id: string, name: string) {
    await this.projects.ensureProjectMemberCanUploadContext(projectId, actor);
    const section = await this.section(projectId, id);
    if (section.systemKey) throw new AppError(422, 'This is a default section.', 'memory_default_section');
    try { return await this.db.memorySection.update({ where: { id }, data: { name, nameKey: name.toLowerCase() }, select: { id: true, name: true, systemKey: true } }); }
    catch (error) { if ((error as { code?: string }).code === 'P2002') throw new AppError(409, 'A section with this name already exists.', 'memory_section_exists'); throw error; }
  }
  async organize(projectId: string, actor: string, source: MemorySource, targetId: string, mode: 'copy' | 'move', fromId: string | null) {
    await this.projects.ensureProjectMemberCanUploadContext(projectId, actor);
    await this.section(projectId, targetId);
    if (fromId) await this.section(projectId, fromId);
    if (source.sourceKind === 'asset') {
      if (!MEMORY_ASSETS.some((asset) => asset.id === source.sourceId)) throw new AppError(404, 'Asset not found.', 'memory_source_not_found');
    } else if (source.sourceKind === 'link') {
      const link = await this.db.memoryLink.findFirst({ where: { id: source.sourceId, projectId }, select: { id: true } });
      if (!link) throw new AppError(404, 'Link not found.', 'memory_source_not_found');
    } else {
      const exists = source.sourceKind === 'document'
        ? await this.db.document.findFirst({ where: { id: source.sourceId, projectId }, select: { id: true } })
        : await this.db.projectContextEntry.findFirst({ where: { id: source.sourceId, projectId, status: 'active', deletedAt: null }, select: { id: true } });
      if (!exists) throw new AppError(404, 'File or note not found.', 'memory_source_not_found');
    }
    const project = await this.db.project.findUniqueOrThrow({ where: { id: projectId }, select: { orgId: true } });
    try {
      await this.db.$transaction(async (tx) => {
        const where = { projectId, ...source };
        if (mode === 'move') {
          const current = await tx.memoryPlacement.findMany({ where });
          if (fromId ? !current.some((placement) => placement.sectionId === fromId) : current.length > 0) throw new AppError(409, 'This item changed sections. Refresh and try again.', 'memory_placement_changed');
        }
        await tx.memoryPlacement.createMany({ data: [{ ...where, sectionId: targetId }], skipDuplicates: true });
        if (mode === 'move' && fromId && fromId !== targetId) await tx.memoryPlacement.deleteMany({ where: { ...where, sectionId: fromId } });
        await this.audit.recordWithClient(tx, { orgId: project.orgId, projectId, actorUserId: actor, eventType: `memory_item_${mode === 'copy' ? 'copied' : 'moved'}`, entityType: 'memory_section', entityId: targetId, payload: { ...source, fromSectionId: fromId, toSectionId: targetId } });
      }, { isolationLevel: 'Serializable' });
    } catch (error) { if ((error as { code?: string }).code === 'P2034') throw new AppError(409, 'This item changed. Refresh and try again.', 'memory_placement_changed'); throw error; }
    return { ok: true };
  }
}

export async function registerMemoryLibraryRoutes(app: FastifyInstance) {
  const context = app.appContext;
  const service = new MemoryLibraryService(context.prisma, context.services.projectService, context.services.auditService);
  const parameters = z.object({ projectId: z.string().uuid(), sectionId: z.string().uuid().optional() });
  const root = '/projects/:projectId/memory';
  app.get(root, internalAuthGuard(async (request, reply) => {
    const { projectId } = parameters.parse(request.params);
    return reply.header('cache-control', 'private, no-store').send({ data: await service.list(projectId, request.authUser!.userId), meta: null, error: null });
  }));
  app.post(`${root}/sections`, internalAuthGuard(async (request) => {
    const { projectId } = parameters.parse(request.params); const body = z.object({ name: sectionName }).strict().parse(request.body);
    return { data: await service.createSection(projectId, request.authUser!.userId, body.name), meta: null, error: null };
  }));
  app.post(`${root}/links`, internalAuthGuard(async (request, reply) => {
    const { projectId } = parameters.parse(request.params);
    const link = await service.createLink(projectId, request.authUser!.userId, linkInput.parse(request.body));
    return reply.code(201).send({ data: link, meta: null, error: null });
  }));
  app.patch(`${root}/sections/:sectionId`, internalAuthGuard(async (request) => {
    const { projectId, sectionId } = parameters.parse(request.params); const body = z.object({ name: sectionName }).strict().parse(request.body);
    return { data: await service.renameSection(projectId, request.authUser!.userId, sectionId!, body.name), meta: null, error: null };
  }));
  app.patch(`${root}/item-title`, internalAuthGuard(async (request) => {
    const { projectId } = parameters.parse(request.params);
    const { source, title } = z.object({ source: sourceSchema, title: itemTitle }).strict().parse(request.body);
    const data = source.sourceKind === 'note'
      ? { title: (await context.services.projectContextService.updateContext(projectId, source.sourceId, request.authUser!.userId, { title })).title }
      : await service.renameItem(projectId, request.authUser!.userId, source, title);
    return { data, meta: null, error: null };
  }));
  app.post(`${root}/organize`, internalAuthGuard(async (request) => {
    const { projectId } = parameters.parse(request.params);
    const body = z.object({ source: sourceSchema, toSectionId: z.string().uuid(), fromSectionId: z.string().uuid().nullable().default(null), mode: z.enum(['move', 'copy']) }).strict().parse(request.body);
    return { data: await service.organize(projectId, request.authUser!.userId, body.source, body.toSectionId, body.mode, body.fromSectionId), meta: null, error: null };
  }));
}
