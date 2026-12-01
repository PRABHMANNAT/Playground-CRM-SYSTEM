import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { companyApi } from "./api";
import { CALENDARS, FOUNDERS, type CalendarKey, type FounderId, type SeriesInput, type EventInput, type Deadline } from "./types";
import { useCompany } from "./CompanyContext";
import { dateParts, zonedIso, weekday, addDays } from "../../../../../shared/calendar";
import { safeMeetingUrl } from "../../../../../shared/meeting-time";
import type { CalendarItem } from "./calendarModel";
import { MeetingTimes } from "../../components/ui/MeetingTimes";

const PRESETS = [
  { id: "standup", title: "Daily founder stand-up", duration: 20, frequency: "daily", day: null },
  { id: "strategy", title: "Wednesday strategic meeting", duration: 60, frequency: "weekly", day: 3 },
  { id: "review", title: "Saturday performance review", duration: 60, frequency: "weekly", day: 6 },
] as const;
const DAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

export function EventEditor({ item, date, hour = "09:00", onClose, onSaved }: { item?: CalendarItem; date: string; hour?: string; onClose: () => void; onSaved: () => void }) {
  const { projectId, canEdit, preview, timezone } = useCompany();
  const dialog = useRef<HTMLDialogElement>(null);
  const eventZone = item?.event?.timezone ?? timezone;
  const part = item ? dateParts(item.start, eventZone) : { date, time: hour };
  const [kind, setKind] = useState(item?.deadline ? "deadline" : "event");
  const [title, setTitle] = useState(item?.title ?? "");
  const [description, setDescription] = useState(item?.event?.description ?? item?.deadline?.description ?? "");
  const [day, setDay] = useState(part.date);
  const [time, setTime] = useState(part.time);
  const [zone, setZone] = useState(item?.event?.timezone ?? timezone);
  const [duration, setDuration] = useState(item?.event ? Math.max(1, Math.round((Date.parse(item.end) - Date.parse(item.start)) / 60000)) : 60);
  const [calendarKey, setCalendarKey] = useState<CalendarKey>(item?.calendarKey ?? "company");
  const [participants, setParticipants] = useState<FounderId[]>(item?.event?.participantIds ?? []);
  const [meetingUrl, setMeetingUrl] = useState(item?.event?.meetingUrl ?? "");
  const wasPriority = Boolean(item?.event?.pinnedToOverview && !item.event.priorityCompletedAt);
  const [pinnedToOverview, setPinnedToOverview] = useState(wasPriority);
  const [allDay, setAllDay] = useState(item?.event?.isAllDay ?? false);
  const [eventType, setEventType] = useState(item?.event?.eventType ?? "meeting");
  const [frequency, setFrequency] = useState("none");
  const [interval, setInterval] = useState(1);
  const [byWeekday, setByWeekday] = useState<string[]>([DAYS[weekday(day)]]);
  const [endDate, setEndDate] = useState("");
  const supportsPriority = calendarKey === "company" && !allDay && !item?.event?.seriesId && frequency === "none";
  const priority = supportsPriority && pinnedToOverview;
  const [status, setStatus] = useState<Deadline["status"]>(item?.deadline?.status ?? "on_track");
  const scope = item?.event?.seriesId ? "series" : "occurrence";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [seriesLoading, setSeriesLoading] = useState(false);
  let previewStartsAt: string | undefined;
  try { previewStartsAt = zonedIso(day, allDay ? '00:00' : time, zone); } catch { /* Validation is reported on save. */ }

  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    if (scope !== "series" || !item?.event?.seriesId) return;
    let alive = true;
    setSeriesLoading(true); setError("");
    companyApi.series(projectId).then((items) => {
      const series = items.find((s) => s.id === item.event!.seriesId);
      if (!series) throw new Error("This series is no longer available.");
      if (!alive) return;
      const start = dateParts(series.startDate, series.timezone);
      setDay(start.date); setTime(start.time); setZone(series.timezone); setDuration(series.durationMinutes);
      setInterval(series.interval); setByWeekday(series.byWeekday ?? [DAYS[weekday(start.date)]]); setEventType(series.eventType);
      setTitle(series.title); setDescription(series.description ?? ""); setFrequency(series.frequency);
      setCalendarKey(series.calendarKey); setParticipants(series.participantIds); setMeetingUrl(series.meetingUrl ?? "");
      setEndDate(series.endDate ? dateParts(series.endDate, series.timezone).date : "");
    }).catch((e: Error) => { if (alive) setError(e.message); }).finally(() => { if (alive) setSeriesLoading(false); });
    return () => { alive = false; };
  }, [scope, projectId, item?.event?.seriesId]);

  const applyPreset = (id: string) => {
    const preset = PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setKind("event"); setEventType(preset.id === "standup" ? "standup" : "review"); setTitle(preset.title); setDuration(preset.duration); setFrequency(preset.frequency);
    setCalendarKey("company"); setParticipants(FOUNDERS.map((f) => f.id));
    if (preset.day !== null) { setDay(addDays(day, (preset.day - weekday(day) + 7) % 7)); setByWeekday([DAYS[preset.day]]); }
  };
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!canEdit || busy || seriesLoading) return;
    setBusy(true); setError("");
    try {
      const startsAt = zonedIso(day, allDay ? "00:00" : time, zone);
      if (kind === "deadline") {
        await companyApi.saveDeadline(projectId, item?.deadline?.id, { title: title.trim(), description: description || null, dueAt: startsAt, calendarKey, status });
      } else {
        if (priority && !safeMeetingUrl(meetingUrl)) throw new Error("Enter a valid join link for the priority meeting.");
        const input: EventInput = { title: title.trim(), description: description || null, startsAt,
          endsAt: allDay ? zonedIso(addDays(day, 1), "00:00", zone) : new Date(Date.parse(startsAt) + duration * 60000).toISOString(),
          eventType, timezone: zone, calendarKey,
          participantIds: participants, meetingUrl: meetingUrl || null, isAllDay: allDay };
        if (frequency !== "none" && (!item || scope === "series")) {
          const series: SeriesInput = { ...input, startDate: startsAt, durationMinutes: allDay ? 1440 : duration, frequency: frequency as SeriesInput["frequency"], interval, byWeekday: byWeekday.length ? byWeekday : [DAYS[weekday(day)]], endDate: endDate ? zonedIso(endDate, "23:59", zone) : null };
          if (item?.event?.seriesId && scope === "series") await companyApi.updateSeries(projectId, item.event.seriesId, series);
          else await companyApi.createSeries(projectId, series);
        } else if (item?.event) {
          const removePin = item.event.pinnedToOverview && (!supportsPriority || !safeMeetingUrl(meetingUrl));
          await companyApi.updateEvent(projectId, item.id, {
            ...input, pinnedToOverview: priority !== wasPriority || removePin ? priority : undefined,
          });
        } else await companyApi.createEvent(projectId, { ...input, pinnedToOverview: priority });
      }
      onSaved(); onClose();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save. Your changes have not been confirmed."); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    if (!canEdit || busy) return;
    setBusy(true); setError("");
    try {
      if (item?.deadline) await companyApi.deleteDeadline(projectId, item.id);
      else if (scope === "series" && item?.event?.seriesId) await companyApi.deleteSeries(projectId, item.event.seriesId);
      else if (item) await companyApi.deleteEvent(projectId, item.id);
      onSaved(); onClose();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not delete."); }
    finally { setBusy(false); }
  };
  return <dialog ref={dialog} className="hq-dialog" onCancel={(e) => { e.preventDefault(); if (!busy) onClose(); }} aria-labelledby="event-editor-title">
    <form onSubmit={save}>
      <header><h2 id="event-editor-title">{item ? "Event details" : "Create an event"}</h2><button type="button" className="hq-icon-button" aria-label="Close event editor" onClick={onClose} disabled={busy}><X size={18} /></button></header>
      {kind === 'event' && previewStartsAt && <div style={{ marginBottom: 24 }}><MeetingTimes startsAt={previewStartsAt} allDay={allDay} /></div>}
      {!item && <label>Company cadence<select defaultValue="" onChange={(e) => applyPreset(e.target.value)}><option value="">Custom event</option>{PRESETS.map((p) => <option key={p.id} value={p.id}>{p.title} · {p.duration} min</option>)}</select><small>Wednesday and Saturday meetings are additional to the daily stand-up. Choose their times before saving.</small></label>}
      {item?.event?.seriesId && <p className="hq-muted mb-4">Changes apply to future occurrences in this recurring series. Previous meetings remain in history.</p>}
      <fieldset disabled={!canEdit || busy || seriesLoading}>
        {!item && <label>Type<select value={kind} onChange={(e) => setKind(e.target.value)}><option value="event">Meeting / event</option><option value="deadline">Deadline / deliverable</option></select></label>}
        <label>Title<input required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <div className="hq-form-row"><label>Date<input required type="date" value={day} onChange={(e) => { setDay(e.target.value); if (e.target.value && !item) setByWeekday([DAYS[weekday(e.target.value)]]); }} /></label><label>Time<input required type="time" value={time} onChange={(e) => setTime(e.target.value)} disabled={allDay && kind === "event"} /></label>{kind === "event" && <label>Minutes<input type="number" required min={1} max={1440} value={duration} onChange={(e) => setDuration(Number(e.target.value))} disabled={allDay} /></label>}</div>
        <label>Timezone<input required list="hq-timezones" value={zone} onChange={(e) => setZone(e.target.value)} /></label>
        <label>Calendar<select value={calendarKey} onChange={(e) => setCalendarKey(e.target.value as CalendarKey)}>{CALENDARS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        {kind === "event" ? <>
          <label className="hq-check"><input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />All day</label>
          <div className="hq-form-label">Participants</div><div className="hq-form-row">{FOUNDERS.map((f) => <label className="hq-check" key={f.id}><input type="checkbox" checked={participants.includes(f.id)} onChange={(e) => setParticipants((p) => e.target.checked ? [...p, f.id] : p.filter((id) => id !== f.id))} />{f.name}</label>)}</div>
          <label>Meeting link<input type="url" required={priority} placeholder="https://…" value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} /></label>
          {supportsPriority && <label className="hq-check"><input type="checkbox" checked={pinnedToOverview} onChange={(e) => setPinnedToOverview(e.target.checked)} />Mark as priority for everyone</label>}
          {(!item || scope === "series") && <div className="hq-form-row"><label>Repeat<select value={frequency} onChange={(e) => setFrequency(e.target.value)}>{!item && <option value="none">Does not repeat</option>}<option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly on this date</option></select></label>{frequency !== "none" && <label>Until (optional)<input type="date" min={day} value={endDate} onChange={(e) => setEndDate(e.target.value)} /></label>}</div>}
          {frequency !== "none" && (!item || scope === "series") && <label>Repeat every<input type="number" required min={1} max={52} value={interval} onChange={(e) => setInterval(Number(e.target.value))} /><small>{frequency === "daily" ? "days" : frequency === "weekly" ? "weeks" : "months"}</small></label>}
          {frequency === "weekly" && (!item || scope === "series") && <div className="hq-form-row flex-wrap">{["MO", "TU", "WE", "TH", "FR", "SA", "SU"].map((code) => <label className="hq-check" key={code}><input type="checkbox" checked={byWeekday.includes(code)} onChange={(e) => setByWeekday((days) => e.target.checked ? [...days, code] : days.filter((d) => d !== code))} />{code}</label>)}</div>}
        </> : <label>Status<select value={status} onChange={(e) => setStatus(e.target.value as Deadline["status"])}><option value="on_track">On track</option><option value="at_risk">At risk</option><option value="critical">Critical</option><option value="completed">Completed</option></select></label>}
        <label>Description<textarea rows={3} maxLength={5000} value={description} onChange={(e) => setDescription(e.target.value)} /></label>
      </fieldset>
      {!canEdit && <p className="hq-muted">{preview ? "Events cannot be saved in preview." : "Your workspace role can view this calendar. A project manager is required to edit."}</p>}
      {seriesLoading && <p role="status">Loading recurring event…</p>}
      {error && <p className="hq-error" role="alert">{error}</p>}
      <footer>{item && canEdit && <button type="button" className="hq-danger" onClick={() => confirmDelete ? void remove() : setConfirmDelete(true)} disabled={busy || seriesLoading}>{confirmDelete ? `Confirm delete ${scope === "series" ? "series" : "event"}` : "Delete"}</button>}<div className="flex-1" /><button className="hq-button" type="button" onClick={onClose} disabled={busy}>Close</button><button className="hq-button hq-primary" type="submit" disabled={!canEdit || busy || seriesLoading}>{busy ? "Saving…" : "Save"}</button></footer>
    </form>
  </dialog>;
}
