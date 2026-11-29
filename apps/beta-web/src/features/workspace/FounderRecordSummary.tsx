import { ArrowUpRight, Bug, ContactRound, Handshake, Layers, ListChecks, Megaphone, Rocket, Target, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { useRecords } from "./RecordsContext";
import { useCompany } from "../company/CompanyContext";
import { workspaceMetrics, type Owner } from "../../../../../shared/workspace";
import { dateParts } from "../../../../../shared/calendar";

type Metric = { label: string; value: number; url: string; Icon: LucideIcon; caption: string };
export function FounderRecordSummary({ founder }: { founder: Owner }) {
  const records = useRecords();
  const { timezone, preview, calendar, loading: calendarLoading, error: calendarError } = useCompany();
  const metrics = workspaceMetrics(records, founder, dateParts(new Date(), timezone).date);
  const clientContactIds = new Set(records.relationships.filter((record) => record.category === "Customer" && record.owner === founder).flatMap((record) => record.links.filter((link) => link.type === "meeting").map((link) => link.id)));
  const clientMeetings = new Set(calendar.days.flatMap((day) => day.meetings).filter((meeting) => clientContactIds.has(meeting.id) && Date.parse(meeting.endsAt ?? meeting.startsAt) >= Date.now()).map((meeting) => meeting.id)).size;
  const primary: Metric[] = [{ label: "Outstanding tasks", value: metrics.outstanding, url: "/tasks", Icon: ListChecks, caption: "Your next steps, in one place" }, ...(founder === "adhiraj" ? [
    { label: "Investor leads", value: metrics.investors, url: "/pipeline?category=Investor", Icon: ContactRound, caption: "Conversations worth building" },
    { label: "Partnerships", value: metrics.partners, url: "/pipeline?category=Partner", Icon: Handshake, caption: "Better, together" },
    { label: "Product work", value: metrics.product, url: "/tasks?category=Product", Icon: Layers, caption: "From ideas to the next release" },
  ] : founder === "veer" ? [
    { label: "Customer leads", value: metrics.customers, url: "/pipeline?category=Customer", Icon: ContactRound, caption: "People to get to know" },
    { label: "Active outreach", value: metrics.outreach, url: "/pipeline", Icon: Megaphone, caption: "Keep the conversation moving" },
    { label: "Conversions", value: metrics.converted, url: "/pipeline?status=Converted", Icon: Target, caption: "Relationships that became customers" },
  ] : [
    { label: "Features", value: metrics.features, url: "/tasks?workType=Feature", Icon: Layers, caption: "What we’re building next" },
    { label: "Bugs", value: metrics.bugs, url: "/tasks?workType=Bug", Icon: Bug, caption: "The details to get right" },
    { label: "Technical blockers", value: metrics.blocked, url: "/tasks?status=Blocked", Icon: Rocket, caption: "Work that needs a clear path" },
  ])];
  const secondary = founder === "adhiraj" ? [{ label: "Client meetings", value: calendarLoading ? "…" : calendarError ? "—" : clientMeetings, url: "/calendar" }, { label: "Overdue tasks", value: metrics.overdue, url: "/tasks?deadline=overdue" }] : founder === "veer" ? [{ label: "Expert & tester leads", value: metrics.recruitment, url: "/pipeline" }, { label: "Marketing tasks", value: metrics.marketing, url: "/tasks?category=Growth" }, { label: "Overdue tasks", value: metrics.overdue, url: "/tasks?deadline=overdue" }] : [{ label: "Releases", value: metrics.releases, url: "/tasks?workType=Release" }, { label: "Infrastructure", value: metrics.infrastructure, url: "/tasks?workType=Infrastructure" }, { label: "Overdue tasks", value: metrics.overdue, url: "/tasks?deadline=overdue" }];
  const scoped = (url: string) => `${url}${url.includes("?") ? "&" : "?"}owner=${founder}`;
  return <section className="pg-metrics-section" aria-label="Founder metrics"><div className="pg-metric-grid">{primary.map(({ label, value, url, Icon, caption }, index) => <Link key={label} className={`pg-metric-card pg-metric-${index}`} to={scoped(url)}><div><span>{label}</span><ArrowUpRight size={16} /></div><strong>{records.loading ? "…" : records.error || records.truncated ? "—" : String(value).padStart(2, "0")}</strong><footer><span>{caption}</span><span className="pg-metric-icon"><Icon size={19} strokeWidth={1.5} /></span></footer></Link>)}</div><div className="pg-metric-details">{secondary.map(({ label, value, url }) => <Link key={label} to={scoped(url)}><span>{label}</span><strong>{records.loading ? "…" : records.error || records.truncated ? "—" : value}</strong><ArrowUpRight size={11} /></Link>)}{founder === "adhiraj" && <><span><span>Revenue</span><strong>—</strong><small>Not connected</small></span><span><span>Expenses</span><strong>{records.loading ? "…" : records.error || preview || !records.expenses?.length ? "—" : records.expenses.map((cost) => `${cost.currency} ${Number(cost.amount).toLocaleString(undefined, { maximumFractionDigits: 2 })}`).join(" · ")}</strong><small>{preview || !records.expenses?.length ? "No recorded entries" : "Recorded"}</small></span></>}</div>{records.error && <p role="alert" className="workspace-inline-error">{records.error}</p>}</section>;
}
