import type { AppEnv } from "../../config/env.js";
import { MockEmbeddingProvider, MockGenerationProvider, MockTranscriptionProvider } from "./mock.js";
import { OpenAiEmbeddingProvider } from "./openai-embeddings.js";
import { OpenAiGenerationProvider } from "./openai-generation.js";
import { OpenAiTranscriptionProvider } from "./openai-transcription.js";
import { generationProviderName, openAiEmbeddingsEnabled } from "./providers.js";
import { UnavailableEmbeddingProvider, UnavailableGenerationProvider, UnavailableTranscriptionProvider } from "./unavailable.js";

export function createGenerationProvider(env: AppEnv) {
  const provider = generationProviderName(env);
  return provider
    ? new OpenAiGenerationProvider(env, provider === "groq")
    : env.AUTH_MODE === "workspace" || env.NODE_ENV === "production"
      ? new UnavailableGenerationProvider()
      : new MockGenerationProvider();
}

export function createEmbeddingProvider(env: AppEnv) {
  if (openAiEmbeddingsEnabled(env)) {
    return new OpenAiEmbeddingProvider(env);
  }

  return env.GROQ_API_KEY || env.AUTH_MODE === "workspace" || env.NODE_ENV === "production" ? new UnavailableEmbeddingProvider() : new MockEmbeddingProvider();
}

export function createTranscriptionProvider(env: AppEnv) {
  const provider = generationProviderName(env);
  if (provider) return new OpenAiTranscriptionProvider(env, provider === "groq");

  return env.AUTH_MODE === "workspace" || env.NODE_ENV === "production" ? new UnavailableTranscriptionProvider() : new MockTranscriptionProvider();
}
