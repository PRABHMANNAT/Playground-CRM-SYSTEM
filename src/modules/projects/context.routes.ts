import type { FastifyPluginAsync } from "fastify";
import { internalAuthGuard as authGuard } from "../../app/auth.js";
import {
  createProjectContextEntrySchema,
  listProjectContextEntriesQuerySchema,
  projectContextEntryParamsSchema,
  projectContextParamsSchema,
  updateProjectContextEntrySchema
} from "./context.schemas.js";

export const registerProjectContextRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    "/projects/:projectId/context",
    authGuard(async (request) => {
      const params = projectContextParamsSchema.parse(request.params);
      const body = createProjectContextEntrySchema.parse(request.body);
      const result = await request.appContext.services.projectContextService.createContext(
        params.projectId,
        request.authUser!.userId,
        body
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/context",
    authGuard(async (request) => {
      const params = projectContextParamsSchema.parse(request.params);
      const query = listProjectContextEntriesQuerySchema.parse(request.query);
      const result = await request.appContext.services.projectContextService.listContext(
        params.projectId,
        request.authUser!.userId,
        query
      );
      return { data: result.items, meta: result.meta, error: null };
    })
  );

  app.get(
    "/projects/:projectId/context/:contextId",
    authGuard(async (request) => {
      const params = projectContextEntryParamsSchema.parse(request.params);
      const result = await request.appContext.services.projectContextService.getContext(
        params.projectId,
        params.contextId,
        request.authUser!.userId
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.patch(
    "/projects/:projectId/context/:contextId",
    authGuard(async (request) => {
      const params = projectContextEntryParamsSchema.parse(request.params);
      const body = updateProjectContextEntrySchema.parse(request.body);
      const result = await request.appContext.services.projectContextService.updateContext(
        params.projectId,
        params.contextId,
        request.authUser!.userId,
        body
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.delete(
    "/projects/:projectId/context/:contextId",
    authGuard(async (request) => {
      const params = projectContextEntryParamsSchema.parse(request.params);
      const result = await request.appContext.services.projectContextService.deleteContext(
        params.projectId,
        params.contextId,
        request.authUser!.userId
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/context/:contextId/reindex",
    authGuard(async (request) => {
      const params = projectContextEntryParamsSchema.parse(request.params);
      const result = await request.appContext.services.projectContextService.reindexContext(
        params.projectId,
        params.contextId,
        request.authUser!.userId
      );
      return { data: result, meta: null, error: null };
    })
  );
};
