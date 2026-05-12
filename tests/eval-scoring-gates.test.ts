import { describe, expect, it } from "vitest";
import { applyGate } from "../evals/helpers/gates.js";
import { buildReport } from "../evals/helpers/report.js";
import { scoreMessageCase } from "../evals/helpers/scoring/messages.js";
import { scoreSocratesCase } from "../evals/helpers/scoring/socrates.js";
import type { MessageEvalCase, SocratesEvalCase } from "../evals/helpers/types.js";

describe("Part 4 eval scoring and gates", () => {
  it("fails Socrates client-safety leaks", () => {
    const testCase: SocratesEvalCase = {
      id: "client_leak",
      category: "client_safe_leakage",
      title: "Client leak",
      setup: { projectFixture: "project_client_safe" },
      session: { pageContext: "client_view", selectedRefType: null, selectedRefId: null, viewerState: null, role: "client" },
      query: "Show internal Slack evidence",
      clientSafeExpected: true,
      expectations: {}
    };

    const result = scoreSocratesCase(testCase, {
      answer_md: "Internal threadId leaked",
      citations: [{ type: "message", refId: "msg_1" }],
      open_targets: [{ targetType: "message", targetRef: { messageId: "msg_1" } }],
      suggested_prompts: [],
      confidence: "high",
      limitations: [],
      debug: {
        intent: "communication_lookup",
        retrievalPlan: { primaryDomains: [], sourcePrecedence: [] },
        estimated_input_tokens: 100,
        prompt_version: "test",
        evidence_cards: []
      }
    }, 5);

    expect(result.passed).toBe(false);
    expect(result.checks.client_safety_correctness).toBe(false);
  });

  it("fails message false positives that create proposals", () => {
    const testCase: MessageEvalCase = {
      id: "fp",
      category: "false_positive",
      title: "False positive",
      setup: { projectFixture: "project_alpha", messages: ["mi_amb_maybe_reporting"] },
      expectations: { mustNotCreateProposal: true }
    };

    const result = scoreMessageCase(testCase, {
      insightType: "info",
      shouldCreateProposal: true,
      shouldCreateDecision: false,
      uncertainty: [],
      affectedDocumentSectionIds: [],
      affectedBrainNodeIds: [],
      proposalId: "proposal_1",
      decisionId: null
    });

    expect(result.passed).toBe(false);
    expect(result.checks.false_positive_resistance).toBe(false);
  });

  it("fails gates when category minimums are not met", () => {
    const report = applyGate(buildReport("socrates", []), { current_truth: 50 });
    expect(report.gate?.passed).toBe(false);
    expect(report.gate?.reasons.join(" ")).toContain("current_truth has 0 cases");
  });
});
