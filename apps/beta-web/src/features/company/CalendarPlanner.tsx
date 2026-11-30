import { useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent } from "react";
import { CalendarDays, CalendarPlus, Check, Columns2, Copy, Diamond, GripVertical, Inbox, Lock, Plus, Search, Trash2, Undo2, Unlock, X } from "lucide-react";
import { Link } from "react-router-dom";
import type { RecordOperation, RecordPatch, WorkspaceRecord } from "../../../../../shared/workspace";
import { FounderAvatar } from "../../components/ui/FounderAvatar";
import { MeetingTimes } from "../../components/ui/MeetingTimes";
import { NewTaskDialog } from "../workspace/NewTaskDialog";
import { useRecords } from "../workspace/RecordsContext";
import { newRecord } from "../workspace/columns";
import { TaskDatePicker } from "../workspace/TaskFormControls";
import { itemsForDay, type CalendarItem } from "./calendarModel";
import { CALENDARS, FOUNDERS, type CalendarKey } from "./types";
import "../../styles/calendar-planner.css";

export type PlannerMode = "week" | "month" | "timeline";
const MODES: ReadonlyArray<{ id: PlannerMode; label: string }> = [
  { id: "week", label: "Week" }, { id: "month", label: "Month" }, { id: "timeline", label: "Timeline" },
];
const DRAG_TYPE = "application/x-playground-task";
const labelDate = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-AU", { ...options, timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
const dateLabel = (date: string) => labelDate(date, { day: "numeric", month: "short", year: "numeric" });
const statusLabel = (task: WorkspaceRecord) => task.status === "Done" ? "Reopen task" : "Mark done";

function copyTask(task: WorkspaceRecord, plannedDate: string): RecordOperation {
  const { name, owner, category, notes, priority, deadline, workType, links } = task;
  return { kind: "task", op: "create", values: {
    name, owner, category, notes, priority, deadline, workType, links,
    status: "To do", plannedDate, planLocked: false,
  } };
}

type TaskAction = "date" | "clone" | "delete";
type PlannerProps = {
  mode: PlannerMode; onMode: (mode: PlannerMode) => void; dates: string[];
  date: string; today: string; timezone: string;
  items: CalendarItem[]; visible: CalendarKey[]; onOpenEvent: (item: CalendarItem) => void;
};

