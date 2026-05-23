import type { FastifyPluginAsync } from "fastify";
import { internalAuthGuard as authGuard } from "../../app/auth.js";
import {
  agentContextPackParamsSchema,
  agentContextExportRequestSchema,
  createAgentContextPackSchema,
  listAgentContextPacksQuerySchema,
  projectAgentContextParamsSchema
} from "./schemas.js";

export const registerAgentContextPackRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    "/projects/:projectId/agent-context-packs",
    authGuard(async (request, reply) => {
      const params = projectAgentContextParamsSchema.parse(request.params);
      const body = createAgentContextPackSchema.parse(request.body);
      const result = await request.appContext.services.agentContextPackService.createPack(
        params.projectId,
        request.authUser!.userId,
        body
      );
      reply.code(201);
      return { data: result, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/agent-context-packs",
    authGuard(async (request) => {
      const params = projectAgentContextParamsSchema.parse(request.params);
      const query = listAgentContextPacksQuerySchema.parse(request.query);
      const result = await request.appContext.services.agentContextPackService.listPacks(
        params.projectId,
        request.authUser!.userId,
        query
      );
      return { data: result.items, meta: result.meta, error: null };
    })
  );

  app.get(
    "/projects/:projectId/agent-context-packs/:packId",
    authGuard(async (request) => {
      const params = agentContextPackParamsSchema.parse(request.params);
      const result = await request.appContext.services.agentContextPackService.getPack(
        params.projectId,
        params.packId,
        request.authUser!.userId
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/agent-context-packs/:packId/export-formats",
    authGuard(async (request) => {
      const params = agentContextPackParamsSchema.parse(request.params);
      const result = await request.appContext.services.agentContextPackService.listExportFormats(
        params.projectId,
        params.packId,
        request.authUser!.userId
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/agent-context-packs/:packId/exports/preview",
    authGuard(async (request) => {
      const params = agentContextPackParamsSchema.parse(request.params);
      const body = agentContextExportRequestSchema.parse(request.body);
      const result = await request.appContext.services.agentContextPackService.previewExport(
        params.projectId,
        params.packId,
        request.authUser!.userId,
        body
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/agent-context-packs/:packId/exports",
    authGuard(async (request) => {
      const params = agentContextPackParamsSchema.parse(request.params);
      const body = agentContextExportRequestSchema.parse(request.body);
      const result = await request.appContext.services.agentContextPackService.generateExport(
        params.projectId,
        params.packId,
        request.authUser!.userId,
        body
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/agent-context-packs/:packId/refresh",
    authGuard(async (request) => {
      const params = agentContextPackParamsSchema.parse(request.params);
      const result = await request.appContext.services.agentContextPackService.refreshPack(
        params.projectId,
        params.packId,
        request.authUser!.userId
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/agent-context-packs/:packId/archive",
    authGuard(async (request) => {
      const params = agentContextPackParamsSchema.parse(request.params);
      const result = await request.appContext.services.agentContextPackService.archivePack(
        params.projectId,
        params.packId,
        request.authUser!.userId
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.delete(
    "/projects/:projectId/agent-context-packs/:packId",
    authGuard(async (request) => {
      const params = agentContextPackParamsSchema.parse(request.params);
      const result = await request.appContext.services.agentContextPackService.deletePack(
        params.projectId,
        params.packId,
        request.authUser!.userId
      );
      return { data: result, meta: null, error: null };
    })
  );
};
