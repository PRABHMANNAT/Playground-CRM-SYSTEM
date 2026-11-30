type MeetingCandidate = {
  id: string;
  startsAt: string;
  endsAt: string | null;
  eventType: string;
  calendarKey: string;
  participantIds: readonly string[];
  meetingUrl: string | null;
};

/** Use the saved calendar window; never include a completed or personal-only event. */
export function upcomingTeamMeetings<T extends MeetingCandidate>(events: readonly T[], now: number, limit = 3): T[] {
  return [...new Map(events.map((event) => [event.id, event])).values()]
    .filter((event) => {
      const start = Date.parse(event.startsAt);
      const end = event.endsAt ? Date.parse(event.endsAt) : start;
      const team = event.calendarKey === 'company' || new Set(event.participantIds).size > 1;
      const meeting = ['meeting', 'standup', 'review', 'client', 'demo'].includes(event.eventType) || Boolean(event.meetingUrl);
      return Number.isFinite(start) && Number.isFinite(end) && end >= start && end > now && team && meeting;
    })
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt) || a.id.localeCompare(b.id))
    .slice(0, Math.max(0, limit));
}