export function CalendarPlanner({ mode, onMode, dates, date, today, timezone, items, visible, onOpenEvent }: PlannerProps) {
  const { tasks, loading, error: recordsError, busy, editable, truncated, mutate, undo, canUndo, reload } = useRecords();
  const [poolOpen, setPoolOpen] = useState(false);
  const [columns, setColumns] = useState(2);
  const [query, setQuery] = useState("");
  const [poolQuery, setPoolQuery] = useState("");
  const [showDone, setShowDone] = useState(false);
  const [copyOnMove, setCopyOnMove] = useState(false);
  const [quickName, setQuickName] = useState("");
  const [quickDue, setQuickDue] = useState("");
  const [newDate, setNewDate] = useState<string | null>(null);
  const [operation, setOperation] = useState<{ action: TaskAction; taskId: string } | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [destination, setDestination] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const lock = useRef(false);
  const draggingId = useRef<string | null>(null);
  const canChange = editable && !busy;
  const planned = useMemo(() => {
    const byDate = new Map<string, WorkspaceRecord[]>();
    for (const task of tasks) {
      if (!task.plannedDate || !visible.includes(task.owner || "company")) continue;
      const onDate = byDate.get(task.plannedDate) ?? [];
      onDate.push(task);
      byDate.set(task.plannedDate, onDate);
    }
    return byDate;
  }, [tasks, visible]);
  const pool = tasks.filter((task) => !task.plannedDate && visible.includes(task.owner || "company") && (showDone || task.status !== "Done"));
  const matches = (task: WorkspaceRecord, search: string) =>
    `${task.name} ${task.category} ${task.notes} ${task.owner}`.toLowerCase().includes(search.trim().toLowerCase());
  const poolTasks = pool.filter((task) => matches(task, poolQuery));
  const actionTask = tasks.find((task) => task.id === operation?.taskId);
  const taskIds = useMemo(() => new Set(tasks.map((task) => task.id)), [tasks]);
  const firstDay = dates[0];
  const lastDay = dates[dates.length - 1];
  const period = mode === "month" || !firstDay || !lastDay
    ? labelDate(date, { month: "long", year: "numeric" })
    : `${firstDay.slice(0, 4) === lastDay.slice(0, 4) ? labelDate(firstDay, { day: "numeric", month: "short" }) : dateLabel(firstDay)} – ${dateLabel(lastDay)}`;

  async function save(operations: RecordOperation[], message?: string) {
    if (lock.current) throw new Error("A task change is already saving.");
    lock.current = true;
    setError("");
    setFeedback("");
    try {
      await mutate(operations);
      if (message) setFeedback(message);
    } finally {
      lock.current = false;
    }
  }
  async function update(task: WorkspaceRecord, values: RecordPatch, message: string) {
    await save([{ kind: "task", op: "update", id: task.id, version: task.version, values }], message);
  }
  async function move(task: WorkspaceRecord, next: string) {
    if (next === (task.plannedDate ?? "")) return;
    if (task.planLocked) throw new Error("Unlock the planned date before moving this task.");
    if (!task.plannedDate && next && copyOnMove) {
      await save([copyTask(task, next)], `Task copied to ${dateLabel(next)}. The original is still in the pool.`);
      return;
    }
    await update(task, { plannedDate: next }, next ? `Task planned for ${dateLabel(next)}.` : "Task returned to the pool.");
  }
  function report(failure: unknown) {
    setError(failure instanceof Error ? failure.message : "The task change could not be saved.");
  }
  async function quickAdd(event: FormEvent) {
    event.preventDefault();
    if (!canChange || !quickName.trim() || lock.current) return;
    try {
      await save([{ kind: "task", op: "create", values: { ...newRecord("task"), name: quickName.trim(), deadline: quickDue } }], "Task added to the pool.");
      setQuickName("");
      setQuickDue("");
    } catch (failure) { report(failure); }
  }
  function stopDrag() {
    draggingId.current = null;
    setDragging(null);
    setDestination(null);
  }
  function dragStart(event: DragEvent, task: WorkspaceRecord) {
    if (!canChange || task.planLocked) { event.preventDefault(); return; }
    draggingId.current = task.id;
    setDragging(task.id);
    event.dataTransfer.setData(DRAG_TYPE, task.id);
    event.dataTransfer.effectAllowed = copyOnMove && !task.plannedDate ? "copy" : "move";
  }
  function canDrop(target: string) {
    const task = tasks.find((entry) => entry.id === draggingId.current);
    return canChange && task && !task.planLocked && (task.plannedDate ?? "") !== target ? task : null;
  }
  function dropZone(target: string) {
    return {
      onDragOver: (event: DragEvent<HTMLElement>) => {
        const task = canDrop(target);
        if (!task || !event.dataTransfer.types.includes(DRAG_TYPE)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = copyOnMove && !task.plannedDate ? "copy" : "move";
        setDestination(target);
      },
      onDragLeave: (event: DragEvent<HTMLElement>) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
          setDestination((current) => current === target ? null : current);
        }
      },
      onDrop: (event: DragEvent<HTMLElement>) => {
        const task = canDrop(target);
        if (!task || event.dataTransfer.getData(DRAG_TYPE) !== task.id) return;
        event.preventDefault();
        stopDrag();
        void move(task, target).catch(report);
      },
    };
  }

  function taskCard(task: WorkspaceRecord) {
    return <article key={task.id} className={`pg-planner-task ${task.status === "Done" ? "is-done" : ""} ${dragging === task.id ? "is-dragging" : ""}`}
      draggable={canChange && !task.planLocked} onDragStart={(event) => dragStart(event, task)} onDragEnd={stopDrag}>
      <div className="pg-planner-task-heading">
        <button type="button" className="pg-planner-done" role="checkbox" aria-checked={task.status === "Done"} aria-label={`${statusLabel(task)}: ${task.name}`}
          disabled={!canChange} onClick={() => void update(task, { status: task.status === "Done" ? "To do" : "Done" }, task.status === "Done" ? "Task reopened." : "Task completed.").catch(report)}>
          {task.status === "Done" && <Check size={12} strokeWidth={3} />}
        </button>
        <Link to={`/tasks?record=${encodeURIComponent(task.id)}`} title={task.name}>{task.name}</Link>
        {task.planLocked ? <Lock size={13} aria-label="Date locked" /> : canChange && <GripVertical size={15} aria-hidden="true" className="pg-planner-grip" />}
      </div>
      <div className="pg-planner-task-meta">
        {task.owner && <span><FounderAvatar person={task.owner} size={18} decorative />{FOUNDERS.find((founder) => founder.id === task.owner)?.name}</span>}
        {task.deadline && <time dateTime={task.deadline}>Due {dateLabel(task.deadline)}</time>}
      </div>
      {editable && <div className="pg-planner-task-actions">
        <button type="button" className="pg-planner-move" disabled={!canChange || task.planLocked} title={task.planLocked ? "Unlock the date to move this task" : undefined}
          aria-label={`Move to date: ${task.name}`} onClick={() => setOperation({ action: "date", taskId: task.id })}><CalendarPlus size={14} /><span>{task.plannedDate ? "Move" : "Move to date"}</span></button>
        <div>
          {task.plannedDate && <button type="button" className="hq-icon-button" disabled={!canChange} aria-label={`${task.planLocked ? "Unlock" : "Lock"} date: ${task.name}`}
            title={task.planLocked ? "Unlock date" : "Lock date"} onClick={() => void update(task, { planLocked: !task.planLocked }, task.planLocked ? "Date unlocked." : "Date locked.").catch(report)}>{task.planLocked ? <Unlock size={14} /> : <Lock size={14} />}</button>}
          <button type="button" className="hq-icon-button" disabled={!canChange} aria-label={`Clone task: ${task.name}`} title="Clone task" onClick={() => setOperation({ action: "clone", taskId: task.id })}><Copy size={14} /></button>
          {!task.plannedDate && <button type="button" className="hq-icon-button" disabled={!canChange} aria-label={`Delete task: ${task.name}`} title="Delete task" onClick={() => setOperation({ action: "delete", taskId: task.id })}><Trash2 size={14} /></button>}
        </div>
      </div>}
    </article>;
  }

  return <div className="pg-planner-scroll">
    <section className="pg-planner" aria-label="Task planner" aria-busy={loading || busy}>
      <header className="pg-planner-toolbar">
        <div className="pg-planner-period">
          <span className="pg-planner-period-icon"><CalendarDays size={18} aria-hidden="true" /></span>
          <h2>{period}</h2>
        </div>
        <div className="pg-planner-toolbar-controls">
          <div className="hq-view-switch" role="group" aria-label="Planner layout">
            {MODES.map(({ id, label }) => <button type="button" key={id} aria-pressed={mode === id} onClick={() => onMode(id)}>{label}</button>)}
          </div>
          {mode === "week" && <div className="hq-view-switch pg-planner-columns" role="group" aria-label="Day columns"><Columns2 size={15} aria-hidden="true" />
            {[2, 3, 4].map((count) => <button type="button" key={count} aria-label={`${count} columns`} aria-pressed={columns === count} onClick={() => setColumns(count)}>{count}</button>)}
          </div>}
          <button type="button" className="hq-button pg-planner-pool-toggle" aria-expanded={poolOpen} aria-controls="calendar-task-pool" onClick={() => setPoolOpen(!poolOpen)}>
            <Inbox size={16} aria-hidden="true" />Task pool <span>{pool.length}</span>
          </button>
        </div>
      </header>
      <div className="pg-planner-filters">
        <label className="pg-planner-search"><Search size={16} /><span className="sr-only">Find planned tasks or events</span><input type="search" placeholder="Find a task or event…" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
        <label className="pg-planner-check"><input type="checkbox" checked={showDone} onChange={(event) => setShowDone(event.target.checked)} />Show completed</label>
        {canUndo && <button type="button" className="hq-button" disabled={!canChange} onClick={() => void undo().then(() => { setError(""); setFeedback("Last task change undone."); }).catch(report)}><Undo2 size={15} />Undo</button>}
      </div>
      <div className="pg-planner-feedback" aria-live="polite">{feedback}</div>
      {(error || recordsError) && <p className="hq-error pg-planner-error" role="alert">{error || recordsError} <button type="button" onClick={() => { setError(""); reload(); }}>Refresh tasks</button></p>}
      {loading && <p className="pg-planner-feedback">Loading tasks…</p>}
      {truncated && <p className="pg-planner-feedback">This workspace has more tasks than can be shown here.</p>}
      <div className={`pg-planner-layout ${poolOpen ? "has-pool" : ""}`}>
        <div className={`pg-planner-days is-${mode} has-${columns}-columns`}>
          {dates.map((day) => {
            const dayTasks = (planned.get(day) ?? []).filter((task) => (showDone || task.status !== "Done") && matches(task, query));
            const events = itemsForDay(items, day, timezone).filter((item) => !taskIds.has(item.id) && item.title.toLowerCase().includes(query.trim().toLowerCase()));
            const dayName = labelDate(day, { weekday: "long", month: "long", day: "numeric" });
            const isEmpty = events.length === 0 && dayTasks.length === 0;
            const showAddInBody = editable && isEmpty && !query.trim() && mode !== "month";
            return <section key={day} aria-label={dayName} className={`pg-planner-day ${day === today ? "is-today" : ""} ${destination === day ? "is-drop-target" : ""} ${mode === "month" && day.slice(0, 7) !== date.slice(0, 7) ? "is-outside" : ""}`} {...dropZone(day)}>
              <header>
                <h3><time dateTime={day} aria-current={day === today ? "date" : undefined}>{Number(day.slice(8))}</time>
                  <span>{labelDate(day, { weekday: mode === "month" ? "short" : "long" })}</span>
                </h3>
                {editable && !showAddInBody && <button type="button" className="hq-icon-button" disabled={!canChange} aria-label={`Add task on ${dayName}`} title="Add task" onClick={() => setNewDate(day)}><Plus size={16} aria-hidden="true" /></button>}
              </header>
              <div className="pg-planner-day-items">
                {events.map((item) => <button key={item.id} type="button" className="pg-planner-event" onClick={() => onOpenEvent(item)}>
                  <span className="pg-planner-event-icon">{item.deadline ? <Diamond size={14} aria-hidden="true" /> : <CalendarDays size={15} aria-hidden="true" />}</span>
                  <span className="pg-planner-event-copy">
                    <strong>{item.title}</strong>
                    <small>{CALENDARS.find((calendar) => calendar.id === item.calendarKey)?.name}{item.deadline ? " · Deadline" : item.allDay ? " · All day" : ""}</small>
                    {item.event && !item.allDay && <MeetingTimes startsAt={item.start} compact />}
                  </span>
                </button>)}
                {dayTasks.map(taskCard)}
                {isEmpty && <div className="pg-planner-empty-day">{showAddInBody
                  ? <button type="button" disabled={!canChange} aria-label={`Add task on ${dayName}`} onClick={() => setNewDate(day)}><Plus size={15} aria-hidden="true" />Add a task</button>
                  : <span>{query.trim() ? "No matches" : "Nothing planned"}</span>}</div>}
              </div>
            </section>;
          })}
        </div>
        {poolOpen && <aside id="calendar-task-pool" className={`pg-planner-pool ${destination === "" ? "is-drop-target" : ""}`} aria-labelledby="calendar-task-pool-title" {...dropZone("")}>
          <header><h2 id="calendar-task-pool-title"><Inbox size={19} />Task pool</h2><button type="button" className="hq-icon-button" aria-label="Close task pool" onClick={() => setPoolOpen(false)}><X size={17} /></button></header>
          {editable && <form className="pg-planner-quick" onSubmit={(event) => void quickAdd(event)}>
            <div><label className="sr-only" htmlFor="planner-quick-name">Task name</label><input id="planner-quick-name" placeholder="Add a task…" value={quickName} maxLength={200} required onChange={(event) => setQuickName(event.target.value)} />
              <button className="hq-button hq-primary" type="submit" disabled={!canChange || !quickName.trim()}><Plus size={14} />Add</button></div>
            <TaskDatePicker label="Due date (optional)" value={quickDue} timezone={timezone} onChange={setQuickDue} />
          </form>}
          <label className="pg-planner-search"><Search size={16} /><span className="sr-only">Find a task in the pool</span><input type="search" placeholder="Find a pool task…" value={poolQuery} onChange={(event) => setPoolQuery(event.target.value)} /></label>
          <div className="pg-planner-pool-meta"><span>{poolTasks.length} {poolTasks.length === 1 ? "task" : "tasks"}</span>{editable && <label className="pg-planner-check"><input type="checkbox" checked={copyOnMove} onChange={(event) => setCopyOnMove(event.target.checked)} />Copy on move</label>}</div>
          <div className="pg-planner-pool-list">{poolTasks.length ? poolTasks.map(taskCard) : <p>{poolQuery ? "No matching tasks." : "No unscheduled tasks."}</p>}</div>
        </aside>}
      </div>
    </section>
    {newDate !== null && <NewTaskDialog initialOwner="" initialCategory="Operations" plannedDate={newDate} onClose={() => setNewDate(null)}
      onCreate={(values) => save([{ kind: "task", op: "create", values: { ...values, plannedDate: newDate } }], `Task planned for ${dateLabel(newDate)}.`)} />}
    {operation && actionTask && <PlannerAction key={`${operation.action}:${actionTask.id}`} action={operation.action} task={actionTask} timezone={timezone}
      initialDate={actionTask.plannedDate || date} copyOnMove={copyOnMove} onClose={() => setOperation(null)} onSave={async (target) => {
        if (operation.action === "clone") {
          await save([copyTask(actionTask, target)], target ? `Task cloned to ${dateLabel(target)}.` : "Task cloned to the pool.");
        } else if (operation.action === "delete") {
          await save([{ kind: "task", op: "delete", id: actionTask.id, version: actionTask.version }], "Task deleted.");
        } else {
          await move(actionTask, target);
        }
      }} />}
  </div>;
}

