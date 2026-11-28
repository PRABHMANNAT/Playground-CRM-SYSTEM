import { apiJson } from "../../lib/api";
export type KnowledgeEntry = { id: string; title: string; body: string; type: string; source: string; tags: string[]; createdAt: string; status: string };
export const KNOWLEDGE_COLLECTIONS = ["Company", "Product", "Meetings", "Decisions", "Research", "Investors", "Customers", "Internal notes", "Operating regulations", "Engineering"];
export const knowledgeApi = {
  list: (projectId: string, signal?: AbortSignal) => apiJson<KnowledgeEntry[]>(`/v1/projects/${projectId}/context?pageSize=100`, { signal }),
  create: (projectId: string, input: { title: string; body: string; collection: string }) => apiJson<KnowledgeEntry>(`/v1/projects/${projectId}/context`, {
    method: "POST", body: JSON.stringify({ title: input.title, body: input.body, tags: [input.collection.toLowerCase()],
      type: input.collection === "Meetings" ? "meeting_note" : input.collection === "Decisions" ? "decision_note" : "manual_note" }),
  }),
};
