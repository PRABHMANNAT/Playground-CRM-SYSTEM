import { useState, type CSSProperties } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import {
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { FounderRecordSummary } from "../features/workspace/FounderRecordSummary";
import { OverviewMentions } from "../features/team-chat/OverviewMentions";
import { useRecords } from "../features/workspace/RecordsContext";
import { FOUNDERS } from "../features/company/types";
import { useCompany } from "../features/company/CompanyContext";
import { addDays, dateParts, startOfWeek } from "../../../../shared/calendar";
import { MeetingTimes } from "../components/ui/MeetingTimes";
import {
  OverviewSection as Section,
  OverviewTasks,
  OverviewMessages,
  OverviewDocuments,
  OverviewDecisions,
  OverviewQuote,
  YearEndCounter,
  useOverviewDay,
} from "../features/dashboard/OverviewCards";
import "../features/dashboard/overview.css";
import { OverviewMeetings } from "../features/dashboard/OverviewMeetings";
import { OverviewMeetingPins } from "../features/dashboard/OverviewMeetingPins";
import { OverviewRecentContacts } from "../features/dashboard/OverviewRecentContacts";
import { FounderAvatar } from "../components/ui/FounderAvatar";
import { useAuth } from "../context/AuthContext";
import { useLocalProfiles } from "../features/accounts/localAccounts";

const shortDay = (date: string) =>
  new Intl.DateTimeFormat("en-AU", {
    weekday: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00Z`));

export function FounderDashboardPage() {
  const { user } = useAuth();
  const { founderId } = useParams();
  const profiles = useLocalProfiles((state) => state.profiles);
  const selected =
    founderId ??
    user?.founderId ??
    (FOUNDERS.some((f) => f.id === user?.id) ? user?.id : "adhiraj");
  const defaultFounder = FOUNDERS.find((f) => f.id === selected);
  const founder = defaultFounder
    ? {
        ...defaultFounder,
        name:
          profiles.find((p) => p.id === defaultFounder.id)?.displayName ??
          defaultFounder.name,
      }
    : undefined;
  const { calendar, preview, timezone, loading, error, refresh } = useCompany();
  const records = useRecords();
  const today = useOverviewDay(timezone);
  const actor =
    user?.founderId ??
    profiles.find((profile) => profile.userId === user?.id)?.id ??
    selected ??
    "adhiraj";
  const [selectedDay, setSelectedDay] = useState(today);
  const [week, setWeek] = useState(startOfWeek(today));
  if (!founder) return <Navigate to="/dashboard/adhiraj" replace />;

  const meetings = calendar.days
    .flatMap((d) => d.meetings)
    .filter(
      (e) =>
        e.calendarKey === "company" ||
        e.calendarKey === founder.id ||
        e.participantIds.includes(founder.id),
    )
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const dayMeetings = meetings.filter(
    (e) => dateParts(e.startsAt, timezone).date === selectedDay,
  );
  return (
    <div
      className="hq-executive-dashboard"
      style={{ "--founder-accent": founder.color } as CSSProperties}
    >
      <header className="hq-dash-header">
        <div>
          <h1>
            Overview<span>.</span>
          </h1>
        </div>
        <div className="hq-dash-header-right">
          <nav
            className="hq-dash-founder-switch"
            aria-label="Founder dashboards"
          >
            {FOUNDERS.map((f) => (
              <Link
                key={f.id}
                to={`/dashboard/${f.id}`}
                aria-current={f.id === founder.id ? "page" : undefined}
              >
                <FounderAvatar person={f.id} decorative />
                {f.name}
              </Link>
            ))}
          </nav>
          <button
            className="hq-dash-refresh"
            aria-label="Refresh dashboard"
            title="Refresh"
            onClick={() => {
              refresh();
              records.reload();
            }}
            disabled={loading || records.loading || preview}
          >
            <RefreshCw
              size={15}
              className={loading || records.loading ? "animate-spin" : ""}
            />
          </button>
        </div>
      </header>

      <div className="pg-dashboard-viewline">
        <span>
          <i />
          {founder.name}’s workspace <small>{founder.role}</small>
        </span>
        <span>
          <CalendarDays size={13} />
          {new Intl.DateTimeFormat("en-AU", {
            timeZone: timezone,
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric",
          }).format(new Date())}
        </span>
      </div>
      <OverviewMeetingPins />
      <OverviewMentions />
      <FounderRecordSummary founder={founder.id} />
      {error && (
        <p className="workspace-inline-error" role="alert">
          {error}
        </p>
      )}
      <div className="pg-overview-layout">
        <div className="pg-overview-main">
          <OverviewTasks
            key={`${user?.id}:${actor}`}
            actor={actor}
            date={today}
          />
          <OverviewMessages />
          <OverviewMeetings meetings={meetings} />
          <OverviewDecisions />
        </div>

        <div className="pg-overview-aside">
          <Section
            title="Calendar"
            Icon={CalendarDays}
            className="pg-overview-calendar"
            action={
              <Link to={`/calendar?date=${selectedDay}`}>
                Full calendar
                <ArrowUpRight size={12} />
              </Link>
            }
          >
            <div className="hq-dash-calendar-heading">
              <span>
                {new Intl.DateTimeFormat("en-AU", {
                  month: "long",
                  year: "numeric",
                  timeZone: "UTC",
                }).format(new Date(`${week}T12:00Z`))}
              </span>
              <div>
                <button
                  aria-label="Previous dashboard week"
                  onClick={() => {
                    setWeek(addDays(week, -7));
                    setSelectedDay(addDays(selectedDay, -7));
                  }}
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  aria-label="Next dashboard week"
                  onClick={() => {
                    setWeek(addDays(week, 7));
                    setSelectedDay(addDays(selectedDay, 7));
                  }}
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
            <div className="hq-dash-week-strip">
              {Array.from({ length: 7 }, (_, index) =>
                addDays(week, index),
              ).map((day) => (
                <button
                  key={day}
                  className={
                    day === selectedDay
                      ? "is-selected"
                      : day === today
                        ? "is-today"
                        : ""
                  }
                  aria-label={`Show meetings for ${day}`}
                  aria-pressed={day === selectedDay}
                  onClick={() => setSelectedDay(day)}
                >
                  <span>{shortDay(day)}</span>
                  <strong>{Number(day.slice(8))}</strong>
                  <i
                    className={
                      meetings.some(
                        (e) => dateParts(e.startsAt, timezone).date === day,
                      )
                        ? "has-meetings"
                        : ""
                    }
                  />
                </button>
              ))}
            </div>
            <div className="hq-dash-day-heading">
              {selectedDay === today
                ? "Today"
                : `${shortDay(selectedDay)} ${Number(selectedDay.slice(8))}`}
            </div>
            {dayMeetings.length ? (
              dayMeetings.map((event) => (
                <Link
                  className="hq-dash-meeting"
                  to={`/calendar?date=${selectedDay}&event=${event.id}`}
                  key={event.id}
                >
                  <MeetingTimes
                    startsAt={event.startsAt}
                    compact
                    allDay={event.isAllDay}
                  />
                  <strong>{event.title}</strong>
                  <ArrowUpRight size={12} />
                </Link>
              ))
            ) : (
              <p className="hq-dash-empty">
                {loading
                  ? "Loading meetings…"
                  : error
                    ? "Calendar unavailable."
                    : "No meetings."}
              </p>
            )}
            <YearEndCounter date={today} />
          </Section>

          <OverviewDocuments />
          <OverviewQuote date={today} />
          <OverviewRecentContacts today={today} />
        </div>
      </div>
    </div>
  );
}
