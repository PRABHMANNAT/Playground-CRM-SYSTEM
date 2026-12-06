import { describe, expect, it, vi } from "vitest";
import { normalizeBullMqJobId } from "../src/lib/jobs/queue.js";
import { RedisTelemetry } from "../src/lib/observability/redis.js";
import { TelemetryService } from "../src/lib/observability/telemetry.js";

describe("job queue ids", () => {
  it("normalizes colon-delimited idempotency keys for BullMQ custom job ids", () => {
    expect(normalizeBullMqJobId("project:abc:brain-rebuild")).toBe("project|abc|brain-rebuild");
  });

  it("preserves deterministic ids that are already BullMQ-safe", () => {
    expect(normalizeBullMqJobId("project-abc-brain-rebuild")).toBe("project-abc-brain-rebuild");
  });

  it("counts Redis errors by process and rate-limits logs without serializing Redis commands", () => {
    const logger = { warn: vi.fn() };
    const telemetry = new TelemetryService();
    const producer = new RedisTelemetry({ logger, telemetry, processRole: "api" }, "producer");
    const consumer = new RedisTelemetry({ logger, telemetry, processRole: "worker" }, "consumer");
    const error = Object.assign(new Error("ERR This database has reached current Fixed plan limits."), {
      command: { args: ["test-sensitive-value"] }
    });

    const unavailable = producer.failure("enqueue", error);
    producer.failure("enqueue", error);
    consumer.failure("worker_loop", error);
    expect(unavailable).toMatchObject({ statusCode: 503, code: "redis_unavailable", reason: "quota" });
    expect(logger.warn).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(logger.warn.mock.calls)).not.toContain("test-sensitive-value");
    expect(telemetry.renderPrometheus()).toContain('orchestra_redis_operations_total{component="producer",operation="enqueue",process="api",status="quota"} 2');
    expect(telemetry.renderPrometheus()).toContain('orchestra_redis_operations_total{component="consumer",operation="worker_loop",process="worker",status="quota"} 1');
  });
});
