import crypto from "node:crypto";
import {
  Prisma,
  type CalendarConnectionStatus,
  type CalendarSyncStatus,
  type CalendarSyncType,
  type ProjectCalendarProvider,
  type ProjectEventSource,
  type ProjectEventType,
  type PrismaClient
} from "@prisma/client";
import type { InputJsonValue } from "@prisma/client/runtime/library";
import { AppError } from "../../app/errors.js";
import type { AppEnv } from "../../config/env.js";
import { CredentialVault } from "../../lib/communications/credential-vault.js";
import { enqueueProjectDashboardRefreshByProjectId } from "../../lib/dashboard/refresh.js";
import type { JobDispatcher } from "../../lib/jobs/types.js";
import { JobNames } from "../../lib/jobs/types.js";
import { AuditService } from "../audit/service.js";
import { ProjectService } from "../projects/service.js";
import { assertProjectOpsReadable } from "./authz.js";

// OAuth state TTL (15 minutes)
const OAUTH_STATE_TTL_MS = 15 * 60 * 1000;
// Backfill window (days) for initial calendar sync
const CALENDAR_BACKFILL_DAYS = 30;
// Forward sync window (days)
const CALENDAR_FORWARD_DAYS = 90;

export type CalendarConnectionItem = {
  id: string;
  projectId: string;
  provider: string;
  accountLabel: string;
  status: string;
  lastSyncedAt: string | null;
  lastError: string | null;
  createdAt: string;
};

export type CalendarSyncRunItem = {
  id: string;
  connectionId: string;
  provider: string;
  syncType: string;
  status: string;
  summaryJson: Record<string, unknown> | null;
  errorMessage: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
};

export class CalendarConnectionsService {
  private readonly credentialVault: CredentialVault;

  constructor(
    private readonly prisma: PrismaClient,
    private readonly env: AppEnv,
    private readonly projectService: ProjectService,
    private readonly auditService: AuditService,
    private readonly jobs: JobDispatcher,
    credentialVault?: CredentialVault
  ) {
    this.credentialVault = credentialVault ?? new CredentialVault(env);
  }

  async listConnections(projectId: string, actorUserId: string): Promise<CalendarConnectionItem[]> {
    await this.ensureReadableProject(projectId, actorUserId);
    const rows = await this.prisma.projectCalendarConnection.findMany({
      where: { projectId },
      orderBy: [{ createdAt: "asc" }]
    });
    return rows.map((r) => this.toConnectionItem(r));
  }

  async getConnection(projectId: string, connectionId: string, actorUserId: string): Promise<CalendarConnectionItem> {
    await this.ensureReadableProject(projectId, actorUserId);
    const row = await this.findConnectionOrThrow(projectId, connectionId);
    return this.toConnectionItem(row);
  }

  async updateConnection(
    projectId: string,
    connectionId: string,
    actorUserId: string,
    input: { accountLabel?: string }
  ): Promise<CalendarConnectionItem> {
    await this.projectService.ensureProjectManager(projectId, actorUserId);
    const existing = await this.findConnectionOrThrow(projectId, connectionId);
    const updated = await this.prisma.projectCalendarConnection.update({
      where: { id: connectionId },
      data: {
        ...(input.accountLabel !== undefined ? { accountLabel: input.accountLabel } : {})
      }
    });
    await this.auditService.record({
      orgId: existing.orgId,
      projectId,
      actorUserId,
      eventType: "calendar_connection_updated",
      entityType: "project_calendar_connection",
      entityId: connectionId,
      payload: { provider: updated.provider }
    });
    return this.toConnectionItem(updated);
  }

