import type { FastifyPluginAsync, FastifyRequest } from "fastify";
import { z } from "zod";
import { internalAuthGuard as authGuard } from "../../app/auth.js";
import { AppError } from "../../app/errors.js";
import {
  createProjectContextEntrySchema,
  listProjectContextEntriesQuerySchema,
  projectContextAttachmentParamsSchema,
  projectContextEntryParamsSchema,
  projectContextParamsSchema,
  projectContextUploadTypeSchema,
  updateProjectContextEntrySchema
} from "./context.schemas.js";

const unsafeMarkupPattern = /<\s*script\b/i;
const multipartFieldSchema = z.object({
  type: projectContextUploadTypeSchema,
  title: z.string().trim().min(2).max(200).refine((value) => !unsafeMarkupPattern.test(value), {
    message: "title contains unsafe markup"
  }),
  caption: z.string().trim().min(1).max(2000).refine((value) => !unsafeMarkupPattern.test(value), {
    message: "caption contains unsafe markup"
  }).optional(),
  description: z.string().trim().min(1).max(8000).refine((value) => !unsafeMarkupPattern.test(value), {
    message: "description contains unsafe markup"
  }).optional(),
  sourceDate: z.string().datetime().optional(),
  participants: z.array(z.string().trim().min(1).max(120)).max(50).default([]),
  tags: z
    .array(z.string().trim().min(1).max(50))
    .max(30)
    .default([])
    .transform((tags) => Array.from(new Set(tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean)))),
  linkedMemberId: z.string().uuid().optional(),
  importance: z.enum(["normal", "high"]).default("normal")
});

export const registerProjectContextRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    "/projects/:projectId/context",
    authGuard(async (request) => {
      const params = projectContextParamsSchema.parse(request.params);
      if (isMultipartRequest(request)) {
        const upload = await readMultipartContextUpload(request);
        const result = await request.appContext.services.projectContextService.createContextFromUpload(
          params.projectId,
          request.authUser!.userId,
          upload
        );
        return { data: result, meta: null, error: null };
      }
      const body = createProjectContextEntrySchema.parse(request.body);
      const result = await request.appContext.services.projectContextService.createContext(
        params.projectId,
        request.authUser!.userId,
        body
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/context",
    authGuard(async (request) => {
      const params = projectContextParamsSchema.parse(request.params);
      const query = listProjectContextEntriesQuerySchema.parse(request.query);
      const result = await request.appContext.services.projectContextService.listContext(
        params.projectId,
        request.authUser!.userId,
        query
      );
      return { data: result.items, meta: result.meta, error: null };
    })
  );

  app.get(
    "/projects/:projectId/context/:contextId",
    authGuard(async (request) => {
      const params = projectContextEntryParamsSchema.parse(request.params);
      const result = await request.appContext.services.projectContextService.getContext(
        params.projectId,
        params.contextId,
        request.authUser!.userId
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/context/:contextId/attachments/:attachmentId/signed-url",
    authGuard(async (request) => {
      const params = projectContextAttachmentParamsSchema.parse(request.params);
      const result = await request.appContext.services.projectContextService.getContextAttachmentSignedUrl(
        params.projectId,
        params.contextId,
        params.attachmentId,
        request.authUser!.userId
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.patch(
    "/projects/:projectId/context/:contextId",
    authGuard(async (request) => {
      const params = projectContextEntryParamsSchema.parse(request.params);
      const body = updateProjectContextEntrySchema.parse(request.body);
      const result = await request.appContext.services.projectContextService.updateContext(
        params.projectId,
        params.contextId,
        request.authUser!.userId,
        body
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.delete(
    "/projects/:projectId/context/:contextId",
    authGuard(async (request) => {
      const params = projectContextEntryParamsSchema.parse(request.params);
      const result = await request.appContext.services.projectContextService.deleteContext(
        params.projectId,
        params.contextId,
        request.authUser!.userId
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/context/:contextId/reindex",
    authGuard(async (request) => {
      const params = projectContextEntryParamsSchema.parse(request.params);
      const result = await request.appContext.services.projectContextService.reindexContext(
        params.projectId,
        params.contextId,
        request.authUser!.userId
      );
      return { data: result, meta: null, error: null };
    })
  );
};

function isMultipartRequest(request: FastifyRequest) {
  const contentType = request.headers["content-type"] ?? "";
  return typeof contentType === "string" && contentType.toLowerCase().includes("multipart/form-data");
}

async function readMultipartContextUpload(request: FastifyRequest) {
  const file = await request.file();
  if (!file) {
    throw new AppError(400, "Multipart context upload requires a file field", "context_upload_file_required");
  }
  const fields = file.fields as Record<string, unknown>;
  const parsedFields = multipartFieldSchema.parse({
    type: getMultipartField(fields, "type") ?? "other",
    title: getMultipartField(fields, "title"),
    caption: emptyToUndefined(getMultipartField(fields, "caption")),
    description: emptyToUndefined(getMultipartField(fields, "description")),
    sourceDate: emptyToUndefined(getMultipartField(fields, "sourceDate")),
    participants: parseStringList(getMultipartField(fields, "participants")),
    tags: parseStringList(getMultipartField(fields, "tags")),
    linkedMemberId: emptyToUndefined(getMultipartField(fields, "linkedMemberId")),
    importance: getMultipartField(fields, "importance") ?? "normal"
  });
  const buffer = await file.toBuffer();
  return {
    ...parsedFields,
    caption: parsedFields.caption ?? null,
    description: parsedFields.description ?? null,
    sourceDate: parsedFields.sourceDate ?? null,
    linkedMemberId: parsedFields.linkedMemberId ?? null,
    file: {
      filename: file.filename,
      mimeType: file.mimetype,
      size: buffer.length,
      buffer
    }
  };
}

function getMultipartField(fields: Record<string, unknown>, key: string) {
  const field = fields[key] as { value?: unknown } | undefined;
  return typeof field?.value === "string" ? field.value : undefined;
}

function emptyToUndefined(value: string | undefined) {
  return value?.trim() ? value.trim() : undefined;
}

function parseStringList(value: string | undefined) {
  if (!value?.trim()) return [];
  const trimmed = value.trim();
  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      throw new AppError(400, "Invalid multipart list field", "invalid_context_upload_list_field");
    }
  }
  return trimmed.split(",").map((item) => item.trim()).filter(Boolean);
}
