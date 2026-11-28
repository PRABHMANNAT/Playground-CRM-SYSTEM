import { Prisma } from "@prisma/client";
import crypto from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { CalendarConnectionsService } from "../src/modules/project-ops/calendar-connections.service.js";
import { RecurringService } from "../src/modules/project-ops/recurring.service.js";
import { CostEntriesService } from "../src/modules/project-ops/cost-entries.service.js";
import { RollupsService } from "../src/modules/project-ops/rollups.service.js";

// ── Shared mock factories ────────────────────────────────────────────────────

function makeProjectService(role = "manager") {
  return {
    ensureProjectAccess: vi.fn().mockResolvedValue({ projectRole: role }),
    ensureProjectManager:
      role === "manager"
        ? vi.fn().mockResolvedValue({ projectRole: "manager" })
        : vi.fn().mockRejectedValue({ statusCode: 403, code: "manager_access_required" })
  } as any;
}

function makeAuditService() {
  return { record: vi.fn() } as any;
}

function makeJobs() {
  return { enqueue: vi.fn() } as any;
}

function makeCalendarEnv() {
  return {
    APP_BASE_URL: "https://api.example.com",
    CONNECTOR_OAUTH_STATE_SECRET: "test-calendar-oauth-secret",
    CONNECTOR_CREDENTIAL_ENCRYPTION_KEY: "test-calendar-credential-encryption-key",
    CONNECTOR_CREDENTIAL_VAULT_MODE: "memory",
    NODE_ENV: "test",
    GOOGLE_CLIENT_ID: "google-client-id",
    GOOGLE_CLIENT_SECRET: "google-client-secret",
    MICROSOFT_CLIENT_ID: "microsoft-client-id",
    MICROSOFT_CLIENT_SECRET: "microsoft-client-secret",
    MICROSOFT_TENANT_ID: "common"
  } as any;
}

function makeSeriesRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "series-1",
    orgId: "org-1",
    projectId: "proj-1",
    title: "Weekly standup",
    description: null,
    eventType: "standup",
    timezone: "UTC",
    isAllDay: false,
    frequency: "weekly",
    interval: 1,
    byWeekdayJson: ["MO", "WE", "FR"],
    dayOfMonth: null,
    startDate: new Date("2026-04-28T09:00:00.000Z"),
    endDate: null,
    maxOccurrences: null,
    status: "active",
    source: "manual",
    createdBy: "user-manager",
    createdAt: new Date("2026-04-23T00:00:00.000Z"),
    updatedAt: new Date("2026-04-23T00:00:00.000Z"),
    ...overrides
  };
}

describe("Playground recurring meeting metadata", () => {
  it("materialises the configured duration, founders and meeting link", async () => {
    const prisma = { projectEvent: { findMany: vi.fn().mockResolvedValue([]), createMany: vi.fn() } } as any;
    const service = new RecurringService(prisma, makeProjectService(), makeAuditService(), makeJobs());
    const series = makeSeriesRow({ startDate: new Date("2026-11-27T22:00Z"), timezone: "Australia/Sydney", frequency: "daily", durationMinutes: 20, calendarKey: "company", participantIdsJson: ["adhiraj", "veer", "prabh"], meetingUrl: "https://meet.example.com/team" });
    await service.materialiseOccurrences(series as any, "org-1", "manager-1", { from: new Date("2026-11-27T00:00Z"), to: new Date("2026-11-29T00:00Z") });
    const records = prisma.projectEvent.createMany.mock.calls[0][0].data;
    expect(records).toHaveLength(2);
    expect(records[0]).toMatchObject({ calendarKey: "company", participantIdsJson: ["adhiraj", "veer", "prabh"], meetingUrl: "https://meet.example.com/team", projectId: "proj-1" });
    expect(records[0].endsAt.getTime() - records[0].startsAt.getTime()).toBe(20 * 60000);
  });
  it("ends recurring all-day events at local midnight across daylight saving", async () => {
    const prisma = { projectEvent: { findMany: vi.fn().mockResolvedValue([]), createMany: vi.fn() } } as any;
    const service = new RecurringService(prisma, makeProjectService(), makeAuditService(), makeJobs());
    const series = makeSeriesRow({ startDate: new Date("2026-10-03T14:00Z"), timezone: "Australia/Sydney", isAllDay: true, frequency: "daily", durationMinutes: 1440 });
    await service.materialiseOccurrences(series as any, "org-1", "manager-1", { from: new Date("2026-10-03T13:00Z"), to: new Date("2026-10-04T00:00Z") });
    const record = prisma.projectEvent.createMany.mock.calls[0][0].data[0];
    expect(record.endsAt.toISOString()).toBe("2026-10-04T13:00:00.000Z");
    expect(record.endsAt.getTime() - record.startsAt.getTime()).toBe(23 * 3600000);
  });
});

