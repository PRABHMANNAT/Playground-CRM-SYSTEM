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

describe("OpenAI generation provider", () => {
  beforeEach(() => {
    openAiMocks.create.mockReset();
  });

  it("uses OpenAI for generation when Anthropic is not configured", () => {
    const provider = createGenerationProvider({
      OPENAI_API_KEY: "sk-test-openai-key",
      OPENAI_GENERATION_MODEL: "gpt-4o-mini"
    } as any);

    expect(provider).toBeInstanceOf(OpenAiGenerationProvider);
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
      model: "claude-3-7-sonnet-latest",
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
