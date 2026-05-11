import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

type SmokeMode = "http" | "mock";
type SmokeStatus = "passed" | "failed" | "degraded";

interface SmokeConfig {
  mode: SmokeMode;
  dryRun: boolean;
  json: boolean;
  verbose: boolean;
  keepData: boolean;
  baseUrl: string;
  orgName: string;
  managerEmail: string;
  managerPassword: string;
  devEmail: string;
  devPassword: string;
  clientEmail: string;
  clientPassword: string;
  projectName: string;
  timeoutMs: number;
  pollIntervalMs: number;
  documentPath: string;
  manualImportPath: string;
  expectAi: boolean;
  expectWorker: boolean;
  clientPortal: boolean;
  reportJsonPath: string;
  reportMarkdownPath: string;
}

interface SmokeArgs {
  mode?: SmokeMode;
  dryRun: boolean;
  json: boolean;
  verbose: boolean;
  keepData?: boolean;
}

interface RouteCall {
  method: string;
  path: string;
  statusCode?: number;
  ok?: boolean;
}

interface StepResult {
  name: string;
  status: SmokeStatus;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  routes: RouteCall[];
  assertions: string[];
  createdIds: Record<string, string>;
  degradedNotes: string[];
  failures: string[];
}

interface SmokeReport {
  runId: string;
  mode: SmokeMode;
  baseUrl: string;
  startedAt: string;
  finishedAt: string;
  status: SmokeStatus;
  env: Record<string, unknown>;
  steps: StepResult[];
  createdEntityIds: Record<string, string>;
  routeCoverage: RouteCall[];
  degradedDependencies: string[];
  failures: string[];
  rerunCommand: string;
}

interface HttpResponse {
  statusCode: number;
  ok: boolean;
  body: unknown;
  text: string;
}

class SmokeFailure extends Error {
  constructor(
    message: string,
    readonly details?: unknown
  ) {
    super(message);
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "../..");

export const SMOKE_ENV_KEYS = [
  "SMOKE_BASE_URL",
  "SMOKE_ORG_NAME",
  "SMOKE_MANAGER_EMAIL",
  "SMOKE_MANAGER_PASSWORD",
  "SMOKE_DEV_EMAIL",
  "SMOKE_DEV_PASSWORD",
  "SMOKE_CLIENT_EMAIL",
  "SMOKE_CLIENT_PASSWORD",
  "SMOKE_PROJECT_NAME",
  "SMOKE_TIMEOUT_MS",
  "SMOKE_POLL_INTERVAL_MS",
  "SMOKE_KEEP_DATA",
  "SMOKE_DOCUMENT_PATH",
  "SMOKE_MANUAL_IMPORT_PATH",
  "SMOKE_EXPECT_AI",
  "SMOKE_EXPECT_WORKER",
  "SMOKE_CLIENT_PORTAL"
] as const;

export const ROUTE_PLAN = [
  "GET /health",
  "POST /v1/auth/signup",
  "POST /v1/auth/login",
  "GET /v1/auth/me",
  "POST /v1/projects",
  "GET /v1/projects",
  "GET /v1/projects/:projectId",
  "POST /v1/projects/:projectId/members",
  "GET /v1/projects/:projectId/members",
  "POST /v1/projects/:projectId/documents/upload",
  "GET /v1/projects/:projectId/documents/:documentId",
  "POST /v1/projects/:projectId/brain/rebuild",
  "GET /v1/projects/:projectId/brain/current",
  "GET /v1/projects/:projectId/brain/graph/current",
  "GET /v1/projects/:projectId/documents/:documentId/view",
  "GET /v1/projects/:projectId/documents/:documentId/search",
  "GET /v1/projects/:projectId/documents/:documentId/anchors/:anchorId/provenance",
  "POST /v1/projects/:projectId/communications/import",
  "GET /v1/projects/:projectId/communications/timeline",
  "GET /v1/projects/:projectId/threads/:threadId",
  "GET /v1/projects/:projectId/messages/:messageId",
  "POST /v1/projects/:projectId/messages/:messageId/classify",
  "GET /v1/projects/:projectId/message-insights",
  "GET /v1/projects/:projectId/communication-review",
  "POST /v1/projects/:projectId/message-insights/:insightId/create-proposal",
  "GET /v1/projects/:projectId/change-proposals/:proposalId",
  "POST /v1/projects/:projectId/change-proposals/:proposalId/accept",
  "POST /v1/projects/:projectId/socrates/sessions",
  "POST /v1/projects/:projectId/socrates/sessions/:sessionId/messages/stream",
  "GET /v1/projects/:projectId/dashboard",
  "GET /v1/dashboard/general",
  "POST /v1/projects/:projectId/client-shares",
  "GET /v1/client/:token/bootstrap",
  "GET /v1/client/:token/project-summary",
  "GET /v1/client/:token/brain",
  "GET /v1/client/:token/documents",
  "GET /v1/projects/:projectId/connectors"
] as const;

export function parseArgs(argv: string[]): SmokeArgs {
  const args: SmokeArgs = { dryRun: false, json: false, verbose: false };
  for (const arg of argv) {
    if (arg === "--dry-run") args.dryRun = true;
    else if (arg === "--json") args.json = true;
    else if (arg === "--verbose") args.verbose = true;
    else if (arg === "--keep-data") args.keepData = true;
    else if (arg === "--mode=http") args.mode = "http";
    else if (arg === "--mode=mock") args.mode = "mock";
    else if (arg.startsWith("--mode=")) throw new SmokeFailure(`Unsupported smoke mode: ${arg}`);
  }
  return args;
}

export function parseBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value == null || value === "") return fallback;
  return ["1", "true", "yes", "y", "on"].includes(value.toLowerCase());
}

