import { Queue, Worker } from "bullmq";
import { Redis } from "ioredis";
import type { AppContext } from "../../types/index.js";
import type { JobDispatcher, JobName } from "./types.js";
import type { AppEnv } from "../../config/env.js";
import { assertProductionQueueMode, getJobExecutionPolicy } from "./policy.js";
import { redisReconnectDelay, RedisRequestClient, RedisTelemetry, RedisUnavailableError, type RedisRuntime } from "../observability/redis.js";

export type JobHandler = (payload: unknown) => Promise<void>;

export function normalizeBullMqJobId(idempotencyKey: string): string {
  // BullMQ reserves ":" inside custom job ids. Keep deterministic idempotency while using a safe alphabet.
  return idempotencyKey.replace(/:/g, "|");
}

export class InlineJobDispatcher implements JobDispatcher {
  constructor(
    public handlers: Partial<Record<JobName, JobHandler>>,
    private readonly env?: AppEnv
  ) {
    if (env) {
      assertProductionQueueMode(env);
    }
  }

  async enqueue<TPayload>(name: JobName, payload: TPayload) {
    if (this.env) {
      assertProductionQueueMode(this.env);
    }
    const handler = this.handlers[name];
    if (!handler) {
      throw new Error(`No inline handler registered for job ${name}`);
    }

    await handler(payload);
  }
}

export class BullMqDispatcher implements JobDispatcher {
  private readonly redis: RedisRequestClient;
  private queue?: Queue;

  constructor(
    redisUrl: string,
    private readonly queueName: string,
    private readonly env: AppEnv,
    runtime?: RedisRuntime
  ) {
    this.redis = new RedisRequestClient(redisUrl, new RedisTelemetry(runtime, "producer"));
  }

  async enqueue<TPayload>(name: JobName, payload: TPayload, idempotencyKey: string, options?: { delayMs?: number }) {
    const policy = getJobExecutionPolicy(name, this.env);
    const dueAt = Date.now() + (options?.delayMs ?? 0);
    await this.redis.run("enqueue", async (connection) => {
      // BullMQ caches its initialization promise. A second INFO here could make a
      // transient provider error permanent for this producer. The worker checks the version.
      if (!this.queue) {
        this.queue = new Queue(this.queueName, { connection, skipVersionCheck: true });
        // BullMQ also emits the client errors already tracked by RedisRequestClient.
        this.queue.on("error", () => {});
      }
      await this.queue.add(name, payload, {
        jobId: normalizeBullMqJobId(idempotencyKey),
        delay: Math.max(0, dueAt - Date.now()),
        attempts: policy.attempts,
        backoff: {
          type: "exponential",
          delay: policy.backoffMs
        },
        removeOnComplete: 100,
        removeOnFail: 100
      });
    });
  }
}

export function registerWorker(
  context: AppContext,
  queueName: string,
  handlers: Partial<Record<JobName, JobHandler>>
) {
  assertProductionQueueMode(context.env);
  if (context.env.QUEUE_MODE !== "bullmq") {
    return null;
  }

  const connection = new Redis(context.env.REDIS_URL, {
    maxRetriesPerRequest: null,
    retryStrategy: redisReconnectDelay
  });

  const worker = new Worker(
    queueName,
    async (job: { name: string; data: unknown }) => {
      const startedAt = process.hrtime.bigint();
      const handler = handlers[job.name as JobName];
      if (!handler) {
        throw new Error(`No worker handler registered for ${job.name}`);
      }

      try {
        await handler(job.data);
        const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
        context.telemetry.increment("orchestra_jobs_total", {
          job_name: job.name,
          status: "completed"
        });
        context.telemetry.observeDuration("orchestra_job_duration_ms", durationMs, {
          job_name: job.name
        });
        context.logger.info({ jobName: job.name, durationMs: Number(durationMs.toFixed(2)) }, "worker_job_completed");
      } catch (error) {
        const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
        context.telemetry.increment("orchestra_jobs_total", {
          job_name: job.name,
          status: "failed"
        });
        context.telemetry.observeDuration("orchestra_job_duration_ms", durationMs, {
          job_name: job.name
        });
        if (!(error instanceof RedisUnavailableError)) {
          context.logger.error(
            { err: error, jobName: job.name, durationMs: Number(durationMs.toFixed(2)) },
            "worker_job_failed"
          );
        }
        throw error;
      }
    },
    {
      connection,
      concurrency: context.env.WORKER_CONCURRENCY,
      // Idle cycles issue both a blocking read and a Lua fetch. Queue markers
      // still wake the worker for new jobs, and delayed jobs use their due time.
      drainDelay: 60
    }
  );
  const redisTelemetry = new RedisTelemetry({
    logger: context.logger, telemetry: context.telemetry, processRole: "worker"
  }, "consumer");
  worker.on("error", (error: unknown) => redisTelemetry.failure("worker_loop", error));
  worker.on("ready", () => redisTelemetry.success("connection"));
  worker.once("closed", () => connection.disconnect());
  return worker;
}
