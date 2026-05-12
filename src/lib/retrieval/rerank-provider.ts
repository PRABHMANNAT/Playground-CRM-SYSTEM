import type { GenerationProvider } from "../ai/provider.js";
import { rerank, type RerankInput } from "./rerank.js";
import { cohereRerank } from "./cohere-reranker.js";
import { detectHardQuery, type HardQueryResult } from "./hard-query.js";
import { llmRerank } from "./llm-reranker.js";
import type { RetrievalCandidate, RetrievalIntent } from "./types.js";

export type RerankProviderName = "none" | "cohere" | "llm";

export interface RerankProviderConfig {
  provider: RerankProviderName;
  cohereApiKey?: string;
  cohereModel: string;
  maxCandidates: number;
  minCandidates?: number;
  topK: number;
  minScore: number;
  timeoutMs?: number;
  llmMaxCandidates: number;
  llmEnabledForIntents: RetrievalIntent[];
  failOpenToDeterministic: boolean;
  generationProvider?: GenerationProvider;
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timeout = setTimeout(() => reject(new Error(label)), timeoutMs);
      })
    ]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}
export interface RerankProviderTelemetry {
  rerankProvider: RerankProviderName;
  providerUsed: RerankProviderName;
  rerankCandidateCount: number;
  rerankLatencyMs: number;
  fallbackUsed: boolean;
  hardQuery: HardQueryResult;
  error?: string;
}

function externalSafeCandidates(candidates: RetrievalCandidate[], isClientContext: boolean) {
  return candidates.filter((candidate) => {
    if (!isClientContext) {
      return true;
    }
    return candidate.isClientSafe && !candidate.isInternalOnly;
  });
}

export async function rerankWithProvider(input: {
  deterministicInput: RerankInput;
  query: string;
  config: RerankProviderConfig;
}): Promise<{ candidates: RetrievalCandidate[]; telemetry: RerankProviderTelemetry }> {
  const started = Date.now();
  const deterministic = rerank(input.deterministicInput);
  const hardQuery = detectHardQuery({
    intent: input.deterministicInput.intent,
    candidates: deterministic,
    isClientContext: input.deterministicInput.isClientContext
  });
  const baseTelemetry = {
    rerankProvider: input.config.provider,
    rerankCandidateCount: Math.min(input.config.maxCandidates, input.deterministicInput.candidates.length),
    hardQuery
  };

  if (input.config.provider === "none" || deterministic.length < (input.config.minCandidates ?? 1)) {
    return {
      candidates: deterministic.slice(0, input.config.topK),
      telemetry: {
        ...baseTelemetry,
        providerUsed: "none",
        fallbackUsed: false,
        rerankLatencyMs: Date.now() - started
      }
    };
  }

  try {
    const providerCandidates = externalSafeCandidates(
      deterministic.slice(0, input.config.maxCandidates),
      input.deterministicInput.isClientContext
    );
    if (providerCandidates.length === 0) {
      throw new Error("no_provider_safe_candidates");
    }

    if (input.config.provider === "cohere") {
      if (!input.config.cohereApiKey) throw new Error("missing_cohere_api_key");
      const candidates = await withTimeout(cohereRerank({
        apiKey: input.config.cohereApiKey,
        model: input.config.cohereModel,
        query: input.query,
        candidates: providerCandidates,
        topK: input.config.topK,
        minScore: input.config.minScore
      }), input.config.timeoutMs ?? 10_000, "reranker_timeout");
      return {
        candidates,
        telemetry: {
          ...baseTelemetry,
          providerUsed: "cohere",
          fallbackUsed: false,
          rerankLatencyMs: Date.now() - started
        }
      };
    }

    const llmAllowed =
      hardQuery.isHard &&
      input.config.generationProvider &&
      input.config.llmEnabledForIntents.includes(input.deterministicInput.intent);
    if (!llmAllowed) {
      return {
        candidates: deterministic.slice(0, input.config.topK),
        telemetry: {
          ...baseTelemetry,
          providerUsed: "none",
          fallbackUsed: false,
          rerankLatencyMs: Date.now() - started
        }
      };
    }

    const candidates = await withTimeout(llmRerank({
      generationProvider: input.config.generationProvider!,
      query: input.query,
      candidates: providerCandidates.slice(0, input.config.llmMaxCandidates),
      topK: input.config.topK
    }), input.config.timeoutMs ?? 10_000, "reranker_timeout");
    return {
      candidates,
      telemetry: {
        ...baseTelemetry,
        providerUsed: "llm",
        fallbackUsed: false,
        rerankLatencyMs: Date.now() - started
      }
    };
  } catch (error) {
    if (!input.config.failOpenToDeterministic) {
      throw error;
    }
    return {
      candidates: deterministic.slice(0, input.config.topK),
      telemetry: {
        ...baseTelemetry,
        providerUsed: "none",
        fallbackUsed: true,
        rerankLatencyMs: Date.now() - started,
        error: error instanceof Error ? error.message : String(error)
      }
    };
  }
}
