import { memoryFileMetadata, memoryExtension } from '../../../../shared/document-files';
import * as mock from "./mockData";
import { useWorkspaceStore } from "../store/workspaceStore";
import type { AnchorProvenance, Doc, DocViewerPayload, IntegrationStatus, UserRole } from "./types";

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "";
export const isWorkspaceMode = () => import.meta.env.VITE_AUTH_MODE !== "required";
const ACCESS_TOKEN_KEY = "orchestra_beta_access_token";
const REFRESH_TOKEN_KEY = "orchestra_beta_refresh_token";
export const BROWSER_SESSION_KEY = "playground_browser_session";

export interface AuthUser {
  id: string;
  orgId: string;
  email: string;
  displayName: string;
  username?: string | null;
  founderId?: string | null;
  globalRole: string;
  workspaceRoleDefault: "manager" | "dev" | "client";
}

export interface ProjectSummary {
  id: string;
  name: string;
  description?: string | null;
  projectRole?: "manager" | "dev" | "client";
  members?: Array<{ userId: string; projectRole: "manager" | "dev" | "client"; isActive: boolean }>;
}

export interface ProjectJoinCode {
  id: string;
  projectId: string;
  code?: string;
  codePrefix: string;
  projectRole: "manager" | "dev" | "client";
  maxUses: number;
  useCount: number;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

export interface CommunicationConnectorReadiness {
  provider: string;
  metadata: { label?: string; description?: string; category?: string };
  connectorId: string | null;
  connectorStatus: string | null;
  readiness: {
    state: string;
    canConnect: boolean;
    canSync: boolean;
    canWebhook: boolean;
    reasons: string[];
    missingConfig: string[];
    deferredFeatures: string[];
  };
}

export interface CommunicationConnector {
  id: string;
  projectId: string;
  provider: string;
  accountLabel: string;
  status: string;
  lastSyncedAt: string | null;
  lastError: string | null;
  readiness?: CommunicationConnectorReadiness["readiness"];
  config?: Record<string, unknown>;
  configSummary?: { threadCount: number; messageCount: number; syncRunCount: number };
  counts?: { threads: number; messages: number };
}

export interface SlackChannel {
  id: string;
  name: string;
  isPrivate: boolean;
  isArchived: boolean;
  memberCount?: number | null;
}

export interface CommunicationThreadSummary {
  threadId: string;
  connectorId: string;
  provider: string;
  accountLabel: string;
  subject: string | null;
  lastMessageAt: string | null;
  latestMessage: {
    id: string;
    senderLabel: string;
    sentAt: string;
    excerpt: string | null;
    sourceSubType?: string | null;
  } | null;
}

interface AuthPayload {
  accessToken: string;
  refreshToken?: string;
  user: AuthUser;
}

export function canUseMockFallback() {
  // Explicit opt-in supports both localhost and the hosted UI-only build.
  return import.meta.env.VITE_PREVIEW_MODE === "true";
}

export interface AiConnection {
  available: boolean;
  reason: string | null;
  provider?: "groq" | "openai" | null;
  embeddings?: boolean;
}

export interface WorkspaceCapabilities {
  database: string;
  storage: string;
  ai: AiConnection;
  calendar?: { configured: boolean };
}

export async function bootstrapWorkspace() {
  const result = await rawJson<{ user: AuthUser; project: ProjectSummary; capabilities: WorkspaceCapabilities }>("/v1/workspace/bootstrap", { signal: AbortSignal.timeout(10000) });
  clearAuth();
  applyUser(result.user);
  setActiveProject(result.project);
  return result;
}

function readToken(key: string) {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(key);
}

function writeTokens(accessToken: string, refreshToken?: string) {
  window.sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) window.sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  else window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
}

export function hasAccessToken() {
  return Boolean(readToken(ACCESS_TOKEN_KEY)) && sessionMarker() !== "signed-out";
}

export function clearAuth() {
  if (typeof window !== "undefined") {
    window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  }
  useWorkspaceStore.getState().resetWorkspace();
}

