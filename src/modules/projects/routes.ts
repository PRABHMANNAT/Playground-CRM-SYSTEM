import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { internalAuthGuard as authGuard, requireManager } from "../../app/auth.js";

const createProjectSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional().nullable(),
  previewUrl: z.string().url().optional().nullable()
});

const projectParamsSchema = z.object({
  projectId: z.string().uuid()
});

const memberParamsSchema = projectParamsSchema.extend({
  memberId: z.string().uuid()
});

const projectRoleSchema = z.enum(["manager", "dev", "client"]);

const addProjectMemberSchema = z.object({
  email: z.string().email().transform((value) => value.trim().toLowerCase()),
  projectRole: projectRoleSchema,
  roleInProject: z.string().trim().min(1).max(120).optional().nullable(),
  allocationPercent: z.number().int().min(0).max(100).optional().nullable(),
  weeklyCapacityHours: z.number().int().min(0).max(168).optional().nullable()
});

const updateProjectMemberSchema = z
  .object({
    projectRole: projectRoleSchema.optional(),
    roleInProject: z.string().trim().min(1).max(120).optional().nullable(),
    allocationPercent: z.number().int().min(0).max(100).optional().nullable(),
    weeklyCapacityHours: z.number().int().min(0).max(168).optional().nullable(),
    isActive: z.boolean().optional()
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one member field must be provided"
  });

export const registerProjectRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    "/projects",
    authGuard(async (request) => {
      requireManager(request);
      const body = createProjectSchema.parse(request.body);
      const project = await request.appContext.services.projectService.createProject({
        orgId: request.authUser!.orgId,
        actorUserId: request.authUser!.userId,
        ...body
      });

      return { data: project, meta: null, error: null };
    })
  );

  app.get(
    "/projects",
    authGuard(async (request) => {
      const projects = await request.appContext.services.projectService.listProjects(
        request.authUser!.userId,
        request.authUser!.orgId
      );
      return { data: projects, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId",
    authGuard(async (request) => {
      const params = projectParamsSchema.parse(request.params);
      const project = await request.appContext.services.projectService.getProject(
        params.projectId,
        request.authUser!.userId
      );
      return { data: project, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/members",
    authGuard(async (request) => {
      const params = projectParamsSchema.parse(request.params);
      const result = await request.appContext.services.projectService.getMembers(
        params.projectId,
        request.authUser!.userId
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/members",
    authGuard(async (request) => {
      requireManager(request);
      const params = projectParamsSchema.parse(request.params);
      const body = addProjectMemberSchema.parse(request.body);
      const result = await request.appContext.services.projectService.addMember(
        params.projectId,
        request.authUser!.userId,
        body
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.patch(
    "/projects/:projectId/members/:memberId",
    authGuard(async (request) => {
      requireManager(request);
      const params = memberParamsSchema.parse(request.params);
      const body = updateProjectMemberSchema.parse(request.body);
      const result = await request.appContext.services.projectService.updateMember(
        params.projectId,
        params.memberId,
        request.authUser!.userId,
        body
      );
      return { data: result, meta: null, error: null };
    })
  );
};
