import { useState } from "react";
import { Link } from "react-router-dom";
import { Video, Plus } from "lucide-react";
import { useCompany } from "../features/company/CompanyContext";
import { MEET_CAPABILITIES, type CompanyEvent } from "../features/company/types";
import { dateParts } from "../../../../shared/calendar";

export function MeetPage() {
  const { calendar, timezone, preview, loading, error } = useCompany();
  const [tab, setTab] = useState("upcoming");
  const [url, setUrl] = useState("");
  const meetings = calendar.days.flatMap((d) => d.meetings).filter((e) => ["meeting", "standup", "review", "client", "demo"].includes(e.eventType));
  const now = Date.now();
  const safeUrl = (value: string | null) => { try { const u = new URL(value ?? ""); return ["http:", "https:"].includes(u.protocol) ? u.href : undefined; } catch { return undefined; } };
  const list = tab === "upcoming" ? meetings.filter((e) => Date.parse(e.endsAt ?? e.startsAt) >= now) : meetings.filter((e) => Date.parse(e.endsAt ?? e.startsAt) < now).reverse();
  const renderMeeting = (meeting: CompanyEvent) => <li key={meeting.id} className="hq-meeting-row"><div><p>{meeting.title}</p><p className="hq-metadata">{dateParts(meeting.startsAt, timezone).date} · {dateParts(meeting.startsAt, timezone).time} · {meeting.timezone ?? timezone}</p>{meeting.description && <p className="hq-muted">{meeting.description}</p>}</div><div className="flex items-center gap-3"><Link to={`/calendar?event=${meeting.id}`}>Details</Link>{safeUrl(meeting.meetingUrl) && <a className="hq-button" href={safeUrl(meeting.meetingUrl)} target="_blank" rel="noopener noreferrer">Join</a>}</div></li>;
  return <div className="orch-page"><div className="hq-meet">
    <header className="hq-page-header"><div><p className="hq-eyebrow">Playground Meet</p><h1>Meet</h1></div><Link className="hq-button" to="/calendar"><Plus size={15} />Schedule</Link></header>
    <section className="hq-meet-entry"><Video size={28} strokeWidth={1.3} /><h2>Join a meeting</h2><div className="hq-join"><button className="hq-button hq-primary" disabled title="Playground Meet is not connected">Start a meeting</button><label className="sr-only" htmlFor="meeting-link">Meeting link</label><input id="meeting-link" type="url" placeholder="Paste an existing meeting link" value={url} onChange={(e) => setUrl(e.target.value)} />{safeUrl(url) ? <a className="hq-button" href={safeUrl(url)} target="_blank" rel="noopener noreferrer">Join meeting</a> : <button className="hq-button" disabled>Join meeting</button>}</div><p className="hq-metadata">Meeting hosting is not connected. Existing meeting links open in their provider.</p></section>
    <div className="hq-meet-tabs" role="group" aria-label="Meeting records">{["upcoming", "previous", "recordings", "transcripts & summaries"].map((name) => <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name[0].toUpperCase() + name.slice(1)}</button>)}</div>
    {tab === "upcoming" || tab === "previous" ? list.length ? <ul>{list.map(renderMeeting)}</ul> : <p className="hq-empty">{loading ? "Loading meetings…" : error ? "Meeting data is unavailable." : preview ? "Connect the company workspace to see meetings." : `No ${tab} meetings in the loaded calendar window.`}</p>
      : <div className="hq-empty"><p>{tab === "recordings" ? "No connected recordings." : "No connected transcripts or summaries."}</p><p>Playground Meet integration is required. <Link to="/memory">Open company Memory</Link></p></div>}
    <section className="hq-meet-boundary"><p className="hq-eyebrow">Awaiting Playground Meet integration</p><p className="hq-muted">{MEET_CAPABILITIES.join(" · ")}</p><p className="hq-metadata">Meeting evidence will retain its source. AI summaries and extracted actions will remain interpretations until reviewed.</p></section>
  </div></div>;
}