export function buildConfig(env: NodeJS.ProcessEnv = process.env, args: SmokeArgs = parseArgs(process.argv.slice(2))): SmokeConfig {
  const mode = args.mode ?? "http";
  const baseUrl = env.SMOKE_BASE_URL?.replace(/\/+$/, "") ?? "http://127.0.0.1:3000";
  const keepData = args.keepData ?? parseBoolean(env.SMOKE_KEEP_DATA, false);
  return {
    mode,
    dryRun: args.dryRun,
    json: args.json,
    verbose: args.verbose,
    keepData,
    baseUrl,
    orgName: env.SMOKE_ORG_NAME ?? "Orchestra Demo",
    managerEmail: env.SMOKE_MANAGER_EMAIL ?? "manager@orchestra.local",
    managerPassword: env.SMOKE_MANAGER_PASSWORD ?? "Password123!",
    devEmail: env.SMOKE_DEV_EMAIL ?? "dev@orchestra.local",
    devPassword: env.SMOKE_DEV_PASSWORD ?? "Password123!",
    clientEmail: env.SMOKE_CLIENT_EMAIL ?? "client@orchestra.local",
    clientPassword: env.SMOKE_CLIENT_PASSWORD ?? "Password123!",
    projectName: env.SMOKE_PROJECT_NAME ?? `Launch Loop ${new Date().toISOString().slice(0, 19)}`,
    timeoutMs: Number(env.SMOKE_TIMEOUT_MS ?? 120000),
    pollIntervalMs: Number(env.SMOKE_POLL_INTERVAL_MS ?? 2500),
    documentPath: path.resolve(repoRoot, env.SMOKE_DOCUMENT_PATH ?? "scripts/smoke/fixtures/launch-loop-prd.md"),
    manualImportPath: path.resolve(
      repoRoot,
      env.SMOKE_MANUAL_IMPORT_PATH ?? "scripts/smoke/fixtures/manual-import-requirement-change.json"
    ),
    expectAi: parseBoolean(env.SMOKE_EXPECT_AI, true),
    expectWorker: parseBoolean(env.SMOKE_EXPECT_WORKER, true),
    clientPortal: parseBoolean(env.SMOKE_CLIENT_PORTAL, true),
    reportJsonPath: path.resolve(repoRoot, "artifacts/smoke/backend-launch-loop-report.json"),
    reportMarkdownPath: path.resolve(repoRoot, "artifacts/smoke/backend-launch-loop-report.md")
  };
}

export function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => redact(item));
  if (!value || typeof value !== "object") return value;
  const result: Record<string, unknown> = {};
  for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
    const normalized = key.toLowerCase();
    if (
      normalized.includes("secret") ||
      normalized.includes("token") ||
      normalized.includes("authorization") ||
      normalized.includes("apikey") ||
      normalized.includes("password") ||
      normalized === "credentialsref" ||
      normalized === "oauthstate"
    ) {
      result[key] = "[REDACTED]";
    } else {
      result[key] = redact(nested);
    }
  }
  return result;
}

export function parseSse(input: string): Array<{ event: string; data: unknown }> {
  const events: Array<{ event: string; data: unknown }> = [];
  const blocks = input.split(/\r?\n\r?\n/).filter((block) => block.trim().length > 0);
  for (const block of blocks) {
    let event = "message";
    const dataLines: string[] = [];
    for (const line of block.split(/\r?\n/)) {
      if (line.startsWith("event:")) event = line.slice("event:".length).trim();
      if (line.startsWith("data:")) dataLines.push(line.slice("data:".length).trim());
    }
    const rawData = dataLines.join("\n");
    let data: unknown = rawData;
    try {
      data = rawData ? JSON.parse(rawData) : null;
    } catch {
      data = rawData;
    }
    events.push({ event, data });
  }
  return events;
}

export function aggregateStatus(steps: StepResult[]): SmokeStatus {
  if (steps.some((step) => step.status === "failed")) return "failed";
  if (steps.some((step) => step.status === "degraded")) return "degraded";
  return "passed";
}

