import { registerProgressRoutes } from './progress.js';
import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { internalAuthGuard } from "../../app/auth.js";
import { batchSchema } from "./schemas.js";
import { registerPipelineRoutes } from "./pipeline.js";
import type { RecordOperation } from "../../../shared/workspace.js";
const params = z.object({ projectId: z.string().uuid(), kind: z.enum(["relationship", "task"]), id: z.string().uuid() });
export const registerWorkspaceRoutes: FastifyPluginAsync = async (app) => {
  await registerPipelineRoutes(app);
  await registerProgressRoutes(app);
  app.get("/projects/:projectId/workspace/records", internalAuthGuard(async (req) => {
    const { projectId } = params.pick({ projectId: true }).parse(req.params);
    return { data: await req.appContext.services.workspaceService.list(projectId, req.authUser!.userId), meta: null, error: null };
  }));
  app.post("/projects/:projectId/workspace/records/batch", internalAuthGuard(async (req) => {
    const { projectId } = params.pick({ projectId: true }).parse(req.params);
    const { operations } = batchSchema.parse(req.body);
    return { data: await req.appContext.services.workspaceService.batch(projectId, req.authUser!.userId, operations as RecordOperation[]), meta: null, error: null };
  }));
  app.get("/projects/:projectId/workspace/records/:kind/:id/history", internalAuthGuard(async (req) => {
    const { projectId, kind, id } = params.parse(req.params);
    return { data: await req.appContext.services.workspaceService.history(projectId, req.authUser!.userId, kind, id), meta: null, error: null };
  }));
  app.post("/projects/:projectId/workspace/records/:kind/:id/interactions", internalAuthGuard(async (req) => {
    const { projectId, kind, id } = params.parse(req.params);
    const { note } = z.object({ note: z.string().trim().min(1).max(10000) }).strict().parse(req.body);
    return { data: await req.appContext.services.workspaceService.addInteraction(projectId, req.authUser!.userId, kind, id, note), meta: null, error: null };
  }));
};
