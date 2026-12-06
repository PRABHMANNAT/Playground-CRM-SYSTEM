import { registerTeamChatRoutes } from "../modules/team-chat/routes.js";
import { registerDesktopAlertRoutes } from "../modules/desktop-alerts/routes.js";
import { registerConnectionsRoutes } from '../modules/connections/routes.js';
import { registerDiscussionRoutes } from '../modules/discussions/routes.js';
import { registerWorkspaceRoutes } from "../modules/workspace/routes.js";
import { registerWorkspaceAccess } from "../modules/workspace/access.js";
import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import jwt from "@fastify/jwt";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import sensible from "@fastify/sensible";
import { timingSafeEqual } from "node:crypto";
import type { AppContext } from "../types/index.js";
import { AppError, toAppError } from "./errors.js";
import { RedisUnavailableError } from "../lib/observability/redis.js";
import { requestContextPlugin } from "./context.js";
import { rateLimitErrorResponse, rateLimitKeyGenerator } from "./security.js";
import { registerAuthRoutes } from "../modules/auth/routes.js";
import { registerProjectRoutes } from "../modules/projects/routes.js";
import { registerProjectResponsibilityRoutes } from "../modules/projects/responsibilities.routes.js";
import { registerProjectContextRoutes } from "../modules/projects/context.routes.js";
import { registerProjectDiagramRoutes } from "../modules/diagrams/routes.js";
import { registerCodingRequirementsRoutes } from "../modules/coding-requirements/routes.js";
import { registerDocumentRoutes } from "../modules/documents/routes.js";
import { registerCommunicationRoutes } from "../modules/communications/communications.routes.js";
import { registerBrainRoutes } from "../modules/brain/routes.js";
import { registerChangeProposalRoutes } from "../modules/changes/routes.js";
import { registerSocratesRoutes } from "../modules/socrates/routes.js";
import { registerSocratesActionRoutes } from "../modules/socrates/actions.routes.js";
import { registerDashboardRoutes } from "../modules/dashboard/routes.js";
import { registerLiveDocRoutes } from "../modules/live-doc/routes.js";
import { registerClientViewRoutes } from "../modules/client-view/client-view.routes.js";
import { registerProjectOpsRoutes } from "../modules/project-ops/routes.js";
import { registerAgentContextPackRoutes } from "../modules/agent-context/routes.js";
import { registerAgentFilesRoutes } from "../modules/agent-files/routes.js";
import { registerGithubRoutes } from "../modules/github/routes.js";
import { registerEngineeringEvidenceRoutes } from "../modules/engineering-evidence/routes.js";
import { registerFdeReadinessRoutes } from "../modules/fde-readiness/routes.js";
import { registerMcpRoutes } from "../modules/mcp/routes.js";
import { registerEditorConnectorRoutes } from "../modules/editor-connectors/routes.js";
import { isMvpBetaMode } from "../lib/beta/policy.js";

declare module "fastify" {
  interface FastifyInstance {
    appContext: AppContext;
  }
}

