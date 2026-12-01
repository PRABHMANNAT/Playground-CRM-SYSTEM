import type { FastifyPluginAsync } from "fastify";
import { internalAuthGuard as authGuard, requireManager } from "../../app/auth.js";
import { AppError } from "../../app/errors.js";
import {
  shouldExposeAdvancedProjectOps,
  shouldExposeCalendarSync,
  shouldExposeFinance,
  shouldExposeSubscriptions
} from "../../lib/mvp/policy.js";
import {
  calendarQuerySchema,
  calendarProviderParamsSchema,
  connectionParamsSchema,
  costEntryListQuerySchema,
  costEntryParamsSchema,
  createCostEntrySchema,
  createDeadlineSchema,
  createMeetingSchema,
  createSeriesSchema,
  createSubscriptionSchema,
  deadlineParamsSchema,
  financialBreakdownQuerySchema,
  meetingParamsSchema,
  projectOpsListQuerySchema,
  projectParamsSchema,
  renewalsQuerySchema,
  seriesParamsSchema,
  subscriptionParamsSchema,
  syncRunsQuerySchema,
  updateCostEntrySchema,
  updateDeadlineSchema,
  updateFinancialSummarySchema,
  updateMeetingSchema,
  updateSeriesSchema,
  updateSubscriptionSchema
} from "./schemas.js";

