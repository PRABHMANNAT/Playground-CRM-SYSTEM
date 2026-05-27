import * as mock from "./mockData";
import { useWorkspaceStore } from "../store/workspaceStore";
import type { AnchorProvenance, Doc, DocViewerPayload, IntegrationStatus, RoleOption, UserRole } from "./types";

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";
const TOKEN_KEY = "orchestra_token";

function authHeaders(): Record<string, string> {
  const token = window.localStorage.getItem(TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    ...authHeaders()
  };
  if (!(init?.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  for (const [key, value] of Object.entries(init?.headers ?? {})) {
    if (typeof value === "string") headers[key] = value;
  }
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.error) {
    throw new Error(payload?.error?.message ?? `Request failed: ${response.status}`);
  }
  return payload.data as T;
}

export const getLoginRoles = async (): Promise<RoleOption[]> => mock.mockRoles;

export const getUserRole = async (): Promise<UserRole> => useWorkspaceStore.getState().userRole;

export const setUserRole = async (role: UserRole): Promise<void> => {
  useWorkspaceStore.getState().setUserRole(role);
};

export const markOnboardingComplete = async (): Promise<void> => {
  useWorkspaceStore.getState().setOnboardingComplete(true);
};

export const getDocs = async (projectId: string): Promise<Doc[]> => {
  try {
    const rows = await apiJson<any[]>(`/v1/projects/${projectId}/documents`);
    return rows.map(toDoc);
  } catch {
    return mock.mockDocs.filter((doc) => doc.type === "prd" || doc.type === "srs" || doc.type === "spec");
  }
};

export const uploadDoc = async (projectId: string, file: File): Promise<Doc> => {
  const body = new FormData();
  body.append("file", file);
  body.append("kind", "reference");
  body.append("title", file.name.replace(/\.(pdf|docx)$/i, ""));
  body.append("visibility", "internal");
  const result = await apiJson<any>(`/v1/projects/${projectId}/documents/upload`, {
    method: "POST",
    body
  });
  return toDoc(result.document ?? result);
};

export const askSocrates = async (projectId: string, content: string) => {
  return apiJson<{
    answer_md: string;
    citations: Array<{ label: string; refId: string }>;
    open_targets: Array<{ targetType: string; targetRef: Record<string, unknown> }>;
  }>(`/v1/projects/${projectId}/socrates/beta/ask`, {
    method: "POST",
    body: JSON.stringify({ content })
  });
};

export const getDocViewer = async (projectId: string, docId: string): Promise<DocViewerPayload> => {
  try {
    return await apiJson<DocViewerPayload>(`/v1/projects/${projectId}/documents/${docId}/view`);
  } catch {
    return mock.mockDocViewer;
  }
};

export const getAnchorProvenance = async (
  projectId: string,
  docId: string,
  anchorId: string
): Promise<AnchorProvenance | null> => {
  try {
    return await apiJson<AnchorProvenance>(`/v1/projects/${projectId}/documents/${docId}/anchors/${anchorId}/provenance`);
  } catch {
    void projectId;
    void docId;
    return mock.mockProvenance[anchorId] ?? null;
  }
};

export const getIntegrationStatuses = async (projectId: string): Promise<IntegrationStatus[]> => {
  try {
    const result = await apiJson<{ connectors: Array<{ status: string; lastUsedAt: string | null }> }>(
      `/v1/projects/${projectId}/editor-connectors/vscode/status`
    );
    return [{
      id: "vscode",
      name: "VS Code",
      category: "editor",
      connected: result.connectors.some((connector) => connector.status === "connected"),
      accountConnected: result.connectors.some((connector) => connector.status === "connected"),
      lastSyncedAt: result.connectors.find((connector) => connector.lastUsedAt)?.lastUsedAt ?? undefined
    }];
  } catch {
    return [{
      id: "vscode",
      name: "VS Code",
      category: "editor",
      connected: false,
      accountConnected: false
    }];
  }
};

export const createVsCodePairing = async (projectId: string) => {
  return apiJson<{ pairingCode: string; expiresAt: string; status: string }>(
    `/v1/projects/${projectId}/editor-connectors/vscode/pairings`,
    {
      method: "POST",
      body: JSON.stringify({ label: "VS Code" })
    }
  );
};

export const revokeVsCodeConnector = async (projectId: string) => {
  return apiJson<{ revoked: number }>(`/v1/projects/${projectId}/editor-connectors/vscode/revoke`, {
    method: "POST",
    body: JSON.stringify({})
  });
};

function toDoc(row: any): Doc {
  const version = row.currentVersion ?? row.versions?.[0] ?? row.version ?? row;
  const title = row.title ?? row.name ?? version.title ?? "Uploaded document";
  const fileSize = Number(version.fileSize ?? row.fileSize ?? 0);
  return {
    id: row.id,
    name: title,
    type: version.mimeType?.includes("wordprocessingml") ? "srs" : "spec",
    size: fileSize > 0 ? `${(fileSize / 1024 / 1024).toFixed(1)} MB` : "Uploaded",
    pages: version.pageCount ?? 1,
    status: version.status === "failed" ? "failed" : version.status === "ready" ? "ready" : "processing",
    uploadedBy: "Project member",
    uploadedAt: row.createdAt ? new Date(row.createdAt).toLocaleDateString() : "Recently",
    excerpt: row.summary ?? version.parseWarningJson?.summary ?? "Uploaded project memory document."
  };
}
