import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BellRing, Check, Clock3 } from 'lucide-react';
import { overviewMeetingCountdown } from '../../../../../shared/dashboard-meetings';
import { safeMeetingUrl } from '../../../../../shared/meeting-time';
import { MeetingTimes } from '../../components/ui/MeetingTimes';
import { useCompany } from '../company/CompanyContext';
import { companyApi } from '../company/api';
import type { CompanyEvent } from '../company/types';
import { PRIORITY_MEETING_ALERT_EVENT } from '../desktop-alerts/browser';

export function OverviewMeetingPins() {
  const { projectId, preview, canEdit, refresh: refreshCompany } = useCompany();
  const [snapshot, setSnapshot] = useState<{ projectId: string; meetings: CompanyEvent[] }>();
  const [now, setNow] = useState(Date.now);
  const [completing, setCompleting] = useState<string>();
  const [error, setError] = useState('');
  const revision = useRef(0);

  useEffect(() => {
    if (!projectId || preview) return;
    const controller = new AbortController();
    let loading = false;
    async function refresh() {
      if (loading || document.visibilityState === 'hidden') return;
      loading = true;
      const requestRevision = revision.current;
      setNow(Date.now());
      try {
        const meetings = await companyApi.overviewMeetingPins(projectId, controller.signal);
        if (!controller.signal.aborted && revision.current === requestRevision) setSnapshot({ projectId, meetings });
      } catch {
        // Keep valid pins visible across brief connection failures. The next poll retries.
      } finally {
        loading = false;
      }
    }
    void refresh();
    const poll = window.setInterval(refresh, 30_000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener(PRIORITY_MEETING_ALERT_EVENT, refresh);
    return () => {
      controller.abort();
      window.clearInterval(poll);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener(PRIORITY_MEETING_ALERT_EVENT, refresh);
    };
  }, [projectId, preview]);

  const meetings = !preview && snapshot?.projectId === projectId ? snapshot.meetings : undefined;
  useEffect(() => {
    if (!meetings?.length) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [meetings]);

  async function markDone(meetingId: string) {
    setCompleting(meetingId);
    setError('');
    try {
      await companyApi.completePriorityMeeting(projectId, meetingId);
      revision.current++;
      setSnapshot((current) => current?.projectId === projectId
        ? { projectId, meetings: current.meetings.filter((meeting) => meeting.id !== meetingId) }
        : current);
      refreshCompany();
    } catch {
      setError('Could not mark the meeting done. Try again.');
    } finally {
      setCompleting(undefined);
    }
  }

  const active = meetings?.flatMap((meeting) => {
    const countdown = overviewMeetingCountdown(meeting.startsAt, meeting.endsAt, now);
    const url = safeMeetingUrl(meeting.meetingUrl);
    return countdown && url ? [{ meeting, countdown, url }] : [];
  });
  if (!active?.length) return null;

  return <section className="pg-overview-pins" aria-label="Priority meetings">
    {active.map(({ meeting, countdown, url }) => <article key={meeting.id} className="pg-overview-pin">
      <span className="pg-overview-pin-icon" aria-hidden="true"><BellRing size={17} strokeWidth={1.8} /></span>
      <div className="pg-overview-pin-info">
        <p>Priority meeting</p>
        <h2>{meeting.title}</h2>
        <MeetingTimes startsAt={meeting.startsAt} compact />
      </div>
      <div className="pg-overview-pin-actions">
        <span className="pg-overview-pin-timer"><Clock3 size={13} aria-hidden="true" />{countdown}</span>
        <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Join ${meeting.title}`}>Join<ArrowUpRight size={14} aria-hidden="true" /></a>
        {canEdit && <button type="button" disabled={Boolean(completing)} aria-label={`Mark ${meeting.title} done`} onClick={() => void markDone(meeting.id)}><Check size={14} aria-hidden="true" />{completing === meeting.id ? 'Saving…' : 'Mark done'}</button>}
      </div>
    </article>)}
    {error && <p className="hq-error" role="alert">{error}</p>}
  </section>;
}
