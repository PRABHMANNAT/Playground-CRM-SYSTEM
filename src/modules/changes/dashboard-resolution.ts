import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { internalAuthGuard } from "../../app/auth.js";
import { AppError } from "../../app/errors.js";
import type { AppContext } from "../../types/index.js";
import { proposalParamsSchema } from "./schemas.js";

export const dashboardAnswerSchema = z.object({
  submissionId: z.string().uuid(),
  answer: z.string().trim().min(2).max(8000),
  title: z.string().trim().min(2).max(200).optional(),
  expectedUpdatedAt: z.string().datetime().optional(),
});
type Answer = z.infer<typeof dashboardAnswerSchema>;
const jsonObject = (value: unknown): Record<string, Prisma.InputJsonValue> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, Prisma.InputJsonValue>)
    : {};

/** An explicit human decision records its author and original proposal. It never auto-applies AI edits. */
export async function saveDashboardDecision(
  context: AppContext,
  projectId: string,
  actor: string,
  input: Answer,
  proposalId?: string,
) {
  const approval =
    await context.services.projectService.ensureProjectTruthApprover(
      projectId,
      actor,
    );
  const project = await context.prisma.project.findUniqueOrThrow({
    where: { id: projectId },
  });
  return context.prisma.$transaction(async (tx) => {
    const previous = await tx.specChangeProposal.findFirst({
      where: { id: proposalId ?? input.submissionId, projectId },
    });
    const resolution = jsonObject(
      jsonObject(previous?.newUnderstandingJson).manualResolution,
    );
    if (
      previous &&
      resolution.submissionId === input.submissionId &&
      previous.acceptedBy === actor
    )
      return previous;
    if (proposalId && !previous)
      throw new AppError(
        404,
        "This decision was not found in this workspace.",
        "proposal_not_found",
      );
    if (
      previous &&
      (!["detected", "needs_review"].includes(previous.status) ||
        !input.expectedUpdatedAt ||
        previous.updatedAt.toISOString() !== input.expectedUpdatedAt)
    )
      throw new AppError(
        409,
        "This decision changed. Refresh it before submitting your answer.",
        "decision_changed",
      );
    if (!previous && !input.title)
      throw new AppError(
        422,
        "Add a decision title.",
        "decision_title_required",
      );
    const now = new Date();
    const title = previous?.title ?? input.title!;
    const understanding: Prisma.InputJsonObject = {
      ...jsonObject(previous?.newUnderstandingJson),
      content: input.answer,
      decision: input.answer,
      manualResolution: {
        submissionId: input.submissionId,
        actorUserId: actor,
        submittedAt: now.toISOString(),
        originalSummary: previous?.summary ?? "",
        originalUnderstanding: previous?.newUnderstandingJson ?? null,
      },
    };
    // Conditional update prevents concurrent answers from replacing one another.
    if (previous) {
      const changed = await tx.specChangeProposal.updateMany({
        where: {
          id: previous.id,
          projectId,
          status: previous.status,
          updatedAt: previous.updatedAt,
        },
        data: {
          summary: input.answer,
          status: "accepted",
          acceptedAt: now,
          acceptedBy: actor,
          newUnderstandingJson: understanding,
        },
      });
      if (!changed.count)
        throw new AppError(
          409,
          "Another teammate has already answered this decision.",
          "decision_changed",
        );
    }
    const decision = await tx.decisionRecord.create({
      data: {
        id: input.submissionId,
        projectId,
        title,
        statement: input.answer,
        status: "accepted",
        sourceSummary: previous
          ? `Human resolution of proposal ${previous.id}`
          : "Human decision submitted from Overview",
        acceptedBy: actor,
        acceptedAt: now,
      },
    });
    const saved = previous
      ? await tx.specChangeProposal.update({
          where: { id: previous.id },
          data: { decisionRecordId: decision.id },
        })
      : await tx.specChangeProposal.create({
          data: {
            id: input.submissionId,
            projectId,
            title,
            summary: input.answer,
            proposalType: "decision_change",
            status: "accepted",
            sourceMessageCount: 0,
            newUnderstandingJson: understanding,
            decisionRecordId: decision.id,
            acceptedBy: actor,
            acceptedAt: now,
          },
        });
    await tx.auditEvent.create({
      data: {
        orgId: project.orgId,
        projectId,
        actorUserId: actor,
        eventType: "dashboard_decision_submitted",
        entityType: "spec_change_proposal",
        entityId: saved.id,
        payloadJson: {
          submissionId: input.submissionId,
          originalSummary: previous?.summary ?? null,
          answer: input.answer,
          acceptedByAuthority: approval.authority,
        },
      },
    });
    return saved;
  });
}

export async function registerDashboardDecisionRoutes(app: FastifyInstance) {
  app.post(
    "/projects/:projectId/dashboard/decisions",
    internalAuthGuard(async (request) => {
      const { projectId } = proposalParamsSchema
        .omit({ proposalId: true })
        .parse(request.params);
      const result = await saveDashboardDecision(
        request.appContext,
        projectId,
        request.authUser!.userId,
        dashboardAnswerSchema.parse(request.body),
      );
      return { data: result, meta: null, error: null };
    }),
  );
  app.post(
    "/projects/:projectId/change-proposals/:proposalId/resolve",
    internalAuthGuard(async (request) => {
      const { projectId, proposalId } = proposalParamsSchema.parse(
        request.params,
      );
      const result = await saveDashboardDecision(
        request.appContext,
        projectId,
        request.authUser!.userId,
        dashboardAnswerSchema.parse(request.body),
        proposalId,
      );
      return { data: result, meta: null, error: null };
    }),
  );
}
