import { randomUUID } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { internalAuthGuard } from "../../app/auth.js";
import { AppError } from "../../app/errors.js";
import { APPLICATION_CHECKLIST, APPLICATION_STAGES, PIPELINE_REGIONS, applyPipelineChange, emptyPipelineSettings, isPipelineApplicationUrl, type PipelineChange, type PipelineSettings } from "../../../shared/pipeline.js";
import { OWNERS } from "../../../shared/workspace.js";

const key = z.string().min(1).max(100);
const label = z.string().trim().min(1).max(45);
const day = z.union([z.literal(""), z.string().date()]);
const website = z.string().trim().max(1000).refine(isPipelineApplicationUrl, "Use an HTTPS application link.");
const item = z.object({
  programId: z.string().regex(/^[a-z0-9-]{1,60}$/).optional(),
  name: z.string().trim().min(1).max(160),
  region: z.enum(PIPELINE_REGIONS),
  url: website,
  deadline: day,
  owner: z.enum(["", ...OWNERS]),
  stage: z.enum(APPLICATION_STAGES),
  notes: z.string().max(3000),
  checklist: z.array(z.enum(["eligibility", "deck", "demo", "answers"])).max(APPLICATION_CHECKLIST.length),
}).strict();
const changeSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("addCategory"), label }).strict(),
  z.object({ action: z.literal("renameCategory"), key, label }).strict(),
  z.object({ action: z.literal("archiveCategory"), key }).strict(),
  z.object({ action: z.literal("restoreCategory"), key }).strict(),
  z.object({ action: z.literal("saveApplication"), id: z.string().uuid().optional(), application: item }).strict(),
  z.object({ action: z.literal("removeApplication"), id: z.string().uuid() }).strict(),
]);
const conflict = () => new AppError(409, "Pipeline changed in another session. Review the latest version and try again.", "pipeline_conflict");

export async function readPipelineSettings(db: Pick<PrismaClient, "projectPipelineSettings">, projectId: string): Promise<PipelineSettings> {
  const row = await db.projectPipelineSettings.findUnique({ where: { projectId } });
  return row ? { ...(row.data as Omit<PipelineSettings, "revision">), revision: row.revision } : emptyPipelineSettings();
}

async function savePipelineSettings(db: PrismaClient, projectId: string, revision: number, change: PipelineChange) {
  const current = await readPipelineSettings(db, projectId);
  if (current.revision !== revision) throw conflict();
  let next: PipelineSettings;
  try { next = applyPipelineChange(current, change, randomUUID()); }
  catch (error) { throw new AppError(422, (error as Error).message, "invalid_pipeline_change"); }
  const data: Prisma.InputJsonValue = { categories: next.categories, applications: next.applications };
  if (!revision) {
    try { await db.projectPipelineSettings.create({ data: { projectId, revision: next.revision, data } }); }
    catch (error) { if ((error as { code?: string }).code === "P2002") throw conflict(); throw error; }
  } else {
    const result = await db.projectPipelineSettings.updateMany({ where: { projectId, revision }, data: { revision: next.revision, data } });
    if (!result.count) throw conflict();
  }
  return next;
}

export async function registerPipelineRoutes(app: FastifyInstance) {
  const { prisma, services: { projectService } } = app.appContext;
  const path = "/projects/:projectId/workspace/pipeline";
  const params = z.object({ projectId: z.string().uuid() });
  app.get(path, internalAuthGuard(async (request, reply) => {
    const { projectId } = params.parse(request.params);
    await projectService.ensureProjectMemberCanUseSocrates(projectId, request.authUser!.userId);
    return reply.header("cache-control", "private, no-store").send({ data: await readPipelineSettings(prisma, projectId), meta: null, error: null });
  }));
  app.patch(path, internalAuthGuard(async (request) => {
    const { projectId } = params.parse(request.params);
    const { revision, change } = z.object({ revision: z.number().int().nonnegative(), change: changeSchema }).strict().parse(request.body);
    await projectService.ensureProjectMemberCanManageTeamContext(projectId, request.authUser!.userId);
    return { data: await savePipelineSettings(prisma, projectId, revision, change), meta: null, error: null };
  }));
}