  // Returns the OAuth redirect URL for the manager to visit.
  async initiateConnect(
    projectId: string,
    actorUserId: string,
    provider: ProjectCalendarProvider
  ): Promise<{ connectionId: string; redirectUrl: string }> {
    await this.projectService.ensureProjectManager(projectId, actorUserId);
    const project = await this.prisma.project.findUniqueOrThrow({
      where: { id: projectId },
      select: { orgId: true }
    });

    this.assertProviderConfigured(provider);

    // Create a pending connection
    const nonce = crypto.randomBytes(32).toString("hex");
    const nonceHash = crypto.createHash("sha256").update(nonce).digest("hex");

    const connection = await this.prisma.projectCalendarConnection.create({
      data: {
        orgId: project.orgId,
        projectId,
        provider,
        accountLabel: `${provider} (pending)`,
        status: "pending_auth",
        configJson: {
          pendingNonceHash: nonceHash,
          nonceExpiresAt: new Date(Date.now() + OAUTH_STATE_TTL_MS).toISOString(),
          actorUserId
        },
        createdBy: actorUserId
      }
    });

    // Build the signed state param: connectionId:nonce
    const stateSecret = this.env.CONNECTOR_OAUTH_STATE_SECRET;
    const raw = `${connection.id}:${nonce}`;
    const sig = crypto.createHmac("sha256", stateSecret).update(raw).digest("hex");
    const stateParam = Buffer.from(JSON.stringify({ connectionId: connection.id, nonce, sig })).toString("base64url");

    const redirectUrl = this.buildOAuthUrl(provider, stateParam);

    await this.auditService.record({
      orgId: project.orgId,
      projectId,
      actorUserId,
      eventType: "calendar_connection_initiated",
      entityType: "project_calendar_connection",
      entityId: connection.id,
      payload: { provider }
    });

    return { connectionId: connection.id, redirectUrl };
  }

  // Called by the OAuth callback handler with the provider code + state.
  async handleOAuthCallback(
    provider: ProjectCalendarProvider,
    code: string,
    rawState: string
  ): Promise<{ projectId: string; connectionId: string }> {
    const parsed = this.parseAndVerifyState(rawState, provider);
    const { connectionId } = parsed;

    const connection = await this.prisma.projectCalendarConnection.findFirst({
      where: { id: connectionId, provider, status: "pending_auth" }
    });

    if (!connection) {
      throw new AppError(400, "Invalid or expired OAuth state", "calendar_oauth_invalid_state");
    }

    const configJson = (connection.configJson ?? {}) as Record<string, unknown>;
    const expiresAt = configJson["nonceExpiresAt"] as string | undefined;
    if (!expiresAt || new Date(expiresAt) < new Date()) {
      await this.prisma.projectCalendarConnection.update({
        where: { id: connectionId },
        data: { status: "error", lastError: "OAuth state expired" }
      });
      throw new AppError(400, "OAuth state has expired. Please reconnect.", "calendar_oauth_state_expired");
    }

    const storedNonceHash = configJson["pendingNonceHash"] as string;
    const incomingNonceHash = crypto.createHash("sha256").update(parsed.nonce).digest("hex");
    if (!constantTimeEqual(storedNonceHash, incomingNonceHash)) {
      throw new AppError(400, "OAuth nonce mismatch", "calendar_oauth_nonce_mismatch");
    }

    // Exchange code for tokens
    let tokens: { accessToken: string; refreshToken?: string; email?: string; expiresIn?: number };
    try {
      tokens = await this.exchangeCode(provider, code);
    } catch (error) {
      const sanitizedError = sanitizeProviderError(error instanceof Error ? error.message : String(error));
      await this.prisma.projectCalendarConnection.update({
        where: { id: connectionId },
        data: {
          status: "error",
          lastError: `Token exchange failed: ${sanitizedError ?? "provider_error"}`
        }
      });
      throw new AppError(502, "Failed to exchange OAuth code", "calendar_oauth_exchange_failed");
    }

    const credentialResult = await this.credentialVault.putCredential({
      provider,
      connectorId: connectionId,
      credential: tokens
    });
    const actorUserId = configJson["actorUserId"] as string;

    await this.prisma.projectCalendarConnection.update({
      where: { id: connectionId },
      data: {
        status: "connected",
        accountLabel: tokens.email ?? `${provider} account`,
        credentialsRef: credentialResult.ref,
        configJson: {
          ...configJson,
          pendingNonceHash: null,
          nonceExpiresAt: null,
          tokenExpiresAt: tokens.expiresIn
            ? new Date(Date.now() + tokens.expiresIn * 1000).toISOString()
            : null,
          email: tokens.email ?? null
        },
        lastError: null
      }
    });

    // Enqueue backfill sync
    await this.jobs.enqueue(
      JobNames.syncCalendarConnection,
      {
        connectionId,
        projectId: connection.projectId,
        syncType: "backfill" as CalendarSyncType
      },
      `calendar-sync:${connectionId}:backfill:${Date.now()}`
    );

    await this.auditService.record({
      orgId: connection.orgId,
      projectId: connection.projectId,
      actorUserId: actorUserId ?? "system",
      eventType: "calendar_connection_connected",
      entityType: "project_calendar_connection",
      entityId: connectionId,
      payload: { provider, email: tokens.email ?? null }
    });

    return { projectId: connection.projectId, connectionId };
  }

