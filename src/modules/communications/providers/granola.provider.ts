import type { CommunicationConnector, CommunicationSyncType } from "@prisma/client";
import type { AppEnv } from "../../../config/env.js";
import { AppError } from "../../../app/errors.js";
import type {
  CommunicationProviderAdapter,
  ProviderConnectResult,
  ProviderSyncResult,
  ProviderWebhookRegistrationResult,
  ProviderWebhookVerificationResult
} from "./provider.interface.js";

type GranolaConnectBody = {
  apiKey?: unknown;
  managedSecretRef?: unknown;
  keyType?: unknown;
  config?: unknown;
};

const GRANOLA_SAFE_CONFIG_KEYS = new Set([
  "keyType",
  "workspaceScope",
  "selectedFolderIds",
  "selectedFolderNames",
  "syncSince",
  "lastGranolaCursor",
  "lastGranolaUpdatedAfter",
  "includeTranscript",
  "includeSummary",
  "includeCalendarEvent",
  "includeAttendees",
  "maxBackfillDays",
  "syncBatchSize"
]);

const GRANOLA_SECRET_KEY_PATTERN = /api[_-]?key|token|authorization|bearer|secret|credential|password|private[_-]?key/i;

export class GranolaProvider implements CommunicationProviderAdapter {
  readonly provider = "granola" as const;

  constructor(
    private readonly env: AppEnv,
    private readonly fetchImpl: typeof fetch = fetch
  ) {}

  async connect(input: { projectId: string; actorUserId: string; body?: unknown }): Promise<ProviderConnectResult> {
    const parsed = this.parseConnectBody(input.body);
    const config = this.buildSafeConfig(parsed);

    if (parsed.apiKey) {
      if (this.env.CONNECTOR_CREDENTIAL_VAULT_MODE === "managed_reference") {
        throw new AppError(
          422,
          "Granola raw API keys cannot be accepted when the credential vault is in managed-reference mode",
          "granola_managed_secret_ref_required"
        );
      }

      return {
        mode: "connected",
        status: "connected",
        accountLabel: `Granola ${config.keyType === "enterprise" ? "Enterprise" : "Personal"}`,
        config,
        credential: {
          mode: "api_key",
          apiKey: parsed.apiKey,
          keyType: config.keyType,
          createdAt: new Date().toISOString()
        }
      };
    }

    return {
      mode: "connected",
      status: "connected",
      accountLabel: `Granola ${config.keyType === "enterprise" ? "Enterprise" : "Managed"}`,
      config,
      credential: {
        mode: "managed_reference",
        managedSecretRef: parsed.managedSecretRef,
        keyType: config.keyType,
        createdAt: new Date().toISOString()
      }
    };
  }

  async sync(input: {
    projectId: string;
    connector: CommunicationConnector;
    credential: Record<string, unknown> | null;
    syncType: CommunicationSyncType;
    batchSize: number;
    maxBackfillDays: number;
  }): Promise<ProviderSyncResult> {
    return {
      queued: false,
      status: "completed",
      summary: {
        provider: "granola",
        syncType: input.syncType,
        step1Only: true,
        reason: "granola_note_sync_deferred_to_step_2",
        connectorId: input.connector.id
      }
    };
  }

  async listChannels(input: { credential: Record<string, unknown> | null }) {
    const token = this.resolveBearerToken(input.credential);
    const response = await this.requestJson(token, "/folders?page_size=30");
    const folders = Array.isArray(response.folders) ? response.folders : [];
    return folders
      .filter((folder): folder is Record<string, unknown> => folder && typeof folder === "object")
      .map((folder) => ({
        id: String(folder.id ?? ""),
        name: String(folder.name ?? "Granola folder"),
        isPrivate: false,
        isArchived: false
      }))
      .filter((folder) => folder.id.length > 0);
  }

