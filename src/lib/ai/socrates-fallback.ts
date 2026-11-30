import type { z } from "zod";
import type { AppEnv } from "../../config/env.js";
import { OpenAiGenerationProvider } from "./openai-generation.js";
import type { GenerationInput, GenerationProvider } from "./provider.js";
import { DEFAULT_SOCRATES_OPENAI_MODEL } from "./providers.js";

const answerTasks = new Set([
  "socrates_answer",
  "socrates_beta_project_memory_answer",
  "socrates_beta_vscode_ide_context_answer",
]);

export function withSocratesOpenAiFallback(env: AppEnv, primary: GenerationProvider): GenerationProvider {
  const key = env.SOCRATES_OPENAI_API_KEY || env.OPENAI_API_KEY;
  if (!key) return primary;
  const backup = new OpenAiGenerationProvider({ ...env, OPENAI_API_KEY: key }, false, true);

  return {
    async generateObject<TSchema extends z.ZodTypeAny>(input: GenerationInput<TSchema>): Promise<z.infer<TSchema>> {
      if (!input.task || !answerTasks.has(input.task)) return primary.generateObject(input);
      input.signal?.throwIfAborted();
      const timeoutMs = input.timeoutMs ?? env.SOCRATES_GENERATION_TIMEOUT_MS;
      const backupInput = { ...input, model: env.SOCRATES_OPENAI_MODEL ?? DEFAULT_SOCRATES_OPENAI_MODEL };
      if (!env.GROQ_API_KEY) return backup.generateObject({ ...backupInput, timeoutMs });
      if (env.SOCRATES_ENABLE_MODEL_FALLBACK === false) return primary.generateObject(input);

      // Hold tentative output until it succeeds, so failover never joins two answers.
      const deadline = performance.now() + timeoutMs;
      const primaryTimeout = Math.min(env.SOCRATES_GROQ_TIMEOUT_MS, Math.max(1, Math.floor(timeoutMs / 2)));
      try {
        return await primary.generateObject({ ...input, onAnswerDelta: undefined, timeoutMs: primaryTimeout });
      } catch (error) {
        input.signal?.throwIfAborted();
        const remaining = Math.floor(deadline - performance.now());
        if (remaining < 1) throw error;
        return backup.generateObject({ ...backupInput, onAnswerDelta: undefined, timeoutMs: remaining });
      }
    },
  };
}
