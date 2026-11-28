import { addDays, dateParts, startOfWeek, zonedIso } from "../../../../../shared/calendar.js";
import type { CalendarPayload, CalendarKey, CompanyEvent, Deadline, FounderId } from "./types.js";
export type CalendarView = "day" | "week" | "month" | "availability";
export type CalendarItem = { id: string; title: string; start: string; end: string; calendarKey: CalendarKey; allDay: boolean; event?: CompanyEvent; deadline?: Deadline };
export function calendarRange(date: string, view: CalendarView, timezone: string) {
  const first = view === "month" ? startOfWeek(`${date.slice(0, 7)}-01`) : view === "week" ? startOfWeek(date) : date;
  const count = view === "month" ? 42 : view === "week" ? 7 : 1;
  return { dates: Array.from({ length: count }, (_, i) => addDays(first, i)), from: zonedIso(first, "00:00", timezone), to: zonedIso(addDays(first, count), "00:00", timezone) };
}
export function calendarItems(payload: CalendarPayload): CalendarItem[] {
  const seen = new Set<string>();
  return payload.days.flatMap((day) => [
    ...day.meetings.map((event) => ({ id: event.id, title: event.title, start: event.startsAt, end: event.endsAt ?? new Date(Date.parse(event.startsAt) + 3600000).toISOString(), calendarKey: event.calendarKey ?? "company", allDay: event.isAllDay, event })),
    ...day.deadlines.map((deadline) => ({ id: deadline.id, title: deadline.title, start: deadline.dueAt, end: deadline.dueAt, calendarKey: deadline.calendarKey ?? "company", allDay: true, deadline })),
  ]).filter((item) => !seen.has(item.id) && Boolean(seen.add(item.id)));
}
export function itemsForDay(items: CalendarItem[], date: string, timezone: string) {
  const start = Date.parse(zonedIso(date, "00:00", timezone));
  const end = Date.parse(zonedIso(addDays(date, 1), "00:00", timezone));
  return items.filter((item) => Date.parse(item.start) < end && (Date.parse(item.end) > start || dateParts(item.start, timezone).date === date));
}
export function affectsFounder(item: CalendarItem, founder: FounderId) {
  return item.calendarKey === "company" || item.calendarKey === founder || Boolean(item.event?.participantIds?.includes(founder));
}
// Place overlapping events into columns rather than hiding one behind another.
export function timeLayout(items: CalendarItem[], date: string, timezone: string) {
  const minute = (iso: string) => {
    const part = dateParts(iso, timezone);
    if (part.date < date) return 0;
    if (part.date > date) return 1440;
    const [hour, min] = part.time.split(":").map(Number);
    return Math.min(1440, hour * 60 + min);
  };
  const sorted = items.filter((i) => !i.allDay).map((item) => {
    const start = minute(item.start);
    return { item, start, end: Math.max(start + 15, minute(item.end)), lane: 0, lanes: 1 };
  }).sort((a, b) => a.start - b.start || b.end - a.end);
  let group: typeof sorted = [];
  let ends: number[] = [];
  let groupEnd = -1;
  const finish = () => { for (const event of group) event.lanes = ends.length; };
  for (const event of sorted) {
    if (event.start >= groupEnd) { finish(); group = []; ends = []; }
    let lane = ends.findIndex((end) => end <= event.start);
    if (lane < 0) lane = ends.length;
    event.lane = lane; ends[lane] = event.end;
    group.push(event); groupEnd = Math.max(...ends);
  }
  finish();
  return sorted;
}
