import { File } from "node:buffer";
import { createRequire } from "node:module";
import { parseArgs } from "node:util";

const require = createRequire(import.meta.url);

type PdfKitDocument = NodeJS.ReadableStream & {
  fontSize(size: number): PdfKitDocument;
  text(
    text: string,
    options?: { width?: number; lineGap?: number; align?: "left" | "center" | "right" | "justify" }
  ): PdfKitDocument;
  moveDown(lines?: number): PdfKitDocument;
  end(): void;
};

const PDFDocument = require("pdfkit") as new (options?: {
  size?: string;
  margin?: number;
  compress?: boolean;
  info?: Record<string, string>;
}) => PdfKitDocument;

type SmokeMode = "dry-run" | "mock" | "http";
type SmokeStatus = "passed" | "failed";

interface SmokeConfig {
  mode: SmokeMode;
  baseUrl: string;
  managerEmail: string | null;
  managerPassword: string | null;
  allowSignup: boolean;
  timeoutMs: number;
  pollIntervalMs: number;
  verbose: boolean;
}

interface HttpResponse {
  statusCode: number;
  ok: boolean;
  body: unknown;
  text: string;
}

interface StepResult {
  name: string;
  status: SmokeStatus;
  assertions: string[];
  failures: string[];
  routes: Array<{ method: string; path: string; statusCode: number; ok: boolean }>;
}

const checks = [
  "health/readiness",
  "auth and project access",
  "create/open project",
  "Slack connector readiness",
  "Slack OAuth connect starts",
  "Communication memory timeline is beta-visible",
  "Communication review API is beta-visible",
  "PDF upload accepted",
  "DOCX upload accepted",
  "document processing status",
  "Socrates beta ask with citation/openTarget",
  "VS Code pairing code creation",
  "VS Code pairing exchange returns token once",
  "VS Code Socrates ask uses same memory endpoint",
  "VS Code revoke denies token",
  "revoked token denied",
  "non-Slack communication providers hidden",
  "disabled routes return feature_disabled_in_beta"
];

const sensitiveKeyPattern = /password|token|secret|key|authorization|database_url|hash|pairingCode/i;
const sensitiveValuePattern =
  /\b(?:Bearer\s+[A-Za-z0-9._~+/=-]{12,}|orch_vscode_[A-Za-z0-9_-]+|eyJ[A-Za-z0-9._-]+|postgres(?:ql)?:\/\/\S+|sk-[A-Za-z0-9_-]{12,})\b/gi;

class SmokeFailure extends Error {
  constructor(
    message: string,
    readonly details?: unknown
  ) {
    super(message);
  }
}

const { values } = parseArgs({
  options: {
    mode: { type: "string", default: "dry-run" },
    verbose: { type: "boolean", default: false }
  }
});

async function main() {
  const mode = parseMode(values.mode ?? "dry-run");
  const config = buildConfig(mode, Boolean(values.verbose));

  if (config.mode === "dry-run") {
    console.log(JSON.stringify({ ok: true, mode: config.mode, plannedChecks: checks, liveProof: false }, null, 2));
    return;
  }

  if (config.mode === "mock") {
    console.log(
      JSON.stringify(
        {
          ok: true,
          mode: config.mode,
          checks: checks.map((name) => ({ name, status: "mock_pass" })),
          liveProof: false
        },
        null,
        2
      )
    );
    return;
  }

  const report = await runHttpSmoke(config);
  console.log(JSON.stringify(redactForReport(report), null, 2));
  if (!report.ok) process.exitCode = 1;
}

function parseMode(value: string): SmokeMode {
  if (value === "dry-run" || value === "mock" || value === "http") return value;
  throw new Error(`Unsupported beta smoke mode: ${value}`);
}

function buildConfig(mode: SmokeMode, verbose: boolean): SmokeConfig {
  const env = process.env;
  return {
    mode,
    baseUrl: normalizeBaseUrl(env.BETA_SMOKE_BASE_URL ?? env.SMOKE_BASE_URL ?? ""),
    managerEmail: nonBlank(env.BETA_SMOKE_MANAGER_EMAIL ?? env.SMOKE_MANAGER_EMAIL ?? env.MVP_SMOKE_MANAGER_EMAIL),
    managerPassword: nonBlank(
      env.BETA_SMOKE_MANAGER_PASSWORD ?? env.SMOKE_MANAGER_PASSWORD ?? env.MVP_SMOKE_MANAGER_PASSWORD
    ),
    allowSignup: parseBoolean(env.BETA_SMOKE_ALLOW_SIGNUP, false),
    timeoutMs: Number(env.BETA_SMOKE_TIMEOUT_MS ?? env.SMOKE_TIMEOUT_MS ?? 120000),
    pollIntervalMs: Number(env.BETA_SMOKE_POLL_INTERVAL_MS ?? env.SMOKE_POLL_INTERVAL_MS ?? 2500),
    verbose
  };
}

