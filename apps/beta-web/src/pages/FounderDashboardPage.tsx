import { useState, type CSSProperties, type ReactNode } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowUpRight, CalendarDays, Check, ChevronLeft, ChevronRight, Circle, CircleDot, FileText, Flag, FolderOpen, ListChecks, RefreshCw, type LucideIcon } from "lucide-react";
import { FounderRecordSummary } from "../features/workspace/FounderRecordSummary";
import { useRecords } from "../features/workspace/RecordsContext";
import { FOUNDERS } from "../features/company/types";
import { useCompany } from "../features/company/CompanyContext";
import { addDays, dateParts, startOfWeek } from "../../../../shared/calendar";

const shortDay = (date: string) => new Intl.DateTimeFormat("en-AU", { weekday: "short", timeZone: "UTC" }).format(new Date(`${date}T12:00Z`));

function Section({ title, Icon, action, children }: { title: string; Icon: LucideIcon; action: ReactNode; children: ReactNode }) {
  return <section className="hq-dash-card">
    <header className="hq-dash-card-head"><div><Icon size={15} strokeWidth={1.6} /><h2>{title}</h2></div>{action}</header>
    {children}
  </section>;
}

export function FounderDashboardPage() {
  const { founderId = "adhiraj" } = useParams();
  const founder = FOUNDERS.find((f) => f.id === founderId);
  const { calendar, proposals, documents, knowledge, preview, timezone, loading, error, refresh } = useCompany();
  const records = useRecords();
  const today = dateParts(new Date(), timezone).date;
  const [selectedDay, setSelectedDay] = useState(today);
  const [week, setWeek] = useState(startOfWeek(today));
  if (!founder) return <Navigate to="/dashboard/adhiraj" replace />;

  const tasks = records.tasks.filter((r) => r.owner === founder.id && r.status !== "Done");
  const meetings = calendar.days.flatMap((d) => d.meetings)
    .filter((e) => e.calendarKey === "company" || e.calendarKey === founder.id || e.participantIds.includes(founder.id))
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const dayMeetings = meetings.filter((e) => dateParts(e.startsAt, timezone).date === selectedDay);
  const sources = [
    ...documents.slice(0, 3).map((doc) => ({ id: doc.id, title: doc.name, label: "Document" })),
    ...knowledge.slice(0, 2).map((note) => ({ id: note.id, title: note.title, label: note.source === "socrates" ? "AI summary" : "Note" })),
  ];

  return <main className="hq-executive-dashboard" style={{ "--founder-accent": founder.color } as CSSProperties}>
    <header className="hq-dash-header">
      <div><h1>Dashboard</h1><p>{new Intl.DateTimeFormat("en-AU", { timeZone: timezone, weekday: "long", day: "numeric", month: "long" }).format(new Date())}</p></div>
      <div className="hq-dash-header-right">
        <nav className="hq-dash-founder-switch" aria-label="Founder dashboards">
          {FOUNDERS.map((f) => <Link key={f.id} to={`/dashboard/${f.id}`} aria-current={f.id === founder.id ? "page" : undefined}>{f.name}<small>{f.role}</small></Link>)}
        </nav>
        <button className="hq-dash-refresh" aria-label="Refresh dashboard" title="Refresh" onClick={() => { refresh(); records.reload(); }} disabled={loading || records.loading || preview}><RefreshCw size={15} className={loading || records.loading ? "animate-spin" : ""} /></button>
      </div>
    </header>

    <FounderRecordSummary founder={founder.id} />
    {error && <p className="workspace-inline-error" role="alert">{error}</p>}
    <div className="hq-dash-grid">
      <Section title="Tasks" Icon={ListChecks} action={<Link to={`/tasks?owner=${founder.id}`}>View all<ArrowUpRight size={12} /></Link>}>
        {records.error ? <div className="hq-dash-empty" role="alert"><p>Tasks unavailable.</p><button className="workspace-button" onClick={records.reload}>Retry</button></div>
          : tasks.length ? tasks.slice(0, 5).map((task) => <div className="hq-dash-priority" key={task.id}>
            <div><Link to={`/tasks?record=${task.id}`}>{task.name}</Link><div className="hq-dash-priority-meta"><span className="workspace-status" data-status={task.status}>{task.status}</span><span>{task.category}</span>{task.deadline && <span>{task.deadline}</span>}</div></div>
            <Link className="hq-dash-context-button" aria-label={`Ask Socrates about ${task.name}`} title="Ask Socrates" to={`/socrates?prefill=${encodeURIComponent(`Review ${founder.name}'s task: ${task.name}`)}`}><ArrowUpRight size={14} /></Link>
          </div>) : <p className="hq-dash-empty">{records.loading ? "Loading tasks…" : "No open tasks."}</p>}
      </Section>

      <Section title="Calendar" Icon={CalendarDays} action={<Link to={`/calendar?date=${selectedDay}`}>Open<ArrowUpRight size={12} /></Link>}>
        <div className="hq-dash-calendar-heading"><span>{new Intl.DateTimeFormat("en-AU", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${week}T12:00Z`))}</span><div><button aria-label="Previous dashboard week" onClick={() => { setWeek(addDays(week, -7)); setSelectedDay(addDays(selectedDay, -7)); }}><ChevronLeft size={14} /></button><button aria-label="Next dashboard week" onClick={() => { setWeek(addDays(week, 7)); setSelectedDay(addDays(selectedDay, 7)); }}><ChevronRight size={14} /></button></div></div>
        <div className="hq-dash-week-strip">{Array.from({ length: 7 }, (_, index) => addDays(week, index)).map((day) => <button key={day} className={day === selectedDay ? "is-selected" : day === today ? "is-today" : ""} aria-label={`Show meetings for ${day}`} aria-pressed={day === selectedDay} onClick={() => setSelectedDay(day)}><span>{shortDay(day)}</span><strong>{Number(day.slice(8))}</strong><i className={meetings.some((e) => dateParts(e.startsAt, timezone).date === day) ? "has-meetings" : ""} /></button>)}</div>
        <div className="hq-dash-day-heading">{selectedDay === today ? "Today" : `${shortDay(selectedDay)} ${Number(selectedDay.slice(8))}`}</div>
        {dayMeetings.length ? dayMeetings.map((event) => <Link className="hq-dash-meeting" to={`/calendar?date=${selectedDay}&event=${event.id}`} key={event.id}><span>{dateParts(event.startsAt, timezone).time}</span><strong>{event.title}</strong><ArrowUpRight size={12} /></Link>) : <p className="hq-dash-empty">{loading ? "Loading meetings…" : error ? "Calendar unavailable." : "No meetings."}</p>}
      </Section>

      <Section title="Decisions" Icon={Flag} action={<Link to="/memory?panel=timeline">View all<ArrowUpRight size={12} /></Link>}>
        {proposals.length ? proposals.slice(0, 4).map((proposal) => <Link key={proposal.id} to={`/memory?panel=timeline&event=${proposal.id}`} className="hq-dash-decision"><span className="hq-dash-decision-icon">{proposal.status === "accepted" ? <Check size={14} /> : proposal.status === "needs_review" ? <CircleDot size={14} /> : <Circle size={14} />}</span><div><p>{proposal.title}</p><span>{proposal.status === "accepted" ? "Approved" : proposal.status.replace(/_/g, " ")}</span></div><ArrowUpRight size={12} /></Link>) : <p className="hq-dash-empty">{loading ? "Loading decisions…" : error ? "Decisions unavailable." : "No decisions."}</p>}
      </Section>

      <Section title="Documents & notes" Icon={FolderOpen} action={<Link to="/memory">Open Memory<ArrowUpRight size={12} /></Link>}>
        {sources.map((source) => <Link key={source.id} className="hq-dash-source" to="/memory"><FileText size={15} strokeWidth={1.5} /><div><p>{source.title}</p><small>{source.label}</small></div><ArrowUpRight size={12} /></Link>)}
        {!sources.length && <p className="hq-dash-empty">{loading ? "Loading documents…" : error ? "Documents unavailable." : "No documents or notes."}</p>}
      </Section>
    </div>
  </main>;
}
