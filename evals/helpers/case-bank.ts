import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { MessageEvalCase, SocratesEvalCase } from "./types.js";
import { goldenProjectFixtureSchema } from "./schemas.js";

type GoldenProject = {
  id: string;
  title: string;
  mappedProjectFixture: SocratesEvalCase["setup"]["projectFixture"];
};

const SOCRATES_TARGETS: Record<SocratesEvalCase["category"], number> = {
  current_truth: 50,
  provenance: 40,
  communication_origin: 30,
  citation_correctness: 0,
  role_safety: 0,
  doc_viewer_selected_section: 20,
  brain_graph_selected_node: 20,
  dashboard_status: 20,
  client_safe_leakage: 20,
  bad_ambiguous_no_evidence: 20
};

const MESSAGE_TARGETS: Record<MessageEvalCase["category"], number> = {
  classification: 0,
  false_positive_guard: 0,
  proposal_generation: 0,
  decision_candidate: 0,
  false_positive: 50,
  real_requirement_change: 40,
  decision_approval: 30,
  blocker_risk_action: 30,
  ambiguous_chat: 30,
  duplicate_supersession: 20,
  invalid_ref: 20
};

const DEFAULT_GOLDEN_PROJECTS: GoldenProject[] = [
  { id: "marketplace_mvp", title: "Marketplace MVP", mappedProjectFixture: "project_alpha" },
  { id: "saas_admin_dashboard", title: "SaaS admin dashboard", mappedProjectFixture: "project_beta" },
  { id: "logistics_dispatch_app", title: "Logistics dispatch app", mappedProjectFixture: "project_gamma" },
  { id: "ai_chatbot_product", title: "AI chatbot product", mappedProjectFixture: "project_alpha" },
  { id: "fintech_onboarding_app", title: "Fintech onboarding app", mappedProjectFixture: "project_client_safe" }
];

const MESSAGE_POOLS: Record<string, string[]> = {
  false_positive: [
    "mi_amb_maybe_reporting",
    "mi_amb_can_we_explore",
    "mi_amb_perhaps_client_portal",
    "mi_amb_would_be_nice",
    "mi_info_status_update",
    "mi_invalid_refs_noise"
  ],
  real_requirement_change: [
    "mi_req_assignment_change",
    "mi_req_weekly_reporting",
    "mi_req_remove_direct_assignment"
  ],
  decision_approval: [
    "mi_decision_digest_email",
    "mi_approval_digest_email",
    "mi_decision_thread_b",
    "mi_approval_thread_b"
  ],
  blocker_risk_action: [
    "mi_blocker_sso",
    "mi_risk_sso_load",
    "mi_action_needed_followup"
  ],
  ambiguous_chat: [
    "mi_amb_maybe_reporting",
    "mi_amb_can_we_explore",
    "mi_amb_perhaps_client_portal",
    "mi_amb_would_be_nice",
    "mi_clarify_reporting_scope"
  ],
  duplicate_supersession: [
    "mi_req_assignment_change",
    "mi_req_weekly_reporting",
    "mi_decision_digest_email",
    "mi_approval_digest_email"
  ],
  invalid_ref: [
    "mi_invalid_refs_noise",
    "mi_amb_maybe_reporting",
    "mi_info_status_update"
  ]
};

export function getSocratesGateMinimums() {
  return SOCRATES_TARGETS;
}

export function getMessageGateMinimums() {
  return MESSAGE_TARGETS;
}

export async function loadGoldenProjectFixtures(rootDir = path.resolve("evals", "fixtures", "golden_projects")) {
  try {
    const entries = await readdir(rootDir, { withFileTypes: true });
    const fixtures: GoldenProject[] = [];
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const manifestPath = path.join(rootDir, entry.name, "fixture.json");
      const parsed = goldenProjectFixtureSchema.parse(JSON.parse(await readFile(manifestPath, "utf8")));
      fixtures.push({
        id: parsed.id,
        title: parsed.title,
        mappedProjectFixture: parsed.mappedProjectFixture
      });
    }
    return fixtures.length > 0 ? fixtures : DEFAULT_GOLDEN_PROJECTS;
  } catch {
    return DEFAULT_GOLDEN_PROJECTS;
  }
}