describe("CalendarConnectionsService credential handling", () => {
  it("stores OAuth tokens in CredentialVault instead of project_calendar_connections.configJson", async () => {
    const env = makeCalendarEnv();
    const nonce = "nonce-1";
    const connectionId = "calendar-1";
    const sig = crypto
      .createHmac("sha256", env.CONNECTOR_OAUTH_STATE_SECRET)
      .update(`${connectionId}:${nonce}`)
      .digest("hex");
    const rawState = Buffer.from(JSON.stringify({ connectionId, nonce, sig }), "utf8").toString("base64url");
    const pendingNonceHash = crypto.createHash("sha256").update(nonce).digest("hex");
    const connection = {
      id: connectionId,
      orgId: "org-1",
      projectId: "proj-1",
      provider: "google_calendar",
      status: "pending_auth",
      configJson: {
        pendingNonceHash,
        nonceExpiresAt: new Date(Date.now() + 60_000).toISOString(),
        actorUserId: "manager-1"
      },
      credentialsRef: null,
      providerCursorJson: null
    };
    const prisma = {
      projectCalendarConnection: {
        findFirst: vi.fn().mockResolvedValue(connection),
        update: vi.fn().mockResolvedValue({ ...connection, status: "connected" })
      }
    } as any;
    const credentialVault = {
      putCredential: vi.fn().mockResolvedValue({ ref: "vault:google_calendar:calendar-1" }),
      getCredential: vi.fn(),
      revokeCredential: vi.fn()
    } as any;
    const jobs = makeJobs();
    const svc = new CalendarConnectionsService(
      prisma,
      env,
      makeProjectService("manager"),
      makeAuditService(),
      jobs,
      credentialVault
    );
    (svc as any).exchangeCode = vi.fn().mockResolvedValue({
      accessToken: "calendar-access-token",
      refreshToken: "calendar-refresh-token",
      email: "manager@example.com",
      expiresIn: 3600
    });

    await svc.handleOAuthCallback("google_calendar", "code-1", rawState);

    expect(credentialVault.putCredential).toHaveBeenCalledWith({
      provider: "google_calendar",
      connectorId: connectionId,
      credential: expect.objectContaining({
        accessToken: "calendar-access-token",
        refreshToken: "calendar-refresh-token"
      })
    });
    const updateWithConnectedState = prisma.projectCalendarConnection.update.mock.calls.find(
      ([call]: any[]) => call.data?.status === "connected"
    )?.[0];
    expect(updateWithConnectedState.data.credentialsRef).toBe("vault:google_calendar:calendar-1");
    expect(JSON.stringify(updateWithConnectedState.data.configJson)).not.toContain("calendar-access-token");
    expect(JSON.stringify(updateWithConnectedState.data.configJson)).not.toContain("calendar-refresh-token");
    expect(jobs.enqueue).toHaveBeenCalled();
  });

  it("rejects malformed OAuth state signatures without timingSafeEqual length errors", async () => {
    const env = makeCalendarEnv();
    const svc = new CalendarConnectionsService(
      {} as any,
      env,
      makeProjectService("manager"),
      makeAuditService(),
      makeJobs(),
      { putCredential: vi.fn(), getCredential: vi.fn(), revokeCredential: vi.fn() } as any
    );
    const rawState = Buffer.from(
      JSON.stringify({ connectionId: "calendar-1", nonce: "nonce-1", sig: "short" }),
      "utf8"
    ).toString("base64url");

    await expect(svc.handleOAuthCallback("google_calendar", "code-1", rawState)).rejects.toMatchObject({
      statusCode: 400,
      code: "calendar_oauth_invalid_signature"
    });
  });

  it("stores redacted OAuth provider errors after callback exchange failure", async () => {
    const env = makeCalendarEnv();
    const nonce = "nonce-1";
    const connectionId = "calendar-1";
    const sig = crypto
      .createHmac("sha256", env.CONNECTOR_OAUTH_STATE_SECRET)
      .update(`${connectionId}:${nonce}`)
      .digest("hex");
    const rawState = Buffer.from(JSON.stringify({ connectionId, nonce, sig }), "utf8").toString("base64url");
    const connection = {
      id: connectionId,
      orgId: "org-1",
      projectId: "proj-1",
      provider: "google_calendar",
      status: "pending_auth",
      configJson: {
        pendingNonceHash: crypto.createHash("sha256").update(nonce).digest("hex"),
        nonceExpiresAt: new Date(Date.now() + 60_000).toISOString(),
        actorUserId: "manager-1"
      },
      credentialsRef: null,
      providerCursorJson: null
    };
    const prisma = {
      projectCalendarConnection: {
        findFirst: vi.fn().mockResolvedValue(connection),
        update: vi.fn().mockResolvedValue(connection)
      }
    } as any;
    const svc = new CalendarConnectionsService(
      prisma,
      env,
      makeProjectService("manager"),
      makeAuditService(),
      makeJobs(),
      { putCredential: vi.fn(), getCredential: vi.fn(), revokeCredential: vi.fn() } as any
    );
    (svc as any).exchangeCode = vi.fn().mockRejectedValue(new Error("Bearer calendar.secret.token failed"));

    await expect(svc.handleOAuthCallback("google_calendar", "code-1", rawState)).rejects.toMatchObject({
      statusCode: 502,
      code: "calendar_oauth_exchange_failed"
    });
    expect(prisma.projectCalendarConnection.update).toHaveBeenCalledWith({
      where: { id: connectionId },
      data: { status: "error", lastError: "Token exchange failed: Bearer [redacted] failed" }
    });
  });

  it("loads calendar sync credentials from CredentialVault", async () => {
    const env = makeCalendarEnv();
    const credentialVault = {
      putCredential: vi.fn(),
      getCredential: vi.fn().mockResolvedValue({ accessToken: "vaulted-access-token" }),
      revokeCredential: vi.fn()
    } as any;
    const svc = new CalendarConnectionsService(
      {} as any,
      env,
      makeProjectService("manager"),
      makeAuditService(),
      makeJobs(),
      credentialVault
    );
    (svc as any).fetchGoogleCalendarEvents = vi.fn().mockResolvedValue({ events: [], nextCursor: null });

    await (svc as any).importCalendarEvents(
      {
        id: "calendar-1",
        projectId: "proj-1",
        orgId: "org-1",
        provider: "google_calendar",
        credentialsRef: "vault:google_calendar:calendar-1",
        configJson: {},
        providerCursorJson: null
      },
      "manual"
    );

    expect(credentialVault.getCredential).toHaveBeenCalledWith(
      "google_calendar",
      "calendar-1",
      "vault:google_calendar:calendar-1"
    );
    expect((svc as any).fetchGoogleCalendarEvents).toHaveBeenCalledWith(
      "vaulted-access-token",
      expect.any(Date),
      expect.any(Date),
      undefined
    );
  });

  it("redacts provider tokens from calendar connection and sync-run errors", async () => {
    const env = makeCalendarEnv();
    const connection = {
      id: "calendar-1",
      projectId: "proj-1",
      provider: "google_calendar",
      accountLabel: "Google",
      status: "error",
      lastSyncedAt: null,
      lastError: "Bearer calendar.secret.token failed",
      createdAt: new Date("2026-01-01T00:00:00.000Z")
    };
    const prisma = {
      projectCalendarConnection: {
        findMany: vi.fn().mockResolvedValue([connection]),
        findFirst: vi.fn().mockResolvedValue(connection)
      },
      projectCalendarSyncRun: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: "sync-1",
            connectionId: "calendar-1",
            provider: "google_calendar",
            syncType: "manual",
            status: "failed",
            summaryJson: { imported: 0 },
            errorMessage: "access_token=calendar-sync-secret failed",
            startedAt: null,
            finishedAt: null,
            createdAt: new Date("2026-01-02T00:00:00.000Z")
          }
        ])
      }
    } as any;
    const svc = new CalendarConnectionsService(
      prisma,
      env,
      makeProjectService("manager"),
      makeAuditService(),
      makeJobs()
    );

    const connections = await svc.listConnections("proj-1", "manager-1");
    const syncRuns = await svc.listSyncRuns("proj-1", "calendar-1", "manager-1");

    expect(JSON.stringify(connections)).not.toContain("calendar.secret.token");
    expect(JSON.stringify(syncRuns)).not.toContain("calendar-sync-secret");
    expect(connections[0]?.lastError).toBe("Bearer [redacted] failed");
    expect(syncRuns[0]?.errorMessage).toBe("access_token=[redacted] failed");
  });
});

