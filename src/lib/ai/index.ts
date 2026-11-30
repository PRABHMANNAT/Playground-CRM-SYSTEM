import type { AppEnv } from "../../config/env.js";
import { MockEmbeddingProvider, MockGenerationProvider, MockTranscriptionProvider } from "./mock.js";
import { OpenAiEmbeddingProvider } from "./openai-embeddings.js";
import { OpenAiGenerationProvider } from "./openai-generation.js";
import { OpenAiTranscriptionProvider } from "./openai-transcription.js";
import { UnavailableEmbeddingProvider, UnavailableGenerationProvider, UnavailableTranscriptionProvider } from "./unavailable.js";

export function createGenerationProvider(env: AppEnv) {
  if (env.GROQ_API_KEY) return new OpenAiGenerationProvider(env, true);
  if (env.OPENAI_API_KEY) {
    return new OpenAiGenerationProvider(env);
  }

  return env.AUTH_MODE === "workspace" || env.NODE_ENV === "production" ? new UnavailableGenerationProvider() : new MockGenerationProvider();
}

export function createEmbeddingProvider(env: AppEnv) {
  if (env.OPENAI_API_KEY) {
    return new OpenAiEmbeddingProvider(env);
  }

  return env.GROQ_API_KEY || env.AUTH_MODE === "workspace" || env.NODE_ENV === "production" ? new UnavailableEmbeddingProvider() : new MockEmbeddingProvider();
}

export function createTranscriptionProvider(env: AppEnv) {
  if (env.GROQ_API_KEY) return new OpenAiTranscriptionProvider(env, true);
  if (env.OPENAI_API_KEY) {
    return new OpenAiTranscriptionProvider(env);
  }

  return env.AUTH_MODE === "workspace" || env.NODE_ENV === "production" ? new UnavailableTranscriptionProvider() : new MockTranscriptionProvider();
}
