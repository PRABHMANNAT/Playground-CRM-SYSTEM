import { afterEach, describe, expect, it } from "vitest";
import { getEnv } from "../src/config/env.js";

const originalEnv = { ...process.env };
const isolatedBaseEnv: NodeJS.ProcessEnv = {
  PATH: originalEnv.PATH,
  Path: originalEnv.Path,
  SystemRoot: originalEnv.SystemRoot,
  TEMP: originalEnv.TEMP,
  TMP: originalEnv.TMP
};

afterEach(() => {
  process.env = { ...originalEnv };
});

function applyBaseProductionEnv(overrides: NodeJS.ProcessEnv = {}) {
  process.env = {
    ...isolatedBaseEnv,
    NODE_ENV: "production",
    APP_BASE_URL: "https://api.orchestra.example",
    FRONTEND_BASE_URL: "https://app.orchestra.example",
    CLIENT_PORTAL_BASE_URL: "https://portal.orchestra.example",
    CORS_ALLOWED_ORIGINS: "https://app.orchestra.example",
    DATABASE_URL: "postgresql://user:pass@db.example:5432/orchestra",
    REDIS_URL: "redis://redis.example:6379",
    QUEUE_MODE: "bullmq",
    STORAGE_DRIVER: "s3",
    S3_BUCKET: "orchestra-prod",
    S3_REGION: "us-east-1",
    S3_ACCESS_KEY_ID: "placeholder-access-key",
    S3_SECRET_ACCESS_KEY: "placeholder-secret-key",
    JWT_ACCESS_SECRET: "prod_access_secret_32_chars_minimum",
    JWT_REFRESH_SECRET: "prod_refresh_secret_32_chars_minimum",
    SIGNUP_MODE: "invite_only",
    SIGNUP_ALLOWED_EMAIL_DOMAINS: "orchestra.example",
    CONNECTOR_CREDENTIAL_VAULT_MODE: "managed_reference",
    CONNECTOR_MANAGED_SECRET_PROVIDER: "external_reference",
    CONNECTOR_MANAGED_SECRET_PREFIX: "orchestra/",
    CONNECTOR_OAUTH_STATE_SECRET: "prod_connector_state_32_chars_minimum",
    CONNECTOR_CREDENTIAL_ENCRYPTION_KEY: "prod_connector_encryption_32_chars_minimum",
    CLIENT_SHARE_TOKEN_SECRET: "prod_client_share_32_chars_minimum",
    METRICS_TOKEN: "prod_metrics_token_32_chars_minimum",
    TRACE_EXPORTER_OTLP_ENDPOINT: "https://otel.example/v1/traces",
    ERROR_AGGREGATION_DSN: "https://errors.example/project",
    UPTIME_CHECK_URLS: "https://api.orchestra.example/health,https://api.orchestra.example/metrics",
    SOCRATES_MODEL_FAST_INPUT_COST_PER_1M: "0.25",
    SOCRATES_MODEL_FAST_OUTPUT_COST_PER_1M: "1.25",
    SOCRATES_MODEL_HIGH_QUALITY_INPUT_COST_PER_1M: "3",
    SOCRATES_MODEL_HIGH_QUALITY_OUTPUT_COST_PER_1M: "15",
    SOCRATES_MODEL_FALLBACK_INPUT_COST_PER_1M: "0.25",
    SOCRATES_MODEL_FALLBACK_OUTPUT_COST_PER_1M: "1.25",
    SOCRATES_EMBEDDING_COST_PER_1M: "0.02",
    SOCRATES_RERANK_COST_PER_1K: "0.002",
    ...overrides
  };
}

