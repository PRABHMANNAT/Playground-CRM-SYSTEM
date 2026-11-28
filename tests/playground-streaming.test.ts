import { describe, it, expect, vi } from "vitest";
import { z } from "zod";
import type { AppEnv } from "../src/config/env.js";
const create = vi.hoisted(() => vi.fn());
vi.mock("openai", () => ({ default: class { chat = { completions: { create } }; } }));
import { OpenAiGenerationProvider } from "../src/lib/ai/openai-generation.js";
import { UnavailableGenerationProvider, UnavailableEmbeddingProvider, UnavailableTranscriptionProvider } from "../src/lib/ai/unavailable.js";
const schema = z.object({ answer_md: z.string(), citations: z.array(z.string()) });
describe("Socrates provider streaming", () => {
  it("streams real provider deltas and still validates the final object", async () => {
    create.mockResolvedValueOnce((async function* () { for (const content of ['{"answer_md":"Hello', '\\nteam",', '"citations":[]}']) yield { choices: [{ delta: { content } }] }; })());
    const onAnswerDelta = vi.fn(); const provider = new OpenAiGenerationProvider({ OPENAI_API_KEY: "unused-test-placeholder" } as AppEnv);
    const result = await provider.generateObject({ prompt: "Test", schema, onAnswerDelta, fallback: () => ({ answer_md: "Unavailable", citations: [] }) });
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ stream: true, response_format: { type: "json_object" } }), expect.anything());
    expect(onAnswerDelta.mock.calls.map((c) => c[0]).join("")).toBe("Hello\nteam"); expect(result).toEqual({ answer_md: "Hello\nteam", citations: [] });
  });
  it("replaces an invalid streamed draft with the established safe fallback", async () => {
    create.mockResolvedValueOnce((async function* () { yield { choices: [{ delta: { content: '{"answer_md":"Unvalidated","citations":"invalid"}' } }] }; })());
    const provider = new OpenAiGenerationProvider({ OPENAI_API_KEY: "unused-test-placeholder" } as AppEnv);
    const result = await provider.generateObject({ prompt: "Test", schema, onAnswerDelta: () => {}, fallback: () => ({ answer_md: "Generation unavailable", citations: [] }) });
    expect(result.answer_md).toBe("Generation unavailable");
  });
  it("reports live workspace API failures without inventing a fallback answer", async () => {
    create.mockRejectedValueOnce(new Error("Provider unavailable"));
    const provider = new OpenAiGenerationProvider({ AUTH_MODE: "workspace", OPENAI_API_KEY: "unused-test-placeholder" } as AppEnv);
    const fallback = vi.fn(() => ({ answer_md: "Fake answer", citations: [] }));
    await expect(provider.generateObject({ prompt: "Test", schema, fallback })).rejects.toMatchObject({ statusCode: 503, code: "ai_request_failed" });
    expect(fallback).not.toHaveBeenCalled();
  });
  it("keeps missing AI connections explicit and never produces simulated vectors or transcripts", async () => {
    const fallback = vi.fn(() => ({ answer_md: "Fake answer", citations: [] }));
    await expect(new UnavailableGenerationProvider().generateObject({ prompt: "Test", schema, fallback })).rejects.toMatchObject({ statusCode: 503 });
    expect(await new UnavailableEmbeddingProvider().embedText("Original company note")).toEqual([]);
    await expect(new UnavailableTranscriptionProvider().transcribeAudio({ fileName: "test.wav", contentType: "audio/wav", buffer: Buffer.alloc(0) })).rejects.toMatchObject({ statusCode: 503 });
    expect(fallback).not.toHaveBeenCalled();
  });
});