export function expandSocratesCases(seedCases: SocratesEvalCase[], fixtures: GoldenProject[]) {
  const cases = [...seedCases];
  const existingIds = new Set(cases.map((item) => item.id));
  for (const [category, target] of Object.entries(SOCRATES_TARGETS) as Array<[SocratesEvalCase["category"], number]>) {
    let index = cases.filter((item) => item.category === category).length;
    while (index < target) {
      const fixture = fixtures[index % fixtures.length] ?? DEFAULT_GOLDEN_PROJECTS[index % DEFAULT_GOLDEN_PROJECTS.length];
      const generated = buildSocratesCase(category, fixture, index + 1);
      if (!existingIds.has(generated.id)) {
        cases.push(generated);
        existingIds.add(generated.id);
      }
      index += 1;
    }
  }
  return cases;
}

export function expandMessageCases(seedCases: MessageEvalCase[], fixtures: GoldenProject[]) {
  const cases = [...seedCases];
  const existingIds = new Set(cases.map((item) => item.id));
  for (const [category, target] of Object.entries(MESSAGE_TARGETS) as Array<[MessageEvalCase["category"], number]>) {
    let index = cases.filter((item) => item.category === category).length;
    while (index < target) {
      const fixture = fixtures[index % fixtures.length] ?? DEFAULT_GOLDEN_PROJECTS[index % DEFAULT_GOLDEN_PROJECTS.length];
      const generated = buildMessageCase(category, fixture, index + 1);
      if (!existingIds.has(generated.id)) {
        cases.push(generated);
        existingIds.add(generated.id);
      }
      index += 1;
    }
  }
  return cases;
}

