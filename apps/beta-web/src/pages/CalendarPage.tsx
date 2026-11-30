import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight, CalendarDays, Check, ChevronLeft, ChevronRight, LayoutGrid, Plus, RefreshCw, Repeat2 } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useCompany } from "../features/company/CompanyContext";
import { companyApi } from "../features/company/api";
import { CALENDARS, FOUNDERS, type CalendarKey, type CalendarPayload } from "../features/company/types";
import { calendarRange, calendarItems, itemsForDay, timeLayout, affectsFounder, type CalendarView, type CalendarItem } from "../features/company/calendarModel";
import { EventEditor } from "../features/company/EventEditor";
import { CalendarPlanner, type PlannerMode } from "../features/company/CalendarPlanner";
import { MeetingTimes } from "../components/ui/MeetingTimes";
import { meetingTimeLabel } from "../../../../shared/meeting-time";
import { addDays, dateParts } from "../../../../shared/calendar";
import { FounderAvatar } from "../components/ui/FounderAvatar";
import { PlaygroundMark } from "../components/shell/NavRail";
import { useLocalProfiles } from "../features/accounts/localAccounts";
import { TaskDatePicker, TaskSelect } from "../features/workspace/TaskFormControls";
import "../features/workspace/task-ui.css";
import "../styles/calendar.css";

