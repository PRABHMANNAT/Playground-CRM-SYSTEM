import type { AppEnv } from "../../config/env.js";
import { MockEmbeddingProvider, MockGenerationProvider, MockTranscriptionProvider } from "./mock.js";
import { OpenAiEmbeddingProvider } from "./openai-embeddings.js";
import { OpenAiGenerationProvider } from "./openai-generation.js";
import { OpenAiTranscriptionProvider } from "./openai-transcription.js";
import { withSocratesOpenAiFallback } from "./socrates-fallback.js";
import { UnavailableEmbeddingProvider, UnavailableGenerationProvider, UnavailableTranscriptionProvider } from "./unavailable.js";

export function createGenerationProvider(env: AppEnv) {
  const primary = env.GROQ_API_KEY || env.OPENAI_API_KEY
    ? new OpenAiGenerationProvider(env, Boolean(env.GROQ_API_KEY))
    : env.AUTH_MODE === "workspace" || env.NODE_ENV === "production"
      ? new UnavailableGenerationProvider()
      : new MockGenerationProvider();
  return withSocratesOpenAiFallback(env, primary);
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