export function authHeaders(): Record<string, string> {
  if (isWorkspaceMode() || sessionMarker() === "signed-out") return {};
  const token = readToken(ACCESS_TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

let pendingRefresh: Promise<boolean> | null = null;
function refreshAccessToken(): Promise<boolean> {
  if (pendingRefresh) return pendingRefresh;
  pendingRefresh = performRefresh().finally(() => { pendingRefresh = null; });
  return pendingRefresh;
}

function browserSessionEnabled() {
  return typeof window !== "undefined" && (!API_BASE_URL || new URL(API_BASE_URL, window.location.href).origin === window.location.origin);
}

function sessionMarker() {
  if (!browserSessionEnabled()) return null;
  try { return window.localStorage?.getItem(BROWSER_SESSION_KEY) ?? null; }
  catch { return null; }
}

function setSessionMarker(marker: string) {
  try { window.localStorage?.setItem(BROWSER_SESSION_KEY, marker); }
  catch { /* Browser cookie-based recovery still works when local storage is disabled. */ }
}

// The cookie is shared by tabs, so serialize rotation and sign-out across the browser origin.
async function withSessionLock<T>(action: () => Promise<T>): Promise<T> {
  if (browserSessionEnabled() && typeof navigator !== "undefined" && navigator.locks) {
    return await navigator.locks.request(BROWSER_SESSION_KEY, action);
  }
  return action();
}

function requestAuth<T>(action: string, body: object, headers?: Record<string, string>) {
  const browser = browserSessionEnabled();
  return rawJson<T>(`/v1/auth/${action}`, {
    method: "POST",
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
    ...(browser ? { credentials: "same-origin", headers: { "X-Playground-Session": "browser" } } : { headers }),
  });
}

async function performRefresh() {
  if (isWorkspaceMode()) return false;
  return withSessionLock(async () => {
    const marker = sessionMarker();
    if (marker === "signed-out") return false;
    const refreshToken = readToken(REFRESH_TOKEN_KEY);
    if (!refreshToken && !browserSessionEnabled()) return false;
    const payload = await requestAuth<{ accessToken: string | null; refreshToken?: string }>("refresh", refreshToken ? { refreshToken } : {});
    if (sessionMarker() !== marker || readToken(REFRESH_TOKEN_KEY) !== refreshToken) return false;
    if (!payload.accessToken) return false;
    writeTokens(payload.accessToken, payload.refreshToken);
    return true;
  });
}

export async function restoreSession() {
  if (sessionMarker() === "signed-out") return false;
  if (hasAccessToken() && (!browserSessionEnabled() || !readToken(REFRESH_TOKEN_KEY))) return true;
  return refreshAccessToken();
}

export class ApiError extends Error {
  constructor(message: string, public status: number, public retryAfter = 0) { super(message); }
}
function responseError(response: Response, payload: any) {
  const header = response.headers?.get('retry-after');
  const retryAfter = header ? Number(header) || Math.max(0, (Date.parse(header) - Date.now()) / 1000) : 0;
  return new ApiError(payload?.error?.message ?? `Request failed: ${response.status}`, response.status, retryAfter);
}
function sessionExpired() {
  if (!readToken(ACCESS_TOKEN_KEY) && !readToken(REFRESH_TOKEN_KEY)) return;
  clearAuth(); window.dispatchEvent(new Event('playground-session-expired'));
}
async function rawJson<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {};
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
    throw responseError(response, payload);
  }
  return payload.data as T;
}

export async function apiJson<T>(path: string, init?: RequestInit, retry = true): Promise<T> {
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
  if (response.status === 401 && !isWorkspaceMode()) {
    if (retry) {
      try {
        // A parallel request may already have refreshed the access token.
        if (headers.Authorization !== authHeaders().Authorization || await refreshAccessToken()) return apiJson<T>(path, init, false);
      } catch (error) {
        if (error instanceof ApiError && [401, 403].includes(error.status)) sessionExpired();
        throw error;
      }
    }
    sessionExpired();
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.error) {
    throw responseError(response, payload);
  }
  return payload.data as T;
}

