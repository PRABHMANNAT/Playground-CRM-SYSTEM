// Shared by the API and browser. Calendar dates are wall-clock dates in an IANA zone.
export const DEFAULT_TIMEZONE = "Australia/Sydney";
export const CALENDAR_KEYS = ["company", "adhiraj", "veer", "prabh"] as const;
export type CalendarKey = typeof CALENDAR_KEYS[number];

export function validTimezone(zone: string) {
  try { new Intl.DateTimeFormat("en", { timeZone: zone }).format(); return true; }
  catch { return false; }
}

export function dateParts(value: Date | string, zone = DEFAULT_TIMEZONE) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  }).formatToParts(new Date(value));
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

export function addDays(date: string, count: number) {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + count);
  return value.toISOString().slice(0, 10);
}

export function weekday(date: string) { return new Date(`${date}T12:00:00Z`).getUTCDay(); }
export function startOfWeek(date: string) { return addDays(date, -((weekday(date) + 6) % 7)); }

export function zonedIso(date: string, time: string, zone = DEFAULT_TIMEZONE) {
  const wall = Date.parse(`${date}T${time}:00Z`);
  if (!Number.isFinite(wall) || !validTimezone(zone)) throw new Error("Choose a valid date, time and timezone.");
  let instant = wall;
  for (let i = 0; i < 4; i++) {
    const rendered = dateParts(new Date(instant), zone);
    const difference = wall - Date.parse(`${rendered.date}T${rendered.time}:00Z`);
    instant += difference;
    if (!difference) break;
  }
  const check = dateParts(new Date(instant), zone);
  if (check.date !== date || check.time !== time) throw new Error("This local time does not exist because of daylight saving. Choose another time.");
  return new Date(instant).toISOString();
}

export type RecurrenceRule = {
  startDate: Date; endDate: Date | null; timezone?: string;
  frequency: string; interval: number; byWeekdayJson: unknown;
  dayOfMonth: number | null; maxOccurrences: number | null;
};

export function occurrenceDates(rule: RecurrenceRule, from: Date, to: Date, limit = 500) {
  const zone = rule.timezone ?? "UTC";
  const start = dateParts(rule.startDate, zone);
  const end = dateParts(rule.endDate && rule.endDate < to ? rule.endDate : to, zone).date;
  const codes = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
  const names = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const selected = Array.isArray(rule.byWeekdayJson) ? rule.byWeekdayJson.map((d: string) => {
    const code = codes.indexOf(d.toUpperCase());
    return code >= 0 ? code : names.indexOf(d.toLowerCase());
  }) : [];
  const weekStart = startOfWeek(start.date);
  const results: Date[] = [];
  let ordinal = 0;
  for (let date = start.date, day = 0; date <= end && day < 36600; date = addDays(date, 1), day++) {
    const elapsed = Math.round((Date.parse(`${date}T00:00Z`) - Date.parse(`${weekStart}T00:00Z`)) / 86400000);
    const months = (Number(date.slice(0, 4)) - Number(start.date.slice(0, 4))) * 12 + Number(date.slice(5, 7)) - Number(start.date.slice(5, 7));
    const matches = rule.frequency === "daily" ? day % rule.interval === 0
      : rule.frequency === "weekly" ? Math.floor(elapsed / 7) % rule.interval === 0 && (selected.length ? selected : [weekday(start.date)]).includes(weekday(date))
      : rule.frequency === "monthly" ? months % rule.interval === 0 && Number(date.slice(8)) === (rule.dayOfMonth ?? Number(start.date.slice(8)))
      : (Number(date.slice(0, 4)) - Number(start.date.slice(0, 4))) % rule.interval === 0 && date.slice(5) === start.date.slice(5);
    if (!matches) continue;
    let instant: Date;
    try { instant = new Date(zonedIso(date, start.time, zone)); } catch { continue; }
    if (instant < rule.startDate) continue;
    ordinal++;
    if (rule.maxOccurrences !== null && ordinal > rule.maxOccurrences) break;
    if (rule.endDate && instant > rule.endDate) break;
    if (instant >= from && instant <= to) results.push(instant);
    if (results.length >= limit) break;
  }
  return results;
}
