import { describe, expect, it } from "vitest";
import { SocratesService } from "../src/modules/socrates/service.js";
import type { EvidenceCard } from "../src/lib/retrieval/evidence-pack.js";

const service = new SocratesService({} as any, {} as any, {} as any, {} as any, {} as any, {} as any) as any;

function card(sourceType: string, excerpt: string): EvidenceCard {
  return {
    evidenceId: `ev-${sourceType}`,
    sourceType,
    title: sourceType,
    excerpt,
    whySelected: "test",
    confidence: 0.82,
    sourcePrecedence: sourceType === "communication_message" ? "communication_evidence" : "accepted_truth",
    citationRef: { type: sourceType === "communication_message" ? "message" : "product_brain", id: "11111111-1111-1111-1111-111111111111" },
    trace: {}
  };
}

describe("Socrates deterministic current-truth wording", () => {
  it("does not label unaccepted communication evidence as current accepted understanding", () => {
    const answer = service.buildDeterministicEvalAnswerFromCards("What is current truth from the meeting?", "current_truth", [
      card("communication_message", "Sarah said weekly reporting sounded useful in the meeting.")
    ]);

    expect(answer.answer_md).toContain("Unaccepted source evidence, not current Product Brain truth:");
    expect(answer.answer_md).not.toContain("Current accepted understanding:");
  });

  it("keeps accepted truth wording when accepted Product Brain evidence is present", () => {
    const answer = service.buildDeterministicEvalAnswerFromCards("What is current truth?", "current_truth", [
      card("product_brain", "Managers get weekly exception reports.")
    ]);

    expect(answer.answer_md).toContain("Current accepted understanding:");
  });
});