function PlannerAction({ action, task, timezone, initialDate, copyOnMove, onClose, onSave }: {
  action: TaskAction; task: WorkspaceRecord; timezone: string; initialDate: string; copyOnMove: boolean;
  onClose: () => void; onSave: (date: string) => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [target, setTarget] = useState(initialDate);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const title = action === "clone" ? "Clone task" : action === "delete" ? "Delete task" : "Move to date";
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try { await onSave(target); onClose(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Could not save this task."); }
    finally { setBusy(false); }
  }
  return <dialog ref={dialog} className="hq-dialog pg-planner-dialog" aria-labelledby="planner-dialog-title" onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
    <form onSubmit={(event) => void submit(event)}>
      <header><h2 id="planner-dialog-title">{title}</h2><button type="button" className="hq-icon-button" aria-label="Close task action" disabled={busy} onClick={onClose}><X size={18} /></button></header>
      <p>{task.name}</p>
      {action !== "delete" && <fieldset disabled={busy}>
        <TaskDatePicker value={target} timezone={timezone} label="Planned date" clearable={false} onChange={setTarget} />
        {(action === "clone" || task.plannedDate) && <button type="button" className="hq-button" aria-pressed={!target} onClick={() => setTarget("")}><Inbox size={15} />Task pool</button>}
      </fieldset>}
      {action === "date" && !task.plannedDate && copyOnMove && <small>The original will stay in the task pool.</small>}
      {action === "delete" && <small>This also removes the record from Tasks. You can undo this change in Planner.</small>}
      {error && <p className="hq-error" role="alert">{error}</p>}
      <footer><button type="button" className="hq-button" disabled={busy} onClick={onClose}>Cancel</button>
        <button type="submit" className="hq-button hq-primary" disabled={busy || (action === "date" && target === (task.plannedDate ?? ""))}>
          {busy ? "Saving…" : action === "clone" ? "Clone task" : action === "delete" ? "Delete task" : target ? "Save planned date" : "Return to pool"}
        </button>
      </footer>
    </form>
  </dialog>;
}
