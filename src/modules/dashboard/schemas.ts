import { z } from "zod";

export const projectParamsSchema = z.object({
  projectId: z.string().uuid()
});

export const generalDashboardQuerySchema = z.object({
  forceRefresh: z.coerce.boolean().optional().default(false)
});

export const projectDashboardQuerySchema = z.object({
  forceRefresh: z.coerce.boolean().optional().default(false)
});

export const dashboardFileParamsSchema = projectParamsSchema.extend({
  filePath: z.string().min(1).max(1000)
});

export const dashboardContextSnapshotSchema = z.object({
  targetType: z.enum([
    "file",
    "module",
    "endpoint",
    "component",
    "branch",
    "conflict",
    "seam",
    "agent_run",
    "pull_request",
    "decision",
    "route",
    "todo",
    "mock_real_item",
    "safe_to_touch_item",
    "rationale_trace"
  ]),
  targetRef: z.string().min(1).max(1000),
  taskPrompt: z.string().max(4000).optional(),
  audience: z.enum(["human", "Claude", "Codex", "Cursor", "generic_agent"]).optional().default("generic_agent"),
  detailLevel: z.enum(["compact", "normal", "detailed"]).optional().default("normal"),
  branchProfile: z.string().max(200).optional(),
  includeRelatedEvidence: z.boolean().optional().default(true),
  clientSafe: z.boolean().optional().default(false)
});
