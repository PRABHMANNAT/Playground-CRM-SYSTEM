import { describe, expect, it } from 'vitest';
import { overviewMeetingCountdown, overviewMeetingDayStart, upcomingTeamMeetings } from '../shared/dashboard-meetings.js';
import { meetingTimes } from '../shared/meeting-time.js';

const now = Date.parse('2026-11-30T03:00:00Z');
const meeting = (id: string, overrides: Record<string, unknown> = {}) => ({
  id, startsAt: '2026-11-30T03:30:00Z', endsAt: '2026-11-30T04:00:00Z',
  eventType: 'meeting', calendarKey: 'company', participantIds: ['prabh', 'veer', 'adhiraj'], meetingUrl: null, ...overrides,
});

describe('Overview meeting pin timing', () => {
  it('starts on the meeting’s local calendar day across UTC and daylight-saving boundaries', () => {
    const meeting = new Date('2026-12-01T14:30:00Z');
    expect(overviewMeetingDayStart(meeting, 'Asia/Kolkata').toISOString()).toBe('2026-11-30T18:30:00.000Z');
    expect(overviewMeetingDayStart(meeting, 'Australia/Sydney').toISOString()).toBe('2026-12-01T13:00:00.000Z');
    expect(overviewMeetingDayStart(new Date('2026-10-04T03:30:00Z'), 'Australia/Sydney').toISOString()).toBe('2026-10-03T14:00:00.000Z');
    expect(overviewMeetingDayStart(new Date('1986-01-01T03:30:00Z'), 'Asia/Kathmandu').toISOString()).toBe('1985-12-31T18:30:00.000Z');
  });

  it('counts beyond four hours and keeps ended priority meetings actionable', () => {
    const start = '2026-12-01T14:30:00Z';
    const end = '2026-12-01T15:00:00Z';
    const firstMoment = overviewMeetingDayStart(new Date(start), 'Asia/Kolkata').getTime();
    expect(overviewMeetingCountdown(start, end, firstMoment)).toBe('Starts in 20 hrs');
    expect(overviewMeetingCountdown(start, end, Date.parse(start) - 149 * 60_000)).toBe('Starts in 2 hrs 29 min');
    expect(overviewMeetingCountdown(start, end, Date.parse(start) - 500)).toBe('Starts in less than 1 min');
    expect(overviewMeetingCountdown(start, end, Date.parse(start))).toBe('In progress');
    expect(overviewMeetingCountdown(start, end, Date.parse(end))).toBe('Awaiting completion');
    expect(overviewMeetingCountdown(start, end, Date.parse(end) + 86_400_000)).toBe('Awaiting completion');
  });
});
describe('Overview upcoming team meetings', () => {
  it('shows the next saved team meeting, with automatic India and Sydney conversion', () => {
    const event = upcomingTeamMeetings([meeting('team')], now)[0];
    const times = meetingTimes(event.startsAt);
    expect(times.map((time) => time.displayTime)).toEqual(['9:00 AM', '2:30 PM']);
    expect(times.map((time) => time.date)).toEqual(['2026-11-30', '2026-11-30']);
  });
  it('keeps meetings in progress and omits ended, personal and non-meeting events', () => {
    const events = [meeting('ongoing', { startsAt: '2026-11-30T02:30:00Z', endsAt: '2026-11-30T03:15:00Z' }),
      meeting('ended', { startsAt: '2026-11-30T02:00:00Z', endsAt: '2026-11-30T03:00:00Z' }),
      meeting('personal', { calendarKey: 'prabh', participantIds: ['prabh'] }),
      meeting('milestone', { eventType: 'milestone' }), meeting('bad', { startsAt: 'not-a-date' }),
      meeting('inverted', { startsAt: '2026-11-30T05:00:00Z' })];
    expect(upcomingTeamMeetings(events, now).map((event) => event.id)).toEqual(['ongoing']);
  });
  it('deduplicates multi-day calendar entries, sorts without mutation and limits the list', () => {
    const early = meeting('early');
    const events = [meeting('late', { startsAt: '2026-12-02T03:30:00Z', endsAt: '2026-12-02T04:00:00Z' }), early, early, meeting('middle', { startsAt: '2026-12-01T03:30:00Z', endsAt: '2026-12-01T04:00:00Z' })];
    expect(upcomingTeamMeetings(events, now, 2).map((event) => event.id)).toEqual(['early', 'middle']);
    expect(events[0].id).toBe('late');
  });
  it('includes a shared founder calendar event and handles a meeting without an end time', () => {
    expect(upcomingTeamMeetings([meeting('shared', { calendarKey: 'veer', participantIds: ['veer', 'prabh'], endsAt: null })], now)).toHaveLength(1);
    expect(upcomingTeamMeetings([], now)).toEqual([]);
  });
  it('shows each local date correctly when India and Sydney cross midnight or daylight-saving boundaries', () => {
    expect(meetingTimes('2026-11-30T18:00:00Z').map((time) => time.date)).toEqual(['2026-11-30', '2026-12-01']);
    expect(meetingTimes('2026-07-01T03:30:00Z').map((time) => time.displayTime)).toEqual(['9:00 AM', '1:30 PM']);
  });
});