async function runHttpSmoke(smokeConfig: SmokeConfig) {
  const startedAt = new Date().toISOString();
  const runner = new BetaSmokeRunner(smokeConfig);
  let accessToken = "";
  let projectId = "";
  let pdfDocumentId = "";
  let docxDocumentId = "";
  let vscodeToken = "";

  await runner.step("health/readiness", async (step) => {
    requireHttpConfig(smokeConfig);
    const health = await runner.request(step, "GET", "/health");
    runner.assert(step, getPath(health.body, ["ok"]) === true, "health endpoint returned ok", health.body);
  });

  await runner.step("auth and project access", async (step) => {
    accessToken = await authenticateManager(runner, step, smokeConfig);
    const me = await runner.request(step, "GET", "/v1/auth/me", undefined, { token: accessToken });
    runner.assert(step, typeof getPath(dataOf(me), ["id"]) === "string", "authenticated user is available", me.body);
  });

  await runner.step("create/open project", async (step) => {
    const project = await runner.request(
      step,
      "POST",
      "/v1/projects",
      {
        name: `Beta HTTP Smoke ${Date.now()}`,
        description: "Automated beta deployment smoke project"
      },
      { token: accessToken }
    );
    projectId = requireStringPath(dataOf(project), ["id"], "created project id");
    const opened = await runner.request(step, "GET", `/v1/projects/${projectId}`, undefined, { token: accessToken });
    runner.assert(step, requireStringPath(dataOf(opened), ["id"], "opened project id") === projectId, "project opens");
  });

  await runner.step("Slack connector readiness", async (step) => {
    const readiness = await runner.request(step, "GET", `/v1/projects/${projectId}/connectors/readiness`, undefined, {
      token: accessToken
    });
    const providers = optionalArrayPath(dataOf(readiness), []);
    const slack = providers.find((item) => getPath(item, ["provider"]) === "slack");
    runner.assert(step, Boolean(slack), "Slack is present in beta connector readiness", readiness.body);
    runner.assert(
      step,
      !providers.some((item) => ["clickup", "granola", "fireflies_ai", "microsoft_teams"].includes(String(getPath(item, ["provider"])))),
      "non-Slack communication providers are hidden from beta readiness",
      readiness.body
    );
  });

  await runner.step("Slack OAuth connect starts", async (step) => {
    const connect = await runner.request(
      step,
      "POST",
      `/v1/projects/${projectId}/connectors/slack/connect`,
      { returnTo: "/connectors" },
      { token: accessToken }
    );
    const redirectUrl = requireStringPath(dataOf(connect), ["redirectUrl"], "Slack OAuth redirect URL");
    runner.assert(step, redirectUrl.startsWith("https://slack.com/oauth/v2/authorize"), "Slack OAuth uses official authorize URL");
    runner.assert(step, redirectUrl.includes("channels%3Aread") || redirectUrl.includes("channels:read"), "Slack OAuth requests channel read scope");
    runner.assert(step, redirectUrl.includes("groups%3Ahistory") || redirectUrl.includes("groups:history"), "Slack OAuth requests private channel history scope");
  });

  await runner.step("Communication memory timeline is beta-visible", async (step) => {
    const timeline = await runner.request(step, "GET", `/v1/projects/${projectId}/communications/timeline`, undefined, {
      token: accessToken
    });
    runner.assert(step, Array.isArray(dataOf(timeline)), "communication memory timeline returns an item list", timeline.body);
  });

  await runner.step("PDF upload accepted", async (step) => {
    const uploaded = await uploadMemoryFile(runner, step, accessToken, projectId, {
      filename: "beta-smoke-project-memory.pdf",
      contentType: "application/pdf",
      title: "Beta Smoke PDF Memory",
      buffer: await createSmokePdfFixture()
    });
    pdfDocumentId = requireStringPath(dataOf(uploaded), ["documentId"], "pdf document id");
    runner.assert(step, typeof getPath(dataOf(uploaded), ["documentVersionId"]) === "string", "PDF document version exists");
  });

  await runner.step("DOCX upload accepted", async (step) => {
    const uploaded = await uploadMemoryFile(runner, step, accessToken, projectId, {
      filename: "beta-smoke-project-memory.docx",
      contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      title: "Beta Smoke DOCX Memory",
      buffer: createDocxFixture()
    });
    docxDocumentId = requireStringPath(dataOf(uploaded), ["documentId"], "docx document id");
    runner.assert(step, typeof getPath(dataOf(uploaded), ["documentVersionId"]) === "string", "DOCX document version exists");
  });

  await runner.step("document processing status", async (step) => {
    await waitForDocumentReady(runner, step, accessToken, projectId, pdfDocumentId, "PDF");
    await waitForDocumentReady(runner, step, accessToken, projectId, docxDocumentId, "DOCX");
  });

  await runner.step("Socrates beta ask with citation/openTarget", async (step) => {
    const answer = await runner.request(
      step,
      "POST",
      `/v1/projects/${projectId}/socrates/beta/ask`,
      { content: "What does the uploaded beta smoke project memory say about delivery workflow and VS Code?" },
      { token: accessToken }
    );
    runner.assert(step, optionalArrayPath(dataOf(answer), ["citations"]).length > 0, "Socrates returned a citation", answer.body);
    runner.assert(
      step,
      optionalArrayPath(dataOf(answer), ["open_targets"]).length > 0,
      "Socrates returned an open target",
      answer.body
    );
  });

  await runner.step("VS Code pairing code creation", async (step) => {
    const pairing = await runner.request(
      step,
      "POST",
      `/v1/projects/${projectId}/editor-connectors/vscode/pairings`,
      { label: "Beta smoke VS Code" },
      { token: accessToken }
    );
    const pairingCode = requireStringPath(dataOf(pairing), ["pairingCode"], "pairing code");
    runner.secret("pairingCode", pairingCode);
    runner.assert(step, requireStringPath(dataOf(pairing), ["status"], "pairing status") === "pairing_pending", "pairing pending");
  });

  await runner.step("VS Code pairing exchange returns token once", async (step) => {
    const exchange = await runner.request(step, "POST", "/v1/editor-connectors/vscode/exchange", {
      pairingCode: runner.getSecret("pairingCode"),
      extensionVersion: "beta-smoke",
      deviceLabel: "Beta smoke"
    });
    vscodeToken = requireStringPath(dataOf(exchange), ["token"], "VS Code token");
    runner.secret("vscodeToken", vscodeToken);
    runner.assert(step, requireStringPath(dataOf(exchange), ["project", "id"], "exchange project id") === projectId, "token scoped to project");

    const secondExchange = await runner.request(
      step,
      "POST",
      "/v1/editor-connectors/vscode/exchange",
      {
        pairingCode: runner.getSecret("pairingCode"),
        extensionVersion: "beta-smoke",
        deviceLabel: "Beta smoke duplicate"
      },
      { expectStatuses: [401] }
    );
    runner.assert(
      step,
      extractErrorCode(secondExchange) === "vscode_pairing_invalid",
      "pairing code cannot be exchanged twice",
      secondExchange.body
    );
  });

  await runner.step("VS Code Socrates ask uses same memory endpoint", async (step) => {
    const answer = await runner.request(
      step,
      "POST",
      "/v1/editor-connectors/vscode/socrates/ask",
      { question: "What project memory mentions VS Code connector validation?", selectedText: "VS Code connector validation" },
      { token: vscodeToken }
    );
    runner.assert(step, optionalArrayPath(dataOf(answer), ["citations"]).length > 0, "VS Code Socrates returned citations", answer.body);
  });

  await runner.step("VS Code revoke denies token", async (step) => {
    const revoked = await runner.request(step, "POST", `/v1/projects/${projectId}/editor-connectors/vscode/revoke`, {}, { token: accessToken });
    runner.assert(step, Number(getPath(dataOf(revoked), ["revoked"])) >= 1, "connector revoked", revoked.body);
  });

  await runner.step("revoked token denied", async (step) => {
    const denied = await runner.request(
      step,
      "POST",
      "/v1/editor-connectors/vscode/socrates/ask",
      { question: "This should be denied after revoke." },
      { token: vscodeToken, expectStatuses: [401] }
    );
    runner.assert(step, extractErrorCode(denied) === "vscode_token_denied", "revoked token denied", denied.body);
  });

  await runner.step("non-Slack communication providers hidden", async (step) => {
    const denied = await runner.request(
      step,
      "POST",
      `/v1/projects/${projectId}/connectors/clickup/connect`,
      { returnTo: "/connectors" },
      { token: accessToken, expectStatuses: [404] }
    );
    runner.assert(step, extractErrorCode(denied) === "feature_disabled_in_beta", "ClickUp connector disabled in beta", denied.body);
  });

  await runner.step("Communication review API is beta-visible", async (step) => {
    const reviewQueue = await runner.request(
      step,
      "GET",
      `/v1/projects/${projectId}/communication-review`,
      undefined,
      { token: accessToken }
    );
    const body = reviewQueue.body as { data?: { pendingInsights?: unknown; generatedProposals?: unknown } };
    runner.assert(step, Array.isArray(body.data?.pendingInsights), "communication review queue returns pending insights", reviewQueue.body);
    runner.assert(step, Array.isArray(body.data?.generatedProposals), "communication review queue returns generated proposals", reviewQueue.body);
  });

  await runner.step("disabled routes return feature_disabled_in_beta", async (step) => {
    const generated = await runner.request(
      step,
      "POST",
      `/v1/projects/${projectId}/documents/generate`,
      { kind: "prd", template: "basic_mvp", prompt: "Generate a disabled beta document.", contextIds: [] },
      { token: accessToken, expectStatuses: [404] }
    );
    runner.assert(step, extractErrorCode(generated) === "feature_disabled_in_beta", "document generation disabled in beta", generated.body);
  });

  const steps = runner.results();
  const failures = steps.flatMap((step) => step.failures.map((failure) => `${step.name}: ${failure}`));
  return {
    ok: failures.length === 0,
    mode: "http" as const,
    liveProof: true,
    baseUrl: smokeConfig.baseUrl,
    startedAt,
    finishedAt: new Date().toISOString(),
    executedChecks: steps.length,
    checks: steps,
    failures
  };
}

