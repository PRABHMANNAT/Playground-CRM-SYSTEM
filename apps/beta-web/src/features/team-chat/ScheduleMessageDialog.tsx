import { useEffect, useRef, useState } from 'react';
import { Clock, X } from 'lucide-react';
import { dateParts, zonedIso } from '../../../../../shared/calendar';
import { MeetingTimes } from '../../components/ui/MeetingTimes';

export function ScheduleMessageDialog({ onClose, onSchedule }: { onClose: () => void; onSchedule: (instant: string) => Promise<void> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const initial = dateParts(new Date(Date.now() + 3600000), 'Asia/Kolkata');
  const [date, setDate] = useState(initial.date); const [time, setTime] = useState(initial.time); const [zone, setZone] = useState('Asia/Kolkata'); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  useEffect(() => { dialog.current?.showModal(); }, []);
  let instant = ''; try { instant = zonedIso(date, time, zone); } catch { /* Validated on submit. */ }
  return <dialog ref={dialog} className="hq-dialog pg-schedule-message" aria-labelledby="schedule-message-title" onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}><form onSubmit={async (event) => { event.preventDefault(); if (busy) return; setBusy(true); setError(''); try { const due = zonedIso(date, time, zone); if (Date.parse(due) < Date.now() + 10000) throw new Error('Choose a future time.'); await onSchedule(due); onClose(); } catch (caught) { setError((caught as Error).message); } finally { setBusy(false); } }}><header><h2 id="schedule-message-title"><Clock size={18} />Schedule message</h2><button type="button" className="pg-icon-button" disabled={busy} onClick={onClose} aria-label="Close schedule message"><X size={18} /></button></header><fieldset disabled={busy}><label>Date<input required type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label><label>Time<input required type="time" value={time} onChange={(event) => setTime(event.target.value)} /></label><label>Time zone<select value={zone} onChange={(event) => setZone(event.target.value)}><option value="Asia/Kolkata">India</option><option value="Australia/Sydney">Sydney</option><option value="UTC">UTC</option></select></label></fieldset>{instant && <MeetingTimes startsAt={instant} compact />}{error && <p className="pg-chat-error" role="alert">{error}</p>}<footer><span>Sends even when you’re offline.</span><button className="hq-button hq-primary" disabled={busy}>{busy ? 'Scheduling…' : 'Schedule message'}</button></footer></form></dialog>;
}
