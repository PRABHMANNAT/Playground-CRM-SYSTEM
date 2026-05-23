import { z } from "zod";

const safeTextPattern =
  /<\s*script\b|<\/\s*script\b|javascript\s*:|data\s*:|vbscript\s*:|OPENAI_API_KEY\s*=|ANTHROPIC_API_KEY\s*=|FIREFLIES_API_KEY\s*=|JWT_ACCESS_SECRET\s*=|JWT_REFRESH_SECRET\s*=|CLIENT_SHARE_TOKEN_SECRET\s*=|DATABASE_URL\s*=/i;

const safeText = (label: string, min = 1, max = 500) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine((value) => !safeTextPattern.test(value), { message: `${label} contains unsafe content` });

export const mcpTokenModeSchema = z.enum(["local_dev", "team_internal", "client_safe_future"]);

export const mcpToolNameSchema = z.enum([
  "orchestra.list_projects",
  "orchestra.search_project_context",
  "orchestra.get_product_brain",
  "orchestra.get_live_doc",
  "orchestra.get_live_doc_section",
  "orchestra.get_document_section",
  "orchestra.get_coding_requirements",
  "orchestra.get_diagrams",
  "orchestra.get_responsibilities",
  "orchestra.list_context_packs",
  "orchestra.get_context_pack",
  "orchestra.list_agent_runs",
  "orchestra.get_agent_run",
  "orchestra.list_pending_changes",
  "orchestra.get_accepted_changes",
  "orchestra.get_accepted_decisions",
  "orchestra.get_dashboard_summary",
  "orchestra.resolve_open_target",
  "orchestra.record_agent_run"
]);

export const createMcpTokenSchema = z
  .object({
    label: safeText("label", 2, 120),
    mode: mcpTokenModeSchema.default("local_dev"),
    projectIds: z.array(z.string().uuid()).min(1).max(100),
    allowedTools: z.array(mcpToolNameSchema).max(50).optional(),
    allowControlledWrites: z.boolean().default(false),
    expiresAt: z.coerce.date().optional()
  })
  .strict();

export const revokeMcpTokenParamsSchema = z.object({
  tokenId: z.string().uuid()
});

export const mcpJsonRpcRequestSchema = z
  .object({
    jsonrpc: z.literal("2.0").optional(),
    id: z.union([z.string(), z.number(), z.null()]).optional(),
    method: z.enum([
      "initialize",
      "resources/list",
      "resources/read",
      "tools/list",
      "tools/call",
      "prompts/list",
      "prompts/get"
    ]),
    params: z.record(z.unknown()).default({})
  })
  .strict();

export const mcpToolCallParamsSchema = z.object({
  name: mcpToolNameSchema,
  arguments: z.record(z.unknown()).default({})
});

export const mcpResourceReadParamsSchema = z.object({
  uri: safeText("resource uri", 1, 500)
});

export const mcpPromptGetParamsSchema = z.object({
  name: safeText("prompt name", 1, 120),
  arguments: z.record(z.unknown()).default({})
});

export type CreateMcpTokenInput = z.infer<typeof createMcpTokenSchema>;
export type McpToolName = z.infer<typeof mcpToolNameSchema>;
