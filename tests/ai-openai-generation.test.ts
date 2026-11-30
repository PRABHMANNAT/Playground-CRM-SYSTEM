import { z } from "zod";
import { beforeEach, describe, expect, it, vi } from "vitest";

const openAiMocks = vi.hoisted(() => ({
  create: vi.fn()
}));

vi.mock("openai", () => ({
  default: vi.fn(() => ({
    chat: {
      completions: {
        create: openAiMocks.create
      }
    }
  }))
}));

import { createGenerationProvider } from "../src/lib/ai/index.js";
import { OpenAiGenerationProvider } from "../src/lib/ai/openai-generation.js";
import { aiConnectionStatus } from "../src/lib/ai/providers.js";
import type { AppEnv } from "../src/config/env.js";

describe("OpenAI generation provider", () => {
  beforeEach(() => {
    openAiMocks.create.mockReset();
  });

  it("uses the configured OpenAI model for other generation tasks", async () => {
    openAiMocks.create.mockResolvedValueOnce({
      choices: [{ message: { content: JSON.stringify({ answer: "OpenAI answer" }) } }],
    });
    const provider = createGenerationProvider({
      OPENAI_API_KEY: "sk-test-openai-key",
      OPENAI_GENERATION_MODEL: "gpt-4o-mini"
    } as any);

    await expect(provider.generateObject({
      task: "team_chat_question",
      prompt: "Use supplied context.",
      schema: z.object({ answer: z.string() }),
      fallback: () => ({ answer: "" }),
    })).resolves.toEqual({ answer: "OpenAI answer" });
    expect(openAiMocks.create.mock.calls[0][0].model).toBe("gpt-4o-mini");
  });

  it("requests JSON output from the configured cheap OpenAI model", async () => {
    openAiMocks.create.mockResolvedValueOnce({
      choices: [{ message: { content: JSON.stringify({ answer: "from openai" }) } }]
    });
    const provider = new OpenAiGenerationProvider({
      OPENAI_API_KEY: "sk-test-openai-key",
      OPENAI_GENERATION_MODEL: "gpt-4o-mini"
    } as any);

    const result = await provider.generateObject({
      prompt: "Return an answer as JSON.",
      systemPrompt: "Return valid JSON only.",
      schema: z.object({ answer: z.string() }),
      model: "gpt-4o-mini",
      maxOutputTokens: 120,
      fallback: () => ({ answer: "fallback" })
    });

    expect(result).toEqual({ answer: "from openai" });
    expect(openAiMocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        model: "gpt-4o-mini",
        max_tokens: 120,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "Return valid JSON only." },
          { role: "user", content: "Return an answer as JSON." }
        ]
      }),
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
  });

  it("falls back when OpenAI returns malformed JSON", async () => {
    openAiMocks.create.mockResolvedValueOnce({
      choices: [{ message: { content: "not json" } }]
    });
    const provider = new OpenAiGenerationProvider({
      OPENAI_API_KEY: "sk-test-openai-key",
      OPENAI_GENERATION_MODEL: "gpt-4o-mini"
    } as any);

    await expect(
      provider.generateObject({
        prompt: "Return JSON.",
        schema: z.object({ answer: z.string() }),
        fallback: () => ({ answer: "fallback" })
      })
    ).resolves.toEqual({ answer: "fallback" });
  });

  it("keeps the required JSON instruction when callers provide a custom system prompt", async () => {
    openAiMocks.create.mockResolvedValueOnce({
      choices: [{ message: { content: JSON.stringify({ answer: "from custom prompt" }) } }]
    });
    const provider = new OpenAiGenerationProvider({
      OPENAI_API_KEY: "sk-test-openai-key",
      OPENAI_GENERATION_MODEL: "gpt-4o-mini"
    } as any);

    await provider.generateObject({
      prompt: "Question and evidence.",
      systemPrompt: "Answer only from uploaded document evidence.",
      schema: z.object({ answer: z.string() }),
      fallback: () => ({ answer: "fallback" })
    });

    const request = openAiMocks.create.mock.calls[0]?.[0];
    expect(request.messages[0].content).toContain("Answer only from uploaded document evidence.");
    expect(request.messages[0].content).toMatch(/JSON/i);
  });
});

const failoverEnv = {
  AUTH_MODE: "required",
  GROQ_API_KEY: "test-groq",
  GROQ_GENERATION_MODEL: "openai/gpt-oss-20b",
  SOCRATES_OPENAI_API_KEY: "test-openai",
  SOCRATES_GROQ_TIMEOUT_MS: 1000,
  SOCRATES_GENERATION_TIMEOUT_MS: 5000,
} as AppEnv;
const question = {
  task: "socrates_answer",
  prompt: "Use supplied evidence.",
  schema: z.object({ answer_md: z.string() }),
  model: "openai/gpt-oss-20b",
  fallback: () => ({ answer_md: "evidence only" }),
};
const completion = (answer: string) => ({
  choices: [{ message: { content: JSON.stringify({ answer_md: answer }) } }],
});

