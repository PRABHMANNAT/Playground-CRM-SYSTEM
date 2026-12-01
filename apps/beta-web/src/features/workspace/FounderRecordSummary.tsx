import { ArrowUpRight, Bug, ContactRound, Handshake, Layers, ListChecks, Megaphone, Rocket, Target, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { useRecords } from "./RecordsContext";
import { useCompany } from "../company/CompanyContext";
import { workspaceMetrics, type Owner } from "../../../../../shared/workspace";
import { dateParts } from "../../../../../shared/calendar";

type Metric = { label: string; value: number; url: string; Icon: LucideIcon };
export function FounderRecordSummary({ founder }: { founder: Owner }) {
  const records = useRecords();
  const { timezone } = useCompany();
  const metrics = workspaceMetrics(records, founder, dateParts(new Date(), timezone).date);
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
  const scoped = (url: string) => `${url}${url.includes("?") ? "&" : "?"}owner=${founder}`;
  return (
    <section className="pg-metrics-section" aria-label="Founder metrics">
      <div className="pg-metric-grid">
        {primary.map(({ label, value, url, Icon }, index) => (
          <Link key={label} className={`pg-metric-card pg-metric-${index}`} to={scoped(url)}>
            <span className="pg-metric-icon"><Icon size={15} strokeWidth={1.65} aria-hidden="true" /></span>
            <span className="pg-metric-label">{label}</span>
            <strong>{records.loading ? "…" : records.error || records.truncated ? "—" : value}</strong>
            <ArrowUpRight className="pg-metric-arrow" size={13} aria-hidden="true" />
          </Link>
        ))}
      </div>
      {records.error && <p role="alert" className="workspace-inline-error">{records.error}</p>}
    </section>
  );
}
