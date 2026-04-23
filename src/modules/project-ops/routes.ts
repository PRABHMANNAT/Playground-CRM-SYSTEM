import type { FastifyPluginAsync } from "fastify";
import { authGuard, requireManager } from "../../app/auth.js";
import {
  calendarQuerySchema,
  createDeadlineSchema,
  createMeetingSchema,
  createSubscriptionSchema,
  deadlineParamsSchema,
  meetingParamsSchema,
  projectOpsListQuerySchema,
  projectParamsSchema,
  subscriptionParamsSchema,
  updateDeadlineSchema,
  updateFinancialSummarySchema,
  updateMeetingSchema,
  updateSubscriptionSchema
} from "./schemas.js";

export const registerProjectOpsRoutes: FastifyPluginAsync = async (app) => {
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

  app.get(
    "/projects/:projectId/subscriptions/:subscriptionId",
    authGuard(async (request) => {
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
      const params = subscriptionParamsSchema.parse(request.params);
      const data = await request.appContext.services.projectOpsService.deleteSubscription(
        params.projectId,
        params.subscriptionId,
        request.authUser!.userId
      );
      return { data, meta: null, error: null };
    })
  );
};