export async function apiBlob(path: string, retry = true): Promise<Blob> {
  const sentHeaders = authHeaders();
  const response = await fetch(`${API_BASE_URL}${path}`, { headers: sentHeaders });
  if (response.status === 401 && retry) {
    try { if (sentHeaders.Authorization !== authHeaders().Authorization || await refreshAccessToken()) return apiBlob(path, false); }
    catch (error) { if (error instanceof ApiError && [401, 403].includes(error.status)) sessionExpired(); throw error; }
  }
  if (!response.ok) { if (response.status === 401) sessionExpired(); throw responseError(response, await response.json().catch(() => null)); }
  return response.blob();
}

function applyUser(user: AuthUser) {
  const role: UserRole = user.workspaceRoleDefault === "dev" ? "developer" : "manager";
  useWorkspaceStore.getState().setUserRole(role);
  useWorkspaceStore.getState().setProfile(user.displayName, user.email);
}

function startSession(action: string, input: object) {
  return withSessionLock(async () => {
    const result = await requestAuth<AuthPayload>(action, input);
    writeTokens(result.accessToken, result.refreshToken);
    if (browserSessionEnabled()) setSessionMarker(`signed-in:${Date.now()}:${Math.random()}`);
    applyUser(result.user);
    return result.user;
  });
}

export function login(input: { email: string; password: string }) {
  return startSession("login", input);
}

export function signup(input: { orgName: string; email: string; password: string; displayName: string }) {
  return startSession("signup", input);
}

export function joinWorkspace(input: { email: string; code: string }) {
  return startSession("join-workspace", input);
}

export async function getMe() {
  const user = await apiJson<AuthUser>("/v1/auth/me");
  applyUser(user);
  return user;
}

export async function logout() {
  const refreshToken = readToken(REFRESH_TOKEN_KEY);
  const headers = authHeaders();
  const browser = browserSessionEnabled();
  if (browser) setSessionMarker("signed-out");
  clearAuth();
  try {
    if (browser || refreshToken && headers.Authorization) {
      await withSessionLock(() => requestAuth("logout", refreshToken ? { refreshToken } : {}, headers));
    }
  } finally { clearAuth(); }
}

export async function listProjects() {
  return apiJson<ProjectSummary[]>("/v1/projects");
}