// ── RecurringService ─────────────────────────────────────────────────────────

describe("RecurringService", () => {
  it("blocks client role from listing series", async () => {
    const prisma = {
      projectEventSeries: { findMany: vi.fn() },
      projectEvent: { count: vi.fn(), findMany: vi.fn() },
      jobRun: { upsert: vi.fn() }
    } as any;
    const svc = new RecurringService(prisma, makeProjectService("client"), makeAuditService(), makeJobs());

    await expect(svc.listSeries("proj-1", "client-1")).rejects.toMatchObject({
      statusCode: 403,
      code: "project_ops_access_forbidden"
    });
    expect(prisma.projectEventSeries.findMany).not.toHaveBeenCalled();
  });

  it("blocks non-manager from creating a series", async () => {
    const prisma = {
      projectEventSeries: { create: vi.fn() },
      project: { findUniqueOrThrow: vi.fn() },
      projectEvent: { deleteMany: vi.fn(), createMany: vi.fn() },
      jobRun: { upsert: vi.fn() }
    } as any;
    const svc = new RecurringService(prisma, makeProjectService("dev"), makeAuditService(), makeJobs());

    await expect(
      svc.createSeries("proj-1", "dev-1", {
        title: "Weekly",
        eventType: "standup",
        timezone: "UTC",
        frequency: "weekly",
        startDate: "2026-04-28T09:00:00.000Z"
      })
    ).rejects.toMatchObject({ statusCode: 403, code: "manager_access_required" });
    expect(prisma.projectEventSeries.create).not.toHaveBeenCalled();
  });

  it("creates series and materialises occurrences", async () => {
    const series = makeSeriesRow();
    const prisma = {
      project: {
        findUniqueOrThrow: vi.fn().mockResolvedValue({ orgId: "org-1" }),
        findUnique: vi.fn().mockResolvedValue({ id: "proj-1", orgId: "org-1" })
      },
      projectEventSeries: {
        create: vi.fn().mockResolvedValue(series),
        findFirst: vi.fn()
      },
      projectEvent: {
        deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
        findFirst: vi.fn().mockResolvedValue(null),
        findMany: vi.fn().mockResolvedValue([]),
        createMany: vi.fn().mockResolvedValue({ count: 3 }),
        count: vi.fn().mockResolvedValue(0)
      },
      jobRun: { upsert: vi.fn() }
    } as any;

    const svc = new RecurringService(prisma, makeProjectService("manager"), makeAuditService(), makeJobs());

    const result = await svc.createSeries("proj-1", "manager-1", {
      title: "Weekly standup",
      eventType: "standup",
      timezone: "UTC",
      frequency: "weekly",
      interval: 1,
      byWeekday: ["MO", "WE", "FR"],
      startDate: "2026-04-28T09:00:00.000Z"
    });

    expect(prisma.projectEventSeries.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ frequency: "weekly", interval: 1 })
      })
    );
    expect(result.id).toBe("series-1");
    expect(result.title).toBe("Weekly standup");
  });

  it("deletes series and detaches occurrences rather than deleting events", async () => {
    const seriesWithProject = { ...makeSeriesRow(), project: { orgId: "org-1" } };
    const prisma = {
      projectEventSeries: {
        findFirst: vi.fn().mockResolvedValue(seriesWithProject),
        delete: vi.fn().mockResolvedValue(seriesWithProject)
      },
      project: {
        findUnique: vi.fn().mockResolvedValue({ id: "proj-1", orgId: "org-1" })
      },
      projectEvent: {
        updateMany: vi.fn().mockResolvedValue({ count: 3 }),
        deleteMany: vi.fn().mockResolvedValue({ count: 0 })
      },
      jobRun: { upsert: vi.fn() }
    } as any;

    const svc = new RecurringService(prisma, makeProjectService("manager"), makeAuditService(), makeJobs());
    const result = await svc.deleteSeries("proj-1", "series-1", "manager-1");

    expect(result.ok).toBe(true);
    expect(prisma.projectEvent.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ seriesId: "series-1" }) })
    );
    expect(prisma.projectEventSeries.delete).toHaveBeenCalledWith({ where: { id: "series-1" } });
  });

  it("pausing a series prunes future generated occurrences", async () => {
    const series = makeSeriesRow({ status: "active" });
    const updated = makeSeriesRow({ status: "paused" });
    const prisma = {
      projectEventSeries: {
        findFirst: vi.fn().mockResolvedValue(series),
        update: vi.fn().mockResolvedValue(updated)
      },
      project: {
        findUniqueOrThrow: vi.fn().mockResolvedValue({ orgId: "org-1" }),
        findUnique: vi.fn().mockResolvedValue({ id: "proj-1", orgId: "org-1" })
      },
      projectEvent: {
        deleteMany: vi.fn().mockResolvedValue({ count: 5 }),
        count: vi.fn().mockResolvedValue(0)
      },
      jobRun: { upsert: vi.fn() }
    } as any;

    const svc = new RecurringService(prisma, makeProjectService("manager"), makeAuditService(), makeJobs());
    const result = await svc.updateSeries("proj-1", "series-1", "manager-1", { status: "paused" });

    expect(result.status).toBe("paused");
    expect(prisma.projectEvent.deleteMany).toHaveBeenCalled();
  });
});

