import * as mock from "./mockData";
import { apiListDocuments, apiUploadDocument } from "./api/documents";
import type {
  AnchorProvenance,
  ChatMessage,
  Doc,
  DocViewerPayload,
  FlowGraph,
  LiveDocPayload,
  ProjectDetail,
  ProjectMember,
  RoleOption
} from "./types";

export const getProjects = async () => mock.mockProjects;
export const getDeadlines = async () => mock.mockDeadlines;
export const getRequests = async () => mock.mockRequests;
export const getMeetings = async () => mock.mockMeetings;
// TODO: getMeetings -> Google Calendar OAuth
export const getCalendarEvents = async () => mock.mockCalendarEvents;
// TODO: swap mockCalendarEvents with Google Calendar API
export const getLoginRoles = async (): Promise<RoleOption[]> => mock.mockRoles;
export const getSocratesSuggestions = async (page: "dashboard" | "project") => mock.mockSocratesSuggestions[page];
export const getSocratesReply = async (page: "dashboard" | "project") => mock.mockSocratesReplies[page];
export const getSocratesMessages = async (): Promise<ChatMessage[]> => mock.mockSocratesMessages;

// TODO: GET /v1/projects/:projectId
export const getProjectDetail = async (projectId: string): Promise<ProjectDetail> => {
  void projectId;
  return mock.mockProjectDetail;
};

// TODO: GET /v1/projects/:projectId/members
export const getProjectMembers = async (projectId: string): Promise<ProjectMember[]> => {
  void projectId;
  return mock.mockProjectDetail.team;
};

export const getDocs = async (projectId: string): Promise<Doc[]> => {
  return apiListDocuments(projectId);
};

export const uploadDoc = async (
  projectId: string,
  formData: FormData
): Promise<{ documentId: string; documentVersionId: string; status: string }> => {
  return apiUploadDocument(projectId, formData);
};

// TODO: replace mock with real fetch when backend ready
// GET /v1/projects/:projectId/brain/graph/current
// Returns: { nodes: FlowNode[], edges: FlowEdge[] }
export const getFlowGraph = async (projectId: string): Promise<FlowGraph> => {
  void projectId;
  return mock.mockFlowGraph;
};

// TODO: GET /v1/projects/:projectId/documents/:documentId/view
export const getDocViewer = async (projectId: string, docId: string): Promise<DocViewerPayload> => {
  void projectId;
  void docId;
  return mock.mockDocViewer;
};

// TODO: GET /v1/projects/:projectId/documents/:documentId/anchors/:anchorId/provenance
export const getAnchorProvenance = async (
  projectId: string,
  docId: string,
  anchorId: string
): Promise<AnchorProvenance | null> => {
  void projectId;
  void docId;
  return mock.mockProvenance[anchorId] ?? null;
};

// TODO: GET /v1/projects/:projectId/brain/current
// Returns compiled living doc built from brain + accepted changes
export const getLiveDoc = async (projectId: string): Promise<LiveDocPayload> => {
  void projectId;
  return mock.mockLiveDoc;
};

// TODO: PATCH /v1/projects/:projectId/brain/current
// Saves edits to live doc section
export const saveLiveDocSection = async (projectId: string, sectionId: string, content: string) => {
  void projectId;
  void sectionId;
  void content;
  return { success: true };
};