const ZONES = ["Australia/Sydney", "Australia/Melbourne", "Australia/Perth", "UTC", "Asia/Kolkata", "Europe/London", "America/New_York", "America/Los_Angeles"];
const CITIES: Record<string, string> = { 'Australia/Sydney': 'Sydney', 'Australia/Melbourne': 'Melbourne', 'Australia/Perth': 'Perth', UTC: 'UTC', 'Asia/Kolkata': 'India', 'Europe/London': 'London', 'America/New_York': 'New York', 'America/Los_Angeles': 'Los Angeles' };
const HOUR_HEIGHT = 72;
const CALENDAR_VIEWS = ["planner", "day", "week", "month", "availability"] as const;
function dayLabel(date: string, options: Intl.DateTimeFormatOptions) { return new Intl.DateTimeFormat("en-AU", { ...options, timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`)); }

function EventChip({ item, onClick, style, compact }: { item: CalendarItem; onClick: () => void; style?: CSSProperties; compact?: boolean }) {
  const color = CALENDARS.find((c) => c.id === item.calendarKey)?.color ?? "var(--teal)";
  return <button type="button" className={`hq-calendar-event ${item.deadline ? "is-deadline" : ""} ${compact ? "is-compact" : ""}`} style={{ ...style, "--event-color": color } as CSSProperties} onClick={onClick} title={`${item.title}${item.deadline ? ` · ${item.deadline.status.replace(/_/g, " ")}` : ` · ${meetingTimeLabel(item.start)}`}`}>
    <span>{item.deadline ? "◇ " : ""}{item.title}</span>{item.event?.seriesId && <Repeat2 size={11} aria-label="Recurring" />}
    {item.event && !item.allDay && <MeetingTimes startsAt={item.start} compact />}
  </button>;
}

export function CalendarPage() {
  const { projectId, preview, canEdit, timezone, setTimezone, refresh, calendar: sharedCalendar } = useCompany();
  const [params, setParams] = useSearchParams();
  const [date, setDate] = useState(() => { const requested = params.get("date"); return requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) && Number.isFinite(Date.parse(requested)) ? requested : dateParts(new Date(), timezone).date; });
  const requestedView = params.get("view");
  const view = CALENDAR_VIEWS.find((entry) => entry === requestedView) ?? "month";
  const [plannerMode, setPlannerMode] = useState<PlannerMode>("week");
  const rangeView: CalendarView = view === "planner" ? plannerMode === "month" ? "month" : "week" : view;
  const setView = (nextView: CalendarView | "planner") => setParams((current) => {
    const next = new URLSearchParams(current);
    next.set("view", nextView);
    return next;
  }, { replace: true });
  const [selectedDay, setSelectedDay] = useState(date);
  const profiles = useLocalProfiles((state) => state.profiles);
  const [visible, setVisible] = useState<CalendarKey[]>(CALENDARS.map((c) => c.id));
  const [payload, setPayload] = useState<CalendarPayload>({ days: [] });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [version, setVersion] = useState(0);
  const [editor, setEditor] = useState<{ date: string; hour?: string; item?: CalendarItem } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const range = useMemo(() => calendarRange(date, rangeView, timezone), [date, rangeView, timezone]);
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
  const items = useMemo(() => calendarItems(payload).filter((item) => visible.includes(item.calendarKey) && Date.parse(item.start) < Date.parse(range.to) && Date.parse(item.end) >= Date.parse(range.from)), [payload, visible, range.from, range.to]);
  useEffect(() => setSelectedDay(date), [date]);
  useEffect(() => {
    if (loading || !scroller.current) return;
    const first = items.filter((item) => !item.allDay && dateParts(item.start, timezone).date === date).sort((a, b) => Date.parse(a.start) - Date.parse(b.start))[0];
    const hour = first ? Number(dateParts(first.start, timezone).time.slice(0, 2)) : 9;
    scroller.current.scrollTop = Math.max(0, hour - 1) * HOUR_HEIGHT;
  }, [view, range.from, timezone, loading]);
  useEffect(() => {
    const selected = params.get("event");
    const item = selected ? items.find((e) => e.id === selected) : undefined;
    if (item) {
      setEditor({ date: dateParts(item.start, timezone).date, item });
      setParams((current) => { const next = new URLSearchParams(current); next.delete("event"); return next; }, { replace: true });
    }
  }, [items, params, setParams, timezone]);
  const navigate = (direction: number) => {
    if (rangeView === "month") {
      const next = new Date(`${date.slice(0, 7)}-01T12:00:00Z`);
      next.setUTCMonth(next.getUTCMonth() + direction); setDate(next.toISOString().slice(0, 10));
    } else setDate(addDays(date, direction * (rangeView === "week" ? 7 : 1)));
  };
  const columns = view === "availability" ? FOUNDERS.filter((f) => visible.includes(f.id)).map((f) => ({ id: f.id, date, label: f.name, founder: f.id }))
    : range.dates.map((day) => ({ id: day, date: day, label: dayLabel(day, { weekday: "short", day: "numeric" }), founder: null }));
  const open = (item: CalendarItem) => setEditor({ date: dateParts(item.start, timezone).date, item });
  const toggle = (id: CalendarKey) => setVisible((current) => current.includes(id) ? current.filter((key) => key !== id) : [...current, id]);
  const refreshAll = () => { setVersion((v) => v + 1); refresh(); };
  const today = dateParts(new Date(), timezone).date;
  const dayItems = itemsForDay(items, selectedDay, timezone).sort((a,b) => Number(b.allDay) - Number(a.allDay) || Date.parse(a.start) - Date.parse(b.start));
  const zoneLabel = (zone: string) => `${CITIES[zone] ?? zone} · ${new Intl.DateTimeFormat('en', { timeZone: zone, timeZoneName: 'shortOffset' }).formatToParts(new Date(`${date}T12:00Z`)).find((part) => part.type === 'timeZoneName')?.value ?? zone}`;
  const showDay = (day: string) => { setDate(day); setView('day'); };

  return <div className={`hq-calendar-page pg-calendar-page is-${view}`} style={{ '--hour-height': `${HOUR_HEIGHT}px` } as CSSProperties}>
    <header className="hq-calendar-toolbar">
      <div className="hq-calendar-title"><h1>Calendar</h1></div>
      <div className="hq-calendar-actions"><button className="hq-button" onClick={() => setDate(today)}>Today</button><div className="pg-calendar-period-nav"><button className="hq-icon-button" onClick={() => navigate(-1)} aria-label="Previous period"><ChevronLeft size={17} /></button><button className="hq-icon-button" onClick={() => navigate(1)} aria-label="Next period"><ChevronRight size={17} /></button></div><div className="pg-calendar-date"><TaskDatePicker label="Choose calendar date" value={date} timezone={timezone} clearable={false} monthLabel={rangeView === 'month'} onChange={setDate} /></div></div>
      <div className="hq-view-switch pg-calendar-view-switch" role="group" aria-label="Calendar view">
        {CALENDAR_VIEWS.map((option) => <button type="button" key={option} className={option === "planner" ? "pg-calendar-planner-view" : undefined}
          aria-pressed={view === option} onClick={() => setView(option)}>
          {option === "planner" && <LayoutGrid size={14} aria-hidden="true" />}
          {option[0].toUpperCase() + option.slice(1)}
        </button>)}
      </div>
      <button className="hq-button hq-primary pg-calendar-create" onClick={() => setEditor({ date: view === 'month' ? selectedDay : date })}><Plus size={15} />Create</button>
    </header>
    <div className="hq-calendar-filters">
      <div className="hq-calendar-toggles" role="group" aria-label="Visible calendars">{CALENDARS.map((c) => <button type="button" key={c.id} style={{ '--event-color': c.color } as CSSProperties} aria-pressed={visible.includes(c.id)} aria-label={`${c.name} calendar`} onClick={() => toggle(c.id)}>{c.id === 'company' ? <span className="pg-calendar-company-mark"><PlaygroundMark /></span> : <FounderAvatar person={c.id} size={25} decorative />}<span>{c.id === 'company' ? 'Company' : profiles.find((person) => person.id === c.id)?.displayName ?? c.name}</span><i aria-hidden="true">{visible.includes(c.id) && <Check size={10} strokeWidth={2.5} />}</i></button>)}</div>
      <div className="pg-calendar-zone-controls"><div className="pg-calendar-zone"><TaskSelect label="Calendar timezone" variant="timezone" value={timezone} options={ZONES.includes(timezone) ? ZONES : [...ZONES, timezone]} formatOption={zoneLabel} onChange={setTimezone} /></div><button className="hq-icon-button" aria-label="Refresh calendar" onClick={refreshAll} disabled={loading || preview}><RefreshCw size={15} className={loading ? "animate-spin" : ""} /></button></div>
    </div>
    <datalist id="hq-timezones">{ZONES.map((zone) => <option key={zone} value={zone}>{CITIES[zone]}</option>)}</datalist>
    {error && <div className="hq-status hq-error" role="alert">Calendar unavailable: {error} <button onClick={refreshAll}>Retry</button></div>}
    {!canEdit && !preview && <p className="hq-calendar-note">View access · Your project role does not permit calendar edits.</p>}
    {view === "availability" && <p className="hq-calendar-note">Availability reflects HQ bookings only. External calendars are not connected.</p>}
    {view === "planner" ? <CalendarPlanner key={projectId} mode={plannerMode} onMode={setPlannerMode} dates={range.dates} date={date} today={today} timezone={timezone} items={items} visible={visible} onOpenEvent={open} /> : view === "month" ? <div className="pg-calendar-month-layout"><div className="hq-month-scroll" aria-busy={loading}><div className="hq-month-grid" role="grid" aria-label={dayLabel(date, { month: "long", year: "numeric" })}>
      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="hq-month-weekday" role="columnheader">{d}</div>)}
      {range.dates.map((day) => { const entries = itemsForDay(items, day, timezone); return <div key={day} className={`hq-month-day ${day.slice(0, 7) !== date.slice(0, 7) ? 'outside-month' : ''} ${day === selectedDay ? 'is-selected' : ''} ${[0,6].includes(new Date(`${day}T12:00Z`).getUTCDay()) ? 'is-weekend' : ''}`} role="gridcell" aria-selected={day === selectedDay}><div className="pg-month-day-heading"><button aria-label={`Select ${day}`} className={`hq-month-date ${day === today ? 'is-today' : ''}`} aria-current={day === today ? 'date' : undefined} onClick={() => setSelectedDay(day)}>{Number(day.slice(8))}</button><button className="pg-month-add" aria-label={`Create event on ${day}`} onClick={() => setEditor({ date: day })}><Plus size={12} /></button></div><div className="pg-month-event-list">{entries.map((item) => <EventChip key={item.id} item={item} compact onClick={() => open(item)} />)}</div></div>; })}
    </div></div><aside className="pg-calendar-agenda" id="calendar-day-agenda" aria-labelledby="calendar-agenda-title"><header><span>{selectedDay === today ? 'Today' : dayLabel(selectedDay, { weekday: 'long' })}</span><div><h2 id="calendar-agenda-title">{dayLabel(selectedDay, { day: 'numeric', month: 'long' })}</h2><button className="hq-icon-button" aria-label="Create event on selected day" onClick={() => setEditor({ date: selectedDay })}><Plus size={17} /></button></div></header><div className="pg-calendar-agenda-list">{dayItems.length ? dayItems.map((item) => <button key={item.id} className="pg-calendar-agenda-event" onClick={() => open(item)} style={{ '--event-color': CALENDARS.find((calendar) => calendar.id === item.calendarKey)?.color } as CSSProperties}><span className="pg-calendar-agenda-label">{CALENDARS.find((calendar) => calendar.id === item.calendarKey)?.name}{item.allDay && ' · All day'}<ArrowUpRight size={13} /></span><strong>{item.title}</strong>{item.event && <MeetingTimes startsAt={item.start} compact allDay={item.allDay} />}{item.deadline && <span className="pg-calendar-agenda-label">{item.deadline.status.replace(/_/g, ' ')}</span>}</button>) : <div className="pg-calendar-agenda-empty"><CalendarDays size={27} strokeWidth={1.3} /><p>{loading ? 'Loading events…' : 'No events for this day.'}</p></div>}</div><button className="pg-calendar-open-day" onClick={() => showDay(selectedDay)}>View day<ArrowUpRight size={14} /></button></aside></div> : <div className="hq-time-scroll" ref={scroller} aria-busy={loading}>
      {columns.length ? <div className="hq-time-calendar" style={{ "--calendar-columns": columns.length } as CSSProperties}>
        <div className="hq-time-head"><div className="hq-zone-short">{CITIES[timezone] ?? timezone}</div>{columns.map((column) => <div className={column.date === today ? 'is-today' : ''} key={column.id}>{column.founder ? <><FounderAvatar person={column.founder} size={30} decorative /><strong>{column.label}</strong></> : <><span>{dayLabel(column.date, { weekday: 'short' })}</span><strong>{Number(column.date.slice(8))}</strong></>}</div>)}</div>
        <div className="hq-all-day-row"><span>All day</span>{columns.map((column) => <div key={column.id}>{itemsForDay(items, column.date, timezone).filter((i) => i.allDay && (!column.founder || affectsFounder(i, column.founder))).map((item) => <EventChip key={item.id} item={item} compact onClick={() => open(item)} />)}</div>)}</div>
        <div className="hq-time-body"><div className="hq-hour-labels">{Array.from({ length: 24 }, (_, hour) => <div key={hour}>{`${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`}</div>)}</div>{columns.map((column) => {
          const dayItems = itemsForDay(items, column.date, timezone).filter((item) => !column.founder || affectsFounder(item, column.founder));
          return <div className="hq-day-track" key={column.id} aria-label={column.label}>
            {Array.from({ length: 24 }, (_, hour) => <button key={hour} className="hq-hour-cell" aria-label={`Create ${column.label} event at ${hour}:00`} onClick={() => setEditor({ date: column.date, hour: `${String(hour).padStart(2, "0")}:00` })} />)}
            {timeLayout(dayItems, column.date, timezone).map(({ item, start, end, lane, lanes }) => <EventChip key={item.id} item={item} onClick={() => open(item)} style={{ position: 'absolute', top: `${start / 60 * HOUR_HEIGHT}px`, height: `${Math.max((end - start) / 60 * HOUR_HEIGHT, 20)}px`, left: `calc(${lane / lanes * 100}% + 3px)`, width: `calc(${100 / lanes}% - 6px)` }} />)}
          </div>;
        })}</div>
      </div> : <p className="hq-empty">Select a founder calendar to see availability.</p>}
    </div>}
    {view !== "planner" && <div className="hq-calendar-footer">{loading ? "Loading shared calendar…" : preview ? `${items.length} illustrative events and deadlines · Sign in to save company events.` : `${items.length} events and deadlines in view`}</div>}
    {editor && <EventEditor {...editor} onClose={() => setEditor(null)} onSaved={refreshAll} />}
  </div>;
}
