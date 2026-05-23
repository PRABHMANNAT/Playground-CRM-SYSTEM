import type { FastifyPluginAsync } from "fastify";
import { internalAuthGuard } from "../../app/auth.js";
import {
  createMcpTokenSchema,
  mcpJsonRpcRequestSchema,
  revokeMcpTokenParamsSchema
} from "./schemas.js";

export const registerMcpRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    "/mcp/readiness",
    internalAuthGuard(async (request) => ({
      data: request.appContext.services.mcpService.getReadiness(),
      meta: null,
      error: null
    }))
  );

  app.get(
    "/mcp/tokens",
    internalAuthGuard(async (request) => {
      const result = await request.appContext.services.mcpService.listTokens({
        userId: request.authUser!.userId,
        orgId: request.authUser!.orgId
      });
      return { data: result, meta: null, error: null };
    })
  );

  app.post(
    "/mcp/tokens",
    internalAuthGuard(async (request, reply) => {
      const body = createMcpTokenSchema.parse(request.body);
      const result = await request.appContext.services.mcpService.createToken(
        { userId: request.authUser!.userId, orgId: request.authUser!.orgId },
        body
      );
      reply.code(201);
      return { data: result, meta: null, error: null };
    })
  );

  app.post(
    "/mcp/tokens/:tokenId/revoke",
    internalAuthGuard(async (request) => {
      const params = revokeMcpTokenParamsSchema.parse(request.params);
      const result = await request.appContext.services.mcpService.revokeToken(
        { userId: request.authUser!.userId, orgId: request.authUser!.orgId },
        params.tokenId
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.post("/mcp", async (request) => {
    const body = mcpJsonRpcRequestSchema.parse(request.body);
    return request.appContext.services.mcpService.handleJsonRpc(request.headers.authorization, body);
  });
};