export const registerProjectOpsRoutes: FastifyPluginAsync = async (app) => {
  const assertFinanceEnabled = () => {
    if (!shouldExposeFinance(app.appContext.env)) {
      throw new AppError(403, "Project finance is disabled in MVP mode", "feature_disabled");
    }
  };
  const assertSubscriptionsEnabled = () => {
    if (!shouldExposeSubscriptions(app.appContext.env)) {
      throw new AppError(403, "Project subscriptions are disabled in MVP mode", "feature_disabled");
    }
  };
  const assertCalendarSyncEnabled = () => {
    if (!shouldExposeCalendarSync(app.appContext.env)) {
      throw new AppError(403, "External calendar sync is disabled in MVP mode", "feature_disabled");
    }
  };
  // Native shared-calendar recurrence is available in all profiles. External sync
  // keeps its separate feature gate and all service-level membership checks.
  const assertAdvancedProjectOpsEnabled = () => {
    if (!shouldExposeAdvancedProjectOps(app.appContext.env)) {
      throw new AppError(403, "Advanced project operations are disabled in MVP mode", "feature_disabled");
    }
  };

  app.get("/projects/:projectId/calendar", authGuard(async (request) => {
    const { projectId } = projectParamsSchema.parse(request.params);
    const query = calendarQuerySchema.parse(request.query);
    if (!query.from || !query.to) throw new AppError(400, "Calendar requires from and to", "calendar_range_required");
    await request.appContext.services.recurringService.ensureOccurrencesForRange(
      projectId, request.authUser!.userId, new Date(query.from), new Date(query.to)
    );
    const data = await request.appContext.services.projectOpsService.getCalendar({
      actorUserId: request.authUser!.userId, orgId: request.authUser!.orgId,
      projectId, from: query.from, to: query.to
    });
    return { data, meta: null, error: null };
  }));

  app.get(
    "/calendar",
    authGuard(async (request) => {
      const query = calendarQuerySchema.parse(request.query);
      if (!query.projectId) {
        requireManager(request);
      }
      const data = await request.appContext.services.projectOpsService.getCalendar({
        actorUserId: request.authUser!.userId,
        orgId: request.authUser!.orgId,
        projectId: query.projectId,
        from: query.from,
        to: query.to,
        month: query.month
      });
      return { data, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/meetings",
    authGuard(async (request) => {
      const params = projectParamsSchema.parse(request.params);
      const query = projectOpsListQuerySchema.parse(request.query);
      const data = await request.appContext.services.projectOpsService.listMeetings(
        params.projectId,
        request.authUser!.userId,
        query
      );
      return { data, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/meetings",
    authGuard(async (request) => {
      const params = projectParamsSchema.parse(request.params);
      const body = createMeetingSchema.parse(request.body);
      const data = await request.appContext.services.projectOpsService.createMeeting(
        params.projectId,
        request.authUser!.userId,
        body
      );
      return { data, meta: null, error: null };
    })
  );

  app.get('/projects/:projectId/meetings/overview-pins', authGuard(async (request, reply) => {
    const { projectId } = projectParamsSchema.parse(request.params);
    const data = await request.appContext.services.projectOpsService.listOverviewMeetingPins(projectId, request.authUser!.userId);
    reply.header("Cache-Control", "private, no-store");
    return { data, meta: null, error: null };
  }));

  app.post('/projects/:projectId/meetings/:meetingId/complete-priority', authGuard(async (request) => {
    const { projectId, meetingId } = meetingParamsSchema.parse(request.params);
    const data = await request.appContext.services.projectOpsService.completePriorityMeeting(projectId, meetingId, request.authUser!.userId);
    return { data, meta: null, error: null };
  }));

  app.get(
    "/projects/:projectId/meetings/:meetingId",
    authGuard(async (request) => {
      const params = meetingParamsSchema.parse(request.params);
      const data = await request.appContext.services.projectOpsService.getMeeting(
        params.projectId,
        params.meetingId,
        request.authUser!.userId
      );
      return { data, meta: null, error: null };
    })
  );

  app.patch(
    "/projects/:projectId/meetings/:meetingId",
    authGuard(async (request) => {
      const params = meetingParamsSchema.parse(request.params);
      const body = updateMeetingSchema.parse(request.body);
      const data = await request.appContext.services.projectOpsService.updateMeeting(
        params.projectId,
        params.meetingId,
        request.authUser!.userId,
        body
      );
      return { data, meta: null, error: null };
    })
  );

  app.delete(
    "/projects/:projectId/meetings/:meetingId",
    authGuard(async (request) => {
      const params = meetingParamsSchema.parse(request.params);
      const data = await request.appContext.services.projectOpsService.deleteMeeting(
        params.projectId,
        params.meetingId,
        request.authUser!.userId
      );
      return { data, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/deadlines",
    authGuard(async (request) => {
      const params = projectParamsSchema.parse(request.params);
      const query = projectOpsListQuerySchema.parse(request.query);
      const data = await request.appContext.services.projectOpsService.listDeadlines(
        params.projectId,
        request.authUser!.userId,
        query
      );
      return { data, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/deadlines",
    authGuard(async (request) => {
      const params = projectParamsSchema.parse(request.params);
      const body = createDeadlineSchema.parse(request.body);
      const data = await request.appContext.services.projectOpsService.createDeadline(
        params.projectId,
        request.authUser!.userId,
        body
      );
      return { data, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/deadlines/:deadlineId",
    authGuard(async (request) => {
      const params = deadlineParamsSchema.parse(request.params);
      const data = await request.appContext.services.projectOpsService.getDeadline(
        params.projectId,
        params.deadlineId,
        request.authUser!.userId
      );
      return { data, meta: null, error: null };
    })
  );

  app.patch(
    "/projects/:projectId/deadlines/:deadlineId",
    authGuard(async (request) => {
      const params = deadlineParamsSchema.parse(request.params);
      const body = updateDeadlineSchema.parse(request.body);
      const data = await request.appContext.services.projectOpsService.updateDeadline(
        params.projectId,
        params.deadlineId,
        request.authUser!.userId,
        body
      );
      return { data, meta: null, error: null };
    })
  );

  app.delete(
    "/projects/:projectId/deadlines/:deadlineId",
    authGuard(async (request) => {
      const params = deadlineParamsSchema.parse(request.params);
      const data = await request.appContext.services.projectOpsService.deleteDeadline(
        params.projectId,
        params.deadlineId,
        request.authUser!.userId
      );
      return { data, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/financials",
    authGuard(async (request) => {
      assertFinanceEnabled();
      const params = projectParamsSchema.parse(request.params);
      const data = await request.appContext.services.projectOpsService.getFinancialSummary(
        params.projectId,
        request.authUser!.userId
      );
      return { data, meta: null, error: null };
    })
  );

  app.put(
    "/projects/:projectId/financials",
    authGuard(async (request) => {
      assertFinanceEnabled();
      const params = projectParamsSchema.parse(request.params);
      const body = updateFinancialSummarySchema.parse(request.body);
      const data = await request.appContext.services.projectOpsService.updateFinancialSummary(
        params.projectId,
        request.authUser!.userId,
        body
      );
      return { data, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/subscriptions",
    authGuard(async (request) => {
      assertSubscriptionsEnabled();
      const params = projectParamsSchema.parse(request.params);
      const data = await request.appContext.services.projectOpsService.listSubscriptions(
        params.projectId,
        request.authUser!.userId
      );
      return { data, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/subscriptions",
    authGuard(async (request) => {
      assertSubscriptionsEnabled();
      const params = projectParamsSchema.parse(request.params);
      const body = createSubscriptionSchema.parse(request.body);
      const data = await request.appContext.services.projectOpsService.createSubscription(
        params.projectId,
        request.authUser!.userId,
        body
      );
      return { data, meta: null, error: null };
    })
  );

  // NOTE: /subscriptions/renewals must be registered BEFORE /subscriptions/:subscriptionId
  // so Fastify doesn't route "renewals" as a subscriptionId parameter.
  app.get(
    "/projects/:projectId/subscriptions/renewals",
    authGuard(async (request) => {
      assertSubscriptionsEnabled();
      const params = projectParamsSchema.parse(request.params);
      const query = renewalsQuerySchema.parse(request.query);
      const data = await request.appContext.services.rollupsService.getRenewals(
        params.projectId,
        request.authUser!.userId,
        query.windowDays
      );
      return { data, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/subscriptions/:subscriptionId",
    authGuard(async (request) => {
      assertSubscriptionsEnabled();
      const params = subscriptionParamsSchema.parse(request.params);
      const data = await request.appContext.services.projectOpsService.getSubscription(
        params.projectId,
        params.subscriptionId,
        request.authUser!.userId
      );
      return { data, meta: null, error: null };
    })
  );

  app.patch(
    "/projects/:projectId/subscriptions/:subscriptionId",
    authGuard(async (request) => {
      assertSubscriptionsEnabled();
      const params = subscriptionParamsSchema.parse(request.params);
      const body = updateSubscriptionSchema.parse(request.body);
      const data = await request.appContext.services.projectOpsService.updateSubscription(
        params.projectId,
        params.subscriptionId,
        request.authUser!.userId,
        body
      );
      return { data, meta: null, error: null };
    })
  );

  app.delete(
    "/projects/:projectId/subscriptions/:subscriptionId",
    authGuard(async (request) => {
      assertSubscriptionsEnabled();
      const params = subscriptionParamsSchema.parse(request.params);
      const data = await request.appContext.services.projectOpsService.deleteSubscription(
        params.projectId,
        params.subscriptionId,
        request.authUser!.userId
      );
      return { data, meta: null, error: null };
    })
  );

  // ── Feature 8: Event Series ────────────────────────────────────────────────

  app.get(
    "/projects/:projectId/meeting-series",
    authGuard(async (request) => {
      const params = projectParamsSchema.parse(request.params);
      const data = await request.appContext.services.recurringService.listSeries(
        params.projectId,
        request.authUser!.userId
      );
      return { data, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/meeting-series",
    authGuard(async (request) => {
      const params = projectParamsSchema.parse(request.params);
      const body = createSeriesSchema.parse(request.body);
      const data = await request.appContext.services.recurringService.createSeries(
        params.projectId,
        request.authUser!.userId,
        body
      );
      return { data, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/meeting-series/:seriesId",
    authGuard(async (request) => {
      const params = seriesParamsSchema.parse(request.params);
      const data = await request.appContext.services.recurringService.getSeries(
        params.projectId,
        params.seriesId,
        request.authUser!.userId
      );
      return { data, meta: null, error: null };
    })
  );

  app.patch(
    "/projects/:projectId/meeting-series/:seriesId",
    authGuard(async (request) => {
      const params = seriesParamsSchema.parse(request.params);
      const body = updateSeriesSchema.parse(request.body);
      const data = await request.appContext.services.recurringService.updateSeries(
        params.projectId,
        params.seriesId,
        request.authUser!.userId,
        body
      );
      return { data, meta: null, error: null };
    })
  );

  app.delete(
    "/projects/:projectId/meeting-series/:seriesId",
    authGuard(async (request) => {
      const params = seriesParamsSchema.parse(request.params);
      const data = await request.appContext.services.recurringService.deleteSeries(
        params.projectId,
        params.seriesId,
        request.authUser!.userId
      );
      return { data, meta: null, error: null };
    })
  );

  // ── Feature 8: Calendar Connections ───────────────────────────────────────

  app.get(
    "/projects/:projectId/calendar-connections",
    authGuard(async (request) => {
      assertCalendarSyncEnabled();
      const params = projectParamsSchema.parse(request.params);
      const data = await request.appContext.services.calendarConnectionsService.listConnections(
        params.projectId,
        request.authUser!.userId
      );
      return { data, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/calendar-connections/:connectionId",
    authGuard(async (request) => {
      assertCalendarSyncEnabled();
      const params = connectionParamsSchema.parse(request.params);
      const data = await request.appContext.services.calendarConnectionsService.getConnection(
        params.projectId,
        params.connectionId,
        request.authUser!.userId
      );
      return { data, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/calendar-connections/:provider/connect",
    authGuard(async (request) => {
      assertCalendarSyncEnabled();
      const params = calendarProviderParamsSchema.parse(request.params);
      const data = await request.appContext.services.calendarConnectionsService.initiateConnect(
        params.projectId,
        request.authUser!.userId,
        params.provider
      );
      return { data, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/calendar-connections/:connectionId/sync",
    authGuard(async (request) => {
      assertCalendarSyncEnabled();
      const params = connectionParamsSchema.parse(request.params);
      const data = await request.appContext.services.calendarConnectionsService.triggerSync(
        params.projectId,
        params.connectionId,
        request.authUser!.userId
      );
      return { data, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/calendar-connections/:connectionId/revoke",
    authGuard(async (request) => {
      assertCalendarSyncEnabled();
      const params = connectionParamsSchema.parse(request.params);
      const data = await request.appContext.services.calendarConnectionsService.revokeConnection(
        params.projectId,
        params.connectionId,
        request.authUser!.userId
      );
      return { data, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/calendar-connections/:connectionId/sync-runs",
    authGuard(async (request) => {
      assertCalendarSyncEnabled();
      const params = connectionParamsSchema.parse(request.params);
      const query = syncRunsQuerySchema.parse(request.query);
      const data = await request.appContext.services.calendarConnectionsService.listSyncRuns(
        params.projectId,
        params.connectionId,
        request.authUser!.userId,
        query.limit
      );
      return { data, meta: null, error: null };
    })
  );

  // OAuth callbacks — no authGuard; state param carries signed session
  app.get(
    "/oauth/google-calendar/callback",
    async (request, reply) => {
      assertCalendarSyncEnabled();
      const { code, state, error } = request.query as Record<string, string>;
      if (error) {
        return reply.redirect(
          `${request.appContext.env.APP_BASE_URL}/settings/integrations?error=${encodeURIComponent(error)}`
        );
      }
      const result = await request.appContext.services.calendarConnectionsService.handleOAuthCallback(
        "google_calendar",
        code,
        state
      );
      return reply.redirect(
        `${request.appContext.env.APP_BASE_URL}/projects/${result.projectId}/settings/calendar?connected=1`
      );
    }
  );

  app.get(
    "/oauth/outlook-calendar/callback",
    async (request, reply) => {
      assertCalendarSyncEnabled();
      const { code, state, error } = request.query as Record<string, string>;
      if (error) {
        return reply.redirect(
          `${request.appContext.env.APP_BASE_URL}/settings/integrations?error=${encodeURIComponent(error)}`
        );
      }
      const result = await request.appContext.services.calendarConnectionsService.handleOAuthCallback(
        "outlook_calendar",
        code,
        state
      );
      return reply.redirect(
        `${request.appContext.env.APP_BASE_URL}/projects/${result.projectId}/settings/calendar?connected=1`
      );
    }
  );

  // ── Feature 8: Cost Entries ────────────────────────────────────────────────

  app.get(
    "/projects/:projectId/cost-entries",
    authGuard(async (request) => {
      assertFinanceEnabled();
      const params = projectParamsSchema.parse(request.params);
      const query = costEntryListQuerySchema.parse(request.query);
      const data = await request.appContext.services.costEntriesService.listEntries(
        params.projectId,
        request.authUser!.userId,
        query
      );
      return { data, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/cost-entries",
    authGuard(async (request) => {
      assertFinanceEnabled();
      const params = projectParamsSchema.parse(request.params);
      const body = createCostEntrySchema.parse(request.body);
      const data = await request.appContext.services.costEntriesService.createEntry(
        params.projectId,
        request.authUser!.userId,
        body
      );
      return { data, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/cost-entries/:entryId",
    authGuard(async (request) => {
      assertFinanceEnabled();
      const params = costEntryParamsSchema.parse(request.params);
      const data = await request.appContext.services.costEntriesService.getEntry(
        params.projectId,
        params.entryId,
        request.authUser!.userId
      );
      return { data, meta: null, error: null };
    })
  );

  app.patch(
    "/projects/:projectId/cost-entries/:entryId",
    authGuard(async (request) => {
      assertFinanceEnabled();
      const params = costEntryParamsSchema.parse(request.params);
      const body = updateCostEntrySchema.parse(request.body);
      const data = await request.appContext.services.costEntriesService.updateEntry(
        params.projectId,
        params.entryId,
        request.authUser!.userId,
        body
      );
      return { data, meta: null, error: null };
    })
  );

  app.delete(
    "/projects/:projectId/cost-entries/:entryId",
    authGuard(async (request) => {
      assertFinanceEnabled();
      const params = costEntryParamsSchema.parse(request.params);
      const data = await request.appContext.services.costEntriesService.deleteEntry(
        params.projectId,
        params.entryId,
        request.authUser!.userId
      );
      return { data, meta: null, error: null };
    })
  );

  // ── Feature 8: Financial Breakdown, Renewals, Ops Summary ─────────────────

  app.get(
    "/projects/:projectId/financials/breakdown",
    authGuard(async (request) => {
      assertFinanceEnabled();
      const params = projectParamsSchema.parse(request.params);
      const query = financialBreakdownQuerySchema.parse(request.query);
      const data = await request.appContext.services.rollupsService.getFinancialBreakdown(
        params.projectId,
        request.authUser!.userId,
        query.groupBy
      );
      return { data, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/ops-summary",
    authGuard(async (request) => {
      assertFinanceEnabled();
      assertSubscriptionsEnabled();
      assertAdvancedProjectOpsEnabled();
      const params = projectParamsSchema.parse(request.params);
      const data = await request.appContext.services.rollupsService.getOpsSummary(
        params.projectId,
        request.authUser!.userId
      );
      return { data, meta: null, error: null };
    })
  );
};