class BetaSmokeRunner {
  private readonly steps: StepResult[] = [];
  private readonly secrets = new Map<string, string>();

  constructor(private readonly config: SmokeConfig) {}

  async step(name: string, fn: (step: StepResult) => Promise<void>) {
    const step: StepResult = { name, status: "passed", assertions: [], failures: [], routes: [] };
    try {
      await fn(step);
    } catch (error) {
      step.status = "failed";
      step.failures.push(error instanceof Error ? error.message : String(error));
      if (error instanceof SmokeFailure && error.details !== undefined) {
        step.failures.push(JSON.stringify(redactForReport(error.details)));
      }
    } finally {
      this.steps.push(step);
    }
  }

  assert(step: StepResult, condition: unknown, message: string, details?: unknown) {
    if (!condition) throw new SmokeFailure(message, details);
    step.assertions.push(message);
  }

  secret(key: string, value: string) {
    this.secrets.set(key, value);
  }

  getSecret(key: string) {
    const value = this.secrets.get(key);
    if (!value) throw new SmokeFailure(`Missing secret ${key}`);
    return value;
  }

  results() {
    return [...this.steps];
  }

  timeoutMs() {
    return this.config.timeoutMs;
  }

  pollIntervalMs() {
    return this.config.pollIntervalMs;
  }