export async function buildApp(context: AppContext) {
  const app = Fastify({
    logger: false,
    loggerInstance: context.logger
  });

  app.decorate("appContext", context);

  app.addContentTypeParser("application/json", { parseAs: "string" }, (request, body, done) => {
    const rawBody = typeof body === "string" ? body : body.toString("utf8");
    request.rawBody = rawBody;
    if (!rawBody) {
      done(null, {});
      return;
    }

    try {
      done(null, JSON.parse(rawBody));
    } catch (error) {
      done(error as Error, undefined);
    }
  });

  await app.register(cors, {
    origin: context.env.CORS_ALLOWED_ORIGINS.split(",").map((value) => value.trim())
  });
  if (context.env.SECURITY_HEADERS_ENABLED) {
    await app.register(helmet);
  }
  await app.register(sensible);
  await app.register(rateLimit, {
    global: context.env.RATE_LIMIT_ENABLED,
    max: context.env.RATE_LIMIT_MAX,
    timeWindow: context.env.RATE_LIMIT_WINDOW_MS,
    keyGenerator: rateLimitKeyGenerator,
    errorResponseBuilder: rateLimitErrorResponse
  });
  await app.register(multipart, {
    limits: {
      fileSize: context.env.MAX_FILE_SIZE_BYTES
    }
  });
  await app.register(jwt, {
    secret: context.env.JWT_ACCESS_SECRET
  });
  await app.register(requestContextPlugin);

  app.get("/health", async () => ({
    ok: true,
    timestamp: new Date().toISOString()
  }));

  app.get("/metrics", async (request, reply) => {
    const configuredToken = context.env.METRICS_TOKEN?.trim();
    if (configuredToken) {
      const providedToken = request.headers["x-metrics-token"]?.toString();
      if (!constantTimeStringEqual(providedToken ?? "", configuredToken)) {
        throw app.httpErrors.forbidden("Metrics access denied");
      }
    }

    reply.header("Content-Type", "text/plain; version=0.0.4");
    return context.telemetry.renderPrometheus();
  });

  app.setErrorHandler((error, request, reply) => {
    const appError = toAppError(error);
    if (!(error instanceof RedisUnavailableError)) {
      context.logger.error(
        {
          err: error,
          method: request.method,
          url: redactSensitiveUrlForLogging(request.url),
          requestId: request.id,
          errorCode: appError.code
        },
        "request_failed"
      );
    }
    void reply.code(appError.statusCode).send({
      data: null,
      meta: null,
      error: {
        code: appError.code,
        message: appError.message,
        details: appError.details ?? null
      }
    });
  });

  if (isMvpBetaMode(context.env)) {
    app.addHook("preHandler", async (request) => {
      if (isAllowedBetaRoute(request.method, request.url, context.env)) {
        return;
      }
      throw new AppError(404, "Feature disabled in beta", "feature_disabled_in_beta");
    });
  }

  await app.register(registerWorkspaceAccess);
  if (context.env.AUTH_MODE !== "workspace") await app.register(registerAuthRoutes, { prefix: "/v1/auth" });
  await app.register(registerProjectRoutes, { prefix: "/v1" });
  await app.register(registerProjectResponsibilityRoutes, { prefix: "/v1" });
  await app.register(registerProjectContextRoutes, { prefix: "/v1" });
  await app.register(registerProjectDiagramRoutes, { prefix: "/v1" });
  await app.register(registerCodingRequirementsRoutes, { prefix: "/v1" });
  await app.register(registerDocumentRoutes, { prefix: "/v1" });
  await app.register(registerCommunicationRoutes, { prefix: "/v1" });
  await app.register(registerBrainRoutes, { prefix: "/v1" });
  await app.register(registerChangeProposalRoutes, { prefix: "/v1" });
  await app.register(registerSocratesRoutes, { prefix: "/v1" });
  await app.register(registerEditorConnectorRoutes, { prefix: "/v1" });
  await app.register(registerWorkspaceRoutes, { prefix: "/v1" });
  await app.register(registerTeamChatRoutes, { prefix: "/v1" });
  await app.register(registerDesktopAlertRoutes, { prefix: "/v1" });
  await app.register(registerConnectionsRoutes, { prefix: '/v1' });
  await app.register(registerDiscussionRoutes, { prefix: '/v1' });
  await app.register(registerSocratesActionRoutes, { prefix: "/v1" });
  await app.register(registerDashboardRoutes, { prefix: "/v1" });
  await app.register(registerProjectOpsRoutes, { prefix: "/v1" });
  await app.register(registerAgentContextPackRoutes, { prefix: "/v1" });
  await app.register(registerAgentFilesRoutes, { prefix: "/v1" });
  await app.register(registerGithubRoutes, { prefix: "/v1" });
  await app.register(registerEngineeringEvidenceRoutes, { prefix: "/v1" });
  await app.register(registerFdeReadinessRoutes, { prefix: "/v1" });
  await app.register(registerMcpRoutes, { prefix: "/v1" });
  await app.register(registerLiveDocRoutes, { prefix: "/v1" });
  await app.register(registerClientViewRoutes, { prefix: "/v1" });

  return app;
}

