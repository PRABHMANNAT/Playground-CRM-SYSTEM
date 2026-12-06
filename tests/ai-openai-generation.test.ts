import { z } from "zod";
import { beforeEach, describe, expect, it, vi } from "vitest";

const openAiMocks = vi.hoisted(() => ({
  create: vi.fn(),
  embed: vi.fn(),
  transcribe: vi.fn()
}));

vi.mock("openai", () => ({
  default: vi.fn(() => ({
    embeddings: { create: openAiMocks.embed },
    audio: { transcriptions: { create: openAiMocks.transcribe } },
    chat: {
      completions: {
        create: openAiMocks.create
      }
    }
  }))
}));

import { createEmbeddingProvider, createGenerationProvider, createTranscriptionProvider } from "../src/lib/ai/index.js";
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
      AI_PROVIDER: "openai",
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

const providerEnv = {
  NODE_ENV: "production",
  AUTH_MODE: "required",
  GROQ_API_KEY: "test-groq",
  GROQ_GENERATION_MODEL: "openai/gpt-oss-20b",
  GROQ_TRANSCRIPTION_MODEL: "whisper-large-v3-turbo",
  OPENAI_API_KEY: "test-openai",
  OPENAI_GENERATION_MODEL: "gpt-4o-mini",
  OPENAI_EMBEDDING_MODEL: "text-embedding-3-small",
  OPENAI_TRANSCRIPTION_MODEL: "gpt-4o-mini-transcribe"
} as AppEnv;

const question = {
  task: "socrates_answer",
  prompt: "Use supplied evidence.",
  schema: z.object({ answer_md: z.string() }),
  fallback: () => ({ answer_md: "evidence only" }),
};
const sampleAudio = { fileName: "sample.wav", contentType: "audio/wav", buffer: Buffer.from("sample") };

describe("Explicit AI provider selection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    openAiMocks.create.mockReset();
  });

  it("defaults to Groq for text and audio when both keys exist", async () => {
    openAiMocks.create.mockResolvedValueOnce({ choices: [{ message: { content: '{"answer_md":"Groq answer"}' } }] });
    openAiMocks.transcribe.mockResolvedValueOnce({ text: "Groq transcript" });
    await expect(createGenerationProvider(providerEnv).generateObject(question)).resolves.toEqual({ answer_md: "Groq answer" });
    expect(openAiMocks.create.mock.calls[0][0].model).toBe("openai/gpt-oss-20b");
    await expect(createTranscriptionProvider(providerEnv).transcribeAudio(sampleAudio))
      .resolves.toEqual({ text: "Groq transcript", provider: "groq" });
    expect(openAiMocks.transcribe.mock.calls[0][0].model).toBe("whisper-large-v3-turbo");
    await expect(createEmbeddingProvider(providerEnv).embedText("sample")).resolves.toEqual([]);
    expect(openAiMocks.embed).not.toHaveBeenCalled();
  });

  it.each([429, 503])("uses no paid fallback when Groq returns %s", async status => {
    openAiMocks.create.mockRejectedValueOnce(Object.assign(new Error("provider unavailable"), { status }));
    openAiMocks.transcribe.mockRejectedValueOnce(Object.assign(new Error("provider unavailable"), { status }));
    await expect(createGenerationProvider(providerEnv).generateObject(question)).rejects.toMatchObject({ code: "ai_request_failed" });
    await expect(createTranscriptionProvider(providerEnv).transcribeAudio(sampleAudio)).rejects.toMatchObject({ code: "transcription_failed" });
    expect(openAiMocks.create).toHaveBeenCalledTimes(1);
    expect(openAiMocks.transcribe).toHaveBeenCalledTimes(1);
  });

  it("ignores an OpenAI key alone for all three capabilities", async () => {
    const env = { ...providerEnv, GROQ_API_KEY: undefined };
    expect(aiConnectionStatus(env)).toMatchObject({ available: false, provider: null, embeddings: false });
    await expect(createGenerationProvider(env).generateObject(question)).rejects.toMatchObject({ code: "ai_unavailable" });
    await expect(createTranscriptionProvider(env).transcribeAudio(sampleAudio)).rejects.toMatchObject({ code: "ai_unavailable" });
    await expect(createEmbeddingProvider(env).embedText("sample")).resolves.toEqual([]);
    expect(openAiMocks.create).not.toHaveBeenCalled();
    expect(openAiMocks.transcribe).not.toHaveBeenCalled();
    expect(openAiMocks.embed).not.toHaveBeenCalled();
  });

  it("supports separate OpenAI opt-ins for text and audio, and for embeddings", async () => {
    const env = { ...providerEnv, AI_PROVIDER: "openai" as const };
    openAiMocks.create.mockResolvedValueOnce({ choices: [{ message: { content: '{"answer_md":"OpenAI answer"}' } }] });
    openAiMocks.transcribe.mockResolvedValueOnce({ text: "OpenAI transcript" });
    await expect(createGenerationProvider(env).generateObject(question)).resolves.toEqual({ answer_md: "OpenAI answer" });
    expect(openAiMocks.create.mock.calls[0][0].model).toBe("gpt-4o-mini");
    await expect(createTranscriptionProvider(env).transcribeAudio(sampleAudio)).resolves.toMatchObject({ provider: "openai" });
    await expect(createEmbeddingProvider(env).embedText("sample")).resolves.toEqual([]);
    openAiMocks.embed.mockResolvedValueOnce({ data: [{ embedding: [0.2] }] });
    await expect(createEmbeddingProvider({ ...providerEnv, OPENAI_EMBEDDINGS_ENABLED: true }).embedText("sample")).resolves.toEqual([0.2]);
    expect(openAiMocks.embed).toHaveBeenCalledTimes(1);
  });
});
