import { ArrowUpRight, Bug, ContactRound, Handshake, Layers, ListChecks, Megaphone, Rocket, Target, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { useRecords } from "./RecordsContext";
import { useCompany } from "../company/CompanyContext";
import { workspaceMetrics, type Owner } from "../../../../../shared/workspace";
import { dateParts } from "../../../../../shared/calendar";

type Metric = { label: string; value: number; url: string; Icon: LucideIcon };
export function FounderRecordSummary({ founder }: { founder: Owner }) {
  const records = useRecords();
  const { timezone, preview, calendar, loading: calendarLoading, error: calendarError } = useCompany();
  const metrics = workspaceMetrics(records, founder, dateParts(new Date(), timezone).date);
  const clientContactIds = new Set(records.relationships.filter((record) => record.category === "Customer" && record.owner === founder).flatMap((record) => record.links.filter((link) => link.type === "meeting").map((link) => link.id)));
  const clientMeetings = new Set(calendar.days.flatMap((day) => day.meetings).filter((meeting) => clientContactIds.has(meeting.id) && Date.parse(meeting.endsAt ?? meeting.startsAt) >= Date.now()).map((meeting) => meeting.id)).size;
  const primary: Metric[] = [{ label: "Outstanding tasks", value: metrics.outstanding, url: "/tasks", Icon: ListChecks }, ...(founder === "adhiraj" ? [
    { label: "Investor leads", value: metrics.investors, url: "/pipeline?category=Investor", Icon: ContactRound },
    { label: "Partnerships", value: metrics.partners, url: "/pipeline?category=Partner", Icon: Handshake },
    { label: "Product work", value: metrics.product, url: "/tasks?category=Product", Icon: Layers },
  ] : founder === "veer" ? [
    { label: "Customer leads", value: metrics.customers, url: "/pipeline?category=Customer", Icon: ContactRound },
    { label: "Active outreach", value: metrics.outreach, url: "/pipeline", Icon: Megaphone },
    { label: "Conversions", value: metrics.converted, url: "/pipeline?status=Converted", Icon: Target },
  ] : [
    { label: "Features", value: metrics.features, url: "/tasks?workType=Feature", Icon: Layers },
    { label: "Bugs", value: metrics.bugs, url: "/tasks?workType=Bug", Icon: Bug },
    { label: "Technical blockers", value: metrics.blocked, url: "/tasks?status=Blocked", Icon: Rocket },
  ])];
  const secondary = founder === "adhiraj" ? [{ label: "Client meetings", value: calendarLoading ? "…" : calendarError ? "—" : clientMeetings, url: "/calendar" }, { label: "Overdue tasks", value: metrics.overdue, url: "/tasks?deadline=overdue" }] : founder === "veer" ? [{ label: "Expert & tester leads", value: metrics.recruitment, url: "/pipeline" }, { label: "Marketing tasks", value: metrics.marketing, url: "/tasks?category=Growth" }, { label: "Overdue tasks", value: metrics.overdue, url: "/tasks?deadline=overdue" }] : [{ label: "Releases", value: metrics.releases, url: "/tasks?workType=Release" }, { label: "Infrastructure", value: metrics.infrastructure, url: "/tasks?workType=Infrastructure" }, { label: "Overdue tasks", value: metrics.overdue, url: "/tasks?deadline=overdue" }];
  const scoped = (url: string) => `${url}${url.includes("?") ? "&" : "?"}owner=${founder}`;
  return <section className="pg-metrics-section" aria-label="Founder metrics"><div className="pg-metric-grid">{primary.map(({ label, value, url, Icon }, index) => <Link key={label} className={`pg-metric-card pg-metric-${index}`} to={scoped(url)}><span className="pg-metric-icon"><Icon size={16} strokeWidth={1.65} aria-hidden="true" /></span><span className="pg-metric-label">{label}</span><strong>{records.loading ? "…" : records.error || records.truncated ? "—" : value}</strong><ArrowUpRight className="pg-metric-arrow" size={13} aria-hidden="true" /></Link>)}</div><div className="pg-metric-details">{secondary.map(({ label, value, url }) => <Link key={label} to={scoped(url)}><span>{label}</span><strong>{records.loading ? "…" : records.error || records.truncated ? "—" : value}</strong><ArrowUpRight size={11} /></Link>)}{founder === "adhiraj" && <><span><span>Revenue</span><strong>—</strong><small>Not connected</small></span><span><span>Expenses</span><strong>{records.loading ? "…" : records.error || preview || !records.expenses?.length ? "—" : records.expenses.map((cost) => `${cost.currency} ${Number(cost.amount).toLocaleString(undefined, { maximumFractionDigits: 2 })}`).join(" · ")}</strong><small>{preview || !records.expenses?.length ? "No recorded entries" : "Recorded"}</small></span></>}</div>{records.error && <p role="alert" className="workspace-inline-error">{records.error}</p>}</section>;
}