// ── CostEntriesService ───────────────────────────────────────────────────────

describe("CostEntriesService", () => {
  it("blocks client role from listing cost entries", async () => {
    const prisma = { projectCostEntry: { findMany: vi.fn() } } as any;
    const svc = new CostEntriesService(prisma, makeProjectService("client"), makeAuditService(), makeJobs());

    await expect(svc.listEntries("proj-1", "client-1")).rejects.toMatchObject({
      statusCode: 403,
      code: "project_ops_access_forbidden"
    });
    expect(prisma.projectCostEntry.findMany).not.toHaveBeenCalled();
  });

  it("rejects negative amount on create", async () => {
    const prisma = {
      project: { findUniqueOrThrow: vi.fn() },
      projectCostEntry: { create: vi.fn() }
    } as any;
    const svc = new CostEntriesService(prisma, makeProjectService("manager"), makeAuditService(), makeJobs());

    await expect(
      svc.createEntry("proj-1", "manager-1", {
        category: "software",
        title: "Bad",
        amount: -50,
        currency: "USD",
        occurredAt: "2026-04-23T00:00:00.000Z"
      })
    ).rejects.toMatchObject({ statusCode: 400, code: "cost_entry_invalid_amount" });
    expect(prisma.projectCostEntry.create).not.toHaveBeenCalled();
  });

  it("rejects invalid currency code on create", async () => {
    const prisma = {
      project: { findUniqueOrThrow: vi.fn() },
      projectCostEntry: { create: vi.fn() }
    } as any;
    const svc = new CostEntriesService(prisma, makeProjectService("manager"), makeAuditService(), makeJobs());

    await expect(
      svc.createEntry("proj-1", "manager-1", {
        category: "cloud",
        title: "AWS bill",
        amount: 420,
        currency: "us",
        occurredAt: "2026-04-23T00:00:00.000Z"
      })
    ).rejects.toMatchObject({ statusCode: 400, code: "cost_entry_invalid_currency" });
  });

  it("creates a cost entry and stores Decimal amount", async () => {
    const createdRow = {
      id: "entry-1",
      orgId: "org-1",
      projectId: "proj-1",
      category: "cloud",
      title: "AWS April",
      description: null,
      amount: new Prisma.Decimal("420.00"),
      currency: "USD",
      occurredAt: new Date("2026-04-01T00:00:00.000Z"),
      source: "manual",
      createdAt: new Date(),
      updatedAt: new Date()
    };
    const prisma = {
      project: { findUniqueOrThrow: vi.fn().mockResolvedValue({ orgId: "org-1" }) },
      projectCostEntry: { create: vi.fn().mockResolvedValue(createdRow) },
      jobRun: { upsert: vi.fn() }
    } as any;
    const audit = makeAuditService();
    const svc = new CostEntriesService(prisma, makeProjectService("manager"), audit, makeJobs());

    const result = await svc.createEntry("proj-1", "manager-1", {
      category: "cloud",
      title: "AWS April",
      amount: 420,
      currency: "USD",
      occurredAt: "2026-04-01T00:00:00.000Z"
    });

    expect(result.amount).toBe(420);
    expect(result.currency).toBe("USD");
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ eventType: "cost_entry_created" })
    );
  });

  it("returns 404 when deleting non-existent entry", async () => {
    const prisma = { projectCostEntry: { findFirst: vi.fn().mockResolvedValue(null) } } as any;
    const svc = new CostEntriesService(prisma, makeProjectService("manager"), makeAuditService(), makeJobs());

    await expect(svc.deleteEntry("proj-1", "bad-id", "manager-1")).rejects.toMatchObject({
      statusCode: 404,
      code: "cost_entry_not_found"
    });
  });

  it("enqueues dashboard refresh after entry mutation", async () => {
    const row = {
      id: "entry-1",
      orgId: "org-1",
      projectId: "proj-1",
      category: "tools",
      title: "Figma",
      description: null,
      amount: new Prisma.Decimal("99.00"),
      currency: "USD",
      occurredAt: new Date("2026-04-01T00:00:00.000Z"),
      source: "manual",
      createdAt: new Date(),
      updatedAt: new Date()
    };
    const jobs = makeJobs();
    const prisma = {
      project: {
        findUniqueOrThrow: vi.fn().mockResolvedValue({ orgId: "org-1" }),
        findUnique: vi.fn().mockResolvedValue({ id: "proj-1", orgId: "org-1" })
      },
      projectCostEntry: { create: vi.fn().mockResolvedValue(row) },
      jobRun: { upsert: vi.fn() }
    } as any;
    const svc = new CostEntriesService(prisma, makeProjectService("manager"), makeAuditService(), jobs);

    await svc.createEntry("proj-1", "manager-1", {
      category: "tools",
      title: "Figma",
      amount: 99,
      currency: "USD",
      occurredAt: "2026-04-01T00:00:00.000Z"
    });

    expect(jobs.enqueue).toHaveBeenCalled();
  });
});

