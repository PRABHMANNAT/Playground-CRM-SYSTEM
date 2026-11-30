import { memoryFileMetadata } from '../../../shared/document-files.js';
import { parseOfficeFile } from '../../lib/parsers/office.js';
import { registerMemoryUploadRoutes } from './uploads.js';
import { registerMemoryLibraryRoutes } from './library.js';
import type { FastifyPluginAsync } from "fastify";
import { internalAuthGuard as authGuard, requireManager } from "../../app/auth.js";
import { AppError } from "../../app/errors.js";
import { rateLimitRouteOptions } from "../../app/security.js";
import { isMvpBetaMode } from "../../lib/beta/policy.js";
import { isMvpEqualProjectAccessEnabled } from "../../lib/mvp/policy.js";
import {
  anchorParamsSchema,
  anchorQuerySchema,
  betaMultipartUploadMetadataSchema,
  documentGenerationBodySchema,
  documentParamsSchema,
  documentSearchQuerySchema,
  multipartUploadMetadataSchema,
  paginationQuerySchema,
  pastedTextUploadSchema,
  viewerQuerySchema
} from "./schemas.js";

export const registerDocumentRoutes: FastifyPluginAsync = async (app) => {
  await registerMemoryUploadRoutes(app);
  await registerMemoryLibraryRoutes(app);
  app.get(
    "/projects/:projectId/documents/generation-templates",
    authGuard(async (request) => {
      if (!isMvpEqualProjectAccessEnabled(request.appContext.env)) {
        requireManager(request);
      }
      const projectId = documentParamsSchema.shape.projectId.parse((request.params as { projectId: string }).projectId);
      await request.appContext.services.projectService.ensureProjectMemberCanUploadContext(
        projectId,
        request.authUser!.userId
      );
      const result = request.appContext.services.documentGenerationService.listGenerationTemplates();
      return { data: { templates: result }, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/documents/generate",
    rateLimitRouteOptions(app.appContext.env, "upload"),
    authGuard(async (request) => {
      if (!isMvpEqualProjectAccessEnabled(request.appContext.env)) {
        requireManager(request);
      }
      const projectId = documentParamsSchema.shape.projectId.parse((request.params as { projectId: string }).projectId);
      const body = documentGenerationBodySchema.parse(request.body);
      const result = await request.appContext.services.documentGenerationService.generateDocument(
        projectId,
        request.authUser!.userId,
        body
      );
      return { data: result, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/documents/upload",
    rateLimitRouteOptions(app.appContext.env, "upload"),
    authGuard(async (request) => {
      if (!isMvpEqualProjectAccessEnabled(request.appContext.env)) {
        requireManager(request);
      }
      const projectId = documentParamsSchema.shape.projectId.parse((request.params as { projectId: string }).projectId);
      const contentType = request.headers["content-type"] ?? "";

      if (contentType.includes("application/json")) {
        if (isMvpBetaMode(request.appContext.env)) {
          throw new AppError(403, "Pasted text uploads are disabled in beta", "feature_disabled_in_beta");
        }
        const body = pastedTextUploadSchema.parse(request.body);
        const result = await request.appContext.services.documentService.uploadFile({
          projectId,
          actorUserId: request.authUser!.userId,
          kind: body.kind,
          title: body.title,
          visibility: body.visibility,
          sourceLabel: body.sourceLabel,
          makePrimaryLiveDoc: body.makePrimaryLiveDoc,
          fileName: `${body.title}.md`,
          contentType: "text/markdown",
          buffer: Buffer.from(body.pastedText, "utf8")
        });

        return { data: result, meta: null, error: null };
      }

      const file = await request.file({
        limits: {
          fileSize: request.appContext.env.MAX_FILE_SIZE_BYTES
        }
      });
      if (!file) {
        throw new Error("Missing file upload");
      }

      const buffer = await file.toBuffer();
      try { memoryFileMetadata(file.filename, buffer.length, file.mimetype); }
      catch (error) { throw new AppError(415, (error as Error).message, 'unsupported_document_file_type'); }

      const fields = file.fields as Record<string, { value?: string }>;
      const uploadMetadataSchema = isMvpBetaMode(request.appContext.env)
        ? betaMultipartUploadMetadataSchema
        : multipartUploadMetadataSchema;
      const metadata = uploadMetadataSchema.parse({
        kind: fields.kind?.value ?? "other",
        title: fields.title?.value ?? file.filename,
        visibility: fields.visibility?.value ?? "internal",
        sourceLabel: fields.sourceLabel?.value,
        makePrimaryLiveDoc: fields.makePrimaryLiveDoc?.value
      });

      const result = await request.appContext.services.documentService.uploadFile({
        projectId,
        actorUserId: request.authUser!.userId,
        kind: isMvpBetaMode(request.appContext.env) ? "reference" : metadata.kind,
        title: metadata.title,
        visibility: isMvpBetaMode(request.appContext.env) ? "internal" : metadata.visibility,
        sourceLabel: metadata.sourceLabel,
        makePrimaryLiveDoc: isMvpBetaMode(request.appContext.env) ? false : metadata.makePrimaryLiveDoc,
        fileName: file.filename,
        contentType: file.mimetype,
        buffer
      });

      return { data: result, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/documents",
    authGuard(async (request) => {
      const projectId = documentParamsSchema.shape.projectId.parse((request.params as { projectId: string }).projectId);
      const query = paginationQuerySchema.parse(request.query);
      const result = await request.appContext.services.documentService.listDocuments(
        projectId,
        request.authUser!.userId,
        query
      );
      return { data: result.items, meta: result.meta, error: null };
    })
  );

  app.get(
    "/projects/:projectId/documents/:documentId",
    authGuard(async (request) => {
      const params = documentParamsSchema.parse(request.params);
      const document = await request.appContext.services.documentService.getDocument(
        params.projectId,
        params.documentId,
        request.authUser!.userId
      );
      return { data: document, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/documents/:documentId/view",
    authGuard(async (request) => {
      const params = documentParamsSchema.parse(request.params);
      const query = viewerQuerySchema.parse(request.query);
      const payload = await request.appContext.services.documentService.getViewerPayload(
        params.projectId,
        params.documentId,
        request.authUser!.userId,
        query
      );
      return { data: payload, meta: null, error: null };
    })
  );

  app.get('/projects/:projectId/documents/:documentId/preview', authGuard(async (request, reply) => {
    const params = documentParamsSchema.parse(request.params);
    const file = await request.appContext.services.documentService.getOriginalFile(params.projectId, params.documentId, request.authUser!.userId);
    if (file.contentType === 'application/pdf') throw new AppError(400, 'Use the original PDF preview.', 'pdf_original_preview');
    const result = await parseOfficeFile(file.contentType, file.buffer, true);
    return reply.header('cache-control', 'private, no-store').send({ data: { html: result.html }, meta: null, error: null });
  }));

  app.get(
    "/projects/:projectId/documents/:documentId/file",
    authGuard(async (request, reply) => {
      const params = documentParamsSchema.parse(request.params);
      const result = await request.appContext.services.documentService.getOriginalFile(
        params.projectId,
        params.documentId,
        request.authUser!.userId
      );
      return reply
        .header("content-type", result.contentType)
        .header("cache-control", "private, no-store")
        .header("content-disposition", `inline; filename="${result.fileName.replace(/[\x00-\x1f\x7f"\\]/g, "")}"`)
        .send(result.buffer);
    })
  );

  app.get(
    "/projects/:projectId/documents/:documentId/anchors/:anchorId",
    authGuard(async (request) => {
      const params = anchorParamsSchema.parse(request.params);
      const query = anchorQuerySchema.parse(request.query);
      const payload = await request.appContext.services.documentService.getAnchor(
        params.projectId,
        params.documentId,
        params.anchorId,
        request.authUser!.userId,
        query
      );
      return { data: payload, meta: null, error: null };
    })
  );

  app.get(
    "/projects/:projectId/documents/:documentId/search",
    authGuard(async (request) => {
      const params = documentParamsSchema.parse(request.params);
      const query = documentSearchQuerySchema.parse(request.query);
      const result = await request.appContext.services.documentService.searchDocument(
        params.projectId,
        params.documentId,
        request.authUser!.userId,
        query
      );
      return { data: result.items, meta: result.meta, error: null };
    })
  );

  app.get(
    "/projects/:projectId/documents/:documentId/anchors/:anchorId/provenance",
    authGuard(async (request) => {
      const params = anchorParamsSchema.parse(request.params);
      const query = anchorQuerySchema.parse(request.query);
      const payload = await request.appContext.services.documentService.getAnchorProvenance(
        params.projectId,
        params.documentId,
        params.anchorId,
        request.authUser!.userId,
        query
      );
      return { data: payload, meta: null, error: null };
    })
  );

  app.post(
    "/projects/:projectId/documents/:documentId/reprocess",
    authGuard(async (request) => {
      if (!isMvpEqualProjectAccessEnabled(request.appContext.env)) {
        requireManager(request);
      }
      const params = documentParamsSchema.parse(request.params);
      const result = await request.appContext.services.documentService.reprocess(
        params.projectId,
        params.documentId,
        request.authUser!.userId
      );
      return { data: result, meta: null, error: null };
    })
  );
};