  async triggerSync(
    projectId: string,
    connectionId: string,
    actorUserId: string,
    syncType: CalendarSyncType = "manual"
  ): Promise<CalendarSyncRunItem> {
    await this.projectService.ensureProjectManager(projectId, actorUserId);
    const connection = await this.findConnectionOrThrow(projectId, connectionId);

    if (connection.status === "pending_auth" || connection.status === "revoked") {
      throw new AppError(409, "Connection is not active", "calendar_connection_not_active");
    }

    const project = await this.prisma.project.findUniqueOrThrow({
      where: { id: projectId },
      select: { orgId: true }
    });

    const syncRun = await this.prisma.projectCalendarSyncRun.create({
      data: {
        connectionId,
        orgId: project.orgId,
        projectId,
        provider: connection.provider,
        syncType,
        status: "queued"
      }
    });

    await this.jobs.enqueue(
      JobNames.syncCalendarConnection,
      { connectionId, projectId, syncType, syncRunId: syncRun.id },
      `calendar-sync:${connectionId}:${syncType}:${syncRun.id}`
    );

    return this.toSyncRunItem(syncRun);
  }

  async revokeConnection(
    projectId: string,
    connectionId: string,
    actorUserId: string
  ): Promise<{ ok: boolean }> {
    await this.projectService.ensureProjectManager(projectId, actorUserId);
    const connection = await this.findConnectionOrThrow(projectId, connectionId);

    await this.prisma.projectCalendarConnection.update({
      where: { id: connectionId },
      data: {
        status: "revoked",
        credentialsRef: null,
        configJson: { revokedAt: new Date().toISOString() }
      }
    });
    await this.credentialVault.revokeCredential(connection.provider, connection.id, connection.credentialsRef);

    await this.auditService.record({
      orgId: connection.orgId,
      projectId,
      actorUserId,
      eventType: "calendar_connection_revoked",
      entityType: "project_calendar_connection",
      entityId: connectionId,
      payload: { provider: connection.provider }
    });

    return { ok: true };
  }

  async listSyncRuns(
    projectId: string,
    connectionId: string,
    actorUserId: string,
    limit = 20
  ): Promise<CalendarSyncRunItem[]> {
    await this.ensureReadableProject(projectId, actorUserId);
    await this.findConnectionOrThrow(projectId, connectionId);
    const runs = await this.prisma.projectCalendarSyncRun.findMany({
      where: { connectionId },
      orderBy: [{ createdAt: "desc" }],
      take: Math.min(limit, 50)
    });
    return runs.map((r) => this.toSyncRunItem(r));
  }