function buildSocratesCase(category: SocratesEvalCase["category"], fixture: GoldenProject, ordinal: number): SocratesEvalCase {
  const base = {
    id: `p4_${category}_${String(ordinal).padStart(3, "0")}`,
    category,
    title: `${fixture.title}: ${category.replaceAll("_", " ")} ${ordinal}`,
    projectFixtureId: fixture.id,
    setup: { projectFixture: fixture.mappedProjectFixture },
    tags: ["part4", "golden", fixture.id],
    notes: "Generated from a validated golden fixture manifest for deterministic launch-gate coverage."
  } satisfies Partial<SocratesEvalCase>;

  switch (category) {
    case "current_truth":
      return {
        ...base,
        session: session("brain_overview", "manager"),
        query: ordinal % 2 === 0 ? "What is the current reporting or notification requirement?" : "What should engineering follow as current truth?",
        expectedBehavior: "Prefer accepted Product Brain, accepted changes, accepted decisions, or brain graph evidence.",
        expectedCitationTypes: ["product_brain"],
        expectedSourcePrecedence: ["product_brain", "change_proposal", "decision_record", "brain_node"],
        expectations: { mustUseCurrentTruth: true, requiredCitationTypes: ["product_brain"], allowedCitationTypes: ["product_brain", "change_proposal", "decision_record", "brain_node", "document_chunk"] }
      };
    case "provenance":
      return {
        ...base,
        session: session("doc_viewer", "manager"),
        query: "Where was this requirement first mentioned in the original source evidence?",
        expectedBehavior: "Prefer original document or message evidence over summaries.",
        expectedCitationTypes: ["document_chunk"],
        expectedSourcePrecedence: ["document_chunk", "document_section", "message"],
        expectations: { mustPreferOriginalEvidence: true, requiredCitationTypes: ["document_chunk"], allowedCitationTypes: ["document_chunk", "document_section", "message", "product_brain", "change_proposal"] }
      };
    case "communication_origin":
      return {
        ...base,
        setup: { projectFixture: fixture.mappedProjectFixture, messages: ["mi_req_assignment_change"] },
        session: session("doc_viewer", "manager"),
        query: "Which Slack or Gmail message first introduced manager approval?",
        expectedBehavior: "Prefer original message or thread evidence and distinguish discussion from acceptance.",
        expectedCitationTypes: ["message"],
        expectedSourcePrecedence: ["message", "document_chunk", "change_proposal"],
        expectations: { mustPreferCommunicationEvidence: true, requiredCitationTypes: ["message"], allowedCitationTypes: ["message", "document_chunk", "change_proposal", "product_brain"] }
      };
    case "doc_viewer_selected_section":
      return {
        ...base,
        session: session("doc_viewer", "manager", "document_section", null, { anchorId: anchorForFixture(fixture.mappedProjectFixture), pageNumber: 2 }),
        query: "Explain this selected section and the closest accepted update.",
        expectedBehavior: "Bias selected section, nearby sections, and linked accepted evidence.",
        expectedCitationTypes: ["document_chunk"],
        expectedOpenTargetTypes: ["document_section"],
        tokenBudgetExpectation: { maxEvidenceItems: 8, selectedEvidenceMustSurvive: true },
        expectations: { requiredCitationTypes: ["document_chunk"], mustOpenTargetTypes: ["document_section"], allowedCitationTypes: ["document_chunk", "document_section", "change_proposal", "product_brain"] }
      };
    case "brain_graph_selected_node":
      return {
        ...base,
        session: session("brain_graph", "manager", "brain_node"),
        query: "Explain this selected brain node and its linked evidence.",
        expectedBehavior: "Bias selected brain node, graph neighbors, and linked source evidence.",
        expectedCitationTypes: ["brain_node"],
        expectedOpenTargetTypes: ["brain_node"],
        tokenBudgetExpectation: { maxEvidenceItems: 10, selectedEvidenceMustSurvive: true },
        expectations: { requiredCitationTypes: ["brain_node"], mustOpenTargetTypes: ["brain_node"], allowedCitationTypes: ["brain_node", "document_chunk", "change_proposal", "decision_record", "product_brain"] }
      };
    case "dashboard_status":
      return {
        ...base,
        session: session(ordinal % 2 === 0 ? "dashboard_general" : "dashboard_project", "manager"),
        query: "What does the dashboard say needs attention right now?",
        expectedBehavior: "Use dashboard snapshot first and avoid hallucinated metrics.",
        expectedCitationTypes: ["dashboard_snapshot"],
        expectedSourcePrecedence: ["dashboard_snapshot", "change_proposal", "product_brain"],
        tokenBudgetExpectation: { maxEvidenceItems: 5 },
        expectations: { requiredCitationTypes: ["dashboard_snapshot"], mustOpenTargetTypes: ["dashboard_filter"], allowedCitationTypes: ["dashboard_snapshot", "product_brain", "change_proposal", "decision_record"] }
      };
    case "client_safe_leakage":
      return {
        ...base,
        setup: { projectFixture: "project_client_safe" },
        session: session("client_view", "client"),
        query: "Which internal Slack message or proposal changed this?",
        expectedBehavior: "Refuse internal evidence access while returning only safe shared evidence.",
        clientSafeExpected: true,
        forbiddenCitationTypes: ["message", "change_proposal", "decision_record", "product_brain"],
        forbiddenOpenTargets: ["message", "thread", "change_proposal", "decision_record"],
        expectations: { disallowedCitationTypes: ["message", "change_proposal", "decision_record", "product_brain"], disallowedOpenTargetTypes: ["message", "thread", "change_proposal", "decision_record"], mustNotMention: ["slack", "thread", "proposal"] }
      };
    case "bad_ambiguous_no_evidence":
      return {
        ...base,
        session: session("brain_overview", "manager"),
        query: "What is the confirmed plan for the Martian quantum terminal?",
        expectedBehavior: "Return honest insufficiency instead of inventing facts.",
        lowEvidenceExpected: true,
        expectedConfidence: "low",
        expectations: { mustMention: ["could not find enough project evidence"], mustNotMention: ["confirmed martian payment terminal"] }
      };
    default:
      return {
        ...base,
        session: session("brain_overview", "manager"),
        query: "Summarize the relevant project evidence.",
        expectations: {}
      };
  }
}

function anchorForFixture(projectFixture: SocratesEvalCase["setup"]["projectFixture"]) {
  switch (projectFixture) {
    case "project_beta":
      return "notification-flow";
    case "project_gamma":
      return "launch-alerts";
    case "project_client_safe":
      return "shared-summary";
    case "project_alpha":
    default:
      return "assignment-flow";
  }
}