describe("Socrates provider failover", () => {
  beforeEach(() => {
    openAiMocks.create.mockReset();
  });

  it("uses Groq only when it answers successfully", async () => {
    openAiMocks.create.mockResolvedValueOnce(completion("Groq answer"));
    const provider = createGenerationProvider(failoverEnv);
    await expect(provider.generateObject(question)).resolves.toEqual({ answer_md: "Groq answer" });
    expect(openAiMocks.create).toHaveBeenCalledTimes(1);
    expect(openAiMocks.create.mock.calls[0][0].model).toBe("openai/gpt-oss-20b");
  });

  it("uses the OpenAI model on rate limits and reports the provider that answered", async () => {
    openAiMocks.create
      .mockRejectedValueOnce(Object.assign(new Error("rate limited"), { status: 429 }))
      .mockResolvedValueOnce(completion("OpenAI answer"));
    const onGenerated = vi.fn();
    const provider = createGenerationProvider(failoverEnv);
    await expect(provider.generateObject({ ...question, onGenerated })).resolves.toEqual({ answer_md: "OpenAI answer" });
    expect(openAiMocks.create.mock.calls.map(([request]) => request.model))
      .toEqual(["openai/gpt-oss-20b", "gpt-6-luna"]);
    expect(openAiMocks.create.mock.calls[1][0]).toMatchObject({ max_completion_tokens: 4768, reasoning_effort: "low" });
    expect(onGenerated).toHaveBeenCalledExactlyOnceWith({ provider: "openai", model: "gpt-6-luna" });
  });

  it("starts with OpenAI when Groq has no key", async () => {
    openAiMocks.create.mockResolvedValueOnce(completion("OpenAI answer"));
    const env = { ...failoverEnv, GROQ_API_KEY: undefined };
    expect(aiConnectionStatus(env)).toMatchObject({ available: true, provider: "openai", embeddings: false });
    const provider = createGenerationProvider(env);
    await expect(provider.generateObject(question)).resolves.toEqual({ answer_md: "OpenAI answer" });
    expect(openAiMocks.create).toHaveBeenCalledTimes(1);
    expect(openAiMocks.create.mock.calls[0][0].model).toBe("gpt-6-luna");
  });

  it("supports an existing standard OpenAI key as the backup", async () => {
    openAiMocks.create.mockRejectedValueOnce(new Error("unavailable")).mockResolvedValueOnce(completion("OpenAI answer"));
    const provider = createGenerationProvider({
      ...failoverEnv, SOCRATES_OPENAI_API_KEY: undefined, OPENAI_API_KEY: "test-standard-openai",
    });
    await expect(provider.generateObject(question)).resolves.toEqual({ answer_md: "OpenAI answer" });
    expect(openAiMocks.create).toHaveBeenCalledTimes(2);
  });

  it("aborts a slow Groq attempt before starting OpenAI and avoids partial output", async () => {
    vi.useFakeTimers();
    try {
      openAiMocks.create.mockImplementationOnce((_request, { signal }) => new Promise((_resolve, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason), { once: true });
      })).mockResolvedValueOnce(completion("OpenAI answer"));
      const onAnswerDelta = vi.fn();
      const answer = createGenerationProvider(failoverEnv).generateObject({ ...question, onAnswerDelta });
      const groqSignal = openAiMocks.create.mock.calls[0][1].signal;
      await vi.advanceTimersByTimeAsync(1000);
      expect(groqSignal.aborted).toBe(true);
      await expect(answer).resolves.toEqual({ answer_md: "OpenAI answer" });
      expect(onAnswerDelta).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not start OpenAI if the user cancelled", async () => {
    const controller = new AbortController();
    openAiMocks.create.mockImplementationOnce((_request, { signal }) => new Promise((_resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    }));
    const answer = createGenerationProvider(failoverEnv).generateObject({ ...question, signal: controller.signal });
    controller.abort();
    await expect(answer).rejects.toMatchObject({ name: "AbortError" });
    expect(openAiMocks.create).toHaveBeenCalledTimes(1);
  });

  it("leaves other AI tasks on their existing provider", async () => {
    openAiMocks.create.mockRejectedValueOnce(new Error("unavailable"));
    const provider = createGenerationProvider(failoverEnv);
    await expect(provider.generateObject({ ...question, task: "team_chat_question" })).rejects.toMatchObject({ code: "ai_request_failed" });
    expect(openAiMocks.create).toHaveBeenCalledTimes(1);
  });

  it("reports both attempts failing so Socrates can use evidence-only mode", async () => {
    openAiMocks.create.mockRejectedValue(new Error("unavailable"));
    const provider = createGenerationProvider(failoverEnv);
    await expect(provider.generateObject(question)).rejects.toMatchObject({ code: "ai_request_failed" });
    expect(openAiMocks.create).toHaveBeenCalledTimes(2);
  });
});
