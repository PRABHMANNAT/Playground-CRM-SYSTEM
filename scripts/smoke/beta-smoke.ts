import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    mode: { type: "string", default: "dry-run" }
  }
});

const mode = values.mode ?? "dry-run";

const checks = [
  "health/readiness",
  "auth and project access",
  "PDF upload accepted",
  "DOCX upload accepted",
  "unsupported memory uploads rejected",
  "memory list and source document view",
  "Socrates document-only answer with citation/openTarget",
  "Socrates no-evidence fallback",
  "VS Code pairing code creation",
  "VS Code pairing exchange returns token once",
  "VS Code Socrates ask uses same memory endpoint",
  "VS Code revoke denies token",
  "excluded provider routes return feature_disabled_in_beta",
  "no provider integrations visible"
];

if (mode === "dry-run") {
  console.log(JSON.stringify({ ok: true, mode, plannedChecks: checks }, null, 2));
  process.exit(0);
}

if (mode === "mock") {
  console.log(JSON.stringify({
    ok: true,
    mode,
    checks: checks.map((name) => ({ name, status: "mock_pass" })),
    liveProof: false
  }, null, 2));
  process.exit(0);
}

console.error(`Unsupported beta smoke mode: ${mode}`);
process.exit(1);