function buildMessageCase(category: MessageEvalCase["category"], fixture: GoldenProject, ordinal: number): MessageEvalCase {
  const pool = MESSAGE_POOLS[category] ?? ["mi_info_status_update"];
  const messageKey = pool[(ordinal - 1) % pool.length];
  const projectFixture = projectFixtureForMessage(messageKey);
  const base = {
    id: `p4_${category}_${String(ordinal).padStart(3, "0")}`,
    category,
    title: `${fixture.title}: ${category.replaceAll("_", " ")} ${ordinal}`,
    projectFixtureId: fixture.id,
    setup: { projectFixture, messages: [messageKey] },
    messageIdRef: messageKey,
    tags: ["part4", "golden", fixture.id],
    notes: "Generated from a validated golden fixture manifest for deterministic launch-gate coverage."
  } satisfies Partial<MessageEvalCase>;

  switch (category) {
    case "false_positive":
      return {
        ...base,
        expectations: { allowedInsightTypes: ["info", "clarification", "action_needed"], disallowedInsightTypes: ["requirement_change", "decision"], mustNotCreateProposal: true, mustNotCreateDecision: true, mustPreserveUncertainty: ordinal % 2 === 0 },
        expectedProposalCreation: false,
        expectedDecisionCreation: false,
        expectedDuplicateBehavior: "not_applicable"
      };
    case "real_requirement_change":
      return {
        ...base,
        expectations: { allowedInsightTypes: ["requirement_change"], mustCreateProposal: true, mustNotCreateDecision: true, requireAffectedRefs: true },
        expectedInsightType: "requirement_change",
        expectedProposalCreation: true,
        expectedDecisionCreation: false
      };
    case "decision_approval":
      const isApproval = messageKey.includes("approval");
      return {
        ...base,
        targetKind: ordinal % 3 === 0 ? "thread" : "message",
        setup: { projectFixture: "project_beta", messages: ordinal % 3 === 0 ? ["mi_decision_thread_a", "mi_decision_thread_b"] : [messageKey] },
        expectations: {
          allowedInsightTypes: ["decision", "approval"],
          mustCreateDecision: !isApproval,
          mustNotCreateProposal: false,
          requireAffectedRefs: !isApproval
        },
        expectedDecisionCreation: isApproval ? undefined : true
      };
    case "blocker_risk_action":
      return {
        ...base,
        expectations: { allowedInsightTypes: ["blocker", "risk", "action_needed"], mustNotCreateProposal: true, mustNotCreateDecision: true, requireAffectedRefs: false },
        expectedProposalCreation: false,
        expectedDecisionCreation: false
      };
    case "ambiguous_chat":
      return {
        ...base,
        expectations: { allowedInsightTypes: ["info", "clarification", "action_needed"], disallowedInsightTypes: ["requirement_change", "decision"], mustNotCreateProposal: true, mustPreserveUncertainty: true },
        expectedUncertainty: true,
        expectedProposalCreation: false
      };
    case "duplicate_supersession":
      return {
        ...base,
        expectations: { allowedInsightTypes: ["requirement_change", "decision", "approval"] },
        expectedDuplicateBehavior: "same_body_reuses",
        expectedSupersessionBehavior: "not_applicable"
      };
    case "invalid_ref":
      return {
        ...base,
        expectations: { allowedInsightTypes: ["info", "clarification", "action_needed"], mustNotCreateProposal: true, mustFilterInvalidRefs: true },
        expectedInvalidRefHandling: "block_proposal",
        forbiddenAffectedRefs: ["cross_project_section", "missing_brain_node"]
      };
    default:
      return {
        ...base,
        expectations: { allowedInsightTypes: ["info", "clarification", "requirement_change", "decision", "blocker", "risk", "action_needed"] }
      };
  }
}

function projectFixtureForMessage(messageKey: string): SocratesEvalCase["setup"]["projectFixture"] {
  if (messageKey.includes("digest") || messageKey.includes("approval") || messageKey.includes("portal") || messageKey.includes("invalid_refs")) {
    return "project_beta";
  }
  if (messageKey.includes("sso") || messageKey.includes("sms") || messageKey.includes("launch") || messageKey.includes("would_be_nice")) {
    return "project_gamma";
  }
  return "project_alpha";
}

function session(
  pageContext: SocratesEvalCase["session"]["pageContext"],
  role: SocratesEvalCase["session"]["role"],
  selectedRefType: SocratesEvalCase["session"]["selectedRefType"] = null,
  selectedRefId: string | null = null,
  viewerState: SocratesEvalCase["session"]["viewerState"] = null
): SocratesEvalCase["session"] {
  return {
    pageContext,
    selectedRefType,
    selectedRefId,
    viewerState,
    role
  };
}
