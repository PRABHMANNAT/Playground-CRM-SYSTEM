import type { CommunicationConnector, CommunicationSyncType } from "@prisma/client";
import type { AppEnv } from "../../../config/env.js";
import { AppError } from "../../../app/errors.js";
import type { CommunicationProviderAdapter, ProviderConnectResult, ProviderSyncResult } from "./provider.interface.js";

export class ClickUpProvider implements CommunicationProviderAdapter {
  readonly provider = "clickup" as const;

  constructor(private readonly env: AppEnv) {}

  async connect(_input: { projectId: string; actorUserId: string; oauthState?: string }): Promise<ProviderConnectResult> {
    throw new AppError(501, "ClickUp OAuth is planned but not implemented in Step 1", "clickup_oauth_not_implemented", {
      provider: this.provider,
      requiredConfig: ["CLICKUP_CLIENT_ID", "CLICKUP_CLIENT_SECRET", "CLICKUP_REDIRECT_URI"],
      apiBaseUrl: this.env.CLICKUP_API_BASE_URL,
      docs: ["https://developer.clickup.com/docs/authentication"],
      truthModel: "clickup_evidence_only_not_product_brain_truth"
    });
  }

  async sync(_input: {
    projectId: string;
    connector: CommunicationConnector;
    credential: Record<string, unknown> | null;
    syncType: CommunicationSyncType;
    webhookPayload?: Record<string, unknown>;
    batchSize: number;
    maxBackfillDays: number;
  }): Promise<ProviderSyncResult> {
    throw new AppError(501, "ClickUp sync/backfill is planned but not implemented in Step 1", "clickup_sync_not_implemented", {
      provider: this.provider,
      normalizedModel: {
        task: "communication_thread",
        task_comment: "communication_message",
        task_update_or_status_change: "communication_message"
      },
      docs: ["https://developer.clickup.com/reference/gettask", "https://developer.clickup.com/reference/gettaskcomments"],
      truthModel: "clickup_evidence_only_not_product_brain_truth"
    });
  }

  async verifyWebhook(_input: {
    headers: Record<string, string | string[] | undefined>;
    rawBody: string;
    body: unknown;
    query?: Record<string, string | string[] | undefined>;
    connectors: CommunicationConnector[];
  }): Promise<never> {
    throw new AppError(501, "ClickUp webhooks are planned but not implemented in Step 1", "clickup_webhook_not_implemented", {
      provider: this.provider,
      requiredConfig: ["CLICKUP_WEBHOOK_SECRET"],
      docs: ["https://developer.clickup.com/docs/webhooks"],
      truthModel: "clickup_webhook_payloads_will_be_evidence_only"
    });
  }
}