export async function createProject(input: { name: string; description?: string | null }) {
  return apiJson<ProjectSummary>("/v1/projects", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function loadActiveProject() {
  const projects = await listProjects();
  const currentId = useWorkspaceStore.getState().activeProjectId;
  const project = projects.find((item) => item.id === currentId) ?? projects[0] ?? null;
  if (project) {
    useWorkspaceStore.getState().setActiveProject(project.id, project.name);
  } else {
    useWorkspaceStore.getState().clearActiveProject();
  }
  return { projects, activeProject: project };
}

export function setActiveProject(project: ProjectSummary) {
  useWorkspaceStore.getState().setActiveProject(project.id, project.name);
}

export async function createJoinCode(projectId: string) {
  return apiJson<ProjectJoinCode>(`/v1/projects/${projectId}/join-codes`, {
    method: "POST",
    body: JSON.stringify({})
  });
}

export async function listJoinCodes(projectId: string): Promise<ProjectJoinCode[]> {
  if (canUseMockFallback()) return [];

  return apiJson<ProjectJoinCode[]>(`/v1/projects/${projectId}/join-codes`);
}

export async function revokeJoinCode(projectId: string, codeId: string) {
  return apiJson<ProjectJoinCode | null>(`/v1/projects/${projectId}/join-codes/${codeId}/revoke`, {
    method: "POST",
    body: JSON.stringify({})
  });
}

export const getUserRole = async (): Promise<UserRole> => useWorkspaceStore.getState().userRole;

export const setUserRole = async (role: UserRole): Promise<void> => {
  useWorkspaceStore.getState().setUserRole(role);
};

export const getDocs = async (projectId: string): Promise<Doc[]> => {
  try {
    const rows = await apiJson<any[]>(`/v1/projects/${projectId}/documents`);
    return rows.map(toDoc);
  } catch (error) {
    if (canUseMockFallback()) {
      return mock.mockDocs.filter((doc) => doc.type === "prd" || doc.type === "srs" || doc.type === "spec");
    }
    throw error;
  }
};

export const uploadDoc = async (projectId: string, file: File, onProgress: (percentage: number) => void = () => {}): Promise<Doc> => {
  const metadata = memoryFileMetadata(file.name, file.size, file.type);
  const path = `/v1/projects/${projectId}/documents`;
  const started = await apiJson<{ strategy: string; objectKey: string; grant: string; mime: string }>(`${path}/uploads`, { method: 'POST', body: JSON.stringify({ name: file.name, size: file.size, mime: metadata.mime }) });
  let result: any;
  if (started.strategy === 'blob') {
    const { upload } = await import('@vercel/blob/client');
    await upload(started.objectKey, file, { access: 'private', handleUploadUrl: `${API_BASE_URL}${path}/uploads/token`, clientPayload: JSON.stringify({ grant: started.grant }), headers: authHeaders(), contentType: metadata.mime, onUploadProgress: ({ percentage }) => onProgress(Math.round(percentage * 0.9)) });
    result = await apiJson<any>(`${path}/uploads/complete`, { method: 'POST', body: JSON.stringify({ grant: started.grant }) });
  } else {
    const body = new FormData();
    body.append('kind', 'reference'); body.append('title', file.name.replace(/\.[^.]+$/, '')); body.append('visibility', 'internal');
    body.append('file', new File([file], metadata.fileName, { type: metadata.mime }));
    result = await apiJson<any>(`${path}/upload`, { method: 'POST', body });
  }
  onProgress(100);
  if (typeof result.documentId === 'string') return toDoc(await apiJson<any>(`${path}/${result.documentId}`));
  return toDoc(result.document ?? result);
};

export const askSocrates = async (projectId: string, content: string) => {
  if (canUseMockFallback()) {
    const { getMockSocratesAnswer } = await import("./mock/socrates");
    await new Promise((resolve) => setTimeout(resolve, 900 + Math.random() * 500));
    return getMockSocratesAnswer(content);
  }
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
  } catch (error) {
    if (canUseMockFallback()) return mock.mockDocViewer;
    throw error;
  }
};

export const getDocFileBlob = (projectId: string, docId: string): Promise<Blob> => apiBlob(`/v1/projects/${projectId}/documents/${docId}/file`);
export const getDocPreview = (projectId: string, docId: string) => apiJson<{ html: string }>(`/v1/projects/${projectId}/documents/${docId}/preview`);

export const getAnchorProvenance = async (
  projectId: string,
  docId: string,
  anchorId: string
): Promise<AnchorProvenance | null> => {
  try {
    return await apiJson<AnchorProvenance>(`/v1/projects/${projectId}/documents/${docId}/anchors/${anchorId}/provenance`);
  } catch (error) {
    if (canUseMockFallback()) return mock.mockProvenance[anchorId] ?? null;
    throw error;
  }
};

export const getIntegrationStatuses = async (projectId: string): Promise<IntegrationStatus[]> => {
  if (canUseMockFallback()) return [{ id: "vscode", name: "VS Code", category: "editor", connected: false, accountConnected: false }];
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

export const getCommunicationReadiness = async (projectId: string): Promise<CommunicationConnectorReadiness[]> => {
  if (canUseMockFallback()) return [];
  return apiJson<CommunicationConnectorReadiness[]>(`/v1/projects/${projectId}/connectors/readiness`);
};

export const listCommunicationConnectors = async (projectId: string): Promise<CommunicationConnector[]> => {
  if (canUseMockFallback()) return [];
  return apiJson<CommunicationConnector[]>(`/v1/projects/${projectId}/connectors`);
};

export const connectSlack = async (projectId: string) => {
  return apiJson<{ connectorId: string; provider: string; status: string; redirectUrl: string | null }>(
    `/v1/projects/${projectId}/connectors/slack/connect`,
    {
      method: "POST",
      body: JSON.stringify({})
    }
  );
};

export const listSlackChannels = async (projectId: string, connectorId: string) => {
  const result = await apiJson<{ channels: SlackChannel[] }>(`/v1/projects/${projectId}/connectors/${connectorId}/channels`);
  return result.channels;
};

export const updateCommunicationConnector = async (
  projectId: string,
  connectorId: string,
  input: { accountLabel?: string; config?: Record<string, unknown> }
) => {
  return apiJson<CommunicationConnector>(`/v1/projects/${projectId}/connectors/${connectorId}`, {
    method: "PATCH",
    body: JSON.stringify(input)
  });
};

export const syncCommunicationConnector = async (projectId: string, connectorId: string) => {
  return apiJson<{ syncRunId: string; connectorId: string; status: string }>(
    `/v1/projects/${projectId}/connectors/${connectorId}/sync`,
    {
      method: "POST",
      body: JSON.stringify({ syncType: "backfill" })
    }
  );
};

export const revokeCommunicationConnector = async (projectId: string, connectorId: string) => {
  return apiJson<CommunicationConnector>(`/v1/projects/${projectId}/connectors/${connectorId}/revoke`, {
    method: "POST",
    body: JSON.stringify({})
  });
};

export const getCommunicationThreads = async (projectId: string, search?: string): Promise<CommunicationThreadSummary[]> => {
  if (canUseMockFallback()) return [];
  const params = new URLSearchParams({ provider: "slack", limit: "25" });
  if (search?.trim()) params.set("search", search.trim());
  return apiJson<CommunicationThreadSummary[]>(
    `/v1/projects/${projectId}/threads?${params.toString()}`
  );
};

function toDoc(row: any): Doc {
  const version = row.currentVersion ?? row.versions?.[0] ?? row.version ?? row;
  const title = row.title ?? row.name ?? version.title ?? "Uploaded document";
  const fileSize = Number(version.fileSize ?? row.fileSize ?? 0);
  const fileName = version.fileName ?? row.fileName ?? (version.mimeType ? `${title}.${memoryExtension(version.mimeType)}` : title);
  return {
    id: row.id ?? row.documentId,
    name: title,
    type: version.mimeType?.includes("wordprocessingml") ? "srs" : "spec",
    fileName,
    mimeType: version.mimeType,
    size: fileSize > 0 ? (fileSize < 1024 * 1024 ? `${Math.max(1, Math.round(fileSize / 1024))} KB` : `${(fileSize / 1024 / 1024).toFixed(1)} MB`) : "Uploaded",
    sizeBytes: fileSize || undefined,
    createdAt: row.createdAt ?? version.createdAt,
    pages: version.pageCount ?? 1,
    status: ["failed", "partial"].includes(version.status) ? "failed" : version.status === "ready" ? "ready" : "processing",
    uploadedBy: "Project member",
    uploadedAt: row.createdAt ? new Date(row.createdAt).toLocaleDateString() : "Recently",
    excerpt: row.summary ?? version.parseWarningJson?.summary ?? "Uploaded project memory document."
  };
}

/** Authenticated streaming transport shares token refresh with every other API request. */
export async function apiStream(path: string, body: unknown, signal: AbortSignal, retry = true): Promise<Response> {
  const response = await fetch(`${API_BASE_URL}${path}`, { method: "POST", headers: { ...authHeaders(), "Content-Type": "application/json", Accept: "text/event-stream" }, body: JSON.stringify(body), signal });
  if (response.status === 401 && retry && await refreshAccessToken()) return apiStream(path, body, signal, false);
  if (!response.ok) { const payload = await response.json().catch(() => null); throw new Error(payload?.error?.message ?? `Socrates is unavailable (${response.status}).`); }
  if (!response.body || !response.headers.get("content-type")?.includes("text/event-stream")) throw new Error("Socrates did not return an event stream.");
  return response;
}
