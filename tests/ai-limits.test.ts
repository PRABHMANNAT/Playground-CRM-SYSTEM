import { describe, expect, it } from "vitest";
import { InMemoryAiLimiter } from "../src/lib/ai-ops/ai-limits.js";

describe("AI production limits", () => {
  it("rate limits per user inside the configured window", () => {
    const limiter = new InMemoryAiLimiter();
    const first = limiter.checkRequestLimit({
      key: "user:u1",
      maxRequests: 1,
      windowMs: 60_000,
      nowMs: 100
    });
    const second = limiter.checkRequestLimit({
      key: "user:u1",
      maxRequests: 1,
      windowMs: 60_000,
      nowMs: 200
    });

    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(false);
    expect(second.code).toBe("socrates_rate_limited");
  });

  it("tracks concurrent streams and releases them", () => {
    const limiter = new InMemoryAiLimiter();
    expect(limiter.acquireConcurrent("project:p1", 1).allowed).toBe(true);
    expect(limiter.acquireConcurrent("project:p1", 1).allowed).toBe(false);
    limiter.releaseConcurrent("project:p1");
    expect(limiter.acquireConcurrent("project:p1", 1).allowed).toBe(true);
  });
});
