import { describe, expect, it } from "vitest";
import { loadGoldenProjectFixtures } from "../evals/helpers/case-bank.js";
import { socratesEvalCaseSchema, messageEvalCaseSchema } from "../evals/helpers/schemas.js";

describe("Part 4 eval schemas", () => {
  it("rejects unknown Socrates case fields", () => {
    const result = socratesEvalCaseSchema.safeParse({
      id: "bad",
      title: "Bad case",
      category: "current_truth",
      setup: { projectFixture: "project_alpha" },
      session: { pageContext: "brain_overview", selectedRefType: null, selectedRefId: null, viewerState: null, role: "manager" },
      query: "What is current?",
      expectations: {},
      unsupported: true
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid message-intelligence categories", () => {
    const result = messageEvalCaseSchema.safeParse({
      id: "bad",
      title: "Bad message case",
      category: "generic_summary",
      setup: { projectFixture: "project_alpha", messages: ["mi_info_status_update"] },
      expectations: {}
    });

    expect(result.success).toBe(false);
  });

  it("loads the five golden customer fixtures", async () => {
    const fixtures = await loadGoldenProjectFixtures();
    expect(fixtures.map((fixture) => fixture.id).sort()).toEqual([
      "ai_chatbot_product",
      "fintech_onboarding_app",
      "logistics_dispatch_app",
      "marketplace_mvp",
      "saas_admin_dashboard"
    ]);
  });
});
