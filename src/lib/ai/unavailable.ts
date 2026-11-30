import type { z } from "zod";
import { AppError } from "../../app/errors.js";
import type { EmbeddingProvider, GenerationInput, GenerationProvider, TranscriptionProvider } from "./provider.js";

export class UnavailableGenerationProvider implements GenerationProvider {
  async generateObject<TSchema extends z.ZodTypeAny>(_input: GenerationInput<TSchema>): Promise<z.infer<TSchema>> {
    throw new AppError(503, "Socrates is unavailable until an AI API key is connected.", "ai_unavailable");
  }
}
export class UnavailableEmbeddingProvider implements EmbeddingProvider {
  // Keep original content searchable lexically. Never store simulated vectors.
  async embedText(_input: string): Promise<number[]> { return []; }
}
export class UnavailableTranscriptionProvider implements TranscriptionProvider {
  async transcribeAudio(_input: { fileName: string; contentType: string; buffer: Buffer }): Promise<{ text: string; provider: string }> {
    throw new AppError(503, "Audio transcription requires a connected Groq or OpenAI API key.", "ai_unavailable");
  }
}
