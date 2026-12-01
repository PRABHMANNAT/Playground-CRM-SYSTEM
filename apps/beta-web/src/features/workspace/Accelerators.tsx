import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, CalendarDays, Check, ChevronDown, ExternalLink, Plus, Search, X } from "lucide-react";
import {
  APPLICATION_CHECKLIST, APPLICATION_STAGES, PIPELINE_REGIONS,
  type PipelineApplication, type PipelineApplicationDraft, type PipelineChange,
} from "../../../../../shared/pipeline";
import { OWNERS } from "../../../../../shared/workspace";
import { FOUNDERS } from "../company/types";
import { acceleratorCatalog, CATALOG_CHECKED, programStatus } from "./acceleratorCatalog";

type Edit = { id?: string; draft: PipelineApplicationDraft };
const empty = (region: PipelineApplicationDraft["region"]): PipelineApplicationDraft => ({
  name: "", region, url: "", deadline: "", owner: "", stage: "Researching", notes: "", checklist: [],
});
const acceptingStatuses = new Set(["Open", "Rolling", "Late applications"]);
const applicationPriority = (status: string) => acceptingStatuses.has(status) ? 0 : status === "Upcoming" ? 1 : 2;

function formatDay(day: string) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
}

function ApplicationDialog({ edit, busy, onChange, onClose }: {
  edit: Edit;
  busy: boolean;
  onChange: (change: PipelineChange) => Promise<unknown>;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(edit.draft);
  const [error, setError] = useState("");
  const [remove, setRemove] = useState(false);
  useEffect(() => { dialog.current?.showModal(); }, []);
  function field<K extends keyof PipelineApplicationDraft>(key: K, value: PipelineApplicationDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }
  async function save(change: PipelineChange) {
    setError("");
    try { await onChange(change); onClose(); }
    catch (failure) { setError((failure as Error).message); }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    void save({ action: "saveApplication", id: edit.id, application: draft });
  }
  return <dialog className="workspace-dialog pg-pipeline-dialog" ref={dialog} aria-labelledby="pipeline-application-title" onCancel={(event) => {
    event.preventDefault();
    if (!busy) onClose();
  }}>
    <header><h2 id="pipeline-application-title">{edit.id ? "Edit application" : "Track an application"}</h2><button aria-label="Close application editor" type="button" disabled={busy} onClick={onClose}><X size={18} /></button></header>
    <form onSubmit={submit} className="pg-accelerator-form">
      <fieldset disabled={busy}>
        <label className="is-wide">Program<input required maxLength={160} value={draft.name} onChange={(event) => field("name", event.target.value)} /></label>
        <label>Region<select value={draft.region} onChange={(event) => field("region", event.target.value as PipelineApplicationDraft["region"])}>{PIPELINE_REGIONS.map((region) => <option key={region}>{region}</option>)}</select></label>
        <label>Application due date<input type="date" value={draft.deadline} onChange={(event) => field("deadline", event.target.value)} /></label>
        <label>Owner<select value={draft.owner} onChange={(event) => field("owner", event.target.value)}><option value="">Unassigned</option>{OWNERS.map((id) => <option key={id} value={id}>{FOUNDERS.find((founder) => founder.id === id)?.name ?? id}</option>)}</select></label>
        <label>Stage<select value={draft.stage} onChange={(event) => field("stage", event.target.value as PipelineApplicationDraft["stage"])}>{APPLICATION_STAGES.map((stage) => <option key={stage}>{stage}</option>)}</select></label>
        <label className="is-wide">Official form or program link<input type="url" value={draft.url} maxLength={1000} onChange={(event) => field("url", event.target.value)} placeholder="https://" /></label>
        <div className="is-wide pg-accelerator-checklist" role="group" aria-label="Preparation checklist">
          {APPLICATION_CHECKLIST.map(({ key, label }) => <label key={key}><input type="checkbox" checked={draft.checklist.includes(key)} onChange={(event) => field("checklist", event.target.checked ? [...draft.checklist, key] : draft.checklist.filter((item) => item !== key))} />{label}</label>)}
        </div>
        <label className="is-wide">Notes<textarea rows={3} maxLength={3000} value={draft.notes} onChange={(event) => field("notes", event.target.value)} /></label>
      </fieldset>
      {error && <p role="alert" className="hq-error">{error}</p>}
      <footer>
        {edit.id && <button type="button" className="workspace-button pg-accelerator-remove" disabled={busy} onClick={() => {
          if (remove) void save({ action: "removeApplication", id: edit.id! });
          else setRemove(true);
        }}>{remove ? "Confirm untrack" : "Untrack"}</button>}
        <button className="workspace-button" type="button" disabled={busy} onClick={onClose}>Cancel</button>
        <button className="workspace-button workspace-primary" type="submit" disabled={busy || !draft.name.trim()}>{busy ? "Saving…" : "Save application"}</button>
      </footer>
    </form>
  </dialog>;
}

export function Accelerators({ applications, canEdit, busy, today, onChange }: {
  applications: PipelineApplication[];
  canEdit: boolean;
  busy: boolean;
  today: string;
  onChange: (change: PipelineChange) => Promise<unknown>;
}) {
  const [view, setView] = useState<"find" | "tracked">("find");
  const [region, setRegion] = useState<"All regions" | PipelineApplicationDraft["region"]>("Australia");
  const [query, setQuery] = useState("");
  const [openOnly, setOpenOnly] = useState(false);
  const [expandedProgram, setExpandedProgram] = useState<string>();
  const [edit, setEdit] = useState<Edit>();
  const term = query.trim().toLowerCase();
  const inRegion = (value: string) => region === "All regions" || value === region;
  const shownPrograms = acceleratorCatalog
    .filter((program) => inRegion(program.region) &&
      [program.name, program.location, program.focus, program.funding, program.eligibility].some((value) => value.toLowerCase().includes(term)))
    .map((program) => ({ program, status: programStatus(program, today) }))
    .filter(({ status }) => !openOnly || acceptingStatuses.has(status))
    .sort((a, b) => applicationPriority(a.status) - applicationPriority(b.status) ||
      (acceptingStatuses.has(a.status) ? (a.program.deadline ?? "9999").localeCompare(b.program.deadline ?? "9999") : 0));
  const acceptingCount = shownPrograms.filter(({ status }) => acceptingStatuses.has(status)).length;
  const tracked = applications.filter((row) => row.name.toLowerCase().includes(term) && inRegion(row.region))
    .sort((a, b) => (a.deadline || "9999").localeCompare(b.deadline || "9999"));

  function editExisting(application: PipelineApplication) {
    const { id, ...draft } = application;
    setEdit({ id, draft });
  }

  return <div className="pg-accelerator-workspace">
    <header className="pg-accelerator-toolbar">
      <div className="workspace-view-switch" aria-label="Accelerator views">
        <button aria-pressed={view === "find"} onClick={() => setView("find")}>Find programs</button>
        <button aria-pressed={view === "tracked"} onClick={() => { setView("tracked"); setRegion("All regions"); }}>Tracked <small>{applications.length}</small></button>
      </div>
      <label className="workspace-search"><Search size={16} /><input aria-label="Search accelerators" placeholder="Search programs" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      <button className="workspace-button workspace-primary" disabled={!canEdit || busy} onClick={() => setEdit({ draft: empty(region === "All regions" ? "Australia" : region) })}><Plus size={15} /> Track a program</button>
    </header>
    <div className="pg-accelerator-filters">
      <label>Region<select value={region} onChange={(event) => setRegion(event.target.value as typeof region)}>{["All regions", ...PIPELINE_REGIONS].map((value) => <option key={value}>{value}</option>)}</select></label>
      {view === "find" && <>
        <label className="pg-accelerator-open"><input type="checkbox" checked={openOnly} onChange={(event) => setOpenOnly(event.target.checked)} /> Accepting applications</label>
        <a className="workspace-button pg-accelerator-search-web" target="_blank" rel="noreferrer" href={`https://www.google.com/search?q=${encodeURIComponent(`startup accelerator applications ${region === "All regions" ? "Australia US international" : region} ${today.slice(0, 4)} ${query}`)}`}>Search the web <ArrowUpRight size={14} /></a>
      </>}
    </div>
    {view === "find" ? <>
      <div className="pg-accelerator-meta">
        <p role="status"><strong>{shownPrograms.length} {shownPrograms.length === 1 ? "program" : "programs"}</strong> · {acceptingCount} accepting</p>
        <p>Sources checked {formatDay(CATALOG_CHECKED)}</p>
      </div>
      {shownPrograms.length ? <section className="pg-accelerator-catalog" aria-label="Compare accelerator programs">
        <div className="pg-accelerator-list-head" aria-hidden="true">
          <span>Program</span><span>Applications</span><span>Funding</span>
        </div>
        <ul className="pg-accelerator-list" role="list">
          {shownPrograms.map(({ program, status }) => {
            const saved = applications.find((item) => item.programId === program.id);
            const accepting = acceptingStatuses.has(status);
            const deadline = program.deadline && program.deadline >= today ? program.deadline : "";
            const expanded = expandedProgram === program.id;
            const detailsId = `accelerator-details-${program.id}`;

            return <li className="pg-accelerator-item" key={program.id}>
              <div className="pg-accelerator-list-row">
                <button type="button" className="pg-accelerator-program" aria-expanded={expanded} aria-controls={detailsId}
                  onClick={() => setExpandedProgram(expanded ? undefined : program.id)}>
                  <ChevronDown size={16} aria-hidden="true" />
                  <span><strong>{program.name}</strong><small>{program.location}</small></span>
                </button>
                <div className="pg-accelerator-application">
                  <span className={`pg-accelerator-state${accepting ? " is-open" : ""}`}>{status}</span>
                  {deadline && <small>Due <time dateTime={deadline}>{formatDay(deadline)}</time></small>}
                  {!deadline && program.starts && program.starts > today && <small>Starts <time dateTime={program.starts}>{formatDay(program.starts)}</time></small>}
                </div>
                <div className="pg-accelerator-funding"><span className="sr-only">Funding </span>{program.fundingSummary}</div>
                <div className="pg-accelerator-row-actions">
                  <button className="workspace-button" aria-label={`${saved ? "Edit tracked application for" : "Track"} ${program.name}`} disabled={!canEdit || busy} onClick={() => {
                    if (saved) editExisting(saved);
                    else setEdit({ draft: { ...empty(program.region), programId: program.id, name: program.name, url: program.source, deadline } });
                  }}>{saved ? <Check size={14} /> : <Plus size={14} />}{saved ? "Tracked" : "Track"}</button>
                </div>
              </div>
              <div className="pg-accelerator-details" id={detailsId} hidden={!expanded}>
                <p>{program.focus}</p>
                <dl>
                  <div><dt>Application timing</dt><dd>{program.timing}</dd></div>
                  <div><dt>Funding</dt><dd>{program.funding}</dd></div>
                  <div><dt>Eligibility</dt><dd>{program.eligibility}</dd></div>
                </dl>
                <div className="pg-accelerator-detail-links">
                  <a className="workspace-button" href={program.source} target="_blank" rel="noreferrer">Official page <ExternalLink size={13} /></a>
                  {program.terms && <a className="workspace-button" href={program.terms} target="_blank" rel="noreferrer">Program terms <ArrowUpRight size={13} /></a>}
                </div>
              </div>
            </li>;
          })}
        </ul>
      </section> : <p className="pg-accelerator-empty">No programs match these filters.</p>}
    </> : <section className="pg-accelerator-tracked" aria-label="Tracked applications">
      {tracked.map((application) => {
        const owner = FOUNDERS.find((founder) => founder.id === application.owner)?.name ?? "Unassigned";
        return <article className="pg-accelerator-tracked-row" key={application.id}>
          <div><h2>{application.name}</h2><p>{application.region} · {owner}</p></div>
          <span className="pg-accelerator-stage">{application.stage}</span>
          <p className="pg-accelerator-date"><CalendarDays size={15} />{application.deadline ? formatDay(application.deadline) : "No due date"}</p>
          <span>{application.checklist.length}/{APPLICATION_CHECKLIST.length} prepared</span>
          <div className="pg-accelerator-tracked-actions">
            {application.url && <a href={application.url} className="workspace-button" target="_blank" rel="noreferrer">Open form <ArrowUpRight size={14} /></a>}
            <button type="button" className="workspace-button" disabled={!canEdit || busy} onClick={() => editExisting(application)}>Edit</button>
          </div>
          {application.notes && <p className="pg-accelerator-tracked-notes">{application.notes}</p>}
        </article>;
      })}
      {!tracked.length && <p className="pg-accelerator-empty">{applications.length ? "No tracked applications match these filters." : "Track a program to assign an owner and prepare the application."}</p>}
    </section>}
    {edit && <ApplicationDialog edit={edit} busy={busy} onClose={() => setEdit(undefined)} onChange={async (change) => {
      await onChange(change);
      setView("tracked"); setRegion("All regions"); setQuery("");
    }} />}
  </div>;
}