export function buildMarkdownReport(report: SmokeReport): string {
  const stepRows = report.steps
    .map((step) => `| ${step.name} | ${step.status} | ${step.routes.length} | ${step.failures.join("; ") || "-"} |`)
    .join("\n");
  const routeRows = report.routeCoverage
    .map((route) => `| ${route.method} | ${route.path} | ${route.statusCode ?? "-"} | ${route.ok ?? "-"} |`)
    .join("\n");
  return `# Backend Launch-Loop Smoke Report

## Executive Result
- Status: ${report.status}
- Mode: ${report.mode}
- Base URL: ${report.baseUrl}
- Started: ${report.startedAt}
- Finished: ${report.finishedAt}
- Rerun: \`${report.rerunCommand}\`

## Launch-Loop Proof Summary
- Created IDs: \`${JSON.stringify(redact(report.createdEntityIds))}\`
- Degraded dependencies: ${report.degradedDependencies.length ? report.degradedDependencies.join("; ") : "none"}
- Failures: ${report.failures.length ? report.failures.join("; ") : "none"}

## Step Table
| Step | Status | Routes | Failures |
| --- | --- | ---: | --- |
${stepRows || "| - | - | - | - |"}

## Route Coverage
| Method | Path | Status | OK |
| --- | --- | ---: | --- |
${routeRows || "| - | - | - | - |"}

## DB / Worker / AI Dependency Notes
HTTP mode proves the real launch loop only when API, DB, Redis/BullMQ worker, object storage, pgvector, and configured AI providers are available. Mock and dry-run modes are diagnostic only and must not be treated as launch proof.
`;
}

export async function loadFixtures(config: SmokeConfig) {
  const [documentText, manualImportRaw] = await Promise.all([
    readFile(config.documentPath, "utf8"),
    readFile(config.manualImportPath, "utf8")
  ]);
  const manualImport = JSON.parse(manualImportRaw) as Record<string, unknown>;
  if (!documentText.includes("reporting")) {
    throw new SmokeFailure("PRD fixture must include reporting text for launch-loop assertions");
  }
  if (!manualImport.thread || !Array.isArray(manualImport.messages)) {
    throw new SmokeFailure("Manual import fixture must include thread and messages");
  }
  return { documentText, manualImport };
}

class SmokeRunner {
  private readonly steps: StepResult[] = [];
  private readonly createdIds: Record<string, string> = {};
  private readonly routeCoverage: RouteCall[] = [];
  private readonly degradedDependencies: string[] = [];

  constructor(private readonly config: SmokeConfig) {}

  async step(name: string, fn: (step: StepResult) => Promise<void>) {
    const started = Date.now();
    const result: StepResult = {
      name,
      status: "passed",
      startedAt: new Date(started).toISOString(),
      finishedAt: "",
      durationMs: 0,
      routes: [],
      assertions: [],
      createdIds: {},
      degradedNotes: [],
      failures: []
    };
    try {
      await fn(result);
    } catch (error) {
      result.status = "failed";
      result.failures.push(error instanceof Error ? error.message : String(error));
      if (error instanceof SmokeFailure && error.details != null) {
        result.failures.push(JSON.stringify(redact(error.details)));
      }
    } finally {
      const finished = Date.now();
      result.finishedAt = new Date(finished).toISOString();
      result.durationMs = finished - started;
      this.steps.push(result);
    }
  }

  assert(step: StepResult, condition: unknown, message: string, details?: unknown) {
    if (!condition) throw new SmokeFailure(message, details);
    step.assertions.push(message);
  }

  degrade(step: StepResult, message: string) {
    if (step.status !== "failed") step.status = "degraded";
    step.degradedNotes.push(message);
    this.degradedDependencies.push(message);
  }

