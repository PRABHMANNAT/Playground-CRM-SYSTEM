import { describe, expect, it } from "vitest";
import { getModelForTask, validateProductionModelConfig } from "../src/lib/ai-ops/ai-model-strategy.js";

const env = {
  SOCRATES_MODEL_FAST: "fast-model",
  SOCRATES_MODEL_HIGH_QUALITY: "hq-model",
  SOCRATES_MODEL_FALLBACK: "fallback-model",
  SOCRATES_CLASSIFIER_MODEL: "classifier-model",
  SOCRATES_SUMMARY_MODEL: "summary-model",
  SOCRATES_MODEL_STRATEGY: "auto",
  SOCRATES_ENABLE_MODEL_FALLBACK: true,
  SOCRATES_ENABLE_EVIDENCE_ONLY_DEGRADED_MODE: true
};

describe("AI model strategy", () => {
  it("uses high-quality tier for hard Socrates answers", () => {
    const selected = getModelForTask("socrates_answer", {
      intent: "comparison_or_diff",
      hardQuery: true,
      lowEvidence: false,
      isClientContext: false
    }, env);

    expect(selected.tier).toBe("high_quality");
    expect(selected.model).toBe("hq-model");
    expect(selected.rationale).toContain("hard_query");
  });

  it("uses fast tier for suggestions and classification", () => {
    expect(getModelForTask("socrates_suggestion", {}, env).tier).toBe("fast");
    expect(getModelForTask("message_classification", {}, env).model).toBe("classifier-model");
  });

  it("selects OpenAI as the generation provider when explicitly selected", () => {
    const selected = getModelForTask("socrates_answer", {}, {
      ...env,
      AI_PROVIDER: "openai",
      OPENAI_API_KEY: "sk-test-openai-key",
      OPENAI_GENERATION_MODEL: "gpt-4o-mini"
    });

    expect(selected.provider).toBe("openai");
    expect(selected.model).toBe("gpt-4o-mini");
  });

  it("rejects missing production model config", () => {
    const result = validateProductionModelConfig({ ...env, SOCRATES_MODEL_HIGH_QUALITY: "" });
    expect(result.valid).toBe(false);
    expect(result.reasons.join(" ")).toContain("SOCRATES_MODEL_HIGH_QUALITY");
  });
});
