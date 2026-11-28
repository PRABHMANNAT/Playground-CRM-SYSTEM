import OpenAI from "openai";
import type { AppEnv } from "../../config/env.js";
import type { EmbeddingProvider } from "./provider.js";
import { AppError } from "../../app/errors.js";

const EMBEDDING_DIMENSIONS = 1536;

export class OpenAiEmbeddingProvider implements EmbeddingProvider {
  private readonly client: OpenAI;

  constructor(private readonly env: AppEnv) {
    this.client = new OpenAI({ apiKey: env.OPENAI_API_KEY });
  }

  async embedText(input: string) {
    try {
      const response = await this.client.embeddings.create({
        model: this.env.OPENAI_EMBEDDING_MODEL,
        input
      });

      return response.data[0]?.embedding ?? [];
    } catch {
      if (this.env.AUTH_MODE === "workspace" || this.env.NODE_ENV === "production") throw new AppError(503, "Could not index this content with OpenAI. The original content is stored; retry indexing when the connection is available.", "ai_embedding_unavailable");
      return Array.from(
        { length: EMBEDDING_DIMENSIONS },
        (_, index) => ((input.charCodeAt(index % Math.max(input.length, 1)) || 7) % 11) / 11
      );
    }
  }
}
