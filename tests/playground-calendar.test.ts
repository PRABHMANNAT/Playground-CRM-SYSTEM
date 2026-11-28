import { describe, expect, it } from "vitest";
import { addDays, dateParts, occurrenceDates, zonedIso, type RecurrenceRule } from "../shared/calendar.js";
import { calendarRange, timeLayout, type CalendarItem } from "../apps/beta-web/src/features/company/calendarModel.js";
import { createMeetingSchema, createSeriesSchema } from "../src/modules/project-ops/schemas.js";

const rule = (overrides: Partial<RecurrenceRule> = {}): RecurrenceRule => ({
  startDate: new Date("2026-10-02T23:00:00Z"), timezone: "Australia/Sydney", frequency: "daily", interval: 1,
  byWeekdayJson: null, dayOfMonth: null, endDate: null, maxOccurrences: null, ...overrides,
});

describe("Playground shared calendar time and recurrence", () => {
  it("keeps 09:00 Sydney wall time across the daylight saving boundary", () => {
    const dates = occurrenceDates(rule(), new Date("2026-10-02T00:00Z"), new Date("2026-10-05T00:00Z"));
    expect(dates.map((d) => d.toISOString())).toEqual(["2026-10-02T23:00:00.000Z", "2026-10-03T22:00:00.000Z", "2026-10-04T22:00:00.000Z"]);
    expect(dates.map((d) => dateParts(d).time)).toEqual(["09:00", "09:00", "09:00"]);
  });
  it("rejects a non-existent local time rather than silently moving the meeting", () => {
    expect(() => zonedIso("2026-10-04", "02:30")).toThrow("daylight saving");
    expect(() => zonedIso("2026-11-28", "09:00", "Unknown/Timezone")).toThrow("valid date");
  });
  it("matches multiple weekly weekdays and applies the interval to whole weeks", () => {
    const value = rule({ startDate: new Date("2026-11-22T22:00Z"), frequency: "weekly", interval: 2, byWeekdayJson: ["MO", "WE", "FR"] });
    const dates = occurrenceDates(value, value.startDate, new Date("2026-12-06T23:00Z"));
    expect(dates.map((d) => dateParts(d).date)).toEqual(["2026-11-23", "2026-11-25", "2026-11-27", "2026-12-07"]);
  });
  it("counts the occurrence limit from series start when later windows are requested", () => {
    const value = rule({ maxOccurrences: 2 });
    expect(occurrenceDates(value, new Date("2026-10-05T00:00Z"), new Date("2026-11-01T00:00Z"))).toEqual([]);
  });
  it("skips missing month days without overflowing into another date", () => {
    const value = rule({ startDate: new Date("2026-01-30T22:00Z"), frequency: "monthly", dayOfMonth: 31 });
    expect(occurrenceDates(value, value.startDate, new Date("2026-04-01T00:00Z")).map((d) => dateParts(d).date)).toEqual(["2026-01-31", "2026-03-31"]);
  });
  it("adds Wednesday and Saturday reviews alongside seven daily stand-ups", () => {
    const startDate = new Date(zonedIso("2026-11-23", "09:00"));
    const end = new Date(zonedIso("2026-11-29", "23:59"));
    const daily = occurrenceDates(rule({ startDate }), startDate, end);
    const reviews = occurrenceDates(rule({ startDate, frequency: "weekly", byWeekdayJson: ["WE", "SA"] }), startDate, end);
    expect(daily).toHaveLength(7); expect(reviews).toHaveLength(2);
    expect(reviews.map((d) => dateParts(d).date)).toEqual(["2026-11-25", "2026-11-28"]);
  });
  it("builds month and week ranges in the selected zone, independent of host timezone", () => {
    const range = calendarRange("2026-11-28", "week", "Australia/Sydney");
    expect(range.dates[0]).toBe("2026-11-23"); expect(range.dates).toHaveLength(7);
    expect(range.from).toBe("2026-11-22T13:00:00.000Z");
    expect(calendarRange("2026-11-28", "month", "UTC").dates).toHaveLength(42);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("places overlapping events in separate lanes and resets lanes for later events", () => {
    const item = (id: string, time: string, end: string): CalendarItem => ({ id, title: id, start: zonedIso("2026-11-28", time), end: zonedIso("2026-11-28", end), calendarKey: "company", allDay: false });
    const result = timeLayout([item("a", "09:00", "10:00"), item("b", "09:30", "10:30"), item("c", "12:00", "13:00")], "2026-11-28", "Australia/Sydney");
    expect(result.map((e) => [e.item.id, e.lane, e.lanes])).toEqual([["a", 0, 2], ["b", 1, 2], ["c", 0, 1]]);
  });
  it("validates founder calendars, meeting links, zones and recurring meeting duration", () => {
    const meeting = { title: "Company meeting", eventType: "meeting", startsAt: "2026-11-28T01:00:00Z", timezone: "Australia/Sydney", calendarKey: "adhiraj", participantIds: ["veer", "prabh"], meetingUrl: "https://meet.example.com/team" };
    expect(createMeetingSchema.safeParse(meeting).success).toBe(true);
    for (const invalid of [{ calendarKey: "someone-else" }, { participantIds: ["other"] }, { meetingUrl: "javascript:alert(1)" }, { timezone: "not-a-zone" }]) {
      expect(createMeetingSchema.safeParse({ ...meeting, ...invalid }).success).toBe(false);
    }
    expect(createSeriesSchema.parse({ ...meeting, frequency: "daily", startDate: meeting.startsAt, durationMinutes: 20 }).durationMinutes).toBe(20);
    expect(createSeriesSchema.safeParse({ ...meeting, frequency: "weekly", startDate: meeting.startsAt, byWeekday: ["XX"] }).success).toBe(false);
  });
});