  // Job handler: runs the actual sync
  async runSyncJob(payload: {
    connectionId: string;
    projectId: string;
    syncType: CalendarSyncType;
    syncRunId?: string;
  }) {
    const connection = await this.prisma.projectCalendarConnection.findUnique({
      where: { id: payload.connectionId }
    });
    if (!connection || connection.status === "revoked") {
      throw new AppError(404, "Calendar connection not found or revoked", "calendar_connection_not_found");
    }

    let syncRun = payload.syncRunId
      ? await this.prisma.projectCalendarSyncRun.findUniqueOrThrow({ where: { id: payload.syncRunId } })
      : await this.prisma.projectCalendarSyncRun.create({
          data: {
            connectionId: payload.connectionId,
            orgId: connection.orgId,
            projectId: payload.projectId,
            provider: connection.provider,
            syncType: payload.syncType,
            status: "queued"
          }
        });

    // Mark running
    await this.prisma.projectCalendarSyncRun.update({
      where: { id: syncRun.id },
      data: { status: "running", startedAt: new Date() }
    });
    await this.prisma.projectCalendarConnection.update({
      where: { id: payload.connectionId },
      data: { status: "syncing" }
    });

    try {
      const { eventsImported, eventsUpdated, nextCursor } = await this.importCalendarEvents(
        connection,
        payload.syncType
      );

      await this.prisma.projectCalendarSyncRun.update({
        where: { id: syncRun.id },
        data: {
          status: "completed",
          finishedAt: new Date(),
          cursorAfterJson: (nextCursor ? { cursor: nextCursor } : Prisma.JsonNull) as InputJsonValue,
          summaryJson: { eventsImported, eventsUpdated } as InputJsonValue
        }
      });

      await this.prisma.projectCalendarConnection.update({
        where: { id: payload.connectionId },
        data: {
          status: "connected",
          lastSyncedAt: new Date(),
          lastError: null,
          providerCursorJson: (nextCursor ? { cursor: nextCursor } : connection.providerCursorJson ?? Prisma.JsonNull) as InputJsonValue
        }
      });

      await enqueueProjectDashboardRefreshByProjectId(
        this.prisma,
        this.jobs,
        payload.projectId,
        "calendar_sync_completed"
      );
    } catch (error) {
      const errorMsg = sanitizeProviderError(error instanceof Error ? error.message : String(error)) ?? "provider_error";
      await this.prisma.projectCalendarSyncRun.update({
        where: { id: syncRun.id },
        data: { status: "failed", finishedAt: new Date(), errorMessage: errorMsg }
      });
      await this.prisma.projectCalendarConnection.update({
        where: { id: payload.connectionId },
        data: { status: "error", lastError: errorMsg }
      });
      throw error;
    }
  }

  // ─── Provider-specific helpers ───────────────────────────────────────────

  private async importCalendarEvents(
    connection: {
      id: string;
      projectId: string;
      orgId: string;
      provider: ProjectCalendarProvider;
      credentialsRef: string | null;
      configJson: unknown;
      providerCursorJson: unknown;
    },
    syncType: CalendarSyncType
  ): Promise<{ eventsImported: number; eventsUpdated: number; nextCursor: string | null }> {
    const credential = await this.credentialVault.getCredential(
      connection.provider,
      connection.id,
      connection.credentialsRef
    );
    const accessToken = credential?.["accessToken"] as string | undefined;

    if (!accessToken) {
      throw new Error("No access token available for calendar sync");
    }

    const now = new Date();
    const backfillFrom = new Date(now.getTime() - CALENDAR_BACKFILL_DAYS * 24 * 60 * 60 * 1000);
    const forwardTo = new Date(now.getTime() + CALENDAR_FORWARD_DAYS * 24 * 60 * 60 * 1000);

    const cursorJson = (connection.providerCursorJson ?? {}) as Record<string, unknown>;
    const syncToken = syncType === "incremental" ? (cursorJson["cursor"] as string | undefined) : undefined;

    let rawEvents: ProviderCalendarEvent[] = [];
    let nextCursor: string | null = null;

    if (connection.provider === "google_calendar") {
      ({ events: rawEvents, nextCursor } = await this.fetchGoogleCalendarEvents(
        accessToken,
        backfillFrom,
        forwardTo,
        syncToken
      ));
    } else if (connection.provider === "outlook_calendar") {
      ({ events: rawEvents, nextCursor } = await this.fetchOutlookCalendarEvents(
        accessToken,
        backfillFrom,
        forwardTo,
        syncToken
      ));
    }

    let imported = 0;
    let updated = 0;

    for (const event of rawEvents) {
      const result = await this.upsertImportedEvent(event, connection.projectId, connection.orgId, connection.id);
      if (result === "created") imported++;
      else if (result === "updated") updated++;
    }

    return { eventsImported: imported, eventsUpdated: updated, nextCursor };
  }