  async request(
    step: StepResult,
    method: string,
    routePath: string,
    body?: unknown,
    options: { token?: string; expectStatuses?: number[]; sse?: boolean } = {}
  ): Promise<HttpResponse> {
    const url = `${this.config.baseUrl}${routePath}`;
    const headers: Record<string, string> = { Accept: options.sse ? "text/event-stream" : "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (options.token) headers.Authorization = `Bearer ${options.token}`;
    const response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(this.config.timeoutMs)
    });
    const text = await response.text();
    let parsed: unknown = text;
    if (!options.sse) {
      try {
        parsed = text ? JSON.parse(text) : null;
      } catch {
        parsed = text;
      }
    }
    const call = { method, path: routePath, statusCode: response.status, ok: response.ok };
    step.routes.push(call);
    this.routeCoverage.push(call);
    if (this.config.verbose) {
      console.log(JSON.stringify(redact({ request: { method, routePath, body }, response: parsed }), null, 2));
    }
    const expected = options.expectStatuses ?? [];
    const allowed = expected.length > 0 ? expected.includes(response.status) : response.ok;
    if (!allowed) {
      throw new SmokeFailure(`HTTP ${method} ${routePath} returned ${response.status}`, parsed);
    }
    return { statusCode: response.status, ok: response.ok, body: parsed, text };
  }

  async poll<T>(
    name: string,
    fn: () => Promise<T>,
    isDone: (value: T) => boolean,
    timeoutMs = this.config.timeoutMs,
    intervalMs = this.config.pollIntervalMs
  ): Promise<T> {
    const started = Date.now();
    let lastValue: T | undefined;
    while (Date.now() - started <= timeoutMs) {
      lastValue = await fn();
      if (isDone(lastValue)) return lastValue;
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
    throw new SmokeFailure(`${name} timed out`, lastValue);
  }

  id(key: string, value: unknown) {
    if (typeof value === "string" && value.length > 0) this.createdIds[key] = value;
  }

  async report(startedAt: string): Promise<SmokeReport> {
    const finishedAt = new Date().toISOString();
    const status = aggregateStatus(this.steps);
    const report: SmokeReport = {
      runId: this.createdIds.runId ?? `smoke-${Date.now()}`,
      mode: this.config.mode,
      baseUrl: this.config.baseUrl,
      startedAt,
      finishedAt,
      status,
      env: buildEnvSummary(this.config),
      steps: this.steps,
      createdEntityIds: this.createdIds,
      routeCoverage: this.routeCoverage,
      degradedDependencies: [...new Set(this.degradedDependencies)],
      failures: this.steps.flatMap((step) => step.failures.map((failure) => `${step.name}: ${failure}`)),
      rerunCommand: this.config.mode === "http" ? "npm run smoke:backend:http" : "npm run smoke:backend:mock"
    };
    await writeReport(this.config, report);
    return report;
  }
}

function buildEnvSummary(config: SmokeConfig): Record<string, unknown> {
  return redact({
    mode: config.mode,
    baseUrl: config.baseUrl,
    orgName: config.orgName,
    managerEmail: config.managerEmail,
    managerPassword: config.managerPassword,
    devEmail: config.devEmail,
    devPassword: config.devPassword,
    clientEmail: config.clientEmail,
    clientPassword: config.clientPassword,
    projectName: config.projectName,
    timeoutMs: config.timeoutMs,
    pollIntervalMs: config.pollIntervalMs,
    keepData: config.keepData,
    documentPath: config.documentPath,
    manualImportPath: config.manualImportPath,
    expectAi: config.expectAi,
    expectWorker: config.expectWorker,
    clientPortal: config.clientPortal
  }) as Record<string, unknown>;
}

export async function writeReport(config: SmokeConfig, report: SmokeReport) {
  await mkdir(path.dirname(config.reportJsonPath), { recursive: true });
  await writeFile(config.reportJsonPath, `${JSON.stringify(redact(report), null, 2)}\n`);
  await writeFile(config.reportMarkdownPath, buildMarkdownReport(report));
}

function dataOf(response: HttpResponse): unknown {
  if (response.body && typeof response.body === "object" && "data" in response.body) {
    return (response.body as { data: unknown }).data;
  }
  return response.body;
}

function firstStringAtKeys(value: unknown, keys: string[]): string | null {
  if (!value || typeof value !== "object") return null;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = firstStringAtKeys(item, keys);
      if (found) return found;
    }
    return null;
  }
  const record = value as Record<string, unknown>;
  for (const key of keys) {
    if (typeof record[key] === "string") return record[key] as string;
  }
  for (const nested of Object.values(record)) {
    const found = firstStringAtKeys(nested, keys);
    if (found) return found;
  }
  return null;
}

function firstNumberAtKeys(value: unknown, keys: string[]): number | null {
  if (!value || typeof value !== "object") return null;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = firstNumberAtKeys(item, keys);
      if (found != null) return found;
    }
    return null;
  }
  const record = value as Record<string, unknown>;
  for (const key of keys) {
    if (typeof record[key] === "number") return record[key] as number;
    if (typeof record[key] === "string" && Number.isFinite(Number(record[key]))) return Number(record[key]);
  }
  for (const nested of Object.values(record)) {
    const found = firstNumberAtKeys(nested, keys);
    if (found != null) return found;
  }
  return null;
}

function firstArray(value: unknown, key: string): unknown[] {
  if (!value || typeof value !== "object") return [];
  if (Array.isArray(value)) return value;
  const record = value as Record<string, unknown>;
  if (Array.isArray(record[key])) return record[key] as unknown[];
  for (const nested of Object.values(record)) {
    const found = firstArray(nested, key);
    if (found.length > 0) return found;
  }
  return [];
}