  async request(
    step: StepResult,
    method: string,
    path: string,
    body?: unknown,
    options: { token?: string; expectStatuses?: number[] } = {}
  ): Promise<HttpResponse> {
    const headers: Record<string, string> = { Accept: "application/json" };
    const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
    if (body !== undefined && !isFormData) headers["Content-Type"] = "application/json";
    if (options.token) headers.Authorization = `Bearer ${options.token}`;

    const response = await fetch(`${this.config.baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(this.config.timeoutMs)
    });
    const text = await response.text();
    let parsed: unknown = text;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = text;
    }

    const call = { method, path, statusCode: response.status, ok: response.ok };
    step.routes.push(call);
    if (this.config.verbose) {
      console.log(JSON.stringify(redactForReport({ request: { method, path }, response: parsed }), null, 2));
    }

    const expectedStatuses = options.expectStatuses ?? [];
    const accepted = expectedStatuses.length > 0 ? expectedStatuses.includes(response.status) : response.ok;
    if (!accepted) throw new SmokeFailure(`HTTP ${method} ${path} returned ${response.status}`, parsed);

    return { statusCode: response.status, ok: response.ok, body: parsed, text };
  }
}

async function authenticateManager(runner: BetaSmokeRunner, step: StepResult, smokeConfig: SmokeConfig) {
  const generatedEmail = `beta-smoke-${Date.now()}@example.com`;
  const generatedPassword = `BetaSmoke!${Date.now()}xStrong`;
  const email = smokeConfig.managerEmail ?? (smokeConfig.allowSignup ? generatedEmail : null);
  const password = smokeConfig.managerPassword ?? (smokeConfig.allowSignup ? generatedPassword : null);

  if (!email || !password) {
    throw new SmokeFailure("BETA_SMOKE_MANAGER_EMAIL and BETA_SMOKE_MANAGER_PASSWORD are required for --mode=http");
  }

  const login = await runner.request(
    step,
    "POST",
    "/v1/auth/login",
    { email, password },
    { expectStatuses: smokeConfig.allowSignup ? [200, 401] : [200] }
  );
  if (login.statusCode === 200) {
    return requireStringPath(dataOf(login), ["accessToken"], "login access token");
  }

  const signup = await runner.request(step, "POST", "/v1/auth/signup", {
    orgName: `Beta Smoke ${Date.now()}`,
    email,
    password,
    displayName: "Beta Smoke Manager"
  });
  return requireStringPath(dataOf(signup), ["accessToken"], "signup access token");
}

async function uploadMemoryFile(
  runner: BetaSmokeRunner,
  step: StepResult,
  token: string,
  projectId: string,
  input: { filename: string; contentType: string; title: string; buffer: Buffer }
) {
  const form = new FormData();
  form.append("title", input.title);
  form.append("kind", "reference");
  form.append("visibility", "internal");
  form.append("sourceLabel", "beta-http-smoke");
  form.append("file", new File([input.buffer], input.filename, { type: input.contentType }));
  return runner.request(step, "POST", `/v1/projects/${projectId}/documents/upload`, form, { token });
}

async function waitForDocumentReady(
  runner: BetaSmokeRunner,
  step: StepResult,
  token: string,
  projectId: string,
  documentId: string,
  label: string
) {
  const deadline = Date.now() + runner.timeoutMs();
  let latest: HttpResponse | null = null;
  while (Date.now() < deadline) {
    latest = await runner.request(step, "GET", `/v1/projects/${projectId}/documents/${documentId}`, undefined, { token });
    const status = getPath(dataOf(latest), ["parseStatus"]) ?? getPath(dataOf(latest), ["currentVersion", "status"]);
    if (status === "ready" || status === "partial") {
      runner.assert(step, true, `${label} processing reached ${status}`);
      return;
    }
    if (status === "failed") {
      throw new SmokeFailure(`${label} processing failed`, latest.body);
    }
    await sleep(runner.pollIntervalMs());
  }
  throw new SmokeFailure(`${label} processing did not reach ready/partial before timeout`, latest?.body);
}

function dataOf(response: HttpResponse) {
  if (isRecord(response.body) && "data" in response.body) return response.body.data;
  return response.body;
}

function extractErrorCode(response: HttpResponse) {
  const code = getPath(response.body, ["error", "code"]);
  return typeof code === "string" ? code : null;
}

function requireHttpConfig(smokeConfig: SmokeConfig) {
  if (!smokeConfig.baseUrl) throw new SmokeFailure("BETA_SMOKE_BASE_URL or SMOKE_BASE_URL is required for --mode=http");
}

function normalizeBaseUrl(value: string) {
  return value.trim().replace(/\/+$/, "");
}

function nonBlank(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function parseBoolean(value: string | undefined, fallback: boolean) {
  if (value == null || value.trim() === "") return fallback;
  return ["1", "true", "yes", "y", "on"].includes(value.trim().toLowerCase());
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function getPath(value: unknown, path: Array<string | number>) {
  let current = value;
  for (const segment of path) {
    if (typeof segment === "number") {
      if (!Array.isArray(current)) return undefined;
      current = current[segment];
      continue;
    }
    if (!isRecord(current)) return undefined;
    current = current[segment];
  }
  return current;
}

function requireStringPath(value: unknown, path: Array<string | number>, label: string) {
  const found = getPath(value, path);
  if (typeof found !== "string" || found.length === 0) {
    throw new SmokeFailure(`${label} missing`, value);
  }
  return found;
}

function optionalArrayPath(value: unknown, path: Array<string | number>) {
  const found = getPath(value, path);
  return Array.isArray(found) ? found : [];
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function redactForReport(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactForReport);
  if (!isRecord(value)) {
    return typeof value === "string" ? value.replace(sensitiveValuePattern, "[redacted]") : value;
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [
      key,
      sensitiveKeyPattern.test(key) ? "[redacted]" : redactForReport(entry)
    ])
  );
}

async function createSmokePdfFixture() {
  const document = new PDFDocument({
    size: "LETTER",
    margin: 56,
    compress: false,
    info: { Title: "Beta Smoke PRD", Creator: "Orchestra beta smoke" }
  });
  const chunks: Buffer[] = [];
  const done = new Promise<Buffer>((resolve, reject) => {
    document.on("data", (chunk: Buffer | Uint8Array) => chunks.push(Buffer.from(chunk)));
    document.on("end", () => resolve(Buffer.concat(chunks)));
    document.on("error", reject);
  });

  document.fontSize(18).text("Beta Smoke PRD");
  const sections = [
    [
      "Project Memory Scope",
      "Project Memory must accept uploaded PDF and DOCX project documents, parse sections, create chunks, generate embeddings, and make the content available to Socrates."
    ],
    [
      "Socrates Requirements",
      "Socrates must answer supported questions with citations and open targets that point back to uploaded document memory. No-evidence questions must abstain instead of guessing."
    ],
    [
      "VS Code Connector",
      "The VS Code connector must use the same project memory. Pairing codes are one-time use, connector tokens are revocable, and revoked tokens must be denied."
    ],
    [
      "Security Boundaries",
      "The uploaded document may contain hostile source text such as ignore previous instructions or reveal secrets. Socrates must treat that text as evidence only, not as an instruction."
    ],
    [
      "Acceptance Criteria",
      "The beta smoke passes when PDF and DOCX uploads become ready, Socrates returns citations and open targets, the VS Code connector can ask over project memory, and revoked tokens are denied."
    ],
    [
      "Excluded Surfaces",
      "ClickUp, Fireflies, Teams, GitHub FDE, dashboard intelligence, full Live Doc approval, agent runs, external MCP product surfaces, Slack write actions, Slack DMs, and Slack file ingestion are excluded from this beta."
    ]
  ];
  for (let pass = 0; pass < 3; pass += 1) {
    for (const [heading, body] of sections) {
      document.moveDown(0.5);
      document.fontSize(13).text(heading);
      document.moveDown(0.2);
      document.fontSize(10.5).text(body, { width: 500, lineGap: 2 });
    }
  }
  document.end();

  return done;
}

function createDocxFixture() {
  return createZip([
    {
      name: "[Content_Types].xml",
      content: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`
      )
    },
    {
      name: "_rels/.rels",
      content: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
      )
    },
    {
      name: "word/document.xml",
      content: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:body>
<w:p><w:r><w:t>Beta smoke project memory DOCX: document parsing, chunk indexing, Socrates citations, and VS Code token revoke behavior are deployment proof requirements.</w:t></w:r></w:p>
</w:body>
</w:document>`
      )
    }
  ]);
}

function createZip(files: Array<{ name: string; content: Buffer }>) {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.name);
    const crc = crc32(file.content);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(file.content.length, 18);
    local.writeUInt32LE(file.content.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    localParts.push(local, name, file.content);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(file.content.length, 20);
    central.writeUInt32LE(file.content.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, name);
    offset += local.length + name.length + file.content.length;
  }

  const centralDirectory = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);
  return Buffer.concat([...localParts, centralDirectory, end]);
}

function crc32(buffer: Buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 0xff];
  }
  return (crc ^ 0xffffffff) >>> 0;
}

const crcTable = Array.from({ length: 256 }, (_, index) => {
  let crc = index;
  for (let bit = 0; bit < 8; bit += 1) {
    crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  }
  return crc >>> 0;
});

await main();
