import type { FastifyRequest, RouteShorthandOptions } from "fastify";
import type { AppEnv } from "../config/env.js";

export type RateLimitProfile = "auth" | "clientPortal" | "webhook" | "upload" | "socratesStream";

type RateLimitProfileConfig = {
  max: number;
  timeWindow: number;
  groupId: string;
};

export function rateLimitKeyGenerator(request: FastifyRequest) {
  return request.authUser?.userId ? `user:${request.authUser.userId}` : `ip:${request.ip}`;
}

export function rateLimitErrorResponse(
  _request: FastifyRequest,
  context: { after: string; max: number; statusCode: number }
) {
  const error = new Error("Too many requests. Please retry after the rate-limit window resets.") as Error & {
    statusCode: number;
    code: string;
    details: unknown;
  };
  error.statusCode = context.statusCode;
  error.code = "rate_limited";
  error.details = {
    retryAfter: context.after,
    limit: context.max
  };
  return error;
}

export function rateLimitRouteOptions(env: AppEnv, profile: RateLimitProfile): RouteShorthandOptions {
  if (!env.RATE_LIMIT_ENABLED) {
    return {};
  }

  return {
    config: {
      rateLimit: getRateLimitProfile(env, profile)
    }
  };
}

export function withRateLimit(
  options: RouteShorthandOptions,
  env: AppEnv,
  profile: RateLimitProfile
): RouteShorthandOptions {
  const rateLimitOptions = rateLimitRouteOptions(env, profile);
  return {
    ...options,
    config: {
      ...(options.config ?? {}),
      ...(rateLimitOptions.config ?? {})
    }
  };
}

function getRateLimitProfile(env: AppEnv, profile: RateLimitProfile): RateLimitProfileConfig {
  switch (profile) {
    case "auth":
      return {
        max: env.AUTH_RATE_LIMIT_MAX,
        timeWindow: env.AUTH_RATE_LIMIT_WINDOW_MS,
        groupId: "auth"
      };
    case "clientPortal":
      return {
        max: env.CLIENT_RATE_LIMIT_MAX,
        timeWindow: env.CLIENT_RATE_LIMIT_WINDOW_MS,
        groupId: "client_portal"
      };
    case "webhook":
      return {
        max: env.WEBHOOK_RATE_LIMIT_MAX,
        timeWindow: env.WEBHOOK_RATE_LIMIT_WINDOW_MS,
        groupId: "webhook"
      };
    case "upload":
      return {
        max: env.UPLOAD_RATE_LIMIT_MAX,
        timeWindow: env.UPLOAD_RATE_LIMIT_WINDOW_MS,
        groupId: "upload"
      };
    case "socratesStream":
      return {
        max: env.SOCRATES_STREAM_RATE_LIMIT_MAX,
        timeWindow: env.SOCRATES_STREAM_RATE_LIMIT_WINDOW_MS,
        groupId: "socrates_stream"
      };
  }
}
