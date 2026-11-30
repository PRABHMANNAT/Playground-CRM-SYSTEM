import { z } from "zod";

export interface GenerationInput<TSchema extends z.ZodTypeAny> {
  prompt: string;
  onAnswerDelta?: (text: string) => void;
  onGenerated?: (usage: { provider: "groq" | "openai"; model: string }) => void;
  signal?: AbortSignal;
  schema: TSchema;
  systemPrompt?: string;
  fallback: () => z.infer<TSchema>;
  model?: string;
  maxOutputTokens?: number;
  timeoutMs?: number;
  task?: string;
  telemetry?: Record<string, unknown>;
}

export interface GenerationProvider {
  generateObject<TSchema extends z.ZodTypeAny>(input: GenerationInput<TSchema>): Promise<z.infer<TSchema>>;
}

export interface EmbeddingProvider {
  embedText(input: string): Promise<number[]>;
}

export interface TranscriptionProvider {
  transcribeAudio(input: {
    fileName: string;
    contentType: string;
    buffer: Buffer;
  }): Promise<{
    text: string;
    provider: string;
  }>;
}
