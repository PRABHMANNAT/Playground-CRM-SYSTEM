import type { CommunicationConnectorStatus, CommunicationProvider } from "@prisma/client";
import type { AppEnv } from "../../config/env.js";
import { isMvpBetaMode } from "../../lib/beta/policy.js";
import { isProviderEnabledForMvp } from "../../lib/mvp/policy.js";

export type ProviderReadinessState = "enabled" | "disabled" | "readiness_gated" | "error" | "revoked";

export interface ProviderReadiness {
  state: ProviderReadinessState;
  canConnect: boolean;
  canSync: boolean;
  canManualImport: boolean;
  canWebhook: boolean;
  reasons: string[];
  missingConfig: string[];
  deferredFeatures: string[];
}

function hasAll(env: AppEnv, fields: Array<keyof AppEnv>) {
  return fields.filter((field) => !env[field]);
}

export function getProviderReadiness(
  env: AppEnv,
  provider: CommunicationProvider,
  connector?: {
    status?: CommunicationConnectorStatus | string | null;
    configJson?: unknown;
  }
): ProviderReadiness {
  if (connector?.status === "revoked") {
    return {
      state: "revoked",
      canConnect: false,
      canSync: false,
      canManualImport: false,
      canWebhook: false,
      reasons: ["connector_revoked"],
      missingConfig: [],
      deferredFeatures: []
    };
  }

  if (connector?.status === "error") {
    return {
      ...baseReadiness(env, provider, connector),
      state: "error",
      reasons: ["connector_error", ...baseReadiness(env, provider, connector).reasons]
    };
  }

  return baseReadiness(env, provider, connector);
}

