import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildFirefliesSmokeConfig,
  runFirefliesConnectorSmoke
} from "../scripts/smoke/fireflies-connector-smoke.js";

describe("Fireflies connector smoke harness", () => {
  it("runs dry-run diagnostics without claiming live provider proof", async () => {
    const tempRoot = await mkdtemp(path.join(os.tmpdir(), "fireflies-smoke-dry-run-"));
    try {
      const config = buildFirefliesSmokeConfig({}, { dryRun: true, mode: undefined, json: false, verbose: false });
      config.reportJsonPath = path.join(tempRoot, "dry-run.json");
      config.reportMarkdownPath = path.join(tempRoot, "dry-run.md");

      const report = await runFirefliesConnectorSmoke(config);

      expect(report.status).toBe("diagnostic");
      expect(report.proofLevel).toBe("diagnostic");
      expect(report.canBeUsedForFirefliesLaunchProof).toBe(false);
      expect(report.routePlan).toEqual(expect.arrayContaining([expect.stringContaining("/v1/webhooks/fireflies")]));
      expect(await readFile(config.reportJsonPath, "utf8")).toContain("\"mode\": \"dry-run\"");
    } finally {
      await rm(tempRoot, { recursive: true, force: true });
    }
  });

  it("runs mock proof without leaking Fireflies credentials into reports", async () => {
    const tempRoot = await mkdtemp(path.join(os.tmpdir(), "fireflies-smoke-mock-"));
    try {
      const config = buildFirefliesSmokeConfig({}, { dryRun: false, mode: "mock", json: false, verbose: false });
      config.reportJsonPath = path.join(tempRoot, "mock.json");
      config.reportMarkdownPath = path.join(tempRoot, "mock.md");

      const report = await runFirefliesConnectorSmoke(config);
      const serialized = await readFile(config.reportJsonPath, "utf8");

      expect(report.status).toBe("mock_passed");
      expect(report.proofLevel).toBe("mock");
      expect(report.canBeUsedForFirefliesLaunchProof).toBe(false);
      expect(serialized).not.toContain("mock-fireflies-api-key");
      expect(serialized).not.toContain("mock-fireflies-webhook-secret");
      expect(serialized).not.toContain("download.fireflies.ai");
    } finally {
      await rm(tempRoot, { recursive: true, force: true });
    }
  });
});
