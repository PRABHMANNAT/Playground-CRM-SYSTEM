import { apiFetch, apiUploadFetch } from "../http";
import type { Doc } from "../types";

interface ListDocumentsResponse {
  data: Doc[];
  meta: { total: number; limit: number; offset: number } | null;
}

interface DocumentResponse {
  data: Doc;
}

interface UploadResponse {
  data: { documentId: string; documentVersionId: string; status: string };
}

export async function apiListDocuments(projectId: string): Promise<Doc[]> {
  const res = await apiFetch<ListDocumentsResponse>(`/v1/projects/${projectId}/documents`);
  return res.data;
}

export async function apiGetDocument(projectId: string, documentId: string): Promise<Doc> {
  const res = await apiFetch<DocumentResponse>(`/v1/projects/${projectId}/documents/${documentId}`);
  return res.data;
}

export async function apiUploadDocument(
  projectId: string,
  formData: FormData
): Promise<{ documentId: string; documentVersionId: string; status: string }> {
  const res = await apiUploadFetch<UploadResponse>(`/v1/projects/${projectId}/documents/upload`, formData);
  return res.data;
}

export async function apiReprocessDocument(projectId: string, documentId: string): Promise<void> {
  await apiFetch(`/v1/projects/${projectId}/documents/${documentId}/reprocess`, { method: "POST" });
}

export async function apiRebuildBrain(projectId: string): Promise<void> {
  await apiFetch(`/v1/projects/${projectId}/brain/rebuild`, { method: "POST" });
}