function baseReadiness(
  env: AppEnv,
  provider: CommunicationProvider,
  connector?: {
    configJson?: unknown;
  }
): ProviderReadiness {
  if (!isProviderEnabledForMvp(env, provider)) {
    return {
      state: "disabled",
      canConnect: false,
      canSync: false,
      canManualImport: false,
      canWebhook: false,
      reasons: ["disabled_in_mvp_mode"],
      missingConfig: [],
      deferredFeatures: ["provider_disabled_by_mvp_profile"]
    };
  }

  if (provider === "manual_import") {
    return {
      state: "enabled",
      canConnect: true,
      canSync: false,
      canManualImport: true,
      canWebhook: false,
      reasons: ["manual_import_available_without_external_credentials", "manual_import_has_no_external_sync_source"],
      missingConfig: [],
      deferredFeatures: []
    };
  }

  if (provider === "slack") {
    if (isMvpBetaMode(env) && env.BETA_SLACK_CONNECTOR_ENABLED === false) {
      return {
        state: "disabled",
        canConnect: false,
        canSync: false,
        canManualImport: false,
        canWebhook: false,
        reasons: ["beta_slack_connector_disabled"],
        missingConfig: [],
        deferredFeatures: ["slack_connector_disabled_by_beta_env"]
      };
    }
    if (env.SLACK_CONNECTOR_ENABLED === false) {
      return {
        state: "disabled",
        canConnect: false,
        canSync: false,
        canManualImport: false,
        canWebhook: false,
        reasons: ["slack_connector_disabled"],
        missingConfig: [],
        deferredFeatures: ["slack_connector_disabled_by_env"]
      };
    }
    const missing = hasAll(env, ["SLACK_CLIENT_ID", "SLACK_CLIENT_SECRET", "SLACK_REDIRECT_URI", "SLACK_SIGNING_SECRET"]);
    return readinessFromMissing(missing, {
      enabledReason: "slack_oauth_and_webhooks_configured",
      gatedReason: "slack_configuration_incomplete",
      canSync: env.SLACK_BACKFILL_ENABLED !== false,
      canWebhook:
        env.SLACK_WEBHOOKS_ENABLED !== false &&
        (!isMvpBetaMode(env) || env.BETA_SLACK_WEBHOOKS_ENABLED === true),
      deferredFeatures: [
        ...(env.SLACK_BACKFILL_ENABLED === false ? ["slack_backfill_disabled_by_env"] : []),
        ...(env.SLACK_WEBHOOKS_ENABLED === false ? ["slack_webhooks_disabled_by_env"] : []),
        ...(isMvpBetaMode(env) && env.BETA_SLACK_WEBHOOKS_ENABLED === false ? ["beta_slack_webhooks_deferred"] : []),
        ...(env.SLACK_WRITE_ACTIONS_ENABLED ? ["slack_write_actions_must_remain_disabled_for_mvp"] : [])
      ]
    });
  }

  if (provider === "gmail") {
    const missing = hasAll(env, ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_REDIRECT_URI"]);
    return readinessFromMissing(missing, {
      enabledReason: "gmail_oauth_configured",
      gatedReason: "gmail_configuration_incomplete",
      canSync: true,
      deferredFeatures: env.GOOGLE_PUBSUB_TOPIC ? [] : ["gmail_push_watch_deferred_without_google_pubsub_topic"]
    });
  }

  if (provider === "outlook") {
    const missing = hasAll(env, [
      "MICROSOFT_CLIENT_ID",
      "MICROSOFT_CLIENT_SECRET",
      "MICROSOFT_REDIRECT_URI",
      "MICROSOFT_TENANT_ID"
    ]);
    return readinessFromMissing(missing, {
      enabledReason: "microsoft_oauth_configured_for_outlook",
      gatedReason: "microsoft_configuration_incomplete",
      canSync: true,
      deferredFeatures: []
    });
  }

  if (provider === "microsoft_teams") {
    const missing = hasAll(env, [
      "MICROSOFT_CLIENT_ID",
      "MICROSOFT_CLIENT_SECRET",
      "MICROSOFT_REDIRECT_URI",
      "MICROSOFT_TENANT_ID"
    ]);
    const config = (connector?.configJson ?? {}) as Record<string, unknown>;
    const hasTeamsConfig = Array.isArray(config.teams) && config.teams.length > 0;
    const readiness = readinessFromMissing(missing, {
      enabledReason: "microsoft_oauth_configured_for_teams",
      gatedReason: "microsoft_configuration_incomplete",
      canSync: hasTeamsConfig,
      deferredFeatures: []
    });
    return {
      ...readiness,
      reasons: hasTeamsConfig ? readiness.reasons : [...readiness.reasons, "teams_channel_config_required_for_sync"],
      canSync: readiness.canSync && hasTeamsConfig
    };
  }

  if (provider === "fireflies_ai") {
    return firefliesReadiness(env);
  }

  if (provider === "clickup") {
    if (env.CLICKUP_CONNECTOR_ENABLED === false) {
      return {
        state: "disabled",
        canConnect: false,
        canSync: false,
        canManualImport: false,
        canWebhook: false,
        reasons: ["clickup_connector_disabled"],
        missingConfig: [],
        deferredFeatures: ["clickup_connector_disabled_by_env"]
      };
    }
    const oauthMissing = hasAll(env, ["CLICKUP_CLIENT_ID", "CLICKUP_CLIENT_SECRET", "CLICKUP_REDIRECT_URI"]);
    const webhookMissing = env.CLICKUP_WEBHOOKS_ENABLED === false ? [] : hasAll(env, ["CLICKUP_WEBHOOK_SECRET"]);
    const missing = [...oauthMissing, ...webhookMissing];
    if (oauthMissing.length > 0) {
      return {
        state: "readiness_gated",
        canConnect: false,
        canSync: false,
        canManualImport: false,
        canWebhook: false,
        reasons: ["clickup_configuration_incomplete"],
        missingConfig: missing,
        deferredFeatures: [
          ...(env.CLICKUP_BACKFILL_ENABLED === false ? ["clickup_backfill_disabled_by_env"] : []),
          ...(env.CLICKUP_WEBHOOKS_ENABLED === false ? ["clickup_webhooks_disabled_by_env"] : []),
          ...(env.CLICKUP_WRITE_ACTIONS_ENABLED ? ["clickup_write_actions_must_remain_disabled"] : [])
        ]
      };
    }
    return {
      state: "enabled",
      canConnect: true,
      canSync: env.CLICKUP_BACKFILL_ENABLED !== false,
      canManualImport: false,
      canWebhook: env.CLICKUP_WEBHOOKS_ENABLED !== false && webhookMissing.length === 0,
      reasons: [
        "clickup_oauth_configured",
        ...(webhookMissing.length > 0 ? ["clickup_webhook_secret_missing_until_webhooks_registered"] : ["clickup_webhook_secret_configured"])
      ],
      missingConfig: missing,
      deferredFeatures: [
        "clickup_write_actions_disabled",
        "clickup_attachment_ingestion_disabled",
        ...(env.CLICKUP_BACKFILL_ENABLED === false ? ["clickup_backfill_disabled_by_env"] : []),
        ...(env.CLICKUP_WEBHOOKS_ENABLED === false ? ["clickup_webhooks_disabled_by_env"] : [])
      ]
    };
  }

  if (provider === "granola") {
    if (env.GRANOLA_CONNECTOR_ENABLED === false) {
      return {
        state: "disabled",
        canConnect: false,
        canSync: false,
        canManualImport: false,
        canWebhook: false,
        reasons: ["granola_connector_disabled"],
        missingConfig: [],
        deferredFeatures: ["granola_connector_disabled_by_env"]
      };
    }
    const readiness = readinessFromMissing(hasAll(env, ["GRANOLA_API_BASE_URL"]), {
      enabledReason: connector ? "granola_connector_ready" : "granola_api_key_connection_available",
      gatedReason: "granola_configuration_incomplete",
      canSync: Boolean(connector) && (env.GRANOLA_BACKFILL_ENABLED !== false || env.GRANOLA_INCREMENTAL_SYNC_ENABLED !== false),
      canWebhook: false,
      deferredFeatures: [
        "granola_webhooks_not_supported",
        "granola_write_actions_disabled",
        "granola_note_creation_disabled",
        "granola_note_update_disabled",
        "granola_audio_sync_not_supported",
        ...(env.GRANOLA_BACKFILL_ENABLED === false ? ["granola_backfill_disabled_by_env"] : []),
        ...(env.GRANOLA_INCREMENTAL_SYNC_ENABLED === false ? ["granola_incremental_sync_disabled_by_env"] : []),
        ...(env.GRANOLA_WRITE_ACTIONS_ENABLED ? ["granola_write_actions_must_remain_disabled"] : []),
        ...(env.GRANOLA_ATTACHMENT_INGESTION_ENABLED ? ["granola_attachment_ingestion_must_remain_disabled"] : [])
      ]
    });
    return {
      ...readiness,
      reasons: connector == null ? [...readiness.reasons, "granola_connector_not_connected"] : readiness.reasons,
      canSync: readiness.canSync && Boolean(connector)
    };
  }

  if (env.WHATSAPP_READINESS_MODE === "disabled") {
    return {
      state: "disabled",
      canConnect: false,
      canSync: false,
      canManualImport: false,
      canWebhook: false,
      reasons: ["whatsapp_readiness_mode_disabled"],
      missingConfig: [],
      deferredFeatures: ["whatsapp_outbound_messaging_deferred"]
    };
  }

  const missing = hasAll(env, ["WHATSAPP_WEBHOOK_VERIFY_TOKEN", "WHATSAPP_APP_SECRET"]);
  return readinessFromMissing(missing, {
      enabledReason: "whatsapp_inbound_webhook_configured",
      gatedReason: "whatsapp_webhook_configuration_incomplete",
      canSync: false,
      canWebhook: true,
      deferredFeatures: ["whatsapp_manual_sync_noop", "whatsapp_outbound_messaging_deferred"]
  });
}

function firefliesReadiness(env: AppEnv): ProviderReadiness {
  if (env.FIREFLIES_READINESS_MODE === "disabled") {
    return {
      state: "disabled",
      canConnect: false,
      canSync: false,
      canManualImport: false,
      canWebhook: false,
      reasons: ["fireflies_readiness_mode_disabled"],
      missingConfig: [],
      deferredFeatures: ["fireflies_manual_import_disabled", "fireflies_live_api_disabled"]
    };
  }

  const apiEnabled = env.FIREFLIES_READINESS_MODE === "api" || env.FIREFLIES_READINESS_MODE === "api_and_webhook";
  const webhookEnabled =
    env.FIREFLIES_READINESS_MODE === "webhook" || env.FIREFLIES_READINESS_MODE === "api_and_webhook";
  const missingConfig = [
    ...(apiEnabled && !env.FIREFLIES_API_KEY ? ["FIREFLIES_API_KEY"] : []),
    ...(webhookEnabled && !env.FIREFLIES_WEBHOOK_SECRET ? ["FIREFLIES_WEBHOOK_SECRET"] : [])
  ];

  if (missingConfig.length > 0) {
    return {
      state: "readiness_gated",
      canConnect: true,
      canSync: false,
      canManualImport: true,
      canWebhook: false,
      reasons: ["manual_import_available_live_api_gated", "fireflies_configuration_incomplete"],
      missingConfig,
      deferredFeatures: ["fireflies_live_sync_gated_until_credentials_configured"]
    };
  }

  if (env.FIREFLIES_READINESS_MODE === "manual_only") {
    return {
      state: "readiness_gated",
      canConnect: true,
      canSync: false,
      canManualImport: true,
      canWebhook: false,
      reasons: ["manual_import_available_live_api_gated"],
      missingConfig: [],
      deferredFeatures: ["fireflies_live_sync_disabled_in_manual_only_mode", "fireflies_webhook_disabled_in_manual_only_mode"]
    };
  }

  return {
    state: "enabled",
    canConnect: true,
    canSync: apiEnabled,
    canManualImport: true,
    canWebhook: webhookEnabled,
    reasons: [apiEnabled ? "fireflies_api_configured" : "fireflies_webhook_configured"],
    missingConfig: [],
    deferredFeatures: apiEnabled ? [] : ["fireflies_pull_sync_disabled_without_api_mode"]
  };
}

function readinessFromMissing(
  missingConfig: string[],
  input: {
    enabledReason: string;
    gatedReason: string;
    canSync: boolean;
    canWebhook?: boolean;
    deferredFeatures: string[];
  }
): ProviderReadiness {
  if (missingConfig.length > 0) {
    return {
      state: "readiness_gated",
      canConnect: false,
      canSync: false,
      canManualImport: false,
      canWebhook: false,
      reasons: [input.gatedReason],
      missingConfig,
      deferredFeatures: input.deferredFeatures
    };
  }

  return {
    state: "enabled",
    canConnect: true,
    canSync: input.canSync,
    canManualImport: false,
    canWebhook: input.canWebhook ?? false,
    reasons: [input.enabledReason],
    missingConfig: [],
    deferredFeatures: input.deferredFeatures
  };
}