// ── RollupsService ───────────────────────────────────────────────────────────

describe("RollupsService", () => {
  it("blocks client role from ops summary", async () => {
    const prisma = {} as any;
    const svc = new RollupsService(prisma, makeProjectService("client"));

    await expect(svc.getOpsSummary("proj-1", "client-1")).rejects.toMatchObject({
      statusCode: 403,
      code: "project_ops_access_forbidden"
    });
  });

  it("returns ops summary with spentAmount = max(summary, ledger)", async () => {
    const prisma = {
      projectEvent: { count: vi.fn().mockResolvedValue(2) },
      projectDeadline: { count: vi.fn().mockResolvedValue(1) },
      projectSubscription: { count: vi.fn().mockResolvedValue(0) },
      projectFinancialSummary: {
        findUnique: vi.fn().mockResolvedValue({
          currency: "USD",
          budgetAmount: new Prisma.Decimal("50000"),
          spentAmount: new Prisma.Decimal("10000")
        })
      },
      projectCostEntry: {
        aggregate: vi.fn().mockResolvedValue({ _sum: { amount: new Prisma.Decimal("12000") } })
      },
      $queryRaw: vi.fn().mockResolvedValue([])
    } as any;

    const svc = new RollupsService(prisma, makeProjectService("manager"));
    const summary = await svc.getOpsSummary("proj-1", "manager-1");

    // ledger (12000) > summary.spentAmount (10000) → use 12000
    expect(summary.financials.spentAmount).toBe(12000);
    expect(summary.financials.remainingAmount).toBe(38000);
    expect(summary.financials.currency).toBe("USD");
  });

  it("returns renewals sorted by soonest first", async () => {
    const now = new Date();
    const soon = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);
    const later = new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000);
    const prisma = {
      projectSubscription: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: "sub-1",
            name: "Vercel",
            provider: "Vercel",
            renewsAt: soon,
            cost: new Prisma.Decimal("20.00"),
            billingType: "monthly",
            status: "active"
          },
          {
            id: "sub-2",
            name: "GitHub",
            provider: "GitHub",
            renewsAt: later,
            cost: new Prisma.Decimal("4.00"),
            billingType: "monthly",
            status: "active"
          }
        ])
      },
      projectFinancialSummary: {
        findUnique: vi.fn().mockResolvedValue({ currency: "USD" })
      }
    } as any;

    const svc = new RollupsService(prisma, makeProjectService("manager"));
    const renewals = await svc.getRenewals("proj-1", "manager-1", 30);

    expect(renewals[0].subscriptionId).toBe("sub-1");
    expect(renewals[0].daysUntilRenewal).toBeGreaterThan(0);
    expect(renewals[0].daysUntilRenewal).toBeLessThan(renewals[1].daysUntilRenewal);
  });

  it("returns financial breakdown by category via raw query results", async () => {
    const prisma = {
      projectFinancialSummary: { findUnique: vi.fn().mockResolvedValue({ currency: "EUR" }) },
      $queryRaw: vi.fn().mockResolvedValue([
        { bucket: "cloud", amount: new Prisma.Decimal("1500") },
        { bucket: "software", amount: new Prisma.Decimal("800") }
      ])
    } as any;

    const svc = new RollupsService(prisma, makeProjectService("manager"));
    const breakdown = await svc.getFinancialBreakdown("proj-1", "manager-1", "category");

    expect(breakdown.currency).toBe("EUR");
    expect(breakdown.groupBy).toBe("category");
    expect(breakdown.series).toHaveLength(2);
    expect(breakdown.series[0]).toMatchObject({ bucket: "cloud", amount: 1500 });
  });
});
