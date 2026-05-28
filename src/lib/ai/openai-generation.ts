import OpenAI from "openai";
import { z } from "zod";
import type { AppEnv } from "../../config/env.js";
import type { GenerationInput, GenerationProvider } from "./provider.js";

const DEFAULT_OPENAI_GENERATION_MODEL = "gpt-4o-mini";

export class OpenAiGenerationProvider implements GenerationProvider {
  private readonly client: OpenAI;

  constructor(private readonly env: AppEnv) {
    this.client = new OpenAI({ apiKey: env.OPENAI_API_KEY! });
  }

  async generateObject<TSchema extends z.ZodTypeAny>(input: GenerationInput<TSchema>) {
    try {
      const abortController = new AbortController();
      const timeout = input.timeoutMs
        ? setTimeout(() => abortController.abort(), input.timeoutMs)
        : null;
      const response = await this.client.chat.completions.create(
        {
          model: this.resolveModel(input.model),
          max_tokens: input.maxOutputTokens ?? 4000,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content: this.buildSystemPrompt(input.systemPrompt)
            },
            {
              role: "user",
              content: input.prompt
            }
          ]
        },
        { signal: abortController.signal }
      ).finally(() => {
        if (timeout) clearTimeout(timeout);
      });

      const text = response.choices[0]?.message?.content?.trim() ?? "";
      return input.schema.parse(JSON.parse(text));
    } catch {
      return input.schema.parse(input.fallback());
    }
  }

  private resolveModel(model: string | undefined) {
    if (model && !model.toLowerCase().includes("claude")) {
      return model;
    }

    return this.env.OPENAI_GENERATION_MODEL ?? DEFAULT_OPENAI_GENERATION_MODEL;
  }

  private buildSystemPrompt(systemPrompt: string | undefined) {
    const jsonInstruction = "Return valid JSON only. Do not include markdown fences, commentary, or omitted fields.";
    if (!systemPrompt) {
      return jsonInstruction;
    }
    if (/\bjson\b/i.test(systemPrompt)) {
      return systemPrompt;
    }
    return `${systemPrompt}\n\n${jsonInstruction}`;
  }
}