export function redactSensitiveUrlForLogging(url: string) {
  return url.replace(/(\/v1\/client\/)[^/?#]+/g, "$1[redacted]");
}

function constantTimeStringEqual(actual: string, expected: string) {
  const actualBuffer = Buffer.from(actual);
  const expectedBuffer = Buffer.from(expected);
  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}

function isAllowedBetaRoute(
  method: string,
  rawUrl: string,
  env: { BETA_SLACK_WEBHOOKS_ENABLED?: boolean; SLACK_WEBHOOKS_ENABLED?: boolean }
) {
  const path = rawUrl.split("?")[0] ?? rawUrl;
  if (path === "/health" || path === "/metrics") return true;
  if (path === "/v1/workspace/bootstrap") return true;
  if (path.startsWith("/v1/auth")) return true;
  // HQ reuses existing project-scoped calendar/team services. Auth and mutation
  // authority remain enforced by those services, never by a dashboard selection.
  if (path.match(/^\/v1\/projects\/[^/]+\/(?:calendar|meetings|meeting-series|deadlines|responsibilities)(?:\/[^/]+)?$/)) return true;
  if (path.match(/^\/v1\/projects\/[^/]+\/context(?:\/.*)?$/)) return true;
  if (path.match(/^\/v1\/projects\/[^/]+\/workspace\/records(?:\/.*)?$/)) return true;
  if (path.match(/^\/v1\/projects\/[^/]+\/socrates\/(?:actions(?:\/.*)?|sessions\/[^/]+\/actions)$/)) return true;
  if (path.startsWith("/v1/editor-connectors/vscode")) return true;
  if (path.match(/^\/v1\/projects\/[^/]+\/editor-connectors\/vscode(?:\/.*)?$/)) return true;
  if (
    path.match(/^\/v1\/projects\/[^/]+\/socrates(?:\/.*)?$/) &&
    !path.includes("/socrates/actions") &&
    !path.includes("/actions")
  ) {
    return true;
  }
  if (path.match(/^\/v1\/projects\/[^/]+\/documents(?:\/.*)?$/)) {
    return !path.endsWith("/documents/generate") && !path.endsWith("/documents/generation-templates");
  }
  if (path.match(/^\/v1\/projects\/[^/]+\/join-codes(?:\/[^/]+\/revoke)?$/)) {
    return ["GET", "POST"].includes(method);
  }
  if (path.match(/^\/v1\/projects\/[^/]+\/members(?:\/[^/]+)?$/)) {
    return ["GET", "POST", "PATCH"].includes(method);
  }
  if (path.match(/^\/v1\/projects\/[^/]+\/truth-approvers(?:\/[^/]+)?$/)) {
    return ["GET", "POST", "DELETE"].includes(method);
  }
  if (path.match(/^\/v1\/projects\/[^/]+\/change-proposals(?:\/[^/]+(?:\/(?:accept|reject))?)?$/)) {
    return ["GET", "POST"].includes(method);
  }
  if (method === "GET" && path.match(/^\/v1\/projects\/[^/]+\/live-doc\/(?:review-items|change-markers)$/)) return true;
  if (method === "GET" && path.match(/^\/v1\/projects\/[^/]+\/live-doc\/sections\/[^/]+\/provenance$/)) return true;
  if (method === "GET" && path === "/v1/oauth/slack/callback") return true;
  if (method === "POST" && path === "/v1/webhooks/slack") {
    return env.BETA_SLACK_WEBHOOKS_ENABLED === true && env.SLACK_WEBHOOKS_ENABLED === true;
  }
  if (isAllowedBetaCommunicationRoute(method, path)) return true;
  if (method === "GET" && path === "/v1/projects") return true;
  if (method === "POST" && path === "/v1/projects") return true;
  if (method === "GET" && path.match(/^\/v1\/projects\/[^/]+$/)) return true;
  return false;
}

function isAllowedBetaCommunicationRoute(method: string, path: string) {
  if (["GET", "PATCH"].includes(method) && path.match(/^\/v1\/projects\/[^/]+\/connectors\/[^/]+$/)) return true;
  if (method === "GET" && path.match(/^\/v1\/projects\/[^/]+\/connectors$/)) return true;
  if (method === "GET" && path.match(/^\/v1\/projects\/[^/]+\/connectors\/readiness$/)) return true;
  if (method === "POST" && path.match(/^\/v1\/projects\/[^/]+\/connectors\/slack\/connect$/)) return true;
  if (method === "GET" && path.match(/^\/v1\/projects\/[^/]+\/connectors\/[^/]+\/channels$/)) return true;
  if (method === "POST" && path.match(/^\/v1\/projects\/[^/]+\/connectors\/[^/]+\/sync$/)) return true;
  if (method === "POST" && path.match(/^\/v1\/projects\/[^/]+\/connectors\/[^/]+\/revoke$/)) return true;
  if (method === "GET" && path.match(/^\/v1\/projects\/[^/]+\/connectors\/[^/]+\/sync-runs$/)) return true;
  if (method === "GET" && path.match(/^\/v1\/projects\/[^/]+\/message-insights(?:\/[^/]+)?$/)) return true;
  if (method === "POST" && path.match(/^\/v1\/projects\/[^/]+\/message-insights\/[^/]+\/(?:ignore|create-proposal)$/)) return true;
  if (method === "POST" && path.match(/^\/v1\/projects\/[^/]+\/messages\/[^/]+\/classify$/)) return true;
  if (method === "POST" && path.match(/^\/v1\/projects\/[^/]+\/threads\/[^/]+\/classify$/)) return true;
  if (method === "GET" && path.match(/^\/v1\/projects\/[^/]+\/communication-review$/)) return true;
  if (method === "GET" && path.match(/^\/v1\/projects\/[^/]+\/communications\/timeline$/)) return true;
  if (method === "GET" && path.match(/^\/v1\/projects\/[^/]+\/threads$/)) return true;
  if (method === "GET" && path.match(/^\/v1\/projects\/[^/]+\/threads\/[^/]+$/)) return true;
  if (method === "GET" && path.match(/^\/v1\/projects\/[^/]+\/messages\/[^/]+$/)) return true;
  return false;
}