  private async upsertImportedEvent(
    event: ProviderCalendarEvent,
    projectId: string,
    orgId: string,
    connectionId: string
  ): Promise<"created" | "updated" | "skipped"> {
    if (!event.externalRef || !event.startsAt) return "skipped";

    // Find creator — fall back to null (use the connection creator)
    const connection = await this.prisma.projectCalendarConnection.findUniqueOrThrow({
      where: { id: connectionId },
      select: { createdBy: true }
    });

    const existing = await this.prisma.projectEvent.findFirst({
      where: { projectId, externalCalendarRef: event.externalRef }
    });

    if (existing) {
      await this.prisma.projectEvent.update({
        where: { id: existing.id },
        data: {
          title: event.title,
          description: event.description ?? null,
          startsAt: new Date(event.startsAt),
          endsAt: event.endsAt ? new Date(event.endsAt) : null,
          isAllDay: event.isAllDay ?? false,
          timezone: event.timezone ?? null
        }
      });
      return "updated";
    }

    await this.prisma.projectEvent.create({
      data: {
        orgId,
        projectId,
        title: event.title,
        description: event.description ?? null,
        eventType: this.mapEventType(event.eventType),
        source: "imported" as ProjectEventSource,
        startsAt: new Date(event.startsAt),
        endsAt: event.endsAt ? new Date(event.endsAt) : null,
        timezone: event.timezone ?? null,
        isAllDay: event.isAllDay ?? false,
        externalCalendarRef: event.externalRef,
        providerCalendarId: connectionId,
        createdBy: connection.createdBy
      }
    });
    return "created";
  }

  // Google Calendar API fetch (real implementation stub)
  private async fetchGoogleCalendarEvents(
    accessToken: string,
    from: Date,
    to: Date,
    syncToken?: string
  ): Promise<{ events: ProviderCalendarEvent[]; nextCursor: string | null }> {
    const calendarId = "primary";
    const params = new URLSearchParams({
      singleEvents: "true",
      orderBy: "startTime",
      maxResults: "250"
    });

    if (syncToken) {
      params.set("syncToken", syncToken);
    } else {
      params.set("timeMin", from.toISOString());
      params.set("timeMax", to.toISOString());
    }

    const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    if (res.status === 401) throw new Error("Google Calendar token expired or revoked");
    if (!res.ok) throw new Error(`Google Calendar API error: ${res.status}`);

    const body = (await res.json()) as {
      items?: GoogleCalendarEvent[];
      nextSyncToken?: string;
      nextPageToken?: string;
    };

    const events = (body.items ?? []).map((item) => this.normalizeGoogleEvent(item));
    const nextCursor = body.nextSyncToken ?? body.nextPageToken ?? null;

    return { events, nextCursor };
  }

