import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarClock, FileText, History, Plus, Video, Clock3, RefreshCw } from 'lucide-react';
import { useCompany } from '../features/company/CompanyContext';
import type { CompanyEvent } from '../features/company/types';
import { useLocalProfiles } from '../features/accounts/localAccounts';
import { FounderAvatar } from '../components/ui/FounderAvatar';
import { MeetingTimes } from '../components/ui/MeetingTimes';
import { MeetScheduleForm } from '../features/company/MeetScheduleForm';
import { MeetingEvidenceEditor } from '../features/company/MeetingEvidenceEditor';
import { EVIDENCE_LABELS, evidenceKind, evidenceMeetingId, isMeetingEvidence, safeMeetingUrl, type EvidenceKind } from '../features/company/meetingEvidence';
import { dateParts } from '../../../../shared/calendar';
import '../styles/meet.css';

type MeetTab = 'upcoming' | 'previous' | 'recordings' | 'notes';
const TABS: { id: MeetTab; name: string }[] = [{ id: 'upcoming', name: 'Upcoming' }, { id: 'previous', name: 'Previous' }, { id: 'recordings', name: 'Recordings' }, { id: 'notes', name: 'Transcripts & notes' }];

export function MeetPage() {
  const { calendar, knowledge, canEdit, loading, error, refresh, timezone } = useCompany();
  const profiles = useLocalProfiles((state) => state.profiles);
  const [tab, setTab] = useState<MeetTab>('upcoming');
  const [editor, setEditor] = useState<{ meetingId?: string; kind?: EvidenceKind } | null>(null);
  const [saved, setSaved] = useState('');
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 60000); return () => window.clearInterval(timer); }, []);
  const meetings = [...new Map(calendar.days.flatMap((day) => day.meetings).filter((event) => ['meeting', 'standup', 'review', 'client', 'demo'].includes(event.eventType)).map((event) => [event.id, event])).values()].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const upcoming = meetings.filter((event) => Date.parse(event.endsAt ?? event.startsAt) >= now);
  const previous = meetings.filter((event) => Date.parse(event.endsAt ?? event.startsAt) < now).reverse();
  const evidence = knowledge.filter(isMeetingEvidence);
  const recordings = evidence.filter((entry) => evidenceKind(entry) === 'recording');
  const notes = evidence.filter((entry) => evidenceKind(entry) !== 'recording');
  const counts = { upcoming: upcoming.length, previous: previous.length, recordings: recordings.length, notes: notes.length };
  const list = tab === 'upcoming' ? upcoming : previous;
  function renderMeeting(meeting: CompanyEvent, index: number) {
    const organizer = profiles.find((profile) => profile.userId === meeting.createdBy || profile.id === meeting.createdBy);
    const href = safeMeetingUrl(meeting.meetingUrl);
    const minutes = meeting.endsAt ? Math.round((Date.parse(meeting.endsAt) - Date.parse(meeting.startsAt)) / 60000) : null;
    return <li className={`pg-meet-card ${tab === 'upcoming' && index === 0 ? 'is-next' : ''}`} key={meeting.id}>
      <div className="pg-meet-card-heading"><span className="pg-meet-card-icon"><Video size={21} /></span><div><span className="pg-meet-card-kicker">{tab === 'upcoming' && meeting.pinnedToOverview ? 'Pinned to Overview' : tab === 'upcoming' && index === 0 ? 'Up next' : meeting.eventType === 'standup' ? 'Stand-up' : 'Team meeting'}</span><h3>{meeting.title}</h3></div><span className="pg-meet-duration"><Clock3 size={13} />{meeting.isAllDay ? 'All day' : minutes ? `${minutes} min` : 'Meeting'}</span></div>
      <MeetingTimes startsAt={meeting.startsAt} allDay={meeting.isAllDay} />
      {meeting.description && <p className="pg-meet-description">{meeting.description}</p>}
      <div className="pg-meet-card-people"><div className="pg-meet-avatar-stack">{meeting.participantIds.map((id) => <FounderAvatar person={id} size={27} key={id} />)}</div><span>{organizer ? <>Scheduled by <strong>{organizer.displayName}</strong></> : meeting.source === 'manual' ? 'Shared company calendar' : 'Company meeting'}</span></div>
      <footer><Link to={`/calendar?date=${dateParts(meeting.startsAt, timezone).date}&event=${meeting.id}`} className="pg-meet-text-link">Meeting details<ArrowUpRight size={14} /></Link><div><button type="button" className="hq-button" disabled={!canEdit} onClick={() => setEditor({ meetingId: meeting.id, kind: 'note' })}><FileText size={14} />Add notes</button>{href && <a className="hq-button hq-primary" href={href} target="_blank" rel="noopener noreferrer">Join meeting<ArrowUpRight size={15} /></a>}</div></footer>
    </li>;
  }
  return <div className="orch-page"><div className="hq-meet pg-meet">
    <header className="pg-meet-header"><div><p className="hq-eyebrow">Playground Meet</p><h1>Meet<span>.</span></h1><p>Make time for the team.</p></div><a className="hq-button pg-meet-website" href="https://playground-meet.vercel.app" target="_blank" rel="noopener noreferrer"><Video size={17} />Go to Playground Meet<ArrowUpRight size={16} /></a></header>
    <MeetScheduleForm onScheduled={(pinned) => { setTab('upcoming'); setSaved(pinned ? 'Meeting scheduled and pinned to everyone’s Overview.' : 'Meeting scheduled. It’s now on the shared calendar.'); refresh(); }} />
    {saved && <p className="pg-meet-saved" role="status">{saved}<button type="button" aria-label="Dismiss confirmation" onClick={() => setSaved('')}>×</button></p>}
    <section className="pg-meet-records" aria-label="Meetings and records"><div className="pg-meet-records-heading"><div className="pg-meet-tabs" role="group" aria-label="Meeting records">{TABS.map((item) => <button type="button" aria-pressed={tab === item.id} key={item.id} onClick={() => setTab(item.id)}>{item.name}<span>{counts[item.id]}</span></button>)}</div><button className="hq-icon-button" type="button" aria-label="Refresh meeting records" disabled={loading} onClick={refresh}><RefreshCw size={15} /></button></div>
      {(tab === 'upcoming' || tab === 'previous') && list.length > 0 && <h2 className="sr-only">{tab === 'upcoming' ? 'Upcoming meetings' : 'Previous meetings'}</h2>}
      {error && <p className="hq-error" role="alert">Meeting records could not be fully loaded. {error}</p>}
      {tab === 'upcoming' || tab === 'previous' ? <>{list.length ? <ul className="pg-meet-grid">{list.map(renderMeeting)}</ul> : <div className="pg-meet-empty pg-meet-empty-schedule">
        <span className="pg-meet-empty-icon" aria-hidden="true">{tab === 'upcoming' ? <CalendarClock size={23} strokeWidth={1.6} /> : <History size={23} strokeWidth={1.6} />}</span>
        <div><h2>{loading ? 'Loading meetings…' : tab === 'upcoming' ? 'No upcoming meetings' : 'No previous meetings'}</h2>
          {!loading && tab === 'upcoming' && <p>Schedule a time to see it in India and Sydney.</p>}</div>
      </div>}</> : <>
        <div className="pg-meet-evidence-heading"><div><h2>{tab === 'recordings' ? 'Meeting recordings' : 'Transcripts, notes & summaries'}</h2><p>Keep the conversation and its context together.</p></div><button className="hq-button hq-primary" type="button" disabled={!canEdit} onClick={() => setEditor({ kind: tab === 'recordings' ? 'recording' : 'transcript' })}><Plus size={15} />{tab === 'recordings' ? 'Add recording link' : 'Add transcript or notes'}</button></div>
        {(tab === 'recordings' ? recordings : notes).length ? <div className="pg-meet-evidence-list">{(tab === 'recordings' ? recordings : notes).map((entry) => {
          const kind = evidenceKind(entry); const meeting = meetings.find((item) => item.id === evidenceMeetingId(entry));
          return <details key={entry.id} className="pg-meet-evidence-card"><summary><span className="pg-meet-evidence-icon">{kind === 'recording' ? <Video size={19} /> : <FileText size={19} />}</span><span><span className="pg-meet-card-kicker">{EVIDENCE_LABELS[kind]}{meeting ? ` · ${meeting.title}` : ''}</span><strong>{entry.title}</strong></span><span className="pg-meet-evidence-date">{new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'short' }).format(new Date(entry.createdAt))}</span></summary><div className="pg-meet-evidence-body">{kind === 'recording' && safeMeetingUrl(entry.body) ? <a className="hq-button" href={safeMeetingUrl(entry.body)} target="_blank" rel="noopener noreferrer">Open recording<ArrowUpRight size={14} /></a> : <p>{entry.body}</p>}{meeting && <MeetingTimes startsAt={meeting.startsAt} compact />}<Link className="pg-meet-text-link" to="/memory">Open company Memory<ArrowUpRight size={14} /></Link></div></details>;
        })}</div> : <div className="pg-meet-empty"><FileText size={25} /><h3>{tab === 'recordings' ? 'Keep a recording close.' : 'Give the meeting a memory.'}</h3><p>{tab === 'recordings' ? 'Add a recording link to find it with the meeting.' : 'Paste a transcript, import a text file, or add your own notes.'}</p></div>}
      </>}
    </section>
    {editor && <MeetingEvidenceEditor meetings={meetings} meetingId={editor.meetingId} initialKind={editor.kind} onClose={() => setEditor(null)} onSaved={(kind) => { setEditor(null); setTab(kind === 'recording' ? 'recordings' : 'notes'); setSaved(`${EVIDENCE_LABELS[kind]} saved to company Memory.`); refresh(); }} />}
  </div></div>;
}
