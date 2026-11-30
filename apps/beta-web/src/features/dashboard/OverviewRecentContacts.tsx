import { ArrowUpRight, History } from "lucide-react";
import { Link } from "react-router-dom";
import { useRecords } from "../workspace/RecordsContext";
import { OverviewSection } from "./OverviewCards";
import "./overview-recent-contacts.css";

const contactDate = new Intl.DateTimeFormat("en-AU", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function OverviewRecentContacts({ today }: { today: string }) {
  const { relationships, loading, error } = useRecords();
  const recent = relationships
    .flatMap((person) => {
      const date = person.lastContacted;
      return date && date <= today ? [{ person, date }] : [];
    })
    .sort((a, b) => b.date.localeCompare(a.date) || a.person.name.localeCompare(b.person.name))
    .slice(0, 5);

  return (
    <OverviewSection
      title="Recently contacted"
      Icon={History}
      action={<Link to="/pipeline">Pipeline <ArrowUpRight size={12} aria-hidden="true" /></Link>}
    >
      {recent.length ? (
        <ul className="pg-overview-recent-contacts" aria-label="Recent Pipeline contacts">
          {recent.map(({ person, date }) => (
            <li key={person.id}>
              <Link to={`/pipeline?record=${encodeURIComponent(person.id)}`}>
                <span className="pg-overview-contact-initials" aria-hidden="true">
                  {person.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
                </span>
                <span className="pg-overview-contact-name">
                  <strong>{person.name}</strong>
                  {person.company && <small>{person.company}</small>}
                </span>
                <time dateTime={date}>{date === today ? "Today" : contactDate.format(new Date(`${date}T00:00:00Z`))}</time>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="hq-dash-empty" role="status">
          {loading ? "Loading recent contacts…" : error ? "Recent contacts are unavailable." : "No contact dates logged in Pipeline yet."}
        </p>
      )}
    </OverviewSection>
  );
}