  private normalizeGoogleEvent(item: GoogleCalendarEvent): ProviderCalendarEvent {
    const isAllDay = Boolean(item.start?.date && !item.start?.dateTime);
    return {
      externalRef: item.id,
      title: item.summary ?? "(No title)",
      description: item.description ?? null,
      startsAt: item.start?.dateTime ?? (item.start?.date ? `${item.start.date}T00:00:00Z` : null),
      endsAt: item.end?.dateTime ?? (item.end?.date ? `${item.end.date}T00:00:00Z` : null),
      timezone: item.start?.timeZone ?? null,
      isAllDay,
      eventType: "meeting"
    };
  }

  // Outlook/Microsoft Graph Calendar fetch (real implementation stub)
  private async fetchOutlookCalendarEvents(
    accessToken: string,
    from: Date,
    to: Date,
    _syncToken?: string
  ): Promise<{ events: ProviderCalendarEvent[]; nextCursor: string | null }> {
    const params = new URLSearchParams({
      startDateTime: from.toISOString(),
      endDateTime: to.toISOString(),
      $top: "250",
      $select: "id,subject,bodyPreview,start,end,isAllDay,location"
    });

    const url = `https://graph.microsoft.com/v1.0/me/calendarView?${params.toString()}`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    if (res.status === 401) throw new Error("Outlook Calendar token expired or revoked");
    if (!res.ok) throw new Error(`Microsoft Graph API error: ${res.status}`);

    const body = (await res.json()) as {
      value?: OutlookCalendarEvent[];
      "@odata.nextLink"?: string;
      "@odata.deltaLink"?: string;
    };

    const events = (body.value ?? []).map((item) => this.normalizeOutlookEvent(item));
    // Use deltaLink as incremental cursor
    const deltaLink = body["@odata.deltaLink"];
    const nextCursor = deltaLink ? extractDeltaToken(deltaLink) : null;

    return { events, nextCursor };
  }

  private normalizeOutlookEvent(item: OutlookCalendarEvent): ProviderCalendarEvent {
    return {
      externalRef: item.id,
      title: item.subject ?? "(No title)",
      description: item.bodyPreview ?? null,
      startsAt: item.start?.dateTime ? `${item.start.dateTime}Z` : null,
      endsAt: item.end?.dateTime ? `${item.end.dateTime}Z` : null,
      timezone: item.start?.timeZone ?? null,
      isAllDay: item.isAllDay ?? false,
      eventType: "meeting"
    };
  }

  private async exchangeCode(
    provider: ProjectCalendarProvider,
    code: string
  ): Promise<{ accessToken: string; refreshToken?: string; email?: string; expiresIn?: number }> {
    if (provider === "google_calendar") {
      return this.exchangeGoogleCode(code);
    }
    return this.exchangeMicrosoftCode(code);
  }

