import type { CalendarKey } from "../../../../../shared/calendar.js";
export type { CalendarKey };
export const FOUNDERS = [
  { id: "adhiraj", name: "Adhiraj", role: "CEO", color: "var(--terracotta)", avatar: "/founders/adhiraj.png", photoScale: "145%", photoLeft: "-22%", photoTop: "-7%", areas: ["Strategy", "Product", "Design", "Partnerships", "Investments", "Coordination"] },
  { id: "veer", name: "Veer", role: "COO", color: "var(--teal)", avatar: "/founders/veer.jpg", photoScale: "300%", photoLeft: "-109%", photoTop: "-36%", areas: ["Marketing", "Outreach", "Customer acquisition", "Business operations"] },
  { id: "prabh", name: "Prabh", role: "CTO", color: "var(--purple)", avatar: "/founders/prabh.png", photoScale: "180%", photoLeft: "-29%", photoTop: "-28%", areas: ["Engineering", "AI", "Infrastructure", "Technical execution"] },
] as const;
export type FounderId = typeof FOUNDERS[number]["id"];
export const CALENDARS = [{ id: "company", name: "Company", color: "var(--text-muted)" }, ...FOUNDERS] as const;
export type CompanyEvent = {
  id: string; projectId: string; title: string; description: string | null;
  startsAt: string; endsAt: string | null; eventType: string;
  timezone: string | null; isAllDay: boolean; calendarKey: CalendarKey;
  participantIds: FounderId[]; meetingUrl: string | null; seriesId: string | null;
  pinnedToOverview?: boolean;
  priorityCompletedAt?: string | null;
  source: string;
  createdBy?: string | null;
};
export type Deadline = {
  id: string; title: string; description: string | null; dueAt: string;
  status: "on_track" | "at_risk" | "critical" | "completed"; calendarKey: CalendarKey;
};
export type MeetingSeries = {
  id: string; title: string; description: string | null; eventType: string;
  timezone: string; startDate: string; endDate: string | null;
  frequency: "daily" | "weekly" | "monthly"; interval: number; byWeekday: string[] | null;
  durationMinutes: number; calendarKey: CalendarKey; participantIds: FounderId[];
  meetingUrl: string | null; status: string;
};
export type Responsibility = { id: string; title: string; description: string | null; assigneeName: string | null; area: string; status: string; assignee?: { displayName: string; userId: string } | null };
export type CompanyProposal = { id: string; title: string; summary: string; status: string; createdAt: string; acceptedAt?: string | null; acceptedBy?: string | null };
export type CalendarPayload = { days: { date: string; meetings: CompanyEvent[]; deadlines: Deadline[] }[] };
export type EventInput = {
  title: string; description: string | null; eventType: string; startsAt: string;
  endsAt: string; timezone: string; calendarKey: CalendarKey; participantIds: FounderId[];
  meetingUrl: string | null; isAllDay: boolean;
};
export type SeriesInput = Omit<EventInput, "startsAt" | "endsAt"> & {
  startDate: string; durationMinutes: number; frequency: "daily" | "weekly" | "monthly";
  interval: number; byWeekday: string[]; endDate: string | null;
};

// One integration boundary. No media engine, fabricated recording, or AI output.
export interface MeetAdapter {
  startMeeting(projectId: string): Promise<{ url: string }>;
  joinMeeting(url: string): Promise<void>;
  listEvidence(projectId: string, eventId: string): Promise<Array<{ documentId: string; kind: "recording" | "transcript" | "summary"; title: string }>>;
}
export const MEET_CAPABILITIES = ["Video conferencing", "Transcription & speakers", "Summaries, actions & decisions", "Calendar & Memory synchronisation"];
