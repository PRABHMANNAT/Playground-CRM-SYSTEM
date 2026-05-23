import { z } from "zod";

const unsafeTextPattern =
  /<\s*script\b|<\/\s*script\b|<\s*iframe\b|<\s*object\b|<\s*embed\b|javascript\s*:|data\s*:|vbscript\s*:|OPENAI_API_KEY\s*=|ANTHROPIC_API_KEY\s*=|FIREFLIES_API_KEY\s*=|JWT_ACCESS_SECRET\s*=|JWT_REFRESH_SECRET\s*=|CLIENT_SHARE_TOKEN_SECRET\s*=|DATABASE_URL\s*=/i;

const safeText = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine((value) => !unsafeTextPattern.test(value), { message: `${label} contains unsafe content` });

export const agentContextTaskTypeSchema = z.enum([
  "implementation",
  "review",
  "test_writing",
  "planning",
  "debugging",
  "documentation",
  "handoff",
  "other"
]);

export const agentContextSourceModeSchema = z.enum([
  "task_prompt",
  "product_brain_node",
  "product_brain_area",
  "live_doc_section",
  "coding_requirement",
  "diagram",
  "document_section",
  "manual_context",
  "responsibility_or_task",
  "other"
]);

export const agentContextBudgetPresetSchema = z.enum(["compact", "normal", "detailed"]);
export const agentContextVisibilitySchema = z.enum(["internal", "redacted"]);
export const agentContextExportFormatSchema = z.enum([
  "markdown",
  "claude_prompt",
  "codex_prompt",
  "cursor_context",
  "agents_md",
  "json",
  "github_issue",
  "github_pr_brief"
]);
export const agentContextExportRedactionModeSchema = z.enum(["internal", "implementation_only", "client_safe"]);

export const agentContextSeedReferenceSchema = z.object({
  type: z
    .enum([
      "product_brain",
      "brain_node",
      "live_doc_section",
      "coding_requirement",
      "diagram",
      "document_section",
      "manual_context",
      "responsibility",
      "dashboard",
      "other"
    ])
    .or(safeText("seed reference type", 2, 80)),
  id: safeText("seed reference id", 1, 180),
  label: safeText("seed reference label", 1, 160).optional()
});

export const createAgentContextPackSchema = z.object({
  title: safeText("title", 2, 200).optional(),
  taskPrompt: safeText("task prompt", 4, 6000),
  taskType: agentContextTaskTypeSchema,
  sourceMode: agentContextSourceModeSchema,
  seedReference: agentContextSeedReferenceSchema.optional(),
  targetAgent: z
    .object({
      name: safeText("target agent name", 1, 120).optional(),
      kind: z.enum(["claude", "codex", "cursor", "github_agent", "other"]).optional()
    })
    .strict()
    .optional(),
  budgetPreset: agentContextBudgetPresetSchema.default("normal"),
  maxTokenBudget: z.number().int().min(500).max(60_000).optional(),
  visibility: agentContextVisibilitySchema.default("internal"),
  includeEvidenceDomains: z.array(safeText("include evidence domain", 1, 80)).max(20).optional(),
  excludeEvidenceDomains: z.array(safeText("exclude evidence domain", 1, 80)).max(20).optional()
});

export const listAgentContextPacksQuerySchema = z.object({
  status: z.enum(["active", "archived", "deleted", "failed"]).optional(),
  taskType: agentContextTaskTypeSchema.optional(),
  sourceMode: agentContextSourceModeSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25)
});

export const projectAgentContextParamsSchema = z.object({
  projectId: z.string().uuid()
});

export const agentContextPackParamsSchema = projectAgentContextParamsSchema.extend({
  packId: z.string().uuid()
});

export const agentContextExportRequestSchema = z.object({
  format: agentContextExportFormatSchema,
  budgetPreset: agentContextBudgetPresetSchema.default("normal"),
  redactionMode: agentContextExportRedactionModeSchema.default("internal"),
  titleOverride: safeText("title override", 2, 200).optional(),
  targetFilename: safeText("target filename", 1, 160).optional(),
  includeEvidenceDomains: z.array(safeText("include evidence domain", 1, 80)).max(20).optional(),
  excludeEvidenceDomains: z.array(safeText("exclude evidence domain", 1, 80)).max(20).optional(),
  includeCitations: z.boolean().default(true),
  includeOpenTargets: z.boolean().default(true),
  includeLimitations: z.boolean().default(true)
});

export type CreateAgentContextPackInput = z.infer<typeof createAgentContextPackSchema>;
export type ListAgentContextPacksQuery = z.infer<typeof listAgentContextPacksQuerySchema>;
export type AgentContextExportRequestInput = z.infer<typeof agentContextExportRequestSchema>;
