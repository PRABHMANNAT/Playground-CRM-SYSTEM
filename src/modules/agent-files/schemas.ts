import { z } from "zod";

const safeTextPattern =
  /<\s*script\b|<\/\s*script\b|javascript\s*:|OPENAI_API_KEY\s*=|ANTHROPIC_API_KEY\s*=|FIREFLIES_API_KEY\s*=|DATABASE_URL\s*=|JWT_ACCESS_SECRET\s*=|JWT_REFRESH_SECRET\s*=/i;

const safeText = (label: string, min = 1, max = 200) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine((value) => !safeTextPattern.test(value), { message: `${label} contains unsafe content` });

export const agentFileBranchProfileSchema = z.enum(["main", "mvp-v0", "custom"]);
export const agentFileRedactionModeSchema = z.enum(["internal", "implementation_only", "client_safe"]).default("internal");

export const projectAgentFilesParamsSchema = z.object({
  projectId: z.string().uuid()
});

export const agentFileSetParamsSchema = projectAgentFilesParamsSchema.extend({
  fileSetId: z.string().uuid()
});

export const agentFileParamsSchema = agentFileSetParamsSchema.extend({
  fileId: z.string().uuid()
});

export const agentFileVersionParamsSchema = agentFileParamsSchema.extend({
  versionId: z.string().uuid()
});

export const createAgentFileSetSchema = z
  .object({
    name: safeText("name", 2, 120).optional(),
    description: safeText("description", 0, 500).optional(),
    repoOwner: safeText("repoOwner", 1, 120).optional(),
    repoName: safeText("repoName", 1, 120).optional(),
    targetBranch: safeText("targetBranch", 1, 120).optional(),
    branchProfile: agentFileBranchProfileSchema.optional(),
    redactionMode: agentFileRedactionModeSchema.optional()
  })
  .strict();

export const previewAgentFileSetSchema = z
  .object({
    branchProfile: agentFileBranchProfileSchema.optional(),
    includeContent: z.boolean().default(true)
  })
  .strict()
  .default({});

export const listAgentFileSetsQuerySchema = z
  .object({
    includeArchived: z.coerce.boolean().default(false)
  })
  .strict();

export type CreateAgentFileSetInput = z.infer<typeof createAgentFileSetSchema>;
export type PreviewAgentFileSetInput = z.infer<typeof previewAgentFileSetSchema>;
export type ListAgentFileSetsQuery = z.infer<typeof listAgentFileSetsQuerySchema>;
