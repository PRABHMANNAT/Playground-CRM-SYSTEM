import OpenAI from "openai";
import type { AppEnv } from "../../config/env.js";
import type { TranscriptionProvider } from "./provider.js";
import { AppError } from "../../app/errors.js";
import { GROQ_BASE_URL } from "./providers.js";

export class OpenAiTranscriptionProvider implements TranscriptionProvider {
  private readonly client: OpenAI;

  constructor(private readonly env: AppEnv, private readonly groq = false) {
    this.client = new OpenAI(groq
      ? { apiKey: env.GROQ_API_KEY!, baseURL: GROQ_BASE_URL, maxRetries: 0, timeout: 60_000 }
      : { apiKey: env.OPENAI_API_KEY });
  }

  async transcribeAudio(input: { fileName: string; contentType: string; buffer: Buffer }) {
    const file = new File([new Uint8Array(input.buffer)], input.fileName, { type: input.contentType });
    try {
      const response = await this.client.audio.transcriptions.create({
        file,
        model: this.groq ? this.env.GROQ_TRANSCRIPTION_MODEL : this.env.OPENAI_TRANSCRIPTION_MODEL,
        response_format: "json",
      });
      return { text: response.text.trim(), provider: this.groq ? "groq" : "openai" };
    } catch {
      throw new AppError(503, "Audio transcription failed. Check the provider connection and audio format.", "transcription_failed");
    }
  }
}
