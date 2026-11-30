export const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
export const GROQ_GENERATION_MODELS = ["openai/gpt-oss-20b", "openai/gpt-oss-120b"] as const;
export const DEFAULT_GROQ_GENERATION_MODEL = GROQ_GENERATION_MODELS[0];
export const DEFAULT_GROQ_TRANSCRIPTION_MODEL = "whisper-large-v3-turbo";
export const DEFAULT_SOCRATES_OPENAI_MODEL = "gpt-6-luna";

type ProviderCredentials = { GROQ_API_KEY?: string; OPENAI_API_KEY?: string; SOCRATES_OPENAI_API_KEY?: string };

export function generationProviderName(env: ProviderCredentials) {
  if (env.GROQ_API_KEY) return "groq";
  if (env.OPENAI_API_KEY) return "openai";
  return null;
}

export function aiConnectionStatus(env: ProviderCredentials) {
  const provider = socratesGenerationProviderName(env);
  return {
    available: provider !== null,
    provider,
    embeddings: Boolean(env.OPENAI_API_KEY),
    reason: provider ? null : "Connect a Groq or OpenAI API key to enable Socrates.",
  };
}

export function socratesGenerationProviderName(env: ProviderCredentials) {
  return generationProviderName(env) ?? (env.SOCRATES_OPENAI_API_KEY ? "openai" : null);
}
