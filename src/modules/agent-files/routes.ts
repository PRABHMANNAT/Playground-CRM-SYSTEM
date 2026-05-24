import type { FastifyPluginAsync } from "fastify";
import { internalAuthGuard } from "../../app/auth.js";
import {
  agentFileParamsSchema,
  agentFileSetParamsSchema,
  agentFileVersionParamsSchema,
  createAgentFileSetSchema,
  listAgentFileSetsQuerySchema,
  previewAgentFileSetSchema,
  projectAgentFilesParamsSchema
} from "./schemas.js";

export const registerAgentFilesRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    "/projects/:projectId/agent-files",
    internalAuthGuard(async (request) => {
      const params = projectAgentFilesParamsSchema.parse(request.params);
      const query = listAgentFileSetsQuerySchema.parse(request.query);
      const result = await request.appContext.services.agentFilesService.listFileSets(
        params.projectId,
        request.authUser!.userId,
        query
      );
      return { data: result.items, meta: result.meta, error: null };
    })
  );

  app.post(
    "/projects/:projectId/agent-files/file-sets",
    internalAuthGuard(async (request, reply) => {
      const params = projectAgentFilesParamsSchema.parse(request.params);
      const body = createAgentFileSetSchema.parse(request.body ?? {});
      const result = await request.appContext.services.agentFilesService.createDefaultFileSet(
        params.projectId,
        request.authUser!.userId,
        body
      );
      reply.code(201);
      return { data: result, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/agent-files/default",
    internalAuthGuard(async (request) => {
      const params = projectAgentFilesParamsSchema.parse(request.params);
      const result = await request.appContext.services.agentFilesService.getOrCreateDefault(
        params.projectId,
        request.authUser!.userId
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/agent-files/default/preview",
    internalAuthGuard(async (request) => {
      const params = projectAgentFilesParamsSchema.parse(request.params);
      const fileSet = await request.appContext.services.agentFilesService.getOrCreateDefault(
        params.projectId,
        request.authUser!.userId
      );
      const body = previewAgentFileSetSchema.parse(request.body ?? {});
      const result = await request.appContext.services.agentFilesService.previewFileSet(
        params.projectId,
        fileSet.id,
        request.authUser!.userId,
        body
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/agent-files/default/generate",
    internalAuthGuard(async (request) => {
      const params = projectAgentFilesParamsSchema.parse(request.params);
      const fileSet = await request.appContext.services.agentFilesService.getOrCreateDefault(
        params.projectId,
        request.authUser!.userId
      );
      const body = previewAgentFileSetSchema.parse(request.body ?? {});
      const result = await request.appContext.services.agentFilesService.generateFileSet(
        params.projectId,
        fileSet.id,
        request.authUser!.userId,
        body
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/agent-files/file-sets/:fileSetId",
    internalAuthGuard(async (request) => {
      const params = agentFileSetParamsSchema.parse(request.params);
      const result = await request.appContext.services.agentFilesService.getFileSet(
        params.projectId,
        params.fileSetId,
        request.authUser!.userId
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/agent-files/file-sets/:fileSetId/preview",
    internalAuthGuard(async (request) => {
      const params = agentFileSetParamsSchema.parse(request.params);
      const body = previewAgentFileSetSchema.parse(request.body ?? {});
      const result = await request.appContext.services.agentFilesService.previewFileSet(
        params.projectId,
        params.fileSetId,
        request.authUser!.userId,
        body
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/agent-files/file-sets/:fileSetId/generate",
    internalAuthGuard(async (request) => {
      const params = agentFileSetParamsSchema.parse(request.params);
      const body = previewAgentFileSetSchema.parse(request.body ?? {});
      const result = await request.appContext.services.agentFilesService.generateFileSet(
        params.projectId,
        params.fileSetId,
        request.authUser!.userId,
        body
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/agent-files/file-sets/:fileSetId/archive",
    internalAuthGuard(async (request) => {
      const params = agentFileSetParamsSchema.parse(request.params);
      const result = await request.appContext.services.agentFilesService.archiveFileSet(
        params.projectId,
        params.fileSetId,
        request.authUser!.userId
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/agent-files/file-sets/:fileSetId/files/:fileId",
    internalAuthGuard(async (request) => {
      const params = agentFileParamsSchema.parse(request.params);
      const result = await request.appContext.services.agentFilesService.getFile(
        params.projectId,
        params.fileSetId,
        params.fileId,
        request.authUser!.userId
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/agent-files/file-sets/:fileSetId/files/:fileId/versions",
    internalAuthGuard(async (request) => {
      const params = agentFileParamsSchema.parse(request.params);
      const result = await request.appContext.services.agentFilesService.listFileVersions(
        params.projectId,
        params.fileSetId,
        params.fileId,
        request.authUser!.userId
      );
      return { data: result.items, meta: result.meta, error: null };
    })
  );

  app.get(
    "/projects/:projectId/agent-files/file-sets/:fileSetId/files/:fileId/versions/:versionId",
    internalAuthGuard(async (request) => {
      const params = agentFileVersionParamsSchema.parse(request.params);
      const result = await request.appContext.services.agentFilesService.getFileVersion(
        params.projectId,
        params.fileSetId,
        params.fileId,
        params.versionId,
        request.authUser!.userId
      );
      return { data: result, meta: null, error: null };
    })
  );
};
