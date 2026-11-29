import { meetingTimeLabel, meetingTimes } from '../../../../../shared/meeting-time';
import '../../styles/meeting-times.css';

export function MeetingTimes({ startsAt, compact = false, allDay = false }: { startsAt: string; compact?: boolean; allDay?: boolean }) {
  return <span className={`pg-meeting-times ${compact ? 'is-compact' : ''}`} aria-label={allDay ? 'All-day meeting in India and Sydney' : meetingTimeLabel(startsAt)}>
    {meetingTimes(startsAt).map((part) => <span className="pg-meeting-zone" key={part.zone}>
      {compact ? <><strong>{allDay ? 'All day' : part.displayTime}</strong> <span>{part.short}</span></> : <><span className="pg-meeting-zone-label">{part.label}<span>{part.abbreviation}</span></span><strong>{allDay ? 'All day' : part.displayTime}</strong><span className="pg-meeting-zone-day">{part.day}</span></>}
    </span>)}
  </span>;
}
