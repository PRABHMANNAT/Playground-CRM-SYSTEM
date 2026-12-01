import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, Video } from 'lucide-react';
import { OverviewSection } from './OverviewCards';
import { useCompany } from '../company/CompanyContext';
import { useLocalProfiles } from '../accounts/localAccounts';
import { FounderAvatar } from '../../components/ui/FounderAvatar';
import { MeetingTimes } from '../../components/ui/MeetingTimes';
import { safeMeetingUrl } from '../company/meetingEvidence';
import { dateParts } from '../../../../../shared/calendar';
import { upcomingTeamMeetings } from '../../../../../shared/dashboard-meetings';
import type { CompanyEvent } from '../company/types';

export function OverviewMeetings({ meetings }: { meetings: readonly CompanyEvent[] }) {
  const { timezone, loading, error } = useCompany();
  const profiles = useLocalProfiles((state) => state.profiles);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 30000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, []);
  const upcoming = upcomingTeamMeetings(meetings, now);
  return <OverviewSection title="Upcoming meetings" Icon={Video} className="pg-overview-upcoming-meetings" action={<Link to="/meet">Meet<ArrowUpRight size={12} /></Link>}>
    {upcoming.length ? <div className="pg-overview-meeting-list">{upcoming.map((event, index) => {
      const url = safeMeetingUrl(event.meetingUrl);
      const date = dateParts(event.startsAt, timezone).date;
      const running = Date.parse(event.startsAt) <= now;
      const creator = event.createdBy ? profiles.find((profile) => profile.userId === event.createdBy || profile.id === event.createdBy) : undefined;
      const participants = [...new Set(event.participantIds)];
      const priority = event.pinnedToOverview && !event.priorityCompletedAt;
      return <article key={event.id} className={`pg-overview-team-meeting ${priority ? 'is-pinned' : ''}`}>
        <div className="pg-overview-meeting-kicker"><span>{priority ? 'Priority meeting' : running ? 'In progress' : index === 0 ? 'Next up' : 'Upcoming'}</span><time dateTime={event.startsAt}>{new Intl.DateTimeFormat('en-AU', { timeZone: timezone, weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(event.startsAt))}</time></div>
        <Link className="pg-overview-meeting-title" to={`/calendar?date=${date}&event=${event.id}`}>{event.title}<ArrowUpRight size={15} /></Link>
        <MeetingTimes startsAt={event.startsAt} allDay={event.isAllDay} />
        <footer><div className="pg-overview-meeting-people">{participants.length > 0 && <span className="pg-overview-meeting-avatars" aria-label={`${participants.length} participants`}>{participants.slice(0, 3).map((id) => <FounderAvatar key={id} person={id} size={23} decorative />)}</span>}<span>{creator ? `By ${creator.displayName}` : event.calendarKey === 'company' ? 'Company calendar' : 'Team meeting'}</span></div>
          {url ? <a className="pg-overview-join-meeting" href={url} target="_blank" rel="noopener noreferrer"><Video size={14} />Join<ArrowUpRight size={12} /></a> : <Link className="pg-overview-meeting-details" to={`/calendar?date=${date}&event=${event.id}`}>Details<ArrowUpRight size={12} /></Link>}
        </footer>
      </article>;
    })}</div> : <div className="pg-overview-no-meetings"><CalendarDays size={24} strokeWidth={1.4} /><p>{loading ? 'Loading meetings…' : error ? 'Calendar unavailable' : 'No upcoming team meetings'}</p><Link to="/meet">Schedule a meeting<ArrowUpRight size={12} /></Link></div>}
    {upcoming.length > 0 && <footer className="pg-overview-card-footer"><Link to="/meet">All meetings<ArrowUpRight size={13} /></Link></footer>}
  </OverviewSection>;
}
