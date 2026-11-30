import { jsonStringPrefix } from "./json-stream.js";
import OpenAI from "openai";
import { z } from "zod";
import type { AppEnv } from "../../config/env.js";
import type { GenerationInput, GenerationProvider } from "./provider.js";
import { AppError } from "../../app/errors.js";
import { GROQ_BASE_URL } from "./providers.js";

const DEFAULT_OPENAI_GENERATION_MODEL = "gpt-4o-mini";

export class OpenAiGenerationProvider implements GenerationProvider {
  private readonly client: OpenAI;

  constructor(
    private readonly env: AppEnv,
    private readonly groq = false,
    private readonly strict = false,
  ) {
    this.client = new OpenAI(groq
      ? { apiKey: env.GROQ_API_KEY!, baseURL: GROQ_BASE_URL, maxRetries: 0 }
      : { apiKey: env.OPENAI_API_KEY!, ...(strict ? { maxRetries: 0 } : {}) });
  }

  async generateObject<TSchema extends z.ZodTypeAny>(input: GenerationInput<TSchema>) {
    try {
      const abortController = new AbortController();
      const timeoutMs = input.timeoutMs ?? (this.groq ? 30_000 : undefined);
      const timeout = timeoutMs
        ? setTimeout(() => abortController.abort(), timeoutMs)
        : null;
      const onAbort = () => abortController.abort();
      input.signal?.addEventListener("abort", onAbort, { once: true });
      if (input.signal?.aborted) abortController.abort();
      try {
        const model = this.resolveModel(input.model);
        const outputTokens = input.maxOutputTokens ?? 4000;
        const reasoning = this.groq || (this.strict && /^gpt-[56](?:[.-]|$)/.test(model));
        const tokenParameters = reasoning
          ? { max_completion_tokens: outputTokens + 768, reasoning_effort: "low" as const }
          : this.strict ? { max_completion_tokens: outputTokens } : { max_tokens: outputTokens };
        const request = {
          model,
          ...tokenParameters,
          response_format: { type: "json_object" as const },
          messages: [{ role: "system" as const, content: this.buildSystemPrompt(input.systemPrompt) }, { role: "user" as const, content: input.prompt }]
        };
        let text = "";
        if (input.onAnswerDelta) {
          const stream = await this.client.chat.completions.create({ ...request, stream: true }, { signal: abortController.signal });
          let emitted = "";
          for await (const chunk of stream) {
            text += chunk.choices[0]?.delta?.content ?? "";
            const prefix = jsonStringPrefix(text, "answer_md");
            if (prefix.length > emitted.length) { input.onAnswerDelta(prefix.slice(emitted.length)); emitted = prefix; }
          }
        } else {
          const response = await this.client.chat.completions.create(request, { signal: abortController.signal });
          text = response.choices[0]?.message?.content?.trim() ?? "";
        }
        const result = input.schema.parse(JSON.parse(text));
        input.onGenerated?.({ provider: this.groq ? "groq" : "openai", model: request.model });
        return result;
      } finally {
        if (timeout) clearTimeout(timeout);
        input.signal?.removeEventListener("abort", onAbort);
      }
    } catch (error) {
      if (input.signal?.aborted) throw error;
      if (this.groq || this.strict || this.env.AUTH_MODE === "workspace" || this.env.NODE_ENV === "production") {
        throw new AppError(503, "Socrates could not complete the AI request. Check the API connection and try again.", "ai_request_failed");
      }
      return input.schema.parse(input.fallback());
    }
  }

  private resolveModel(model: string | undefined) {
    if (this.groq) return this.env.GROQ_GENERATION_MODEL;
    if (model && model !== "deterministic" && !model.toLowerCase().includes("claude")) {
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
