import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, Plus, RefreshCw } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useCompany } from "../features/company/CompanyContext";
import { companyApi } from "../features/company/api";
import { CALENDARS, FOUNDERS, type CalendarKey, type CalendarPayload } from "../features/company/types";
import { calendarRange, calendarItems, itemsForDay, timeLayout, affectsFounder, type CalendarView, type CalendarItem } from "../features/company/calendarModel";
import { EventEditor } from "../features/company/EventEditor";
import { MeetingTimes } from "../components/ui/MeetingTimes";
import { meetingTimeLabel } from "../../../../shared/meeting-time";
import { addDays, dateParts } from "../../../../shared/calendar";

const ZONES = ["Australia/Sydney", "Australia/Melbourne", "Australia/Perth", "UTC", "Asia/Kolkata", "Europe/London", "America/New_York", "America/Los_Angeles"];
function dayLabel(date: string, options: Intl.DateTimeFormatOptions) { return new Intl.DateTimeFormat("en-AU", { ...options, timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`)); }

function EventChip({ item, onClick, style, compact }: { item: CalendarItem; onClick: () => void; style?: CSSProperties; compact?: boolean }) {
  const color = CALENDARS.find((c) => c.id === item.calendarKey)?.color ?? "var(--teal)";
  return <button type="button" className={`hq-calendar-event ${item.deadline ? "is-deadline" : ""} ${compact ? "is-compact" : ""}`} style={{ ...style, "--event-color": color } as CSSProperties} onClick={onClick} title={`${item.title}${item.deadline ? ` · ${item.deadline.status.replace(/_/g, " ")}` : ` · ${meetingTimeLabel(item.start)}`}`}>
    <span>{item.deadline ? "◇ " : ""}{item.title}</span>{item.event?.seriesId && <span aria-label="Recurring">↻</span>}
    {item.event && !item.allDay && <MeetingTimes startsAt={item.start} compact />}
  </button>;
}

export function CalendarPage() {
  const { projectId, preview, canEdit, timezone, setTimezone, refresh, calendar: sharedCalendar } = useCompany();
  const [params, setParams] = useSearchParams();
  const [date, setDate] = useState(() => { const requested = params.get("date"); return requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) && Number.isFinite(Date.parse(requested)) ? requested : dateParts(new Date(), timezone).date; });
  const [view, setView] = useState<CalendarView>("week");
  const [visible, setVisible] = useState<CalendarKey[]>(CALENDARS.map((c) => c.id));
  const [payload, setPayload] = useState<CalendarPayload>({ days: [] });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [version, setVersion] = useState(0);
  const [editor, setEditor] = useState<{ date: string; hour?: string; item?: CalendarItem } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const range = useMemo(() => calendarRange(date, view, timezone), [date, view, timezone]);
  useEffect(() => {
    const controller = new AbortController();
    setPayload({ days: [] }); setError("");
    if (preview) { setPayload(sharedCalendar); return () => controller.abort(); }
    if (!projectId) return () => controller.abort();
    setLoading(true);
    companyApi.calendar(projectId, range.from, range.to, controller.signal).then((data) => {
      if (!controller.signal.aborted) setPayload(data);
    }).catch((e: Error) => { if (!controller.signal.aborted) setError(e.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [projectId, preview, range.from, range.to, version, sharedCalendar]);
  useEffect(() => { if (scroller.current) scroller.current.scrollTop = 7 * 56; }, [view]);
  const items = useMemo(() => calendarItems(payload).filter((item) => visible.includes(item.calendarKey) && Date.parse(item.start) < Date.parse(range.to) && Date.parse(item.end) >= Date.parse(range.from)), [payload, visible, range.from, range.to]);
  useEffect(() => {
    const selected = params.get("event");
    const item = selected ? items.find((e) => e.id === selected) : undefined;
    if (item) { setEditor({ date: dateParts(item.start, timezone).date, item }); setParams({}, { replace: true }); }
  }, [items, params, setParams, timezone]);
  const navigate = (direction: number) => {
    if (view === "month") {
      const next = new Date(`${date.slice(0, 7)}-01T12:00:00Z`);
      next.setUTCMonth(next.getUTCMonth() + direction); setDate(next.toISOString().slice(0, 10));
    } else setDate(addDays(date, direction * (view === "week" ? 7 : 1)));
  };
  const columns = view === "availability" ? FOUNDERS.filter((f) => visible.includes(f.id)).map((f) => ({ id: f.id, date, label: f.name, founder: f.id }))
    : range.dates.map((day) => ({ id: day, date: day, label: dayLabel(day, { weekday: "short", day: "numeric" }), founder: null }));
  const open = (item: CalendarItem) => setEditor({ date: dateParts(item.start, timezone).date, item });
  const toggle = (id: CalendarKey) => setVisible((current) => current.includes(id) ? current.filter((key) => key !== id) : [...current, id]);
  const refreshAll = () => { setVersion((v) => v + 1); refresh(); };

  return <div className="hq-calendar-page">
    <header className="hq-calendar-toolbar">
      <div className="hq-calendar-title"><p className="hq-eyebrow">Shared company calendar</p><h1>Calendar</h1></div>
      <div className="hq-calendar-actions"><button className="hq-button" onClick={() => setDate(dateParts(new Date(), timezone).date)}>Today</button><button className="hq-icon-button" onClick={() => navigate(-1)} aria-label="Previous period"><ChevronLeft size={18} /></button><button className="hq-icon-button" onClick={() => navigate(1)} aria-label="Next period"><ChevronRight size={18} /></button><label className="sr-only" htmlFor="calendar-date">Calendar date</label><input id="calendar-date" className="hq-date-control" type="date" value={date} onChange={(e) => { if (e.target.value) setDate(e.target.value); }} /></div>
      <div className="hq-view-switch" role="group" aria-label="Calendar view">{(["day", "week", "month", "availability"] as const).map((v) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{v[0].toUpperCase() + v.slice(1)}</button>)}</div>
      <button className="hq-button hq-primary" onClick={() => setEditor({ date })}><Plus size={15} />Create</button>
    </header>
    <div className="hq-calendar-filters">
      <div className="hq-calendar-toggles">{CALENDARS.map((c) => <label key={c.id} style={{ "--event-color": c.color } as CSSProperties}><input type="checkbox" checked={visible.includes(c.id)} onChange={() => toggle(c.id)} /><span>{c.name}</span></label>)}</div>
      <div className="flex items-center gap-2"><label className="sr-only" htmlFor="calendar-timezone">Calendar timezone</label><select id="calendar-timezone" value={timezone} onChange={(e) => setTimezone(e.target.value)}>{ZONES.map((zone) => <option key={zone}>{zone}</option>)}</select><button className="hq-icon-button" aria-label="Refresh calendar" onClick={refreshAll} disabled={loading || preview}><RefreshCw size={14} className={loading ? "animate-spin" : ""} /></button></div>
    </div>
    <datalist id="hq-timezones">{ZONES.map((zone) => <option key={zone} value={zone} />)}</datalist>
    {error && <div className="hq-status hq-error" role="alert">Calendar unavailable: {error} <button onClick={refreshAll}>Retry</button></div>}
    {!canEdit && !preview && <p className="hq-calendar-note">View access · Your project role does not permit calendar edits.</p>}
    {view === "availability" && <p className="hq-calendar-note">Availability reflects HQ bookings only. External calendars are not connected.</p>}
    {view === "month" ? <div className="hq-month-scroll"><div className="hq-month-grid" role="grid" aria-label={dayLabel(date, { month: "long", year: "numeric" })}>
      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="hq-month-weekday" role="columnheader">{d}</div>)}
      {range.dates.map((day) => <div key={day} className={`hq-month-day ${day.slice(0, 7) !== date.slice(0, 7) ? "outside-month" : ""}`} role="gridcell"><button aria-label={`Create event on ${day}`} className={`hq-month-date ${day === dateParts(new Date(), timezone).date ? "is-today" : ""}`} onClick={() => setEditor({ date: day })}>{Number(day.slice(8))}</button>{itemsForDay(items, day, timezone).map((item) => <EventChip key={item.id} item={item} compact onClick={() => open(item)} />)}</div>)}
    </div></div> : <div className="hq-time-scroll" ref={scroller} aria-busy={loading}>
      {columns.length ? <div className="hq-time-calendar" style={{ "--calendar-columns": columns.length } as CSSProperties}>
        <div className="hq-time-head"><div className="hq-zone-short">{dayLabel(date, { month: "short" })}</div>{columns.map((column) => <div className={column.date === dateParts(new Date(), timezone).date ? "is-today" : ""} key={column.id}>{column.label}</div>)}</div>
        <div className="hq-all-day-row"><span>All day</span>{columns.map((column) => <div key={column.id}>{itemsForDay(items, column.date, timezone).filter((i) => i.allDay && (!column.founder || affectsFounder(i, column.founder))).map((item) => <EventChip key={item.id} item={item} compact onClick={() => open(item)} />)}</div>)}</div>
        <div className="hq-time-body"><div className="hq-hour-labels">{Array.from({ length: 24 }, (_, hour) => <div key={hour}>{`${String(hour).padStart(2, "0")}:00`}</div>)}</div>{columns.map((column) => {
          const dayItems = itemsForDay(items, column.date, timezone).filter((item) => !column.founder || affectsFounder(item, column.founder));
          return <div className="hq-day-track" key={column.id} aria-label={column.label}>
            {Array.from({ length: 24 }, (_, hour) => <button key={hour} className="hq-hour-cell" aria-label={`Create ${column.label} event at ${hour}:00`} onClick={() => setEditor({ date: column.date, hour: `${String(hour).padStart(2, "0")}:00` })} />)}
            {timeLayout(dayItems, column.date, timezone).map(({ item, start, end, lane, lanes }) => <EventChip key={item.id} item={item} onClick={() => open(item)} style={{ position: "absolute", top: `${start / 60 * 56}px`, height: `${Math.max((end - start) / 60 * 56, 19)}px`, left: `calc(${lane / lanes * 100}% + 2px)`, width: `calc(${100 / lanes}% - 4px)` }} />)}
          </div>;
        })}</div>
      </div> : <p className="hq-empty">Select a founder calendar to see availability.</p>}
    </div>}
    <div className="hq-calendar-footer">{loading ? "Loading shared calendar…" : preview ? `${items.length} illustrative events and deadlines · Sign in to save company events.` : `${items.length} events and deadlines in view`}</div>
    {editor && <EventEditor {...editor} onClose={() => setEditor(null)} onSaved={refreshAll} />}
  </div>;
}
