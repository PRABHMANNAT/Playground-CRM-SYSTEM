import { Redis } from "ioredis";
import type { Logger } from "pino";
import { AppError } from "../../app/errors.js";
import type { TelemetryService } from "./telemetry.js";

const requestTimeoutMs = 1500;
const logIntervalMs = 60_000;
type RedisFailure = "quota" | "timeout" | "connection" | "redis_error";

export function redisReconnectDelay(attempt: number) {
  return Math.min(250 * 2 ** (attempt - 1), 10_000);
}

export interface RedisRuntime {
  logger: Pick<Logger, "warn">;
  telemetry: TelemetryService;
  processRole: "api" | "worker";
}

function failureReason(error: unknown): RedisFailure {
  if (error instanceof RedisUnavailableError) return error.reason;
  const message = error instanceof Error ? error.message : "";
  const code = (error as { code?: string } | null)?.code ?? "";
  if (/quota|plan limits?|max (?:requests|daily bandwidth)|bandwidth limit|database .*suspend/i.test(message)) return "quota";
  if (/timeout|timed out|ETIMEDOUT/i.test(`${code} ${message}`)) return "timeout";
  if (/ECONN|ENOTFOUND|EAI_AGAIN|EHOSTUNREACH|ENETUNREACH|connection (?:is )?closed|stream isn't writeable|max retries per request/i.test(`${code} ${message}`)) {
    return "connection";
  }
  return "redis_error";
}

export class RedisUnavailableError extends AppError {
  constructor(readonly reason: RedisFailure) {
    super(503, "Redis is temporarily unavailable.", "redis_unavailable");
  }
}

export class RedisTelemetry {
  private readonly warnings = new Map<string, { loggedAt: number; suppressed: number }>();

  constructor(
    private readonly runtime: RedisRuntime | undefined,
    private readonly component: "producer" | "consumer" | "ai_limiter"
  ) {}

  failure(operation: string, error: unknown) {
    const reason = failureReason(error);
    if (this.runtime) {
      const labels = { process: this.runtime.processRole, component: this.component, operation, status: reason };
      this.runtime.telemetry.increment("orchestra_redis_operations_total", labels);
      const key = `${operation}:${reason}`;
      const now = Date.now();
      const previous = this.warnings.get(key);
      if (!previous || now - previous.loggedAt >= logIntervalMs) {
        this.runtime.logger.warn({ ...labels, suppressedSinceLastLog: previous?.suppressed ?? 0 }, "redis_operation_failed");
        this.warnings.set(key, { loggedAt: now, suppressed: 0 });
      } else {
        previous.suppressed++;
      }
    }
    return new RedisUnavailableError(reason);
  }

  success(operation: string) {
    this.runtime?.telemetry.increment("orchestra_redis_operations_total", {
      process: this.runtime.processRole, component: this.component, operation, status: "ok"
    });
  }

  duration(operation: string, startedAt: number) {
    this.runtime?.telemetry.observeDuration("orchestra_redis_operation_duration_ms", performance.now() - startedAt, {
      process: this.runtime.processRole, component: this.component, operation
    });
  }
}

export class RedisRequestClient {
  private readonly client: Redis;
  private initialConnection?: Promise<void>;
  private connectionError?: RedisUnavailableError;

  constructor(redisUrl: string, private readonly telemetry: RedisTelemetry) {
    this.client = new Redis(redisUrl, {
      lazyConnect: true,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 0,
      autoResendUnfulfilledCommands: false,
      connectTimeout: requestTimeoutMs,
      commandTimeout: requestTimeoutMs,
      socketTimeout: 2000,
      retryStrategy: redisReconnectDelay
    });
    this.client.on("error", (error: unknown) => {
      this.connectionError = this.telemetry.failure("connection", error);
    });
    this.client.on("ready", () => {
      this.connectionError = undefined;
      this.telemetry.success("connection");
    });
  }

  private async connectInitially() {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        this.client.connect().catch(() => undefined),
        new Promise<void>((resolve) => { timer = setTimeout(resolve, requestTimeoutMs); })
      ]);
    } finally {
      clearTimeout(timer);
    }
  }

  async run<T>(operation: string, execute: (client: Redis) => Promise<T>): Promise<T> {
    const startedAt = performance.now();
    try {
      // Share the cold-start wait. Requests during later reconnects fail immediately.
      if (this.client.status === "wait") this.initialConnection = this.connectInitially();
      if (this.client.status !== "ready") await this.initialConnection;
      if (this.client.status !== "ready") {
        throw this.connectionError ?? new RedisUnavailableError(this.client.status === "connect" ? "timeout" : "connection");
      }
      const result = await execute(this.client);
      this.telemetry.success(operation);
      return result;
    } catch (error) {
      throw this.telemetry.failure(operation, error);
    } finally {
      this.telemetry.duration(operation, startedAt);
    }
  }
}