function applyBaseStagingEnv(overrides: NodeJS.ProcessEnv = {}) {
  process.env = {
    ...isolatedBaseEnv,
    NODE_ENV: "production",
    DEPLOYMENT_ENV: "staging",
    APP_BASE_URL: "https://api.staging.orchestra.example",
    FRONTEND_BASE_URL: "https://staging.orchestra.example",
    CLIENT_PORTAL_BASE_URL: "",
    CORS_ALLOWED_ORIGINS: "https://staging.orchestra.example",
    SECURITY_HEADERS_ENABLED: "true",
    RATE_LIMIT_ENABLED: "true",
    DATABASE_URL: "postgresql://user:pass@staging-db.example:5432/orchestra",
    REDIS_URL: "",
    QUEUE_MODE: "inline",
    STORAGE_DRIVER: "local",
    JWT_ACCESS_SECRET: "staging_access_secret_32_chars_minimum",
    JWT_REFRESH_SECRET: "staging_refresh_secret_32_chars_minimum",
    SIGNUP_MODE: "invite_only",
    SIGNUP_ALLOWED_EMAIL_DOMAINS: "orchestra.example",
    CONNECTOR_CREDENTIAL_VAULT_MODE: "encrypted_file",
    CONNECTOR_OAUTH_STATE_SECRET: "staging_connector_state_32_chars_minimum",
    CONNECTOR_CREDENTIAL_ENCRYPTION_KEY: "staging_connector_encrypt_32_chars_minimum",
    CLIENT_SHARE_TOKEN_SECRET: "staging_client_share_32_chars_minimum",
    METRICS_TOKEN: "",
    TRACE_EXPORTER_OTLP_ENDPOINT: "",
    ERROR_AGGREGATION_DSN: "",
    UPTIME_CHECK_URLS: "",
    SOCRATES_MODEL_FAST_INPUT_COST_PER_1M: "0",
    SOCRATES_MODEL_FAST_OUTPUT_COST_PER_1M: "0",
    SOCRATES_MODEL_HIGH_QUALITY_INPUT_COST_PER_1M: "0",
    SOCRATES_MODEL_HIGH_QUALITY_OUTPUT_COST_PER_1M: "0",
    SOCRATES_MODEL_FALLBACK_INPUT_COST_PER_1M: "0",
    SOCRATES_MODEL_FALLBACK_OUTPUT_COST_PER_1M: "0",
    SOCRATES_EMBEDDING_COST_PER_1M: "0",
    ...overrides
  };
}

function expectEnvIssue(path: string) {
  try {
    getEnv();
  } catch (error) {
    expect((error as { issues?: Array<{ path: string[] }> }).issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: [path] })])
    );
    return;
  }

  throw new Error(`Expected env validation issue for ${path}`);
}

function applyBaseTestEnv(overrides: NodeJS.ProcessEnv = {}) {
  process.env = {
    ...isolatedBaseEnv,
    NODE_ENV: "test",
    APP_BASE_URL: "http://localhost:3000",
    DATABASE_URL: "postgresql://user:pass@localhost:5432/orchestra",
    JWT_ACCESS_SECRET: "test_access_secret_32_chars_minimum",
    JWT_REFRESH_SECRET: "test_refresh_secret_32_chars_minimum",
    ...overrides
  };
}

