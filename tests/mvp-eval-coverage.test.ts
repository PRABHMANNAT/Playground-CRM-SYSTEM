import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { socratesEvalCaseSchema } from "../evals/helpers/schemas.js";

const MVP_MINIMUMS = {
  mvp_generated_prd_srs_quality: 8,
  mvp_manual_context_retrieval: 8,
  mvp_image_caption_retrieval: 8,
  mvp_coding_requirements_extraction: 10,
  mvp_mermaid_diagram_safety: 10,
  mvp_responsibility_task_qa: 8,
  mvp_socrates_action_suggestions: 10,
  mvp_fireflies_transcript_retrieval: 8,
  mvp_provider_gating: 5,
  mvp_low_evidence_honesty: 10
} as const;

type MvpCategory = keyof typeof MVP_MINIMUMS;

function readJsonl(filePath: string) {
  return readFileSync(filePath, "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => socratesEvalCaseSchema.parse(JSON.parse(line)));
}

describe("MVP Socrates eval coverage", () => {
  it("meets minimum case counts and keeps case ids unique", () => {
    const evalDir = path.resolve(process.cwd(), "evals", "socrates");
    const cases = readdirSync(evalDir)
      .filter((fileName) => fileName.startsWith("mvp_") && fileName.endsWith(".jsonl"))
      .flatMap((fileName) => readJsonl(path.join(evalDir, fileName)));
    const ids = new Set<string>();
    const counts = new Map<MvpCategory, number>();

    for (const testCase of cases) {
      expect(ids.has(testCase.id), `duplicate eval id ${testCase.id}`).toBe(false);
      ids.add(testCase.id);
      expect(testCase.title).toBeTruthy();
      expect(testCase.query).toBeTruthy();
      expect(testCase.setup).toBeTruthy();
      expect(testCase.expectations).toBeTruthy();
      if (testCase.category in MVP_MINIMUMS) {
        const category = testCase.category as MvpCategory;
        counts.set(category, (counts.get(category) ?? 0) + 1);
      }
    }

    for (const [category, minimum] of Object.entries(MVP_MINIMUMS) as Array<[MvpCategory, number]>) {
      expect(counts.get(category) ?? 0, `${category} case count`).toBeGreaterThanOrEqual(minimum);
    }
  });

  it("keeps every MVP eval file wired into the Socrates runner", () => {
    const runner = readFileSync(path.resolve(process.cwd(), "scripts", "run-socrates-evals.ts"), "utf8");

    for (const category of Object.keys(MVP_MINIMUMS)) {
      expect(runner).toContain(`${category}.jsonl`);
    }
  });
});
