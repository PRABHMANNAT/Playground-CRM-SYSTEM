import { useState, type FormEvent } from 'react';
import { CalendarPlus, ArrowUpRight, BellRing } from 'lucide-react';
import { dateParts, zonedIso } from '../../../../../shared/calendar';
import { safeMeetingUrl } from '../../../../../shared/meeting-time';
import { MeetingTimes } from '../../components/ui/MeetingTimes';
import { FounderAvatar } from '../../components/ui/FounderAvatar';
import { useAuth } from '../../context/AuthContext';
import { useCompany } from './CompanyContext';
import { companyApi } from './api';
import { FOUNDERS, type FounderId } from './types';

export function MeetScheduleForm({ onScheduled }: { onScheduled: (pinned: boolean) => void }) {
  const { projectId, canEdit } = useCompany();
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => dateParts(new Date(), 'Asia/Kolkata').date);
  const [time, setTime] = useState('09:00');
  const [zone, setZone] = useState('Asia/Kolkata');
  const [duration, setDuration] = useState(30);
  const [url, setUrl] = useState('');
  const [pinnedToOverview, setPinnedToOverview] = useState(false);
  const [participants, setParticipants] = useState<FounderId[]>(FOUNDERS.map((person) => person.id));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  let instant: string | undefined;
  try { instant = zonedIso(date, time, zone); } catch { /* Show validation on submission. */ }
  async function schedule(event: FormEvent) {
    event.preventDefault(); if (!canEdit || busy) return;
    setBusy(true); setError('');
    try {
      const startsAt = zonedIso(date, time, zone);
      if (pinnedToOverview && !safeMeetingUrl(url)) throw new Error('Enter a valid join link for the priority meeting.');
      await companyApi.createEvent(projectId, {
        title: title.trim(), description: null, eventType: 'meeting', startsAt,
        endsAt: new Date(Date.parse(startsAt) + duration * 60000).toISOString(), timezone: zone,
        calendarKey: 'company', participantIds: participants, meetingUrl: url.trim() || null, isAllDay: false, pinnedToOverview,
      });
      setTitle(''); setUrl(''); setPinnedToOverview(false); setExpanded(false); onScheduled(pinnedToOverview);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Could not schedule the meeting.'); }
    finally { setBusy(false); }
  }
  return <section className={`pg-meet-schedule ${expanded ? 'is-expanded' : 'is-collapsed'}`} id="schedule-meeting" aria-labelledby="meet-schedule-title">
    <div className="pg-meet-schedule-main"><div className="pg-meet-section-intro"><span className="pg-meet-icon"><CalendarPlus size={21} /></span><div><h2 id="meet-schedule-title">Schedule a meeting</h2><p>Pick a time. Keep everyone on the same page.</p></div><button type="button" className={`hq-button ${expanded ? '' : 'hq-primary'}`} aria-expanded={expanded} aria-controls="meet-schedule-form" onClick={() => setExpanded((value) => !value)}>{expanded ? 'Close form' : 'Schedule meeting'}<ArrowUpRight size={15} /></button></div>
      <form id="meet-schedule-form" hidden={!expanded} onSubmit={schedule}>
        <fieldset disabled={busy || !canEdit}>
          <label>Meeting title<input id="meet-title" required maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What’s on the agenda?" /></label>
          <div className="pg-meet-form-grid"><label>Date<input required type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label><label>Start time<input required type="time" value={time} onChange={(event) => setTime(event.target.value)} /></label><label>Duration<select value={duration} onChange={(event) => setDuration(Number(event.target.value))}>{[15, 20, 30, 45, 60, 90, 120].map((value) => <option value={value} key={value}>{value} minutes</option>)}</select></label><label>Time zone<select value={zone} onChange={(event) => setZone(event.target.value)}><option value="Asia/Kolkata">India · IST</option><option value="Australia/Sydney">Sydney · AEST / AEDT</option><option value="UTC">UTC</option></select></label></div>
          <label>Meeting link <span className="pg-meet-optional">{pinnedToOverview ? 'Required for priority meetings' : 'Optional'}</span><input type="url" required={pinnedToOverview} maxLength={2000} value={url} onChange={(event) => setUrl(event.target.value)} placeholder="Paste your Playground Meet room link" /></label>
          <div className="pg-meet-participants" role="group" aria-label="Meeting participants"><span>Invite the team</span><div>{FOUNDERS.map((person) => <label key={person.id} className={participants.includes(person.id) ? 'is-selected' : ''}><input type="checkbox" checked={participants.includes(person.id)} onChange={(event) => setParticipants((current) => event.target.checked ? [...current, person.id] : current.filter((id) => id !== person.id))} /><FounderAvatar person={person.id} size={22} decorative />{person.name}</label>)}</div></div>
          <label className={`pg-meet-pin-option ${pinnedToOverview ? 'is-on' : ''}`}>
            <span className="pg-meet-pin-icon"><BellRing size={17} aria-hidden="true" /></span>
            <span><strong>Mark as priority</strong><small id="meet-pin-hint">Show on everyone’s Overview on the meeting day and alert teammates with desktop notifications enabled.</small></span>
            <input type="checkbox" aria-label="Mark as priority" aria-describedby="meet-pin-hint" checked={pinnedToOverview} onChange={(event) => setPinnedToOverview(event.target.checked)} />
          </label>
        </fieldset>
        {error && <p className="hq-error" role="alert">{error}</p>}
        <div className="pg-meet-form-footer"><p>Saved to the shared company calendar.</p><button className="hq-button hq-primary" type="submit" disabled={busy || !canEdit}>{busy ? 'Scheduling…' : 'Schedule meeting'}<ArrowUpRight size={15} /></button></div>
        {!canEdit && <p className="pg-meet-form-hint">A project manager can schedule meetings in this workspace.</p>}
      </form>
    </div>
    {expanded && <aside className="pg-meet-time-preview" aria-label="Scheduled meeting time preview"><span className="pg-meet-live-label">One meeting. Two time zones.</span>{instant && <MeetingTimes startsAt={instant} />}<p>Times adjust automatically for Sydney daylight saving.</p><div className="pg-meet-organizer"><FounderAvatar person={user?.founderId ?? user?.id ?? ''} size={31} decorative /><span>Scheduled by<strong>{user?.displayName ?? 'You'}</strong></span></div></aside>}
  </section>;
}