describe("MVP environment flags", () => {
  it("defaults to full-backend behavior", () => {
    applyBaseTestEnv();

    expect(getEnv()).toMatchObject({
      MVP_MODE: false,
      MVP_EQUAL_PROJECT_ACCESS: false,
      MVP_ENABLED_COMMUNICATION_PROVIDERS: ["manual_import", "fireflies_ai", "slack", "clickup", "granola", "microsoft_teams"],
      MVP_ENABLE_ADVANCED_CONNECTORS: false,
      MVP_ENABLE_CLIENT_PORTAL: true,
      MVP_ENABLE_PROJECT_FINANCE: false,
      MVP_ENABLE_PROJECT_SUBSCRIPTIONS: false,
      MVP_ENABLE_CALENDAR_SYNC: false,
      MVP_SIMPLE_CHANGE_APPLY: false,
      MVP_REQUIRE_MANAGER_APPROVAL: true,
      MVP_SHOW_VERSION_HISTORY: true,
      MVP_ENABLE_IMAGE_CONTEXT: true,
      MVP_ENABLE_IMAGE_VISION_SUMMARY: false,
      MVP_IMAGE_CONTEXT_MAX_FILE_SIZE_BYTES: 10485760,
      MVP_CONTEXT_ATTACHMENT_MAX_FILE_SIZE_BYTES: 26214400,
      MVP_IMAGE_CONTEXT_ALLOWED_MIME_TYPES: ["image/png", "image/jpeg", "image/webp"],
      SOCRATES_MODEL_FAST: "gpt-4o-mini",
      SOCRATES_MODEL_HIGH_QUALITY: "gpt-4o-mini",
      SOCRATES_MODEL_FALLBACK: "gpt-4o-mini",
      SOCRATES_CLASSIFIER_MODEL: "gpt-4o-mini",
      SOCRATES_SUMMARY_MODEL: "gpt-4o-mini",
      SOCRATES_RERANK_PROVIDER: "deterministic",
      MVP_CONTEXT_ALLOWED_FILE_MIME_TYPES: [
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "text/plain",
        "text/markdown"
      ]
    });
  });

  it("parses MVP mode, equal access, and provider list flags", () => {
    applyBaseTestEnv({
      MVP_MODE: "true",
      MVP_EQUAL_PROJECT_ACCESS: "true",
      MVP_ENABLED_COMMUNICATION_PROVIDERS: "manual_import, fireflies_ai, slack, clickup, granola, microsoft_teams, manual_import"
    });

    expect(getEnv()).toMatchObject({
      MVP_MODE: true,
      MVP_EQUAL_PROJECT_ACCESS: true,
      MVP_ENABLED_COMMUNICATION_PROVIDERS: ["manual_import", "fireflies_ai", "slack", "clickup", "granola", "microsoft_teams"]
    });
  });

  it("parses an explicit empty MVP provider list as empty", () => {
    applyBaseTestEnv({
      MVP_MODE: "true",
      MVP_ENABLED_COMMUNICATION_PROVIDERS: " "
    });

    expect(getEnv()).toMatchObject({
      MVP_MODE: true,
      MVP_ENABLED_COMMUNICATION_PROVIDERS: []
    });
  });

  it("rejects unknown MVP communication providers", () => {
    applyBaseTestEnv({
      MVP_ENABLED_COMMUNICATION_PROVIDERS: "manual_import,firefly_ai"
    });

    expectEnvIssue("MVP_ENABLED_COMMUNICATION_PROVIDERS");
  });

  it("parses image context flags and MIME type allow lists", () => {
    applyBaseTestEnv({
      MVP_ENABLE_IMAGE_CONTEXT: "false",
      MVP_ENABLE_IMAGE_VISION_SUMMARY: "true",
      MVP_IMAGE_CONTEXT_ALLOWED_MIME_TYPES: "image/png, image/webp, image/png",
      MVP_CONTEXT_ALLOWED_FILE_MIME_TYPES: "text/plain,text/markdown"
    });

    expect(getEnv()).toMatchObject({
      MVP_ENABLE_IMAGE_CONTEXT: false,
      MVP_ENABLE_IMAGE_VISION_SUMMARY: true,
      MVP_IMAGE_CONTEXT_ALLOWED_MIME_TYPES: ["image/png", "image/webp"],
      MVP_CONTEXT_ALLOWED_FILE_MIME_TYPES: ["text/plain", "text/markdown"]
    });
  });
});

