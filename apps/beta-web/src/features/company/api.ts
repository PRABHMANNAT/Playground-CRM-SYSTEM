import { apiJson } from "../../lib/api";
import type { CalendarPayload, Deadline, EventInput, SeriesInput, MeetingSeries, CompanyEvent, Responsibility } from "./types";

const path = (projectId: string) => `/v1/projects/${encodeURIComponent(projectId)}`;
export const companyApi = {
  calendar: (projectId: string, from: string, to: string, signal?: AbortSignal) => apiJson<CalendarPayload>(`${path(projectId)}/calendar?${new URLSearchParams({ from, to })}`, { signal }),
  responsibilities: (projectId: string, signal?: AbortSignal) => apiJson<Responsibility[]>(`${path(projectId)}/responsibilities?pageSize=100`, { signal }),
  series: (projectId: string) => apiJson<MeetingSeries[]>(`${path(projectId)}/meeting-series`),
  overviewMeetingPins: (projectId: string, signal: AbortSignal) => apiJson<CompanyEvent[]>(`${path(projectId)}/meetings/overview-pins`, { signal }),
  createEvent: (projectId: string, data: EventInput & { pinnedToOverview?: boolean }) => apiJson<CompanyEvent>(`${path(projectId)}/meetings`, { method: "POST", body: JSON.stringify(data) }),
  updateEvent: (projectId: string, id: string, data: EventInput & { pinnedToOverview?: boolean }) => apiJson<CompanyEvent>(`${path(projectId)}/meetings/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  completePriorityMeeting: (projectId: string, id: string) => apiJson<{ ok: boolean }>(`${path(projectId)}/meetings/${encodeURIComponent(id)}/complete-priority`, { method: "POST", body: "{}" }),
  deleteEvent: (projectId: string, id: string) => apiJson(`${path(projectId)}/meetings/${id}`, { method: "DELETE" }),
  createSeries: (projectId: string, data: SeriesInput) => apiJson<MeetingSeries>(`${path(projectId)}/meeting-series`, { method: "POST", body: JSON.stringify(data) }),
  updateSeries: (projectId: string, id: string, data: SeriesInput) => apiJson<MeetingSeries>(`${path(projectId)}/meeting-series/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  deleteSeries: (projectId: string, id: string) => apiJson(`${path(projectId)}/meeting-series/${id}`, { method: "DELETE" }),
  saveDeadline: (projectId: string, id: string | undefined, data: Omit<Deadline, "id">) => apiJson<Deadline>(`${path(projectId)}/deadlines${id ? `/${id}` : ""}`, { method: id ? "PATCH" : "POST", body: JSON.stringify(data) }),
  deleteDeadline: (projectId: string, id: string) => apiJson(`${path(projectId)}/deadlines/${id}`, { method: "DELETE" }),
};
