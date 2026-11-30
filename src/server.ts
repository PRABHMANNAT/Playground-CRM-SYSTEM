import { getEnv } from "./config/env.js";
import { createPrismaClient } from "./db/prisma.js";
import { createEmbeddingProvider, createGenerationProvider, createTranscriptionProvider } from "./lib/ai/index.js";
import { createStorageDriver } from "./lib/storage/index.js";
import { createLogger } from "./lib/logging/logger.js";
import { TelemetryService } from "./lib/observability/telemetry.js";
import { buildContext } from "./setup-context.js";
import { buildApp } from "./app/build-app.js";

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

const app = await buildApp(context);
const stopDesktopAlerts = env.QUEUE_MODE === "inline" ? context.services.desktopAlerts.startDeliveryLoop() : undefined;
let recoveringChat = false;
const chatRecovery = env.QUEUE_MODE === 'inline' ? setInterval(async () => {
  if (recoveringChat) return;
  recoveringChat = true;
  try { await context.services.teamChatService.recoverDueScheduled(); }
  catch (error) { logger.error({ err: error }, 'scheduled_chat_recovery_failed'); }
  finally { recoveringChat = false; }
}, 1000).unref() : null;
app.addHook('onClose', async () => { if (chatRecovery) clearInterval(chatRecovery); stopDesktopAlerts?.(); });

await app.listen({
  port: env.PORT,
  host: env.HOST
});

logger.info({ port: env.PORT, host: env.HOST }, "server_started");

let stopping = false;
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, async () => {
    if (stopping) return;
    stopping = true;
    const timeout = setTimeout(() => process.exit(1), 25_000).unref();
    try {
      await app.close();
      await prisma.$disconnect();
      clearTimeout(timeout);
      process.exit(0);
    } catch (error) {
      logger.error({ err: error }, "server_shutdown_failed");
      process.exit(1);
    }
  });
}