describe("production environment safety", () => {
  it("resolves DEPLOYMENT_ENV from NODE_ENV when omitted for backward compatibility", () => {
    applyBaseTestEnv({ NODE_ENV: "test" });
    expect(getEnv()).toMatchObject({ NODE_ENV: "test", DEPLOYMENT_ENV: "test" });

    applyBaseTestEnv({ NODE_ENV: "development" });
    expect(getEnv()).toMatchObject({ NODE_ENV: "development", DEPLOYMENT_ENV: "development" });

    applyBaseProductionEnv();
    expect(getEnv()).toMatchObject({ NODE_ENV: "production", DEPLOYMENT_ENV: "production" });
  });

  it("keeps NODE_ENV=production strict when DEPLOYMENT_ENV is omitted", () => {
    applyBaseProductionEnv({
      AI_PROVIDER: "openai", OPENAI_API_KEY: "test-key",
      TRACE_EXPORTER_OTLP_ENDPOINT: "",
      ERROR_AGGREGATION_DSN: "",
      UPTIME_CHECK_URLS: "",
      METRICS_TOKEN: "",
      SOCRATES_MODEL_FAST_INPUT_COST_PER_1M: "0"
    });

    for (const path of [
      "TRACE_EXPORTER_OTLP_ENDPOINT",
      "ERROR_AGGREGATION_DSN",
      "UPTIME_CHECK_URLS",
      "METRICS_TOKEN",
      "SOCRATES_MODEL_FAST_INPUT_COST_PER_1M"
    ]) {
      expectEnvIssue(path);
    }
  });

  it("allows staging to run NODE_ENV=production without production-only ops, cost, storage, and vault blockers", () => {
    applyBaseStagingEnv();

    expect(getEnv()).toMatchObject({
      NODE_ENV: "production",
      DEPLOYMENT_ENV: "staging",
      QUEUE_MODE: "inline",
      STORAGE_DRIVER: "local",
      CONNECTOR_CREDENTIAL_VAULT_MODE: "encrypted_file",
      METRICS_TOKEN: "",
      TRACE_EXPORTER_OTLP_ENDPOINT: undefined,
      ERROR_AGGREGATION_DSN: undefined,
      UPTIME_CHECK_URLS: "",
      SOCRATES_MODEL_FAST_INPUT_COST_PER_1M: 0
    });
  });

  it("keeps production-like security validation in staging", () => {
    applyBaseStagingEnv({ JWT_ACCESS_SECRET: "change_me_access" });
    expectEnvIssue("JWT_ACCESS_SECRET");

    applyBaseStagingEnv({ CORS_ALLOWED_ORIGINS: "https://staging.orchestra.example,*" });
    expectEnvIssue("CORS_ALLOWED_ORIGINS");

    applyBaseStagingEnv({ SIGNUP_MODE: "open" });
    expectEnvIssue("SIGNUP_MODE");

    applyBaseStagingEnv({ SOCRATES_MODEL_FAST: "test-model" });
    expectEnvIssue("SOCRATES_MODEL_FAST");
  });

  it("requires OpenAI runtime models in staging and production", () => {
    for (const field of [
      "SOCRATES_MODEL_FAST",
      "SOCRATES_MODEL_HIGH_QUALITY",
      "SOCRATES_MODEL_FALLBACK",
      "SOCRATES_CLASSIFIER_MODEL",
      "SOCRATES_SUMMARY_MODEL",
      "VSCODE_SOCRATES_MODEL"
    ] as const) {
      applyBaseStagingEnv({ AI_PROVIDER: "openai", OPENAI_API_KEY: "sk-test-openai-key", [field]: "claude-3-5-haiku-latest" });
      expectEnvIssue(field);

      applyBaseProductionEnv({ AI_PROVIDER: "openai", OPENAI_API_KEY: "sk-test-openai-key", [field]: "claude-opus-4-20250514" });
      expectEnvIssue(field);
    }

    applyBaseProductionEnv({
      AI_PROVIDER: "openai", OPENAI_API_KEY: "sk-test-openai-key",
      OPENAI_GENERATION_MODEL: "gpt-4o-mini",
      SOCRATES_MODEL_FAST: "gpt-4o-mini",
      SOCRATES_MODEL_HIGH_QUALITY: "gpt-4o-mini",
      SOCRATES_MODEL_FALLBACK: "gpt-4o-mini",
      SOCRATES_CLASSIFIER_MODEL: "gpt-4o-mini",
      SOCRATES_SUMMARY_MODEL: "gpt-4o-mini",
      VSCODE_SOCRATES_MODEL: "gpt-5.4-mini"
    });

    expect(getEnv()).toMatchObject({
      OPENAI_GENERATION_MODEL: "gpt-4o-mini",
      SOCRATES_MODEL_FAST: "gpt-4o-mini",
      SOCRATES_CLASSIFIER_MODEL: "gpt-4o-mini",
      VSCODE_SOCRATES_MODEL: "gpt-5.4-mini"
    });
  });

  it("rejects inherited non-OpenAI task model defaults in OpenAI beta runtime", () => {
    applyBaseStagingEnv({
      AI_PROVIDER: "openai", OPENAI_API_KEY: "sk-test-openai-key",
      OPENAI_GENERATION_MODEL: "gpt-4o-mini",
      SOCRATES_MODEL_FAST: "claude-3-7-sonnet-latest",
      SOCRATES_MODEL_HIGH_QUALITY: "claude-3-7-sonnet-latest",
      SOCRATES_MODEL_FALLBACK: "claude-3-7-sonnet-latest",
      SOCRATES_CLASSIFIER_MODEL: "claude-3-7-sonnet-latest",
      SOCRATES_SUMMARY_MODEL: "claude-3-7-sonnet-latest"
    });

    expectEnvIssue("SOCRATES_MODEL_FAST");

    applyBaseStagingEnv({
      AI_PROVIDER: "openai", OPENAI_API_KEY: "sk-test-openai-key",
      OPENAI_GENERATION_MODEL: "claude-3-7-sonnet-latest",
      SOCRATES_MODEL_FAST: "gpt-4o-mini",
      SOCRATES_MODEL_HIGH_QUALITY: "gpt-4o-mini",
      SOCRATES_MODEL_FALLBACK: "gpt-4o-mini",
      SOCRATES_CLASSIFIER_MODEL: "gpt-4o-mini",
      SOCRATES_SUMMARY_MODEL: "gpt-4o-mini"
    });
    expectEnvIssue("OPENAI_GENERATION_MODEL");
  });

  it("does not require a third-party key for deterministic beta reranking", () => {
    applyBaseProductionEnv({ SOCRATES_RERANK_PROVIDER: "deterministic" });
    expect(getEnv()).toMatchObject({ SOCRATES_RERANK_PROVIDER: "deterministic" });
  });

  it("allows a Groq-only production deployment without OpenAI model or embedding prices", () => {
    applyBaseProductionEnv({
      GROQ_API_KEY: "test-groq-secret",
      OPENAI_API_KEY: "",
      SOCRATES_MODEL_FAST_INPUT_COST_PER_1M: "0",
      SOCRATES_MODEL_FAST_OUTPUT_COST_PER_1M: "0",
      SOCRATES_EMBEDDING_COST_PER_1M: "0",
    });
    expect(getEnv()).toMatchObject({
      GROQ_GENERATION_MODEL: "openai/gpt-oss-20b",
      GROQ_TRANSCRIPTION_MODEL: "whisper-large-v3-turbo",
    });
  });

  it("requires nonzero paid rerank cost only when a paid reranker is enabled", () => {
    applyBaseProductionEnv({ SOCRATES_RERANK_PROVIDER: "openai", SOCRATES_RERANK_COST_PER_1K: "0" });
    expectEnvIssue("SOCRATES_RERANK_COST_PER_1K");
  });

  it("rejects local storage in production", () => {
    applyBaseProductionEnv({ STORAGE_DRIVER: "local" });

    expectEnvIssue("STORAGE_DRIVER");
  });

  it("allows persistent self-hosted storage and core CRM without an AI key", () => {
    applyBaseProductionEnv({
      DEPLOYMENT_TARGET: "self_hosted",
      STORAGE_DRIVER: "local",
      STORAGE_LOCAL_ROOT: "/app/storage",
      OBSERVABILITY_MODE: "platform",
      ORCHESTRA_PROFILE: "mvp_beta",
      SIGNUP_MODE: "disabled",
      VSCODE_CONNECTOR_TOKEN_SECRET: "dedicated_self_hosted_token_secret_123"
    });
    expect(getEnv()).toMatchObject({ AI_PROVIDER: "groq", OPENAI_EMBEDDINGS_ENABLED: false, STORAGE_DRIVER: "local" });
  });

  it("requires an OpenAI key only when explicitly enabling an OpenAI capability", () => {
    applyBaseTestEnv({ OPENAI_API_KEY: " " });
    expect(getEnv()).toMatchObject({ AI_PROVIDER: "groq", OPENAI_EMBEDDINGS_ENABLED: false });
    applyBaseTestEnv({ AI_PROVIDER: "openai" });
    expectEnvIssue("OPENAI_API_KEY");
    applyBaseTestEnv({ OPENAI_EMBEDDINGS_ENABLED: "true" });
    expectEnvIssue("OPENAI_API_KEY");
  });

  it("supports a hosted workspace with private Blob storage and platform monitoring", () => {
    applyBaseProductionEnv({
      AUTH_MODE: "workspace", STORAGE_DRIVER: "vercel_blob", BLOB_STORE_ID: "store_connected",
      OBSERVABILITY_MODE: "platform", TRACE_EXPORTER_OTLP_ENDPOINT: "", ERROR_AGGREGATION_DSN: "",
      UPTIME_CHECK_URLS: "", SOCRATES_MODEL_FAST_INPUT_COST_PER_1M: "0",
      VERCEL_URL: "playground-crm-deployment.vercel.app"
    });
    const env = getEnv();
    expect(env.STORAGE_DRIVER).toBe("vercel_blob");
    expect(env.CORS_ALLOWED_ORIGINS.split(",")).toContain("https://playground-crm-deployment.vercel.app");
    process.env.BLOB_STORE_ID = "";
    expectEnvIssue("BLOB_STORE_ID");
  });

  it("keeps the hosted application storage setting separate from the container builder", () => {
    applyBaseProductionEnv({ STORAGE_DRIVER: "overlay", PLAYGROUND_STORAGE_DRIVER: "vercel_blob", BLOB_STORE_ID: "store_connected" });
    expect(getEnv().STORAGE_DRIVER).toBe("vercel_blob");
  });

  it("still requires cost tracking when AI is enabled in a hosted workspace", () => {
    applyBaseProductionEnv({ AUTH_MODE: "workspace", AI_PROVIDER: "openai", OPENAI_API_KEY: "test-key", SOCRATES_MODEL_FAST_INPUT_COST_PER_1M: "0" });
    expectEnvIssue("SOCRATES_MODEL_FAST_INPUT_COST_PER_1M");
  });

  it("allows password login without an AI subscription while preserving production checks", () => {
    applyBaseProductionEnv({ AUTH_MODE: "required", SOCRATES_MODEL_FAST_INPUT_COST_PER_1M: "0" });
    expect(getEnv().AUTH_MODE).toBe("required");
    process.env.AI_PROVIDER = "openai";
    process.env.OPENAI_API_KEY = "test-key";
    expectEnvIssue("SOCRATES_MODEL_FAST_INPUT_COST_PER_1M");
  });

  it("rejects wildcard CORS in production", () => {
    applyBaseProductionEnv({ CORS_ALLOWED_ORIGINS: "https://app.orchestra.example,*" });

    expectEnvIssue("CORS_ALLOWED_ORIGINS");
  });

  it("rejects weak production JWT and token secrets", () => {
    applyBaseProductionEnv({
      JWT_ACCESS_SECRET: "change_me_access",
      JWT_REFRESH_SECRET: "dev_refresh_secret",
      CONNECTOR_OAUTH_STATE_SECRET: "change_me_connector_state_secret",
      CONNECTOR_CREDENTIAL_ENCRYPTION_KEY: "change_me_connector_credential_encryption_key",
      CLIENT_SHARE_TOKEN_SECRET: "change_me_client_share_secret",
      METRICS_TOKEN: ""
    });

    for (const path of [
      "JWT_ACCESS_SECRET",
      "JWT_REFRESH_SECRET",
      "CONNECTOR_OAUTH_STATE_SECRET",
      "CONNECTOR_CREDENTIAL_ENCRYPTION_KEY",
      "CLIENT_SHARE_TOKEN_SECRET",
      "METRICS_TOKEN"
    ]) {
      expectEnvIssue(path);
    }
  });

  it("requires access and refresh JWT secrets to be different in production", () => {
    applyBaseProductionEnv({
      JWT_ACCESS_SECRET: "same_jwt_secret_32_chars_minimum",
      JWT_REFRESH_SECRET: "same_jwt_secret_32_chars_minimum"
    });

    expectEnvIssue("JWT_REFRESH_SECRET");
  });

  it("accepts explicit production storage, CORS, queue, managed vault, and strong secrets", () => {
    applyBaseProductionEnv();

    expect(getEnv()).toMatchObject({
      NODE_ENV: "production",
      QUEUE_MODE: "bullmq",
      STORAGE_DRIVER: "s3",
      CONNECTOR_CREDENTIAL_VAULT_MODE: "managed_reference",
      SECURITY_HEADERS_ENABLED: true,
      RATE_LIMIT_ENABLED: true
    });
  });

  it("rejects local encrypted credential-vault mode in production", () => {
    applyBaseProductionEnv({ CONNECTOR_CREDENTIAL_VAULT_MODE: "encrypted_file" });

    expectEnvIssue("CONNECTOR_CREDENTIAL_VAULT_MODE");
  });

  it("requires security headers and generic rate limiting in production", () => {
    applyBaseProductionEnv({ SECURITY_HEADERS_ENABLED: "false" });
    expectEnvIssue("SECURITY_HEADERS_ENABLED");

    applyBaseProductionEnv({ RATE_LIMIT_ENABLED: "false" });
    expectEnvIssue("RATE_LIMIT_ENABLED");
  });

  it("requires production observability sinks and uptime checks", () => {
    applyBaseProductionEnv({ TRACE_EXPORTER_OTLP_ENDPOINT: "" });
    expectEnvIssue("TRACE_EXPORTER_OTLP_ENDPOINT");

    applyBaseProductionEnv({ ERROR_AGGREGATION_DSN: "" });
    expectEnvIssue("ERROR_AGGREGATION_DSN");

    applyBaseProductionEnv({ UPTIME_CHECK_URLS: "" });
    expectEnvIssue("UPTIME_CHECK_URLS");
  });

  it("rejects open signup and missing client portal URL policy in production", () => {
    applyBaseProductionEnv({ SIGNUP_MODE: "open" });
    expectEnvIssue("SIGNUP_MODE");

    applyBaseProductionEnv({ SIGNUP_MODE: "invite_only", SIGNUP_ALLOWED_EMAIL_DOMAINS: "" });
    expectEnvIssue("SIGNUP_ALLOWED_EMAIL_DOMAINS");

    applyBaseProductionEnv({ FRONTEND_BASE_URL: "", CLIENT_PORTAL_BASE_URL: "" });
    expectEnvIssue("CLIENT_PORTAL_BASE_URL");
  });

  it("requires credential encryption key to be separate from OAuth state signing in production", () => {
    applyBaseProductionEnv({
      CONNECTOR_OAUTH_STATE_SECRET: "same_connector_secret_32_chars_minimum",
      CONNECTOR_CREDENTIAL_ENCRYPTION_KEY: "same_connector_secret_32_chars_minimum"
    });

    expectEnvIssue("CONNECTOR_CREDENTIAL_ENCRYPTION_KEY");
  });

  it("requires Fireflies secrets only when live API or webhook modes are enabled", () => {
    applyBaseProductionEnv({ FIREFLIES_READINESS_MODE: "manual_only" });
    expect(getEnv()).toMatchObject({ FIREFLIES_READINESS_MODE: "manual_only" });

    applyBaseProductionEnv({ FIREFLIES_READINESS_MODE: "api", FIREFLIES_API_KEY: "" });
    expectEnvIssue("FIREFLIES_API_KEY");

    applyBaseProductionEnv({ FIREFLIES_READINESS_MODE: "webhook", FIREFLIES_WEBHOOK_SECRET: "" });
    expectEnvIssue("FIREFLIES_WEBHOOK_SECRET");
  });

  it("rejects non-official Fireflies API base URLs in production", () => {
    applyBaseProductionEnv({
      FIREFLIES_READINESS_MODE: "api",
      FIREFLIES_API_KEY: "fireflies-api-key",
      FIREFLIES_API_BASE_URL: "https://fireflies-proxy.internal/graphql"
    });

    expectEnvIssue("FIREFLIES_API_BASE_URL");
  });

  it("accepts blank optional Fireflies smoke placeholders from copied env examples", () => {
    applyBaseProductionEnv({
      FIREFLIES_SMOKE_BASE_URL: "",
      FIREFLIES_SMOKE_MANAGER_EMAIL: "",
      FIREFLIES_SMOKE_MANAGER_PASSWORD: "",
      FIREFLIES_SMOKE_PROJECT_ID: "",
      FIREFLIES_SMOKE_TRANSCRIPT_ID: ""
    });

    expect(getEnv()).toMatchObject({
      FIREFLIES_SMOKE_BASE_URL: undefined,
      FIREFLIES_SMOKE_MANAGER_EMAIL: undefined,
      FIREFLIES_SMOKE_MANAGER_PASSWORD: undefined,
      FIREFLIES_SMOKE_PROJECT_ID: undefined,
      FIREFLIES_SMOKE_TRANSCRIPT_ID: undefined
    });
  });
});