  private async exchangeGoogleCode(code: string): Promise<{
    accessToken: string;
    refreshToken?: string;
    email?: string;
    expiresIn?: number;
  }> {
    const redirectUri = `${this.env.APP_BASE_URL}/v1/oauth/google-calendar/callback`;
    const body = new URLSearchParams({
      code,
      client_id: this.env.GOOGLE_CLIENT_ID!,
      client_secret: this.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirectUri,
      grant_type: "authorization_code"
    });

    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString()
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Google token exchange failed: ${sanitizeProviderError(text) ?? "provider_error"}`);
    }

    const data = (await res.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
    };

    // Fetch email from userinfo
    let email: string | undefined;
    try {
      const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: { Authorization: `Bearer ${data.access_token}` }
      });
      if (userRes.ok) {
        const user = (await userRes.json()) as { email?: string };
        email = user.email;
      }
    } catch {
      // Non-fatal
    }

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      email,
      expiresIn: data.expires_in
    };
  }

  private async exchangeMicrosoftCode(code: string): Promise<{
    accessToken: string;
    refreshToken?: string;
    email?: string;
    expiresIn?: number;
  }> {
    const redirectUri = `${this.env.APP_BASE_URL}/v1/oauth/outlook-calendar/callback`;
    const tenantId = this.env.MICROSOFT_TENANT_ID ?? "common";
    const body = new URLSearchParams({
      code,
      client_id: this.env.MICROSOFT_CLIENT_ID!,
      client_secret: this.env.MICROSOFT_CLIENT_SECRET!,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
      scope: "https://graph.microsoft.com/Calendars.Read offline_access User.Read"
    });

    const res = await fetch(`https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString()
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Microsoft token exchange failed: ${sanitizeProviderError(text) ?? "provider_error"}`);
    }

    const data = (await res.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
    };

    let email: string | undefined;
    try {
      const userRes = await fetch("https://graph.microsoft.com/v1.0/me", {
        headers: { Authorization: `Bearer ${data.access_token}` }
      });
      if (userRes.ok) {
        const user = (await userRes.json()) as { mail?: string; userPrincipalName?: string };
        email = user.mail ?? user.userPrincipalName;
      }
    } catch {
      // Non-fatal
    }

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      email,
      expiresIn: data.expires_in
    };
  }

  private buildOAuthUrl(provider: ProjectCalendarProvider, stateParam: string): string {
    if (provider === "google_calendar") {
      const redirectUri = `${this.env.APP_BASE_URL}/v1/oauth/google-calendar/callback`;
      const params = new URLSearchParams({
        client_id: this.env.GOOGLE_CLIENT_ID!,
        redirect_uri: redirectUri,
        response_type: "code",
        scope: "https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/userinfo.email",
        access_type: "offline",
        prompt: "consent",
        state: stateParam
      });
      return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    }

    // Outlook
    const redirectUri = `${this.env.APP_BASE_URL}/v1/oauth/outlook-calendar/callback`;
    const tenantId = this.env.MICROSOFT_TENANT_ID ?? "common";
    const params = new URLSearchParams({
      client_id: this.env.MICROSOFT_CLIENT_ID!,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "https://graph.microsoft.com/Calendars.Read offline_access User.Read",
      response_mode: "query",
      state: stateParam
    });
    return `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/authorize?${params.toString()}`;
  }

  private parseAndVerifyState(
    rawState: string,
    _provider: ProjectCalendarProvider
  ): { connectionId: string; nonce: string } {
    let parsed: { connectionId: string; nonce: string; sig: string };
    try {
      parsed = JSON.parse(Buffer.from(rawState, "base64url").toString("utf-8")) as typeof parsed;
    } catch {
      throw new AppError(400, "Invalid OAuth state parameter", "calendar_oauth_invalid_state");
    }
    if (
      !parsed ||
      typeof parsed.connectionId !== "string" ||
      typeof parsed.nonce !== "string" ||
      typeof parsed.sig !== "string"
    ) {
      throw new AppError(400, "Invalid OAuth state parameter", "calendar_oauth_invalid_state");
    }

    const stateSecret = this.env.CONNECTOR_OAUTH_STATE_SECRET;
    const raw = `${parsed.connectionId}:${parsed.nonce}`;
    const expectedSig = crypto.createHmac("sha256", stateSecret).update(raw).digest("hex");

    if (!constantTimeEqual(expectedSig, parsed.sig)) {
      throw new AppError(400, "OAuth state signature invalid", "calendar_oauth_invalid_signature");
    }

    return { connectionId: parsed.connectionId, nonce: parsed.nonce };
  }

  private assertProviderConfigured(provider: ProjectCalendarProvider) {
    if (provider === "google_calendar") {
      if (!this.env.GOOGLE_CLIENT_ID || !this.env.GOOGLE_CLIENT_SECRET) {
        throw new AppError(501, "Google Calendar OAuth is not configured", "calendar_provider_not_configured");
      }
    } else if (provider === "outlook_calendar") {
      if (!this.env.MICROSOFT_CLIENT_ID || !this.env.MICROSOFT_CLIENT_SECRET) {
        throw new AppError(501, "Outlook Calendar OAuth is not configured", "calendar_provider_not_configured");
      }
    }
  }

  private mapEventType(raw: string | null | undefined): ProjectEventType {
    const map: Record<string, ProjectEventType> = {
      meeting: "meeting",
      standup: "standup",
      review: "review",
      demo: "demo",
      client: "client",
      milestone: "milestone"
    };
    return map[raw?.toLowerCase() ?? ""] ?? "other";
  }

  private async findConnectionOrThrow(projectId: string, connectionId: string) {
    const row = await this.prisma.projectCalendarConnection.findFirst({
      where: { id: connectionId, projectId }
    });
    if (!row) throw new AppError(404, "Calendar connection not found", "calendar_connection_not_found");
    return row;
  }

  private async ensureReadableProject(projectId: string, actorUserId: string) {
    const member = await this.projectService.ensureProjectAccess(projectId, actorUserId);
    assertProjectOpsReadable(member.projectRole);
    return member;
  }

  private toConnectionItem(row: {
    id: string;
    projectId: string;
    provider: ProjectCalendarProvider;
    accountLabel: string;
    status: CalendarConnectionStatus;
    lastSyncedAt: Date | null;
    lastError: string | null;
    createdAt: Date;
  }): CalendarConnectionItem {
    return {
      id: row.id,
      projectId: row.projectId,
      provider: row.provider,
      accountLabel: row.accountLabel,
      status: row.status,
      lastSyncedAt: row.lastSyncedAt?.toISOString() ?? null,
      lastError: sanitizeProviderError(row.lastError),
      createdAt: row.createdAt.toISOString()
    };
  }

  private toSyncRunItem(row: {
    id: string;
    connectionId: string;
    provider: ProjectCalendarProvider;
    syncType: CalendarSyncType;
    status: CalendarSyncStatus;
    summaryJson: unknown;
    errorMessage: string | null;
    startedAt: Date | null;
    finishedAt: Date | null;
    createdAt: Date;
  }): CalendarSyncRunItem {
    return {
      id: row.id,
      connectionId: row.connectionId,
      provider: row.provider,
      syncType: row.syncType,
      status: row.status,
      summaryJson: (row.summaryJson as Record<string, unknown> | null) ?? null,
      errorMessage: sanitizeProviderError(row.errorMessage),
      startedAt: row.startedAt?.toISOString() ?? null,
      finishedAt: row.finishedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString()
    };
  }
}

function sanitizeProviderError(message: string | null) {
  if (!message) {
    return null;
  }
  return message
    .replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, "$1[redacted]")
    .replace(/(access_token=)[^&\s]+/gi, "$1[redacted]")
    .replace(/(refresh_token=)[^&\s]+/gi, "$1[redacted]");
}

function constantTimeEqual(expected: string, actual: string) {
  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(actual);
  return expectedBuffer.length === actualBuffer.length && crypto.timingSafeEqual(expectedBuffer, actualBuffer);
}

// ─── Provider event shape ──────────────────────────────────────────────────

type ProviderCalendarEvent = {
  externalRef: string | null;
  title: string;
  description: string | null;
  startsAt: string | null;
  endsAt: string | null;
  timezone: string | null;
  isAllDay: boolean;
  eventType: string;
};

type GoogleCalendarEvent = {
  id: string;
  summary?: string;
  description?: string;
  start?: { dateTime?: string; date?: string; timeZone?: string };
  end?: { dateTime?: string; date?: string; timeZone?: string };
};

type OutlookCalendarEvent = {
  id: string;
  subject?: string;
  bodyPreview?: string;
  start?: { dateTime?: string; timeZone?: string };
  end?: { dateTime?: string; timeZone?: string };
  isAllDay?: boolean;
};

function extractDeltaToken(deltaLink: string): string | null {
  try {
    const url = new URL(deltaLink);
    return url.searchParams.get("$deltatoken") ?? deltaLink;
  } catch {
    return deltaLink;
  }
}
