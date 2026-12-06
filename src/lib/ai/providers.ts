export const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
export const GROQ_GENERATION_MODELS = ["openai/gpt-oss-20b", "openai/gpt-oss-120b"] as const;
export const DEFAULT_GROQ_GENERATION_MODEL = GROQ_GENERATION_MODELS[0];
export const DEFAULT_GROQ_TRANSCRIPTION_MODEL = "whisper-large-v3-turbo";
export type ProviderCredentials = {
  AI_PROVIDER?: "groq" | "openai";
  GROQ_API_KEY?: string;
  OPENAI_API_KEY?: string;
  OPENAI_EMBEDDINGS_ENABLED?: boolean;
};

export function generationProviderName(env: ProviderCredentials) {
  if (env.AI_PROVIDER === "openai") return env.OPENAI_API_KEY ? "openai" : null;
  return env.GROQ_API_KEY ? "groq" : null;
}

export function openAiEmbeddingsEnabled(env: ProviderCredentials) {
  return env.OPENAI_EMBEDDINGS_ENABLED === true && Boolean(env.OPENAI_API_KEY);
}

export function aiConnectionStatus(env: ProviderCredentials) {
  const provider = socratesGenerationProviderName(env);
  return {
    available: provider !== null,
    provider,
    embeddings: openAiEmbeddingsEnabled(env),
    reason: provider ? null : "Connect an API key for the selected AI provider to enable Socrates.",
  };
}

export const socratesGenerationProviderName = generationProviderName;
