import type { CalendarPayload, Responsibility, CompanyProposal } from "./types";
import type { Doc } from "../../lib/types";
import type { KnowledgeEntry } from "./knowledge";
import { addDays, dateParts, weekday, zonedIso } from "../../../../../shared/calendar";

// One explicitly illustrative company, shared by all three founder perspectives.
// This never writes to the API, impersonates a founder, or creates real meetings.
export function buildCompanyPreview() {
  const today = dateParts(new Date()).date;
  const responsibilities: Responsibility[] = [
    { id: "preview-a1", assigneeName: "Adhiraj", title: "Shape the next product chapter", description: "Bring product direction, design and company priorities into one brief.", area: "product", status: "in_progress" },
    { id: "preview-a2", assigneeName: "Adhiraj", title: "Prepare the partnership narrative", description: "Align the story, supporting evidence and next conversations.", area: "other", status: "open" },
    { id: "preview-a3", assigneeName: "Adhiraj", title: "Review the founder operating rhythm", description: "Keep company commitments clear and shared.", area: "product", status: "open" },
    { id: "preview-v1", assigneeName: "Veer", title: "Refine the acquisition playbook", description: "Connect customer signals to the next outreach experiment.", area: "other", status: "in_progress" },
    { id: "preview-v2", assigneeName: "Veer", title: "Review customer conversations", description: "Bring recurring feedback into the product discussion.", area: "product", status: "in_progress" },
    { id: "preview-v3", assigneeName: "Veer", title: "Close the loop on weekly follow-ups", description: "Confirm ownership and next steps across operations.", area: "other", status: "open" },
    { id: "preview-p1", assigneeName: "Prabh", title: "Connect the shared company workspace", description: "Bring the calendar, Memory and dashboard onto one data foundation.", area: "backend", status: "in_progress" },
    { id: "preview-p2", assigneeName: "Prabh", title: "Validate the meeting integration boundary", description: "Confirm the Playground Meet evidence contract.", area: "api", status: "blocked" },
    { id: "preview-p3", assigneeName: "Prabh", title: "Review the Socrates retrieval path", description: "Keep responses tied to authorised company evidence.", area: "ai", status: "open" },
  ];
  const calendar: CalendarPayload = { days: [] };
  for (let offset = -2; offset < 8; offset++) {
    const date = addDays(today, offset);
    const titles = [{ title: "Founder stand-up", time: "09:00", duration: 20 }];
    if (weekday(date) === 3) titles.push({ title: "Wednesday strategy", time: "14:00", duration: 60 });
    if (weekday(date) === 6) titles.push({ title: "Saturday performance review", time: "11:00", duration: 60 });
    calendar.days.push({ date, meetings: titles.map((value, i) => ({ id: `preview-${date}-${i}`, projectId: "local-project", title: value.title, description: "Illustrative company meeting. Not scheduled or connected to a conferencing provider.", startsAt: zonedIso(date, value.time), endsAt: new Date(Date.parse(zonedIso(date, value.time)) + value.duration * 60000).toISOString(), eventType: i ? "review" : "standup", timezone: "Australia/Sydney", isAllDay: false, calendarKey: "company", participantIds: ["adhiraj", "veer", "prabh"], meetingUrl: null, seriesId: null, source: "manual" })), deadlines: [] });
  }
  for (const [index, founder] of ["adhiraj", "veer", "prabh"].entries()) {
    calendar.days.find((day) => day.date === addDays(today, index + 1))!.deadlines.push({ id: `preview-deadline-${founder}`, title: ["Product direction brief", "Acquisition review", "Workspace integration review"][index], description: "Illustrative deliverable", dueAt: zonedIso(addDays(today, index + 1), "17:00"), status: index === 2 ? "at_risk" : "on_track", calendarKey: founder as "adhiraj" | "veer" | "prabh" });
  }
  const proposals: CompanyProposal[] = [
    { id: "preview-decision-1", title: "One shared company workspace", summary: "Dashboards are perspectives on the same company information.", status: "accepted", createdAt: zonedIso(addDays(today, -1), "10:00") },
    { id: "preview-decision-2", title: "Confirm the next product priorities", summary: "Review the proposed focus before it becomes an approved company decision.", status: "needs_review", createdAt: zonedIso(today, "08:30") },
    { id: "preview-decision-3", title: "Review meeting evidence retention", summary: "Confirm how recordings and transcripts will enter Memory.", status: "needs_review", createdAt: zonedIso(addDays(today, -2), "15:00") },
  ];
  const knowledge: KnowledgeEntry[] = [
    { id: "preview-note-1", title: "Company operating principles", body: "Illustrative source note: priorities, commitments and decisions live in one shared workspace.", type: "manual_note", source: "manual", tags: ["operating regulations"], createdAt: zonedIso(addDays(today, -1), "10:00"), status: "active" },
    { id: "preview-note-2", title: "Customer signals & product direction", body: "Illustrative source note for exploring the company knowledge layout.", type: "meeting_note", source: "manual", tags: ["customers", "product"], createdAt: zonedIso(addDays(today, -2), "15:00"), status: "active" },
  ];
  const documents: Doc[] = [
    { id: "preview-doc-1", name: "Product direction", type: "prd", size: "Preview", pages: 0, status: "ready", uploadedBy: "Sample company", uploadedAt: "Illustrative", excerpt: "Product strategy, requirements and design context." },
    { id: "preview-doc-2", name: "Company operating regulations", type: "spec", size: "Preview", pages: 0, status: "ready", uploadedBy: "Sample company", uploadedAt: "Illustrative", excerpt: "Founder responsibilities, decision rights and operating rhythm." },
    { id: "preview-doc-3", name: "Platform architecture", type: "srs", size: "Preview", pages: 0, status: "processing", uploadedBy: "Sample company", uploadedAt: "Illustrative", excerpt: "Engineering, infrastructure and central intelligence boundaries." },
  ];
  return { calendar, responsibilities, proposals, knowledge, documents };
}
