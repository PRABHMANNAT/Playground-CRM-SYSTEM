import { useEffect, useState } from 'react';
import { ArrowUpRight, Clock3, Pin, Video } from 'lucide-react';
import { overviewMeetingCountdown } from '../../../../../shared/dashboard-meetings';
import { safeMeetingUrl } from '../../../../../shared/meeting-time';
import { MeetingTimes } from '../../components/ui/MeetingTimes';
import { useCompany } from '../company/CompanyContext';
import { companyApi } from '../company/api';
import type { CompanyEvent } from '../company/types';

export function OverviewMeetingPins() {
  const { projectId, preview } = useCompany();
  const [snapshot, setSnapshot] = useState<{ projectId: string; meetings: CompanyEvent[] }>();
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (!projectId || preview) return;
    const controller = new AbortController();
    let loading = false;
    async function refresh() {
      if (loading || document.visibilityState === 'hidden') return;
      loading = true;
      setNow(Date.now());
      try {
        const meetings = await companyApi.overviewMeetingPins(projectId, controller.signal);
        if (!controller.signal.aborted) setSnapshot({ projectId, meetings });
      } catch {
        // Keep valid pins visible across brief connection failures. The next poll retries.
      } finally {
        loading = false;
      }
    }
    void refresh();
    const poll = window.setInterval(refresh, 30_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(poll);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [projectId, preview]);

  const meetings = !preview && snapshot?.projectId === projectId ? snapshot.meetings : undefined;
  useEffect(() => {
    if (!meetings?.length) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [meetings]);

  const active = meetings?.flatMap((meeting) => {
    const countdown = overviewMeetingCountdown(meeting.startsAt, meeting.endsAt, now);
    const url = safeMeetingUrl(meeting.meetingUrl);
    return countdown && url ? [{ meeting, countdown, url }] : [];
  });
  if (!active?.length) return null;

  return <section className="pg-overview-pins" aria-label="Priority meetings">
    {active.map(({ meeting, countdown, url }) => <article key={meeting.id} className="pg-overview-pin">
      <span className="pg-overview-pin-icon" aria-hidden="true"><Video size={22} strokeWidth={1.8} /></span>
      <div className="pg-overview-pin-info">
        <p><Pin size={12} aria-hidden="true" /> Priority meeting</p>
        <h2>{meeting.title}</h2>
        <MeetingTimes startsAt={meeting.startsAt} compact />
      </div>
      <div className="pg-overview-pin-actions">
        <span className="pg-overview-pin-timer"><Clock3 size={15} aria-hidden="true" /> {countdown}</span>
        <a href={url} target="_blank" rel="noopener noreferrer">Join meeting<ArrowUpRight size={16} aria-hidden="true" /></a>
      </div>
    </article>)}
  </section>;
}