async function signupOrLogin(runner: SmokeRunner, step: StepResult, config: SmokeConfig, input: {
  email: string;
  password: string;
  displayName: string;
  orgName: string;
}) {
  const signup = await runner.request(
    step,
    "POST",
    "/v1/auth/signup",
    {
      orgName: input.orgName,
      email: input.email,
      password: input.password,
      displayName: input.displayName
    },
    { expectStatuses: [200, 409] }
  );
  if (signup.statusCode === 409) {
    return runner.request(step, "POST", "/v1/auth/login", { email: input.email, password: input.password });
  }
  return signup;
}

export function buildDryRunText(config: SmokeConfig): string {
  return `Backend launch-loop smoke dry run

Mode default: http
Base URL: ${config.baseUrl}
Report JSON: ${config.reportJsonPath}
Report Markdown: ${config.reportMarkdownPath}

Required environment:
${SMOKE_ENV_KEYS.map((key) => `- ${key}`).join("\n")}

Route sequence:
${ROUTE_PLAN.map((route, index) => `${index + 1}. ${route}`).join("\n")}

Expected hard blockers in HTTP mode:
- API unreachable
- auth/project/document upload broken
- worker-required parse/brain timeout when SMOKE_EXPECT_WORKER=true
- proposal acceptance does not create a newer Product Brain version
- client/internal leak check fails
`;
}

async function runDryRun(config: SmokeConfig): Promise<SmokeReport> {
  const runner = new SmokeRunner(config);
  const startedAt = new Date().toISOString();
  await runner.step("dry-run route and env contract", async (step) => {
    runner.assert(step, ROUTE_PLAN.length >= 21, "route plan covers the Day 6 launch loop");
    runner.assert(step, SMOKE_ENV_KEYS.includes("SMOKE_BASE_URL"), "SMOKE_BASE_URL is documented");
  });
  const report = await runner.report(startedAt);
  if (!config.json) console.log(buildDryRunText(config));
  return report;
}

async function runMock(config: SmokeConfig): Promise<SmokeReport> {
  const runner = new SmokeRunner(config);
  const startedAt = new Date().toISOString();
  await runner.step("load smoke fixtures", async (step) => {
    const fixtures = await loadFixtures(config);
    runner.assert(step, fixtures.documentText.length > 100, "PRD fixture loads");
    runner.assert(step, Array.isArray(fixtures.manualImport.messages), "manual import fixture has messages");
  });
  await runner.step("validate route sequence and redaction", async (step) => {
    runner.assert(step, ROUTE_PLAN.some((route) => route.includes("socrates")), "Socrates routes are included");
    runner.assert(step, JSON.stringify(redact({ accessToken: "secret", nested: { credentialsRef: "vault:x" } })).includes("[REDACTED]"), "secret fields are redacted");
    runner.degrade(step, "mock mode validates route shape and reporting only; DB/API integration was not proven");
  });
  await runner.step("validate SSE parsing", async (step) => {
    const events = parseSse('event: message_created\ndata: {"id":"m1"}\n\nevent: done\ndata: {"answer":"ok"}\n\n');
    runner.assert(step, events.length === 2, "SSE parser reads multiple events");
    runner.assert(step, events[1]?.event === "done", "SSE parser preserves done event");
  });
  return runner.report(startedAt);
}

