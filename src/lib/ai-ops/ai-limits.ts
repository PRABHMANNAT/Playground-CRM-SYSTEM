import type { AiLimitCode } from "./ai-ops-schemas.js";

export interface LimitDecision {
  allowed: boolean;
  code: AiLimitCode;
  remaining?: number;
  retryAfterMs?: number;
}

export class InMemoryAiLimiter {
  private readonly requestWindows = new Map<string, number[]>();
  private readonly concurrent = new Map<string, number>();
  private readonly dailyCost = new Map<string, { day: string; cost: number }>();

  checkRequestLimit(input: { key: string; maxRequests: number; windowMs: number; nowMs?: number }): LimitDecision {
    const now = input.nowMs ?? Date.now();
    const active = (this.requestWindows.get(input.key) ?? []).filter((timestamp) => now - timestamp < input.windowMs);
    if (active.length >= input.maxRequests) {
      return {
        allowed: false,
        code: input.key.startsWith("project:") ? "socrates_project_rate_limited" : "socrates_rate_limited",
        remaining: 0,
        retryAfterMs: input.windowMs - (now - active[0])
      };
    }
    active.push(now);
    this.requestWindows.set(input.key, active);
    return { allowed: true, code: "allowed", remaining: Math.max(0, input.maxRequests - active.length) };
  }

  acquireConcurrent(key: string, maxConcurrent: number): LimitDecision {
    const current = this.concurrent.get(key) ?? 0;
    if (current >= maxConcurrent) {
      return { allowed: false, code: "socrates_stream_limit_exceeded", remaining: 0 };
    }
    this.concurrent.set(key, current + 1);
    return { allowed: true, code: "allowed", remaining: Math.max(0, maxConcurrent - current - 1) };
  }

  releaseConcurrent(key: string) {
    const current = this.concurrent.get(key) ?? 0;
    if (current <= 1) this.concurrent.delete(key);
    else this.concurrent.set(key, current - 1);
  }

  checkDailyCost(input: { key: string; maxDailyCostUsd: number | null | undefined; addCostUsd: number; now?: Date }): LimitDecision {
    if (input.maxDailyCostUsd == null || input.maxDailyCostUsd <= 0) return { allowed: true, code: "allowed" };
    const day = (input.now ?? new Date()).toISOString().slice(0, 10);
    const existing = this.dailyCost.get(input.key);
    const current = existing?.day === day ? existing.cost : 0;
    if (current + input.addCostUsd > input.maxDailyCostUsd) {
      return { allowed: false, code: "socrates_cost_budget_exceeded", remaining: Math.max(0, input.maxDailyCostUsd - current) };
    }
    this.dailyCost.set(input.key, { day, cost: current + input.addCostUsd });
    return { allowed: true, code: "allowed", remaining: Math.max(0, input.maxDailyCostUsd - current - input.addCostUsd) };
  }
}
