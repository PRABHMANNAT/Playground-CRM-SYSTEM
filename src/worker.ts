import { getEnv } from "./config/env.js";
import { createPrismaClient } from "./db/prisma.js";
import { createEmbeddingProvider, createGenerationProvider, createTranscriptionProvider } from "./lib/ai/index.js";
import { createJobHandlers } from "./lib/jobs/handlers.js";
import { registerWorker } from "./lib/jobs/queue.js";
import { createLogger } from "./lib/logging/logger.js";
import { TelemetryService } from "./lib/observability/telemetry.js";
import { createStorageDriver } from "./lib/storage/index.js";
import { buildContext } from "./setup-context.js";

const env = getEnv();
const prisma = createPrismaClient();
const logger = createLogger(env.LOG_LEVEL);
const telemetry = new TelemetryService();

const context = buildContext({
  env,
  prisma,
  logger,
  storage: createStorageDriver(env),
  generationProvider: createGenerationProvider(env),
  embeddingProvider: createEmbeddingProvider(env),
  transcriptionProvider: createTranscriptionProvider(env),
  telemetry
});

const worker = registerWorker(context, `${env.QUEUE_PREFIX}-jobs`, createJobHandlers(context));
const stopDesktopAlerts = context.services.desktopAlerts.startDeliveryLoop();
worker?.on("error", (error: unknown) => logger.error({ err: error }, "worker_connection_error"));
let recoveringChat = false;
const chatRecovery = setInterval(async () => {
  if (recoveringChat) return;
  recoveringChat = true;
  try { await context.services.teamChatService.recoverDueScheduled(); }
  catch (error) { logger.error({ err: error }, 'scheduled_chat_recovery_failed'); }
  finally { recoveringChat = false; }
}, 15000).unref();

let stopping = false;
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, async () => {
    if (stopping) return;
    stopping = true;
    clearInterval(chatRecovery);
    stopDesktopAlerts();
    const timeout = setTimeout(() => process.exit(1), 55_000).unref();
    try {
      await worker?.close();
      await prisma.$disconnect();
      clearTimeout(timeout);
      process.exit(0);
    } catch (error) {
      logger.error({ err: error }, "worker_shutdown_failed");
      process.exit(1);
    }
  });
}

logger.info({ queuePrefix: env.QUEUE_PREFIX }, "worker_started");