async function runHttp(config: SmokeConfig): Promise<SmokeReport> {
  const runner = new SmokeRunner(config);
  const startedAt = new Date().toISOString();
  const fixtures = await loadFixtures(config);
  let managerToken = "";
  let devToken = "";
  let clientToken = "";
  let projectId = "";
  let documentId = "";
  let brainVersionBefore = 0;
  let messageId = "";
  let threadId = "";
  let insightId = "";
  let proposalId = "";
  let anchorId = "";

  await runner.step("health", async (step) => {
    await runner.request(step, "GET", "/health");
  });

  await runner.step("signup/login manager", async (step) => {
    const response = await signupOrLogin(runner, step, config, {
      email: config.managerEmail,
      password: config.managerPassword,
      displayName: "Smoke Manager",
      orgName: config.orgName
    });
    const data = dataOf(response);
    managerToken = firstStringAtKeys(data, ["accessToken"]) ?? "";
    runner.assert(step, managerToken, "manager accessToken returned");
    runner.assert(step, !JSON.stringify(data).includes("passwordHash"), "auth payload does not include passwordHash");
    await runner.request(step, "GET", "/v1/auth/me", undefined, { token: managerToken });
  });

  await runner.step("create and fetch project", async (step) => {
    const created = await runner.request(
      step,
      "POST",
      "/v1/projects",
      { name: config.projectName, description: "Day 6 launch-loop smoke project" },
      { token: managerToken }
    );
    projectId = firstStringAtKeys(dataOf(created), ["id"]) ?? "";
    runner.id("projectId", projectId);
    runner.assert(step, projectId, "projectId returned");
    await runner.request(step, "GET", "/v1/projects", undefined, { token: managerToken });
    await runner.request(step, "GET", `/v1/projects/${projectId}`, undefined, { token: managerToken });
  });

  await runner.step("add dev/client members and prove role denials", async (step) => {
    const devLogin = await runner.request(
      step,
      "POST",
      "/v1/auth/login",
      { email: config.devEmail, password: config.devPassword },
      { expectStatuses: [200, 401] }
    );
    if (devLogin.statusCode !== 200) {
      throw new SmokeFailure("Dev user must already exist in the manager organization before HTTP smoke can add membership", {
        requiredAction: "Run seed or create same-org dev user before npm run smoke:backend:http",
        email: config.devEmail
      });
    }
    devToken = firstStringAtKeys(dataOf(devLogin), ["accessToken"]) ?? "";

    const clientLogin = await runner.request(
      step,
      "POST",
      "/v1/auth/login",
      { email: config.clientEmail, password: config.clientPassword },
      { expectStatuses: [200, 401] }
    );
    if (clientLogin.statusCode !== 200) {
      throw new SmokeFailure("Client user must already exist in the manager organization before HTTP smoke can add membership", {
        requiredAction: "Run seed or create same-org client user before npm run smoke:backend:http",
        email: config.clientEmail
      });
    }
    clientToken = firstStringAtKeys(dataOf(clientLogin), ["accessToken"]) ?? "";

    await runner.request(
      step,
      "POST",
      `/v1/projects/${projectId}/members`,
      { email: config.devEmail, projectRole: "dev", roleInProject: "Developer", allocationPercent: 50, weeklyCapacityHours: 20 },
      { token: managerToken }
    );
    await runner.request(
      step,
      "POST",
      `/v1/projects/${projectId}/members`,
      { email: config.clientEmail, projectRole: "client", roleInProject: "Client reviewer" },
      { token: managerToken }
    );
    await runner.request(step, "GET", `/v1/projects/${projectId}/members`, undefined, { token: managerToken });
    await runner.request(
      step,
      "POST",
      `/v1/projects/${projectId}/members`,
      { email: config.devEmail, projectRole: "dev" },
      { token: devToken, expectStatuses: [403] }
    );
    await runner.request(
      step,
      "POST",
      `/v1/projects/${projectId}/members`,
      { email: config.clientEmail, projectRole: "client" },
      { token: clientToken, expectStatuses: [403] }
    );
  });

  await runner.step("upload document and wait for parse/index", async (step) => {
    const uploaded = await runner.request(
      step,
      "POST",
      `/v1/projects/${projectId}/documents/upload`,
      {
        kind: "prd",
        title: "Launch Loop PRD",
        visibility: "shared_with_client",
        sourceLabel: "Day 6 smoke fixture",
        pastedText: fixtures.documentText
      },
      { token: managerToken }
    );
    documentId = firstStringAtKeys(dataOf(uploaded), ["documentId", "id"]) ?? "";
    runner.id("documentId", documentId);
    runner.assert(step, documentId, "documentId returned");
    const doc = await runner.poll(
      "document parse/index",
      async () => runner.request(step, "GET", `/v1/projects/${projectId}/documents/${documentId}`, undefined, { token: managerToken }),
      (response) => ["ready", "partial", "failed"].includes(JSON.stringify(dataOf(response)).match(/"status":"([^"]+)"/)?.[1] ?? "")
    );
    const serialized = JSON.stringify(dataOf(doc));
    if (serialized.includes('"status":"failed"')) throw new SmokeFailure("document processing failed", dataOf(doc));
    if (!serialized.includes('"status":"ready"') && !serialized.includes('"status":"partial"')) {
      if (config.expectWorker) throw new SmokeFailure("document processing did not reach ready/partial with SMOKE_EXPECT_WORKER=true", dataOf(doc));
      runner.degrade(step, "document processing did not complete; SMOKE_EXPECT_WORKER=false");
    }
  });

  await runner.step("rebuild Product Brain and graph", async (step) => {
    await runner.request(step, "POST", `/v1/projects/${projectId}/brain/rebuild`, undefined, { token: managerToken });
    const current = await runner.poll(
      "Product Brain current artifact",
      async () => runner.request(step, "GET", `/v1/projects/${projectId}/brain/current`, undefined, { token: managerToken }),
      (response) => typeof firstStringAtKeys(dataOf(response), ["artifactId"]) === "string"
    );
    brainVersionBefore = firstNumberAtKeys(dataOf(current), ["versionNumber"]) ?? 0;
    runner.assert(step, brainVersionBefore > 0, "current Product Brain version exists");
    await runner.request(step, "GET", `/v1/projects/${projectId}/brain/graph/current`, undefined, { token: managerToken });
  });

  await runner.step("open viewer/search/provenance", async (step) => {
    const view = await runner.request(step, "GET", `/v1/projects/${projectId}/documents/${documentId}/view`, undefined, { token: managerToken });
    anchorId = firstStringAtKeys(dataOf(view), ["anchorId"]) ?? "";
    await runner.request(step, "GET", `/v1/projects/${projectId}/documents/${documentId}/search?q=reporting`, undefined, { token: managerToken });
    if (anchorId) {
      await runner.request(step, "GET", `/v1/projects/${projectId}/documents/${documentId}/anchors/${encodeURIComponent(anchorId)}/provenance`, undefined, {
        token: managerToken
      });
    } else {
      runner.degrade(step, "viewer returned no anchorId; anchor provenance check skipped");
    }
  });

  await runner.step("manual import communication evidence", async (step) => {
    await runner.request(step, "POST", `/v1/projects/${projectId}/communications/import`, fixtures.manualImport, { token: managerToken });
    const timeline = await runner.request(step, "GET", `/v1/projects/${projectId}/communications/timeline`, undefined, { token: managerToken });
    threadId = firstStringAtKeys(dataOf(timeline), ["threadId", "id"]) ?? "";
    runner.assert(step, threadId, "threadId found after import");
    const thread = await runner.request(step, "GET", `/v1/projects/${projectId}/threads/${threadId}`, undefined, { token: managerToken });
    messageId = firstStringAtKeys(dataOf(thread), ["messageId", "id"]) ?? "";
    if (!messageId) {
      const messages = firstArray(dataOf(thread), "messages");
      messageId = firstStringAtKeys(messages[0], ["id"]) ?? "";
    }
    runner.id("threadId", threadId);
    runner.id("messageId", messageId);
    runner.assert(step, messageId, "messageId found after import");
    await runner.request(step, "GET", `/v1/projects/${projectId}/messages/${messageId}`, undefined, { token: managerToken });
  });

  await runner.step("classify message and create proposal", async (step) => {
    const classified = await runner.request(
      step,
      "POST",
      `/v1/projects/${projectId}/messages/${messageId}/classify`,
      undefined,
      { token: managerToken, expectStatuses: config.expectAi ? undefined : [200, 400, 500] }
    );
    if (!classified.ok && !config.expectAi) {
      runner.degrade(step, "message classifier unavailable; SMOKE_EXPECT_AI=false");
      return;
    }
    const insights = await runner.request(step, "GET", `/v1/projects/${projectId}/message-insights?messageId=${messageId}`, undefined, {
      token: managerToken
    });
    insightId = firstStringAtKeys(dataOf(insights), ["insightId", "id"]) ?? "";
    if (!insightId) {
      if (config.expectAi) throw new SmokeFailure("message insight missing after classification", dataOf(insights));
      runner.degrade(step, "message insight missing; SMOKE_EXPECT_AI=false");
      return;
    }
    runner.id("insightId", insightId);
    await runner.request(step, "GET", `/v1/projects/${projectId}/communication-review`, undefined, { token: managerToken });
    const proposal = await runner.request(step, "POST", `/v1/projects/${projectId}/message-insights/${insightId}/create-proposal`, undefined, {
      token: managerToken
    });
    proposalId = firstStringAtKeys(dataOf(proposal), ["proposalId", "id"]) ?? "";
    runner.id("proposalId", proposalId);
    runner.assert(step, proposalId, "proposalId created from insight");
    const detail = await runner.request(step, "GET", `/v1/projects/${projectId}/change-proposals/${proposalId}`, undefined, { token: managerToken });
    runner.assert(step, !JSON.stringify(dataOf(detail)).includes('"status":"accepted"'), "proposal is not accepted automatically");
  });

  await runner.step("accept proposal and verify new truth version", async (step) => {
    if (!proposalId) {
      if (config.expectAi) throw new SmokeFailure("proposalId missing before acceptance");
      runner.degrade(step, "proposal acceptance skipped because proposal was not created");
      return;
    }
    const accepted = await runner.request(step, "POST", `/v1/projects/${projectId}/change-proposals/${proposalId}/accept`, undefined, {
      token: managerToken
    });
    runner.assert(step, JSON.stringify(dataOf(accepted)).includes("accepted"), "proposal acceptance returned accepted status");
    const current = await runner.poll(
      "Product Brain version after acceptance",
      async () => runner.request(step, "GET", `/v1/projects/${projectId}/brain/current`, undefined, { token: managerToken }),
      (response) => (firstNumberAtKeys(dataOf(response), ["versionNumber"]) ?? 0) > brainVersionBefore
    );
    const afterVersion = firstNumberAtKeys(dataOf(current), ["versionNumber"]) ?? 0;
    runner.id("brainVersionAfter", String(afterVersion));
    runner.assert(step, afterVersion > brainVersionBefore, "accepted proposal created newer Product Brain version");
  });

  await runner.step("viewer overlay after accepted change", async (step) => {
    const view = await runner.request(step, "GET", `/v1/projects/${projectId}/documents/${documentId}/view`, undefined, { token: managerToken });
    const serialized = JSON.stringify(dataOf(view)).toLowerCase();
    runner.assert(step, serialized.includes("accepted") || serialized.includes("currenttruth") || serialized.includes("change"), "viewer contains accepted change marker or current-truth overlay");
    if (anchorId) {
      await runner.request(step, "GET", `/v1/projects/${projectId}/documents/${documentId}/anchors/${encodeURIComponent(anchorId)}/provenance`, undefined, {
        token: managerToken
      });
    }
  });

  await runner.step("Socrates current-truth and provenance SSE", async (step) => {
    const session = await runner.request(
      step,
      "POST",
      `/v1/projects/${projectId}/socrates/sessions`,
      { pageContext: "brain_overview" },
      { token: managerToken }
    );
    const sessionId = firstStringAtKeys(dataOf(session), ["id", "sessionId"]) ?? "";
    runner.assert(step, sessionId, "Socrates session created");
    for (const content of [
      "What is the current reporting requirement for managers?",
      "Where did the reporting requirement originally come from and what changed it?"
    ]) {
      const streamed = await runner.request(
        step,
        "POST",
        `/v1/projects/${projectId}/socrates/sessions/${sessionId}/messages/stream`,
        { content },
        { token: managerToken, sse: true, expectStatuses: config.expectAi ? undefined : [200, 400, 500] }
      );
      if (!streamed.ok && !config.expectAi) {
        runner.degrade(step, "Socrates unavailable; SMOKE_EXPECT_AI=false");
        continue;
      }
      const events = parseSse(streamed.text);
      runner.assert(step, events.some((event) => event.event === "message_created"), "SSE includes message_created");
      runner.assert(step, events.some((event) => event.event === "done"), "SSE includes done");
      runner.assert(step, streamed.text.includes("citation") || streamed.text.includes("open"), "Socrates SSE includes citation/open-target data");
    }
  });

  await runner.step("dashboard proof", async (step) => {
    const projectDashboard = await runner.request(step, "GET", `/v1/projects/${projectId}/dashboard?forceRefresh=true`, undefined, {
      token: managerToken
    });
    const serialized = JSON.stringify(dataOf(projectDashboard)).toLowerCase();
    runner.assert(step, serialized.includes("communication"), "project dashboard includes communication summary");
    runner.assert(step, serialized.includes("brain"), "project dashboard includes brain freshness");
    await runner.request(step, "GET", "/v1/dashboard/general?forceRefresh=true", undefined, { token: managerToken });
  });

  await runner.step("client portal and internal leak checks", async (step) => {
    if (config.clientPortal) {
      const share = await runner.request(
        step,
        "POST",
        `/v1/projects/${projectId}/client-shares`,
        {
          name: "Day 6 smoke share",
          config: { allowedDocumentIds: [documentId], showCommunicationEvidence: false, showAcceptedDecisionSummaries: false }
        },
        { token: managerToken, expectStatuses: [200, 400, 404, 500] }
      );
      if (share.ok) {
        const rawToken = firstStringAtKeys(dataOf(share), ["token"]) ?? "";
        runner.assert(step, rawToken, "client share raw token returned once");
        for (const pathSuffix of ["bootstrap", "project-summary", "brain", "documents"]) {
          const clientView = await runner.request(step, "GET", `/v1/client/${encodeURIComponent(rawToken)}/${pathSuffix}`);
          const serialized = JSON.stringify(dataOf(clientView)).toLowerCase();
          runner.assert(step, !serialized.includes("providermessageid") && !serialized.includes("credentialsref"), `client ${pathSuffix} hides internal communication metadata`);
        }
      } else {
        runner.degrade(step, "client portal share creation unavailable; authenticated client route denial checks still ran");
      }
    }
    for (const internalPath of [
      `/v1/projects/${projectId}/connectors`,
      `/v1/projects/${projectId}/communications/timeline`,
      `/v1/projects/${projectId}/messages/${messageId}`,
      `/v1/projects/${projectId}/communication-review`
    ]) {
      await runner.request(step, "GET", internalPath, undefined, { token: clientToken, expectStatuses: [403, 404] });
    }
  });

  return runner.report(startedAt);
}

export async function runSmoke(config = buildConfig()): Promise<SmokeReport> {
  if (config.dryRun) return runDryRun(config);
  if (config.mode === "mock") return runMock(config);
  return runHttp(config);
}

async function main() {
  const config = buildConfig();
  let report: SmokeReport;
  try {
    report = await runSmoke(config);
  } catch (error) {
    const runner = new SmokeRunner(config);
    const startedAt = new Date().toISOString();
    await runner.step("smoke startup", async () => {
      throw error;
    });
    report = await runner.report(startedAt);
  }

  if (config.json) {
    console.log(JSON.stringify(redact(report), null, 2));
  } else if (!config.dryRun) {
    console.log(`Backend launch-loop smoke ${report.status}. Report: ${config.reportMarkdownPath}`);
  }

  if (report.status === "failed" && config.mode === "http" && !config.dryRun) {
    process.exitCode = 1;
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  await main();
}
