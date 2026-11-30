import { Suspense, lazy, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Columns3, Table2, Search, Plus, Upload, Download, Undo2, Trash2, Sparkles, RefreshCw, X, Rocket, Settings2 } from "lucide-react";
import { taskDeadlineUrgency } from "../../../../shared/task-deadline";
import { TaskDeadlineBadge } from "../features/workspace/TaskDeadlineBadge";
import { PipelineToolbar } from "../features/workspace/PipelineToolbar";
import { PipelineCategoriesDialog } from "../features/workspace/PipelineCategoriesDialog";
import { usePipelineSettings } from "../features/workspace/usePipelineSettings";
import "../features/workspace/pipeline-applications.css";
import { Spreadsheet } from "../features/workspace/Spreadsheet";
import { RecordDetail } from "../features/workspace/RecordDetail";
import "../features/workspace/task-ui.css";
import { NewTaskDialog } from "../features/workspace/NewTaskDialog";
import { FounderAvatar } from "../components/ui/FounderAvatar";
import { useRecords } from "../features/workspace/RecordsContext";
import { useAuth } from "../context/AuthContext";
import { useCompany } from "../features/company/CompanyContext";
import { PIPELINE_COLUMNS, TASK_COLUMNS, fieldValue, optionLabel, parseCell, newRecord } from "../features/workspace/columns";
import { useCopilotStore } from "../features/copilot/store";
import { duplicateGroups, RELATIONSHIP_STATUSES, TASK_STATUSES, TASK_CATEGORIES, WORK_TYPES, OWNERS, type RecordKind, type RecordOperation, type RecordPatch, type WorkspaceRecord } from "../../../../shared/workspace";
import { ACCELERATOR_TAB, DEFAULT_PIPELINE_CATEGORIES } from "../../../../shared/pipeline";
import { parseDelimited, encodeDelimited } from "../../../../shared/spreadsheet";
import { dateParts, addDays } from "../../../../shared/calendar";
const Accelerators = lazy(() => import("../features/workspace/Accelerators").then((module) => ({ default: module.Accelerators })));
export function RecordsPage({ kind }: { kind: RecordKind }) {
  const { user } = useAuth();
  const pipeline = kind === "relationship"; const store = useRecords(); const { preview, timezone, projectId } = useCompany();
  const [params, setParams] = useSearchParams(); const [view, setView] = useState<"sheet" | "board">(params.get("view") === "board" ? "board" : "sheet");
  const [owner, setOwner] = useState(params.get("owner") ?? ""); const [category, setCategory] = useState(params.get("category") ?? ""); const [status, setStatus] = useState(params.get("status") ?? "");
  const [query, setQuery] = useState(params.get("q") ?? ""); const deferredQuery = useDeferredValue(query); const [deadline, setDeadline] = useState(params.get("deadline") ?? ""); const [workType, setWorkType] = useState(params.get("workType") ?? "");
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const pipelineSettings = usePipelineSettings(pipeline ? projectId : "", preview);
  const categories = pipelineSettings.settings?.categories ?? DEFAULT_PIPELINE_CATEGORIES;
  const acceleratorView = pipeline && category === ACCELERATOR_TAB;
  const categoriesEditable = store.editable && Boolean(pipelineSettings.settings);
  const remembered = useRef(useCopilotStore.getState().context);
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [taskScope, setTaskScope] = useState<"all" | "mine" | "assigned">(() => params.get("scope") === "mine" ? "mine" : params.get("scope") === "assigned" ? "assigned" : "all");
  const actorOwner = OWNERS.find((member) => member === user?.founderId || member === store.taskActor.id || member === store.taskActor.name.toLowerCase()) ?? "";
  const [sort, setSort] = useState({ key: params.get("sort") ?? "createdAt", desc: params.get("order") === "desc" }); const [selected, setSelected] = useState(new Set<string>(remembered.current.page === (pipeline ? "pipeline" : "tasks") ? remembered.current.selection?.ids : [])); const [selection, setSelection] = useState<{ ids: string[]; columns: string[] }>(remembered.current.page === (pipeline ? "pipeline" : "tasks") && remembered.current.selection ? remembered.current.selection : { ids: [], columns: [] });
  const [error, setError] = useState(""); const [bulkField, setBulkField] = useState("status"); const [bulkValue, setBulkValue] = useState(""); const [deleteOpen, setDeleteOpen] = useState(false);
  const [importRows, setImportRows] = useState<RecordPatch[] | null>(null); const file = useRef<HTMLInputElement>(null); const importDialog = useRef<HTMLDialogElement>(null); const deleteDialog = useRef<HTMLDialogElement>(null);
  const all = pipeline ? store.relationships : store.tasks;
  const columns = useMemo(() => pipeline ? PIPELINE_COLUMNS.map((column) => column.key === "category" ? {
    ...column,
    options: categories.filter((item) => !item.archived).map((item) => item.key),
    optionLabels: Object.fromEntries(categories.map((item) => [item.key, item.label])),
  } : column) : TASK_COLUMNS, [pipeline, categories]);
  const statuses = pipeline ? RELATIONSHIP_STATUSES : TASK_STATUSES;
  const activeCategories = useMemo(() => categories.filter((item) => !item.archived), [categories]);
  useEffect(() => {
    if (pipeline && pipelineSettings.settings && category && !acceleratorView && !activeCategories.some((item) => item.key === category)) setCategory("");
  }, [pipeline, pipelineSettings.settings, category, acceleratorView, activeCategories]);
  const [deadlineNow, setDeadlineNow] = useState(Date.now);
  useEffect(() => {
    if (pipeline) return;
    const refreshDeadlineClock = () => setDeadlineNow(Date.now());
    refreshDeadlineClock();
    const timer = window.setInterval(refreshDeadlineClock, 60000);
    window.addEventListener('focus', refreshDeadlineClock);
    document.addEventListener('visibilitychange', refreshDeadlineClock);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refreshDeadlineClock); document.removeEventListener('visibilitychange', refreshDeadlineClock); };
  }, [pipeline]);
  const deadlineUrgencies = useMemo(() => new Map(pipeline ? [] : all.map((row) => [row.id, taskDeadlineUrgency(row, timezone, deadlineNow)])), [all, pipeline, timezone, deadlineNow]);
  const today = dateParts(new Date(deadlineNow), timezone).date;
  const rows = useMemo(() => all.filter((row) => {
    const due = pipeline ? row.followUpDate : row.deadline;
    return (pipeline || taskScope === "all" ? !owner || row.owner === owner : taskScope === "mine" ? !!actorOwner && row.owner === actorOwner : row.assignment?.assignedBy?.id === store.taskActor.id) && (!category || row.category === category) && (!workType || row.workType === workType) && (!status || row.status === status) && (!deferredQuery || columns.some((c) => optionLabel(c, fieldValue(row, c.key)).toLowerCase().includes(deferredQuery.toLowerCase()))) && (!deadline || !!due && (pipeline ? !["Converted", "Archived / lost"].includes(row.status) : row.status !== "Done") && (deadline === "overdue" ? due < today : deadline === "today" ? due === today : due >= today && due <= addDays(today, 7)));
  }).sort((a, b) => {
    const aValue = sort.key === "assignedBy" ? a.assignment?.assignedBy?.name ?? "" : String(a[sort.key as keyof WorkspaceRecord] ?? ""); const bValue = sort.key === "assignedBy" ? b.assignment?.assignedBy?.name ?? "" : String(b[sort.key as keyof WorkspaceRecord] ?? "");
    const priorityOrder: Record<string, number> = { Urgent: 0, High: 1, Medium: 2, Low: 3 }; const comparison = sort.key === "priority" ? (priorityOrder[aValue] ?? 4) - (priorityOrder[bValue] ?? 4) : aValue.localeCompare(bValue, undefined, { numeric: true });
    return comparison * (sort.desc ? -1 : 1);
  }), [all, owner, category, status, deferredQuery, deadline, workType, today, sort, pipeline, columns, taskScope, actorOwner, store.taskActor.id]);
  const duplicates = useMemo(() => new Set(duplicateGroups(store.relationships).flat()), [store.relationships]);
  const visibleSelected = useMemo(() => new Set(rows.filter((r) => selected.has(r.id)).map((r) => r.id)), [rows, selected]);
  const detail = acceleratorView ? undefined : all.find((r) => r.id === params.get("record"));
  const updateContext = useCallback((ids: string[], cols: string[]) => setSelection((old) => old.ids.join() === ids.join() && old.columns.join() === cols.join() ? old : { ids, columns: cols }), []);
  useEffect(() => { useCopilotStore.getState().setContext({ page: pipeline ? "pipeline" : "tasks", filters: { owner, category, status, query: deferredQuery, deadline, workType }, selection: { kind, ids: selection.ids.length ? selection.ids.slice(0, 200) : detail ? [detail.id] : [], columns: selection.columns } }); }, [pipeline, kind, owner, category, status, deferredQuery, deadline, workType, selection, detail?.id]);
  useEffect(() => { setParams((p) => { for (const [key, value] of Object.entries({ owner, category, status, deadline, workType, q: deferredQuery, view: view === "board" ? "board" : "", sort: sort.key === "createdAt" ? "" : sort.key, order: sort.desc ? "desc" : "" })) { if (value) p.set(key, value); else p.delete(key); } if (!pipeline && taskScope !== "all") p.set("scope", taskScope); else p.delete("scope"); return p; }, { replace: true }); }, [owner, category, status, deadline, workType, deferredQuery, view, sort, setParams, pipeline, taskScope]);
  useEffect(() => { if (importRows) importDialog.current?.showModal(); else importDialog.current?.close(); }, [importRows]);
  useEffect(() => { if (deleteOpen) deleteDialog.current?.showModal(); else deleteDialog.current?.close(); }, [deleteOpen]);
  function open(id: string) { setParams((p) => { p.set("record", id); return p; }); }
  async function change(ops: RecordOperation[]) { setError(""); try { return await store.mutate(ops); } catch (e) { setError(e instanceof Error ? e.message : "Could not save"); throw e; } }
  async function add() { if (!pipeline) { setNewTaskOpen(true); return; } try { const result = await change([{ kind, op: "create", values: { ...newRecord(kind), ...(owner ? { owner: owner as WorkspaceRecord["owner"] } : {}), category: category || (activeCategories.find((item) => item.key === "Customer") ?? activeCategories[0]).key } }]); open(result.records[0].record.id); } catch { /* visible error */ } }
  async function createTask(values: RecordPatch) { const result = await change([{ kind: "task", op: "create", values }]); setTaskScope("all"); setOwner(""); setCategory(""); setStatus(""); setWorkType(""); setDeadline(""); setQuery(""); open(result.records[0].record.id); }
  async function bulk(remove = false) {
    try {
      const ops = rows.filter((r) => visibleSelected.has(r.id)).map((r): RecordOperation => ({ kind, op: remove ? "delete" : "update", id: r.id, version: r.version, ...(remove ? {} : { values: { [bulkField]: parseCell(columns.find((c) => c.key === bulkField)!, bulkValue) } }) }));
      if (ops.length > 200) throw new Error("Select at most 200 records per batch."); if (ops.length) await change(ops); setSelected(new Set()); setDeleteOpen(false); setBulkValue("");
    } catch (e) { setError((e as Error).message); }
  }
  async function importFile(input: File) {
    try {
      if (input.size > 2_000_000) throw new Error("Choose a CSV smaller than 2 MB.");
      const table = parseDelimited(await input.text()); const headers = table.shift()?.map((s) => s.trim().toLowerCase()) ?? [];
      const mapped = headers.map((h) => columns.find((c) => !c.readOnly && (c.label.toLowerCase() === h || c.key.toLowerCase() === h || c.key === "name" && h === "name")));
      if (!mapped.some((c) => c?.key === "name")) throw new Error(`Your CSV needs a ${pipeline ? "Name" : "Task"} column.`);
      if (new Set(mapped.filter(Boolean).map((c) => c!.key)).size !== mapped.filter(Boolean).length) throw new Error("The CSV has duplicate column headers.");
      const parsed = table.filter((r) => r.some((v) => v.trim())).map((cells, index) => {
        if (!cells[mapped.findIndex((c) => c?.key === "name")]?.trim()) throw new Error(`Row ${index + 2}: a name is required.`);
        const values = { ...newRecord(kind), ...(pipeline ? { category: category || (activeCategories.find((item) => item.key === "Customer") ?? activeCategories[0]).key } : {}) };
        cells.forEach((value, i) => { const column = mapped[i]; if (column) { try { (values as Record<string, unknown>)[column.key] = parseCell(column, value); } catch (e) { throw new Error(`Row ${index + 2}: ${(e as Error).message}`); } } });
        return values;
      });
      if (!parsed.length || parsed.length > 200) throw new Error("Import between 1 and 200 rows at a time."); setImportRows(parsed); setError("");
    } catch (e) { setError((e as Error).message); }
  }
  function exportCsv() {
    const exported = visibleSelected.size ? rows.filter((r) => visibleSelected.has(r.id)) : rows;
    const csv = encodeDelimited([columns.map((c) => c.label), ...exported.map((row) => columns.map((c) => optionLabel(c, fieldValue(row, c.key))))]);
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" })); const anchor = document.createElement("a"); anchor.href = url; anchor.download = `playground-${pipeline ? "pipeline" : "tasks"}-${today}.csv`; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <div className={`workspace-records-layout ${!pipeline ? "pg-tasks-page" : ""}`}><section className="workspace-records">
    <header className="workspace-page-header"><div className="workspace-title-line"><div><h1>{pipeline ? "Pipeline" : "Tasks"}</h1></div><div className="pg-task-header-actions">{!pipeline && <span className="pg-task-preview-member"><FounderAvatar person={store.taskActor.id} size={25} decorative /><span>{store.taskActor.name}</span></span>}{!acceleratorView && <button className="workspace-button workspace-primary" disabled={!store.editable || store.busy} onClick={() => void add()}><Plus size={14} />{pipeline ? "New relationship" : "New task"}</button>}</div></div></header>
    {!pipeline && <nav className="pg-task-scopes" aria-label="Task assignment views">{([{ id: "all", label: "All tasks", count: store.tasks.length }, { id: "mine", label: "Assigned to me", count: store.tasks.filter((task) => !!actorOwner && task.owner === actorOwner).length }, { id: "assigned", label: "Assigned by me", count: store.tasks.filter((task) => task.assignment?.assignedBy?.id === store.taskActor.id).length }] as const).map((scope) => <button key={scope.id} aria-pressed={taskScope === scope.id} onClick={() => { setTaskScope(scope.id); setOwner(""); }}>{scope.label}<span>{scope.count}</span></button>)}</nav>}
    {pipeline && <div className="pg-pipeline-categories">
      <nav className="workspace-category-tabs" aria-label="Relationship categories">
        <button aria-current={!category ? "page" : undefined} onClick={() => setCategory("")}>All <small>{all.length}</small></button>
        {activeCategories.map((item) => <button key={item.key} aria-current={category === item.key ? "page" : undefined} onClick={() => setCategory(item.key)}>{item.label}</button>)}
        <button aria-current={acceleratorView ? "page" : undefined} onClick={() => { setCategory(ACCELERATOR_TAB); setParams((current) => { const next = new URLSearchParams(current); next.delete("record"); return next; }); }}><Rocket size={15} /> Accelerators</button>
      </nav>
      <button className="workspace-button" disabled={!categoriesEditable} onClick={() => setCategoriesOpen(true)} aria-label="Manage categories"><Settings2 size={15} /> <span>Categories</span></button>
    </div>}
    {pipelineSettings.error && <div role="alert" className="workspace-inline-error">{pipelineSettings.error}<button onClick={pipelineSettings.reload}>Reload Pipeline</button></div>}
    {acceleratorView ? <Suspense fallback={<p role="status">Loading accelerators…</p>}><Accelerators key={projectId} applications={pipelineSettings.settings?.applications ?? []} canEdit={categoriesEditable} busy={pipelineSettings.busy} today={today} onChange={pipelineSettings.mutate} /></Suspense> : <>
    {pipeline ? <PipelineToolbar view={view} onView={setView} owner={owner} onOwner={setOwner} status={status} onStatus={setStatus} deadline={deadline} onDeadline={setDeadline} query={query} onQuery={setQuery} hasFilters={Boolean(owner || status || deadline || category || query)} onReset={() => { setOwner(""); setStatus(""); setDeadline(""); setCategory(""); setQuery(""); }} canUndo={store.canUndo} editable={store.editable} busy={store.busy} loading={store.loading} onUndo={() => void store.undo().catch((e) => setError(e.message))} onImport={() => file.current?.click()} onExport={exportCsv} onRefresh={store.reload} /> : (
    <div className="workspace-toolbar"><div className="workspace-view-switch" aria-label="Record view"><button aria-label="Table view" aria-pressed={view === "sheet"} onClick={() => setView("sheet")}><Table2 size={14} /><span>Table</span></button><button aria-label="Board view" aria-pressed={view === "board"} onClick={() => setView("board")}><Columns3 size={14} /><span>Board</span></button></div><span className="workspace-toolbar-divider" /><select aria-label="Filter by founder" disabled={!pipeline && taskScope !== "all"} value={owner} onChange={(e) => setOwner(e.target.value)}><option value="">Everyone</option>{OWNERS.map((o) => <option key={o} value={o}>{o[0].toUpperCase() + o.slice(1)}</option>)}</select>{!pipeline && <select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">All categories</option>{TASK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>}{!pipeline && <select aria-label="Filter by work type" value={workType} onChange={(e) => setWorkType(e.target.value)}><option value="">All work types</option>{WORK_TYPES.map((c) => <option key={c}>{c}</option>)}</select>}<select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{statuses.map((s) => <option key={s}>{s}</option>)}</select><select aria-label="Filter by deadline" value={deadline} onChange={(e) => setDeadline(e.target.value)}><option value="">{pipeline ? "Follow-ups" : "Deadlines"}</option><option value="overdue">Overdue</option><option value="today">Today</option><option value="week">Next 7 days</option></select><div className="workspace-search"><Search size={14} /><input aria-label={`Search ${pipeline ? "pipeline" : "tasks"}`} placeholder="Search…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
      <div className="workspace-toolbar-actions"><button title="Undo last saved batch" aria-label="Undo last saved batch" disabled={!store.canUndo || store.busy} onClick={() => void store.undo().catch((e) => setError(e.message))}><Undo2 size={15} /></button><button title="Import CSV" aria-label="Import CSV" disabled={!store.editable || store.busy} onClick={() => file.current?.click()}><Upload size={15} /></button><button title="Export visible or selected rows to CSV" aria-label="Export CSV" onClick={exportCsv}><Download size={15} /></button><button title="Refresh shared records" aria-label="Refresh records" disabled={store.busy} onClick={store.reload}><RefreshCw size={14} className={store.loading ? "animate-spin" : ""} /></button></div>
    </div>
    )}
    <input ref={file} type="file" accept=".csv,text/csv" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void importFile(f); e.target.value = ""; }} />
    {(pipeline || preview || !store.editable || store.loading || store.saveStatus) && <div className="workspace-table-status"><span>{preview ? "Local preview · Changes stay in this browser" : store.editable ? pipeline ? "Shared with all founders" : "" : "Read-only · A workspace manager can edit"}</span><span aria-live="polite">{store.loading ? "Loading records…" : store.saveStatus || ""}</span></div>}
    {(error || store.error) && <div role="alert" className="workspace-inline-error">{error || store.error}<button onClick={() => { setError(""); store.reload(); }}>Reload records</button></div>}
    {store.truncated && <div role="alert" className="workspace-inline-error">Only the first 10,000 records per table are loaded. Counts and exports on this page cover those loaded records.</div>}
    {visibleSelected.size > 0 && <div className="workspace-bulk"><strong>{visibleSelected.size} selected</strong><button className="workspace-button" disabled={visibleSelected.size > 200} title={visibleSelected.size > 200 ? "Select up to 200 records for Socrates" : undefined} onClick={() => useCopilotStore.getState().ask(pipeline ? "Analyse these selected relationships and suggest the next actions. Propose any edits for my approval." : "Review these selected tasks, identify blockers and propose priorities for my approval.")}><Sparkles size={13} />Ask Socrates</button><select aria-label="Bulk edit field" value={bulkField} onChange={(e) => { setBulkField(e.target.value); setBulkValue(""); }}>{columns.filter((c) => c.type === "select" || c.type === "date").map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select>{columns.find((c) => c.key === bulkField)?.type === "date" ? <input aria-label="Bulk date" type="date" value={bulkValue} onChange={(e) => setBulkValue(e.target.value)} /> : <select aria-label="Bulk edit value" value={bulkValue} onChange={(e) => setBulkValue(e.target.value)}><option value="">{bulkField === "owner" ? "Unassigned" : "Choose value…"}</option>{columns.find((c) => c.key === bulkField)?.options?.filter(Boolean).map((o) => <option key={o} value={o}>{optionLabel(columns.find((c) => c.key === bulkField)!, o)}</option>)}</select>}<button disabled={!store.editable || store.busy || !bulkValue && !["owner", "deadline", "followUpDate", "lastContacted"].includes(bulkField)} onClick={() => void bulk()}>Apply</button><button aria-label="Delete selected rows" disabled={!store.editable || store.busy} onClick={() => setDeleteOpen(true)}><Trash2 size={14} /></button><button aria-label="Clear row selection" onClick={() => setSelected(new Set())}><X size={14} /></button></div>}
    {view === "sheet" ? <Spreadsheet key={kind} kind={kind} deadlineUrgencies={deadlineUrgencies} rows={rows} columns={columns} initialColumns={selection.columns} editable={store.editable && !store.busy} selected={visibleSelected} onSelected={setSelected} onContext={updateContext} onOpen={open} onChange={change} sort={sort} onSort={(key) => setSort((s) => ({ key, desc: s.key === key ? !s.desc : false }))} duplicates={pipeline ? duplicates : new Set()} /> : <div className="workspace-board">{(pipeline && status !== "Archived / lost" ? RELATIONSHIP_STATUSES.slice(0, 4) : statuses).map((stage) => <section key={stage} className="workspace-stage" onDragOver={(e) => { if (store.editable) e.preventDefault(); }} onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/playground-record"); const row = all.find((r) => r.id === id); if (row && store.editable && row.status !== stage) void change([{ kind, op: "update", id, version: row.version, values: { status: stage } }]).catch(() => {}); }}><header><span className="workspace-status" data-status={stage}>{stage}</span><small>{rows.filter((r) => r.status === stage).length}</small></header>{rows.filter((r) => r.status === stage).map((row) => <article className="workspace-board-card" data-deadline-urgency={deadlineUrgencies.get(row.id) ?? undefined} key={row.id} draggable={store.editable} onDragStart={(e) => e.dataTransfer.setData("text/playground-record", row.id)}><div className="workspace-board-card-top"><input type="checkbox" aria-label={`Select ${row.name}`} checked={visibleSelected.has(row.id)} onChange={(e) => { const s = new Set(selected); if (e.target.checked) s.add(row.id); else s.delete(row.id); setSelected(s); updateContext([...s], []); }} /><button onClick={() => open(row.id)}>{row.name}</button></div>{!pipeline && <TaskDeadlineBadge urgency={deadlineUrgencies.get(row.id) ?? null} />}<p>{pipeline ? row.company || row.nextAction : row.notes}</p>{!pipeline && <div className="pg-task-board-assigner"><span>Assigned by</span>{row.assignment?.assignedBy && <FounderAvatar person={row.assignment.assignedBy.id} size={18} decorative />}<strong>{row.assignment?.assignedBy?.name ?? "Not recorded"}</strong></div>}<footer><span>{row.owner ? row.owner[0].toUpperCase() + row.owner.slice(1) : "Unassigned"}</span><span>{pipeline ? row.followUpDate : row.deadline}</span></footer><select aria-label={`Move ${row.name}`} value={row.status} disabled={!store.editable || store.busy} onChange={(e) => void change([{ kind, op: "update", id: row.id, version: row.version, values: { status: e.target.value } }]).catch(() => {})}>{statuses.map((s) => <option key={s}>{s}</option>)}</select></article>)}{!rows.some((r) => r.status === stage) && <p className="workspace-stage-empty">Drop a {pipeline ? "relationship" : "task"} here</p>}</section>)}</div>}
    {pipeline && duplicates.size > 0 && <div className="workspace-duplicates-note">{duplicates.size} records may be duplicates. Matching contact details or name + company are flagged for review.</div>}
    </>}
    {categoriesOpen && pipelineSettings.settings && <PipelineCategoriesDialog categories={pipelineSettings.settings.categories} busy={pipelineSettings.busy} onChange={pipelineSettings.mutate} onClose={() => setCategoriesOpen(false)} />}
    <dialog ref={importDialog} className="workspace-dialog" onCancel={() => setImportRows(null)}><header><h2>Review CSV import</h2><button aria-label="Cancel import" onClick={() => setImportRows(null)}><X size={18} /></button></header><p>{importRows?.length} new {pipeline ? "relationships" : "tasks"}. Existing records will remain. Review possible duplicates after import.</p><div className="workspace-import-preview">{importRows?.slice(0, 20).map((row, i) => <div key={i}><strong>{row.name}</strong><span>{pipeline ? row.company : row.category}</span><small>{row.owner || "Unassigned"} · {row.status}</small></div>)}</div>{(importRows?.length ?? 0) > 20 && <p>Showing the first 20 rows.</p>}<footer><button className="workspace-button" onClick={() => setImportRows(null)}>Cancel</button><button className="workspace-button workspace-primary" disabled={store.busy} onClick={() => { if (importRows) void change(importRows.map((values) => ({ kind, op: "create", values }))).then(() => setImportRows(null)).catch(() => {}); }}>Import {importRows?.length} rows</button></footer>{error && <p role="alert">{error}</p>}</dialog>
    <dialog ref={deleteDialog} className="workspace-dialog" onCancel={() => setDeleteOpen(false)}><h2>Remove {visibleSelected.size} records?</h2><p>Records leave the shared table. You can undo this batch until you make another change.</p><footer><button className="workspace-button" onClick={() => setDeleteOpen(false)}>Cancel</button><button className="workspace-button workspace-primary" disabled={store.busy} onClick={() => void bulk(true)}>Remove records</button></footer>{error && <p role="alert">{error}</p>}</dialog>
  </section>{detail && <RecordDetail key={`${kind}:${detail.id}`} kind={kind} record={detail} columns={columns} onClose={() => setParams((p) => { p.delete("record"); return p; })} />}{newTaskOpen && <NewTaskDialog initialOwner={OWNERS.find((member) => member === owner) ?? actorOwner} initialCategory={category} onClose={() => setNewTaskOpen(false)} onCreate={createTask} />}</div>;
}
