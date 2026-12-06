import type { AiModelTask, AiModelTier } from "./ai-ops-schemas.js";
import { DEFAULT_GROQ_GENERATION_MODEL, generationProviderName } from "../ai/providers.js";

export interface AiModelStrategyEnv {
  AI_PROVIDER?: "groq" | "openai";
  SOCRATES_MODEL_FAST?: string;
  SOCRATES_MODEL_HIGH_QUALITY?: string;
  SOCRATES_MODEL_FALLBACK?: string;
  SOCRATES_CLASSIFIER_MODEL?: string;
  SOCRATES_SUMMARY_MODEL?: string;
  SOCRATES_MODEL_STRATEGY?: string;
  SOCRATES_ENABLE_MODEL_FALLBACK?: boolean;
  SOCRATES_ENABLE_EVIDENCE_ONLY_DEGRADED_MODE?: boolean;
  OPENAI_API_KEY?: string;
  OPENAI_GENERATION_MODEL?: string;
  GROQ_API_KEY?: string;
  GROQ_GENERATION_MODEL?: string;
}

export interface AiModelSelection {
  task: AiModelTask;
  tier: AiModelTier;
  model: string;
  provider: "groq" | "openai" | "mock" | "deterministic";
  strategy: string;
  rationale: string[];
}

export function getModelForTask(
  task: AiModelTask,
  context: {
    intent?: string;
    pageContext?: string;
    hardQuery?: boolean;
    lowEvidence?: boolean;
    providerFailure?: boolean;
    isClientContext?: boolean;
  },
  env: AiModelStrategyEnv
): AiModelSelection {
  const strategy = env.SOCRATES_MODEL_STRATEGY ?? "auto";
  const rationale: string[] = [];
  let tier: AiModelTier = "fast";

  if (context.providerFailure) {
    tier = env.SOCRATES_ENABLE_MODEL_FALLBACK === false ? "deterministic_fallback" : "fallback";
    rationale.push("provider_failure");
  } else if (context.lowEvidence) {
    tier = "deterministic_fallback";
    rationale.push("low_evidence");
  } else if (
    task === "socrates_answer" &&
    (context.hardQuery ||
      ["comparison_or_diff", "current_truth", "original_source", "change_history", "decision_history", "brain_local", "doc_local"].includes(context.intent ?? ""))
  ) {
    tier = "high_quality";
    rationale.push(context.hardQuery ? "hard_query" : `intent:${context.intent}`);
  } else if (task === "fallback_answer") {
    tier = "fallback";
    rationale.push("fallback_task");
  } else if (task === "socrates_schema_repair" || task === "socrates_suggestion" || task.includes("classification")) {
    tier = "fast";
    rationale.push("fast_task");
  }

  return {
    task,
    tier,
    model: modelForTier(task, tier, env),
    provider: providerForTier(tier, env),
    strategy,
    rationale: rationale.length > 0 ? rationale : ["default_fast"]
  };
}

function modelForTier(task: AiModelTask, tier: AiModelTier, env: AiModelStrategyEnv) {
  if (tier === "deterministic_fallback") return "deterministic";
  const provider = generationProviderName(env);
  if (provider === "groq") return env.GROQ_GENERATION_MODEL || DEFAULT_GROQ_GENERATION_MODEL;
  const openAiGenerationModel = provider === "openai" ? env.OPENAI_GENERATION_MODEL || "gpt-4o-mini" : undefined;
  if (task === "message_classification" || task === "thread_classification") {
    return openAiGenerationModel || env.SOCRATES_CLASSIFIER_MODEL || env.SOCRATES_MODEL_FAST || "mock-fast";
  }
  if (task === "summary_generation") {
    return openAiGenerationModel || env.SOCRATES_SUMMARY_MODEL || env.SOCRATES_MODEL_FAST || "mock-fast";
  }
  if (tier === "high_quality") return openAiGenerationModel || env.SOCRATES_MODEL_HIGH_QUALITY || env.SOCRATES_MODEL_FAST || "mock-high-quality";
  if (tier === "fallback") return openAiGenerationModel || env.SOCRATES_MODEL_FALLBACK || env.SOCRATES_MODEL_FAST || "mock-fallback";
  return openAiGenerationModel || env.SOCRATES_MODEL_FAST || "mock-fast";
}

function providerForTier(tier: AiModelTier, env: AiModelStrategyEnv): AiModelSelection["provider"] {
  if (tier === "deterministic_fallback") return "deterministic";
  return generationProviderName(env) ?? "mock";
}

export function validateProductionModelConfig(env: AiModelStrategyEnv) {
  const reasons: string[] = [];
  for (const field of ["SOCRATES_MODEL_FAST", "SOCRATES_MODEL_HIGH_QUALITY", "SOCRATES_MODEL_FALLBACK"] as const) {
    if (!env[field]?.trim()) reasons.push(`${field} is required in production`);
  }
  if (env.SOCRATES_ENABLE_MODEL_FALLBACK === false) {
    reasons.push("SOCRATES_ENABLE_MODEL_FALLBACK must be true in production");
  }
  if (env.SOCRATES_ENABLE_EVIDENCE_ONLY_DEGRADED_MODE === false) {
    reasons.push("SOCRATES_ENABLE_EVIDENCE_ONLY_DEGRADED_MODE must be true in production");
  }
  return { valid: reasons.length === 0, reasons };
}
