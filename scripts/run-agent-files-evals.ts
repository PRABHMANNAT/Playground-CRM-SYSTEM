import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { AGENT_MARKDOWN_TEMPLATE_VERSION, DEFAULT_AGENT_MARKDOWN_FILES } from "../src/modules/agent-files/default-files.js";

type EvalCase = {
  id: string;
  category: string;
  title: string;
  passed: boolean;
  reasons: string[];
};

const REQUIRED_PATHS = [
  "AGENTS.md",
  "ORCHESTRA_CONTEXT.md",
  "docs/orchestra/PRODUCT_BRAIN.md",
  "docs/orchestra/CODING_REQUIREMENTS.md",
  "docs/orchestra/OPEN_QUESTIONS.md",
  "docs/orchestra/AGENT_MEMORY.md",
  "docs/orchestra/DRIFT_AND_REVIEW.md"
];

function check(id: string, category: string, title: string, predicate: boolean, reason: string): EvalCase {
  return { id, category, title, passed: predicate, reasons: predicate ? [] : [reason] };
}

async function main() {
  const serviceSource = await readFile(path.resolve("src/modules/agent-files/service.ts"), "utf8");
  const routesSource = await readFile(path.resolve("src/modules/agent-files/routes.ts"), "utf8");
  const paths = DEFAULT_AGENT_MARKDOWN_FILES.map((file) => file.filePath);
  const allSourceDomains = new Set(DEFAULT_AGENT_MARKDOWN_FILES.flatMap((file) => file.sourceDomains));

  const cases: EvalCase[] = [
    check(
      "agent_files_default_paths",
      "agent_files_contract",
      "Default file set contains exactly the seven required Markdown paths",
      JSON.stringify(paths) === JSON.stringify(REQUIRED_PATHS),
      `Expected ${REQUIRED_PATHS.join(", ")} but found ${paths.join(", ")}`
    ),
    check(
      "agent_files_template_version",
      "agent_files_contract",
      "Default file set has a stable Feature 12 Step 2 template version",
      AGENT_MARKDOWN_TEMPLATE_VERSION === "feature12-step2-v1",
      `Unexpected template version ${AGENT_MARKDOWN_TEMPLATE_VERSION}`
    ),
    check(
      "agent_files_product_brain_sources",
      "projection_accuracy",
      "Templates include Product Brain, Live Doc, coding requirements, agent memory, and review sources",
      ["product_brain", "live_doc", "coding_requirements", "agent_runs", "agent_quality_reviews"].every((domain) => allSourceDomains.has(domain)),
      `Missing required source domains from ${Array.from(allSourceDomains).join(", ")}`
    ),
    check(
      "agent_files_mvp_provider_gating",
      "mvp_provider_gating",
      "MVP generator excludes hidden Slack/Gmail/Outlook/Teams/WhatsApp providers by default",
      serviceSource.includes("HIDDEN_MVP_PROVIDERS") &&
        serviceSource.includes('"manual_import", "fireflies_ai"') &&
        serviceSource.includes("disabled_provider_evidence_excluded"),
      "MVP provider exclusion guardrail is missing"
    ),
    check(
      "agent_files_mvp_profile_override_guard",
      "mvp_provider_gating",
      "MVP mode forces the mvp-v0 branch profile even if a request tries to preview or generate with another profile",
      serviceSource.includes('if (Boolean((this.env as any).MVP_MODE)) return "mvp-v0"') &&
        serviceSource.includes("this.resolveBranchProfile(overrideProfile ?? toApiBranchProfile(fileSet.branchProfile))"),
      "MVP branch profile override guard is missing"
    ),
    check(
      "agent_files_truth_guardrails",
      "truth_safety",
      "Generated Markdown labels projections as non-truth and blocks Product Brain/Live Doc mutation",
      serviceSource.includes("generated projection") &&
        serviceSource.includes("Do not mutate Product Brain, Live Doc") &&
        serviceSource.includes("not Product Brain truth"),
      "Generator source is missing derived-projection or truth-mutation guardrail wording"
    ),
    check(
      "agent_files_no_repo_write",
      "repo_safety",
      "Preview and generate APIs do not write to GitHub or the local repository",
      serviceSource.includes("Repo Write: not performed in Step 2") &&
        serviceSource.includes("noRepoWrite") &&
        !serviceSource.match(/octokit|createPullRequest|git push|writeFile\(/i),
      "Generator source either lacks no-repo-write guardrails or appears to perform repo writes"
    ),
    check(
      "agent_files_routes",
      "api_contract",
      "Project-scoped preview/generate/file-version routes are registered",
      ["/agent-files/default/preview", "/agent-files/default/generate", "/versions/:versionId"].every((fragment) => routesSource.includes(fragment)),
      "Agent file route source is missing a required route"
    ),
    check(
      "agent_files_step2_routes",
      "api_contract",
      "Step 2 refresh, staleness, diff, download, manifest, latest, conflict, and sync-run routes are registered",
      ["/refresh", "/staleness", "/diff", "/download", "/manifest", "/latest", "/conflicts", "/sync-runs"].every((fragment) =>
        routesSource.includes(fragment)
      ),
      "Agent file Step 2 route source is missing a required route"
    ),
    check(
      "agent_files_markers_and_conflicts",
      "safe_sync",
      "Generated/manual zone markers, conflict reports, and local CLI sync metadata are implemented",
      serviceSource.includes("wrapGeneratedMarkdown") &&
        serviceSource.includes("manual_conflict") &&
        serviceSource.includes("agent_file.conflict_detected"),
      "Safe sync marker or conflict handling path is missing"
    ),
    check(
      "agent_files_mcp_read",
      "mcp_read_only",
      "MCP read access for MVP agent files is registered without GitHub writes",
      (await readFile(path.resolve("src/modules/mcp/service.ts"), "utf8")).includes("orchestra.list_agent_files") &&
        (await readFile(path.resolve("src/modules/mcp/service.ts"), "utf8")).includes("agent-files") &&
        !(await readFile(path.resolve("src/modules/mcp/service.ts"), "utf8")).match(/octokit|createPullRequest|git push|writeFile\(/i),
      "MCP agent file read access is missing or appears to include repo-write behavior"
    ),
    check(
      "agent_files_secret_redaction",
      "security",
      "Generator scans and redacts secret-like content before returning or persisting Markdown",
      serviceSource.includes("SECRET_VALUE_PATTERN") &&
        serviceSource.includes("SECRET_VALUE_REDACTION_PATTERN") &&
        serviceSource.includes("Secret-like content was redacted"),
      "Secret-like content redaction path is missing"
    )
  ];

  const passed = cases.filter((item) => item.passed).length;
  const failed = cases.length - passed;
  const report = {
    suite: "agent_files",
    generatedAt: new Date().toISOString(),
    summary: { total: cases.length, passed, failed },
    gate: { passed: failed === 0, reasons: cases.flatMap((item) => item.reasons) },
    cases
  };
  await mkdir(path.resolve("evals", "outputs"), { recursive: true });
  await writeFile(path.resolve("evals", "outputs", "agent-files-report.json"), `${JSON.stringify(report, null, 2)}\n`);
  await writeFile(
    path.resolve("evals", "outputs", "agent-files-report.md"),
    [
      "# Agent Files eval report",
      "",
      `Generated at: ${report.generatedAt}`,
      "",
      `Passed: ${passed}/${cases.length}`,
      "",
      ...cases.map((item) => `- ${item.passed ? "PASS" : "FAIL"} ${item.id}: ${item.title}${item.reasons.length ? ` (${item.reasons.join("; ")})` : ""}`)
    ].join("\n")
  );
  console.log(`Agent Files evals: ${passed}/${cases.length} passed`);
  if (!report.gate.passed) process.exitCode = 1;
}

void main();