  async registerWebhook(_input: {
    connector: CommunicationConnector;
    credential: Record<string, unknown> | null;
    endpointUrl: string;
  }): Promise<ProviderWebhookRegistrationResult> {
    throw new AppError(501, "Granola webhooks are not documented by the official Granola API", "granola_webhooks_not_supported");
  }

  async verifyWebhook(_input: {
    headers: Record<string, string | string[] | undefined>;
    rawBody: string;
    body: unknown;
    query?: Record<string, string | string[] | undefined>;
    connectors: CommunicationConnector[];
    credentialsByConnectorId?: Record<string, Record<string, unknown> | null>;
  }): Promise<ProviderWebhookVerificationResult> {
    throw new AppError(501, "Granola webhooks are not documented by the official Granola API", "granola_webhooks_not_supported");
  }

  async revoke() {
    return;
  }

  private parseConnectBody(body: unknown) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new AppError(400, "Granola API-key connection details are required", "granola_api_key_required");
    }

    const input = body as GranolaConnectBody;
    const apiKey = this.cleanOptionalString(input.apiKey);
    const managedSecretRef = this.cleanOptionalString(input.managedSecretRef);
    if (apiKey && managedSecretRef) {
      throw new AppError(422, "Provide either a Granola API key or a managed secret reference, not both", "granola_credential_ambiguous");
    }
    if (!apiKey && !managedSecretRef) {
      throw new AppError(400, "Granola API key or managed secret reference is required", "granola_api_key_required");
    }
    if (apiKey && (!/^\S{16,}$/.test(apiKey) || /^bearer\s+/i.test(apiKey))) {
      throw new AppError(422, "Granola API key format is invalid", "granola_api_key_invalid");
    }
    if (managedSecretRef && !managedSecretRef.startsWith(this.env.CONNECTOR_MANAGED_SECRET_PREFIX)) {
      throw new AppError(422, "Granola managed secret reference is invalid", "granola_managed_secret_ref_invalid");
    }

    return {
      apiKey,
      managedSecretRef,
      keyType: this.parseKeyType(input.keyType),
      config: this.parseSafeConfig(input.config)
    };
  }

  private buildSafeConfig(input: ReturnType<GranolaProvider["parseConnectBody"]>) {
    return {
      keyType: input.keyType,
      apiBaseUrl: this.env.GRANOLA_API_BASE_URL,
      workspaceScope: input.config.workspaceScope ?? (input.keyType === "enterprise" ? "team_space" : "user_accessible_notes"),
      selectedFolderIds: input.config.selectedFolderIds ?? [],
      selectedFolderNames: input.config.selectedFolderNames ?? [],
      syncSince: input.config.syncSince ?? null,
      lastGranolaCursor: input.config.lastGranolaCursor ?? null,
      lastGranolaUpdatedAfter: input.config.lastGranolaUpdatedAfter ?? null,
      includeTranscript: input.config.includeTranscript ?? this.env.GRANOLA_INCLUDE_TRANSCRIPT_DEFAULT,
      includeSummary: input.config.includeSummary ?? this.env.GRANOLA_INCLUDE_SUMMARY_DEFAULT,
      includeCalendarEvent: input.config.includeCalendarEvent ?? this.env.GRANOLA_INCLUDE_CALENDAR_EVENT_DEFAULT,
      includeAttendees: input.config.includeAttendees ?? this.env.GRANOLA_INCLUDE_ATTENDEES_DEFAULT,
      maxBackfillDays: input.config.maxBackfillDays ?? this.env.GRANOLA_MAX_BACKFILL_DAYS,
      syncBatchSize: Math.min(input.config.syncBatchSize ?? this.env.GRANOLA_SYNC_BATCH_SIZE, 30),
      step1Only: true,
      readFirst: true,
      truthGated: true,
      webhooks: "not_supported"
    };
  }

  private parseSafeConfig(value: unknown) {
    if (value == null) return {};
    if (typeof value !== "object" || Array.isArray(value)) {
      throw new AppError(422, "Granola connector config must be an object", "granola_config_invalid");
    }

    const config = value as Record<string, unknown>;
    for (const key of Object.keys(config)) {
      if (!GRANOLA_SAFE_CONFIG_KEYS.has(key) || GRANOLA_SECRET_KEY_PATTERN.test(key)) {
        throw new AppError(422, "Granola connector config contains an unsupported or unsafe field", "granola_config_unsafe_field", {
          field: key
        });
      }
    }

    return {
      workspaceScope: this.cleanOptionalString(config.workspaceScope),
      selectedFolderIds: this.parseStringArray(config.selectedFolderIds, "selectedFolderIds"),
      selectedFolderNames: this.parseStringArray(config.selectedFolderNames, "selectedFolderNames"),
      syncSince: this.cleanOptionalString(config.syncSince),
      lastGranolaCursor: this.cleanOptionalString(config.lastGranolaCursor),
      lastGranolaUpdatedAfter: this.cleanOptionalString(config.lastGranolaUpdatedAfter),
      includeTranscript: this.parseOptionalBoolean(config.includeTranscript, "includeTranscript"),
      includeSummary: this.parseOptionalBoolean(config.includeSummary, "includeSummary"),
      includeCalendarEvent: this.parseOptionalBoolean(config.includeCalendarEvent, "includeCalendarEvent"),
      includeAttendees: this.parseOptionalBoolean(config.includeAttendees, "includeAttendees"),
      maxBackfillDays: this.parseOptionalInteger(config.maxBackfillDays, "maxBackfillDays", 1, 365),
      syncBatchSize: this.parseOptionalInteger(config.syncBatchSize, "syncBatchSize", 1, 30)
    };
  }

  private parseKeyType(value: unknown) {
    const keyType = this.cleanOptionalString(value) ?? "unknown";
    if (keyType !== "personal" && keyType !== "enterprise" && keyType !== "unknown") {
      throw new AppError(422, "Granola keyType must be personal, enterprise, or unknown", "granola_key_type_invalid");
    }
    return keyType;
  }

  private parseStringArray(value: unknown, field: string) {
    if (value == null) return undefined;
    if (!Array.isArray(value) || value.some((item) => typeof item !== "string" || item.trim().length === 0)) {
      throw new AppError(422, `Granola ${field} must be a string array`, "granola_config_invalid", { field });
    }
    return value.map((item) => item.trim());
  }

  private parseOptionalBoolean(value: unknown, field: string) {
    if (value == null) return undefined;
    if (typeof value !== "boolean") {
      throw new AppError(422, `Granola ${field} must be a boolean`, "granola_config_invalid", { field });
    }
    return value;
  }

  private parseOptionalInteger(value: unknown, field: string, min: number, max: number) {
    if (value == null) return undefined;
    if (!Number.isInteger(value) || (value as number) < min || (value as number) > max) {
      throw new AppError(422, `Granola ${field} is out of range`, "granola_config_invalid", { field, min, max });
    }
    return value as number;
  }

  private cleanOptionalString(value: unknown) {
    if (value == null) return undefined;
    if (typeof value !== "string") {
      return undefined;
    }
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }

  private resolveBearerToken(credential: Record<string, unknown> | null) {
    const apiKey = credential?.apiKey;
    if (typeof apiKey === "string" && apiKey.trim().length > 0) {
      return apiKey.trim();
    }
    throw new AppError(409, "Granola API credential is unavailable for live API calls", "granola_credential_unavailable");
  }

  private async requestJson(token: string, path: string) {
    const response = await this.fetchImpl(`${this.env.GRANOLA_API_BASE_URL.replace(/\/$/, "")}${path}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    if (response.status === 429) {
      throw new AppError(429, "Granola API rate limit exceeded", "granola_rate_limited");
    }
    if (!response.ok) {
      throw new AppError(response.status, "Granola API request failed", "granola_api_error");
    }
    return payload;
  }
}
