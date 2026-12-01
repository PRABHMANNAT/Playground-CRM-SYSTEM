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
export const OVERVIEW_MEETING_LEAD_MS = 4 * 60 * 60 * 1000;

export function overviewMeetingCountdown(startsAt: string, endsAt: string | null, now: number) {
  const start = Date.parse(startsAt);
  const end = Date.parse(endsAt ?? '');
  const remaining = start - now;
  if (!Number.isFinite(remaining) || !(end > start && end > now) || remaining > OVERVIEW_MEETING_LEAD_MS) return null;
  if (remaining <= 0) return 'In progress';
  if (remaining < 60000) return 'Starts in less than 1 min';
  const minutes = Math.ceil(remaining / 60000);
  const hours = Math.floor(minutes / 60);
  const parts = [hours ? `${hours} ${hours === 1 ? 'hr' : 'hrs'}` : '', minutes % 60 ? `${minutes % 60} min` : ''];
  return `Starts in ${parts.filter(Boolean).join(' ')}`;
}
