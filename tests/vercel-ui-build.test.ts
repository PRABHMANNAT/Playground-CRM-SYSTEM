import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { describe, expect, it, vi } from "vitest";
// @ts-expect-error The build helper is a plain Node ESM module.
import { parsePreviewAccountSeed } from "../scripts/preview-account-seed.mjs";

const fixture = () => ({ version: 1, accounts: ["adhiraj", "veer", "prabh"].map((id) => ({ id, username: id, displayName: id, credential: { salt: "1".repeat(32), hash: "2".repeat(64), iterations: 600000 } })) });
describe("Vercel UI deployment", () => {
  it("builds only the frontend and rewrites app routes without rewriting assets", () => {
    const config = JSON.parse(readFileSync("deploy/vercel.ui-only.json", "utf8"));
    expect(config.buildCommand).toBe("node scripts/build-vercel.mjs");
    expect(config.installCommand).toBe("npm --prefix apps/beta-web ci --include=dev");
    expect(config.outputDirectory).toBe("apps/beta-web/dist");
    expect(config.services).toBeUndefined(); expect(config.daemons).toBeUndefined();
    const source = new RegExp(`^${config.rewrites[0].source}$`);
    for (const path of ["/login", "/tasks", "/calendar", "/settings/profile", "/team-chat"]) expect(source.test(path)).toBe(true);
    for (const path of ["/assets/app.js", "/founders/veer.jpg", "/local-accounts.json", "/favicon.svg"]) expect(source.test(path)).toBe(false);
  });
  it("requires a configured seed on Vercel even when developer credentials exist", () => {
    const result = spawnSync(process.execPath, ["scripts/build-vercel.mjs"], { encoding: "utf8", env: { ...process.env, VERCEL: "1", PLAYGROUND_PREVIEW_ACCOUNTS_JSON: "" } });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Set PLAYGROUND_PREVIEW_ACCOUNTS_JSON");
  });
  it("validates the hash seed and strips arbitrary fields from published profiles", () => {
    const seed = fixture();
    Object.assign(seed.accounts[0], { password: "never-publish-this", token: "private", avatar: "local-photo", bio: "local notes" });
    const sanitized = parsePreviewAccountSeed(JSON.stringify(seed));
    expect(JSON.stringify(sanitized)).not.toContain("never-publish-this");
    expect(sanitized.accounts[0]).not.toHaveProperty("token");
    expect(sanitized.accounts[0]).not.toHaveProperty("avatar");
    expect(sanitized.accounts[0].bio).toBe("");
    seed.accounts[1].username = seed.accounts[0].username;
    expect(() => parsePreviewAccountSeed(JSON.stringify(seed))).toThrow("invalid");
    expect(() => parsePreviewAccountSeed("bad-json")).toThrow("valid account seed JSON");
    expect(() => parsePreviewAccountSeed(JSON.stringify({ accounts: [] }))).toThrow("version 1");
  });
  it("keeps preview mode available in production only when explicitly enabled", async () => {
    const { canUseMockFallback } = await import("../apps/beta-web/src/lib/api");
    vi.stubEnv("DEV", false);
    vi.stubEnv("VITE_PREVIEW_MODE", "true"); expect(canUseMockFallback()).toBe(true);
    vi.stubEnv("VITE_PREVIEW_MODE", "false"); expect(canUseMockFallback()).toBe(false);
    vi.unstubAllEnvs();
  });
});
