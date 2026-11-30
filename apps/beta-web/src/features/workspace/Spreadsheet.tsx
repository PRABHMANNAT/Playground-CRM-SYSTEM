import { useEffect, useRef, useState, useMemo, type KeyboardEvent } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ExternalLink, ListTodo } from "lucide-react";
import type { RecordKind, RecordOperation, WorkspaceRecord } from "../../../../../shared/workspace";
import { encodeDelimited, parseDelimited } from "../../../../../shared/spreadsheet";
import { fieldValue, newRecord, optionLabel, parseCell, type Column } from "./columns";
import { FounderAvatar } from "../../components/ui/FounderAvatar";
import type { TaskDeadlineUrgency } from "../../../../../shared/task-deadline";
import { TaskDeadlineBadge } from "./TaskDeadlineBadge";

type Cell = { row: number; col: number };
type Props = { deadlineUrgencies?: Map<string, TaskDeadlineUrgency>; kind: RecordKind; rows: WorkspaceRecord[]; columns: Column[]; initialColumns: string[]; editable: boolean; selected: Set<string>; onSelected: (s: Set<string>) => void; onContext: (ids: string[], columns: string[]) => void; onOpen: (id: string) => void; onChange: (ops: RecordOperation[]) => Promise<unknown>; sort: { key: string; desc: boolean }; onSort: (key: string) => void; duplicates: Set<string> };
export function Spreadsheet({ deadlineUrgencies, kind, rows, columns, initialColumns, editable, selected, onSelected, onContext, onOpen, onChange, sort, onSort, duplicates }: Props) {
  const root = useRef<HTMLDivElement>(null); const [widths, setWidths] = useState<Record<string, number>>({});
  const [active, setActive] = useState<Cell>({ row: 0, col: 0 }); const [anchor, setAnchor] = useState<Cell | null>(null);
  const [columnSelection, setColumnSelection] = useState<string[]>(initialColumns);
  const [editing, setEditing] = useState<{ id: string; col: number; value: string } | null>(null);
  const editingRef = useRef(editing); editingRef.current = editing;
  const [error, setError] = useState(""); const [saving, setSaving] = useState(false);
  const [scroll, setScroll] = useState({ top: 0, height: 600 }); const input = useRef<HTMLInputElement | HTMLSelectElement | null>(null);
  const [horizontal, setHorizontal] = useState({ left: 0, width: 0, viewport: 0 });
  const measureColumns = () => { const target = root.current; if (target) setHorizontal({ left: target.scrollLeft, width: target.scrollWidth, viewport: target.clientWidth }); };
  useEffect(measureColumns, [widths, columns]);
  const rowHeight = 48; const start = Math.max(0, Math.floor((scroll.top - 43) / rowHeight) - 8); const end = Math.min(rows.length, start + Math.ceil(scroll.height / rowHeight) + 18);
  const grid = `42px ${columns.map((c) => `${widths[c.key] ?? c.width}px`).join(" ")}`;
  const range = { r1: Math.min(active.row, anchor?.row ?? active.row), r2: Math.max(active.row, anchor?.row ?? active.row), c1: Math.min(active.col, anchor?.col ?? active.col), c2: Math.max(active.col, anchor?.col ?? active.col) };
  const rowSignature = useMemo(() => rows.map((r) => r.id).join(","), [rows]);
  useEffect(() => { setActive({ row: 0, col: 0 }); setAnchor(null); if (!rows.length && root.current) { root.current.scrollTop = 0; root.current.scrollLeft = 0; measureColumns(); } }, [rowSignature]);
  useEffect(() => {
    const target = root.current; if (!target) return;
    const observer = new ResizeObserver(() => { setScroll((s) => ({ ...s, height: target.clientHeight })); measureColumns(); }); observer.observe(target); return () => observer.disconnect();
  }, []);
  useEffect(() => { input.current?.focus(); if (input.current instanceof HTMLInputElement && input.current.type === "text") input.current.select(); }, [editing?.id, editing?.col]);
  useEffect(() => { onContext(selected.size ? rows.filter((r) => selected.has(r.id)).map((r) => r.id) : anchor ? rows.slice(range.r1, range.r2 + 1).map((r) => r.id) : [], columnSelection.length ? columnSelection : anchor ? columns.slice(range.c1, range.c2 + 1).map((c) => c.key) : []); }, [selected, rowSignature, active.row, active.col, anchor, columnSelection]);
  function focus(cell: Cell, extend = false) {
    const next = { row: Math.max(0, Math.min(rows.length - 1, cell.row)), col: Math.max(0, Math.min(columns.length - 1, cell.col)) };
    setAnchor(extend ? anchor ?? active : null); setActive(next);
    const element = root.current; if (element) {
      const y = next.row * rowHeight; const rowBottom = y + rowHeight + 43; if (y < element.scrollTop) element.scrollTop = y; if (rowBottom > element.scrollTop + element.clientHeight) element.scrollTop = rowBottom - element.clientHeight;
      const x = 42 + columns.slice(0, next.col).reduce((total, c) => total + (widths[c.key] ?? c.width), 0); const width = widths[columns[next.col].key] ?? columns[next.col].width;
      if (x < element.scrollLeft) element.scrollLeft = x; if (x + width > element.scrollLeft + element.clientWidth) element.scrollLeft = x + width - element.clientWidth;
      element.focus({ preventScroll: true });
    }
  }
  function edit(cell: Cell, initial?: string) { if (!editable || !rows[cell.row] || columns[cell.col]?.readOnly) return; setError(""); setEditing({ id: rows[cell.row].id, col: cell.col, value: initial ?? fieldValue(rows[cell.row], columns[cell.col].key) }); }
  async function commit(next?: Cell) {
    const current = editingRef.current; if (!current || saving) return;
    const row = rows.find((r) => r.id === current.id); if (!row) { setEditing(null); return; }
    const column = columns[current.col];
    try {
      const value = parseCell(column, current.value); editingRef.current = null; setSaving(true);
      if (value !== fieldValue(row, column.key)) await onChange([{ kind, op: "update", id: row.id, version: row.version, values: { [column.key]: value } }]);
      setEditing(null); if (next) focus(next);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save"); editingRef.current = current; }
    finally { setSaving(false); }
  }
  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (editing || (event.target as HTMLElement).closest("button,input,select")) return;
    const delta: Record<string, Cell> = { ArrowDown: { row: 1, col: 0 }, ArrowUp: { row: -1, col: 0 }, ArrowRight: { row: 0, col: 1 }, ArrowLeft: { row: 0, col: -1 } };
    if (delta[event.key]) { event.preventDefault(); focus({ row: active.row + delta[event.key].row, col: active.col + delta[event.key].col }, event.shiftKey); }
    else if (event.key === "Enter" || event.key === "F2") { event.preventDefault(); edit(active); }
    else if (event.key === "Tab") { event.preventDefault(); const dir = event.shiftKey ? -1 : 1; focus(active.col + dir >= columns.length ? { row: active.row + 1, col: 0 } : active.col + dir < 0 ? { row: active.row - 1, col: columns.length - 1 } : { ...active, col: active.col + dir }); }
    else if (event.key === "Escape") { setAnchor(null); onSelected(new Set()); setColumnSelection([]); }
    else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "a") { event.preventDefault(); onSelected(new Set(rows.map((r) => r.id))); }
    else if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) { event.preventDefault(); edit(active, event.key); }
  }
  async function paste(text: string) {
    if (!editable) return;
    try {
      const matrix = parseDelimited(text, "\t"); if (matrix.length > 200) throw new Error("Paste up to 200 rows at a time.");
      const ops: RecordOperation[] = [];
      matrix.forEach((cells, i) => {
        if (active.col + cells.length > columns.length) throw new Error("The pasted cells extend past the last column.");
        const values = Object.fromEntries(cells.map((value, j) => [columns[active.col + j].key, parseCell(columns[active.col + j], value)])); const row = rows[active.row + i];
        if (row) ops.push({ kind, op: "update", id: row.id, version: row.version, values });
        else ops.push({ kind, op: "create", values: { ...newRecord(kind), ...(kind === "relationship" ? { category: columns.find((column) => column.key === "category")?.options?.[0] ?? "Customer" } : {}), ...values } });
      });
      if (ops.length) await onChange(ops); setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not paste cells"); }
  }
  function resize(event: React.PointerEvent, column: Column) {
    event.preventDefault(); event.stopPropagation(); const x = event.clientX; const original = widths[column.key] ?? column.width; const el = event.currentTarget; el.setPointerCapture(event.pointerId);
    const move = (e: PointerEvent) => setWidths((w) => ({ ...w, [column.key]: Math.max(100, Math.min(700, original + e.clientX - x)) }));
    const stop = () => { el.removeEventListener("pointermove", move as EventListener); el.removeEventListener("pointerup", stop); el.removeEventListener("pointercancel", stop); };
    el.addEventListener("pointermove", move as EventListener); el.addEventListener("pointerup", stop); el.addEventListener("pointercancel", stop);
  }
  return <div className="workspace-sheet-wrap">
    {error && <div role="alert" className="workspace-inline-error">{error}<button onClick={() => setError("")}>Dismiss</button></div>}
    <div ref={root} className={`workspace-sheet ${!rows.length ? "is-empty" : ""}`} role="grid" aria-label={kind === "task" ? "Company tasks spreadsheet" : "Company pipeline spreadsheet"} aria-rowcount={rows.length + 1} aria-colcount={columns.length + 1} aria-activedescendant={rows[active.row] ? `cell-${kind}-${rows[active.row].id}-${active.col}` : undefined} tabIndex={0} onKeyDown={keyDown} onScroll={(e) => { setScroll({ top: e.currentTarget.scrollTop, height: e.currentTarget.clientHeight }); measureColumns(); }} onCopy={(event) => {
      if (editing) return; const picked = selected.size ? rows.filter((r) => selected.has(r.id)) : rows.slice(range.r1, range.r2 + 1); const cols = selected.size ? columns : columns.slice(range.c1, range.c2 + 1);
      event.preventDefault(); event.clipboardData.setData("text/plain", encodeDelimited(picked.map((r) => cols.map((c) => optionLabel(c, fieldValue(r, c.key)))), "\t"));
    }} onPaste={(event) => { if (editing) return; event.preventDefault(); void paste(event.clipboardData.getData("text/plain")); }}>
      <div role="row" className="workspace-sheet-head" style={{ gridTemplateColumns: grid }}>
        <div role="columnheader" className="workspace-check"><input type="checkbox" aria-label="Select all visible rows" checked={rows.length > 0 && rows.every((r) => selected.has(r.id))} onChange={(e) => onSelected(e.target.checked ? new Set(rows.map((r) => r.id)) : new Set())} /></div>
        {columns.map((column) => <div role="columnheader" aria-sort={sort.key === column.key ? sort.desc ? "descending" : "ascending" : "none"} key={column.key} className={columnSelection.includes(column.key) ? "is-column-selected" : ""}><button title="Click to sort. Shift-click to select this column for Socrates." onClick={(e) => { if (e.shiftKey) setColumnSelection((s) => s.includes(column.key) ? s.filter((k) => k !== column.key) : [...s, column.key]); else onSort(column.key); }}>{column.label}{sort.key === column.key ? sort.desc ? <ArrowDown size={12} /> : <ArrowUp size={12} /> : null}</button><span className="workspace-column-resize" role="separator" aria-label={`Resize ${column.label}`} aria-orientation="vertical" tabIndex={0} onPointerDown={(e) => resize(e, column)} onKeyDown={(e) => { if (["ArrowLeft", "ArrowRight"].includes(e.key)) { e.preventDefault(); e.stopPropagation(); setWidths((w) => ({ ...w, [column.key]: Math.max(100, (w[column.key] ?? column.width) + (e.key === "ArrowLeft" ? -20 : 20)) })); } }} /></div>)}
      </div>
      <div aria-hidden style={{ height: start * rowHeight }} />
      {rows.slice(start, end).map((row, ri) => { const index = start + ri; return <div role="row" aria-rowindex={index + 2} data-deadline-urgency={deadlineUrgencies?.get(row.id) ?? undefined} aria-selected={selected.has(row.id)} key={row.id} className={`workspace-sheet-row ${selected.has(row.id) ? "is-selected" : ""}`} style={{ gridTemplateColumns: grid }}>
        <div role="gridcell" className="workspace-check"><input type="checkbox" aria-label={`Select ${row.name}`} checked={selected.has(row.id)} onChange={(e) => { const next = new Set(selected); if (e.target.checked) next.add(row.id); else next.delete(row.id); onSelected(next); }} /></div>
        {columns.map((column, ci) => { const inRange = index >= range.r1 && index <= range.r2 && ci >= range.c1 && ci <= range.c2; const value = fieldValue(row, column.key); const isEditing = editing?.id === row.id && editing.col === ci; return <div id={`cell-${kind}-${row.id}-${ci}`} role="gridcell" aria-readonly={column.readOnly || !editable} aria-selected={inRange} key={column.key} className={`workspace-cell ${inRange ? "is-active-cell" : ""} ${column.key === "name" ? "is-name" : ""}`} onClick={(e) => focus({ row: index, col: ci }, e.shiftKey)} onDoubleClick={() => edit({ row: index, col: ci })}>
          {isEditing ? column.type === "select" ? <select ref={(el) => { input.current = el; }} aria-label={`Edit ${column.label}`} value={editing.value} disabled={saving} onClick={(e) => e.stopPropagation()} onChange={(e) => setEditing({ ...editing, value: e.target.value })} onBlur={() => void commit()} onKeyDown={(e) => { if (e.key === "Escape") { setEditing(null); editingRef.current = null; focus(active); } else if (e.key === "Enter") { e.preventDefault(); void commit({ row: index + 1, col: ci }); } }}>{column.type === "select" && !column.options?.includes(value) && <option value={value} disabled>{optionLabel(column, value)} (archived)</option>}{column.options?.map((o) => <option key={o} value={o}>{optionLabel(column, o) || "Unassigned"}</option>)}</select> : <input ref={(el) => { input.current = el; }} aria-label={`Edit ${column.label}`} type={column.type === "date" ? "date" : "text"} disabled={saving} value={editing.value} onClick={(e) => e.stopPropagation()} onChange={(e) => setEditing({ ...editing, value: e.target.value })} onBlur={() => void commit()} onKeyDown={(e) => { if (e.key === "Escape") { setEditing(null); editingRef.current = null; focus(active); } else if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); void commit(e.key === "Enter" ? { row: index + 1, col: ci } : ci === columns.length - 1 ? { row: index + 1, col: 0 } : { row: index, col: ci + 1 }); } }} />
          : column.key === "name" ? <><button className="workspace-name" onClick={(e) => { e.stopPropagation(); onOpen(row.id); }}>{value}<ExternalLink size={11} /></button>{kind === "task" && <TaskDeadlineBadge urgency={deadlineUrgencies?.get(row.id) ?? null} />}{duplicates.has(row.id) && <span className="workspace-duplicate" title="Possible duplicate. Review before merging.">Duplicate</span>}</>
          : column.key === "owner" ? <span className="workspace-owner">{value && <FounderAvatar person={value} size={19} decorative />}{value ? value[0].toUpperCase() + value.slice(1) : <span className="workspace-muted">Unassigned</span>}</span>
          : column.key === "assignedBy" ? <span className="workspace-owner">{row.assignment?.assignedBy && <FounderAvatar person={row.assignment.assignedBy.id} size={19} decorative />}{value || <span className="workspace-muted">Not recorded</span>}</span> : column.key === "status" ? <span className="workspace-status" data-status={value}>{value}</span> : <span title={optionLabel(column, value)} className={!value ? "workspace-muted" : undefined}>{optionLabel(column, value) || "—"}</span>}
        </div>; })}
      </div>; })}
      <div aria-hidden style={{ height: Math.max(0, rows.length - end) * rowHeight }} />
      {!rows.length && <div className="workspace-empty">{kind === "task" && <ListTodo size={28} strokeWidth={1.3} />}<p>No {kind === "task" ? "tasks" : "relationships"} in this view.</p>{kind !== "task" && <span>Add a row or adjust your filters to get started.</span>}</div>}
    </div>
    <div className="workspace-sheet-hint"><span>{rows.length.toLocaleString()} records{selected.size ? ` · ${selected.size} selected` : ""}</span>{kind === "task" && rows.length > 0 && horizontal.width > horizontal.viewport + 1 ? <div className="pg-task-column-navigation"><button type="button" aria-label="Previous task columns" disabled={horizontal.left <= 1} onClick={() => root.current?.scrollBy({ left: -Math.max(260, horizontal.viewport * .65), behavior: 'smooth' })}><ChevronLeft size={15} /></button><button type="button" aria-label="Next task columns" disabled={horizontal.left + horizontal.viewport >= horizontal.width - 1} onClick={() => root.current?.scrollBy({ left: Math.max(260, horizontal.viewport * .65), behavior: 'smooth' })}><ChevronRight size={15} /></button></div> : kind !== "task" ? <span>Double-click to edit · Shift + arrows to select · ⌘/Ctrl C / V · Enter to edit</span> : null}</div>
  </div>;
}
