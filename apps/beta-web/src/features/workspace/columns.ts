import { OWNERS, PRIORITIES, RELATIONSHIP_CATEGORIES, RELATIONSHIP_STATUSES, TASK_CATEGORIES, TASK_STATUSES, WORK_TYPES, type RecordKind, type RecordPatch, type WorkspaceRecord } from "../../../../../shared/workspace";
export type Column = { key: keyof RecordPatch | "assignedBy"; label: string; width: number; type?: "date" | "select"; options?: readonly string[]; optionLabels?: Record<string, string>; readOnly?: boolean };
const owner: Column = { key: "owner", label: "Owner", width: 128, type: "select", options: ["", ...OWNERS] };
export const PIPELINE_COLUMNS: Column[] = [
  { key: "name", label: "Name", width: 220 }, { key: "company", label: "Company", width: 180 }, { key: "contact", label: "Contact", width: 225 },
  { key: "category", label: "Category", width: 135, type: "select", options: RELATIONSHIP_CATEGORIES }, owner,
  { key: "status", label: "Status", width: 165, type: "select", options: RELATIONSHIP_STATUSES }, { key: "lastContacted", label: "Last contacted", width: 155, type: "date" },
  { key: "nextAction", label: "Next action", width: 240 }, { key: "followUpDate", label: "Follow-up date", width: 155, type: "date" }, { key: "notes", label: "Notes", width: 280 },
];
export const TASK_COLUMNS: Column[] = [{ key: "name", label: "Task", width: 300 }, { ...owner, label: "Assigned to" }, { key: "assignedBy", label: "Assigned by", width: 155, readOnly: true },
  { key: "status", label: "Status", width: 150, type: "select", options: TASK_STATUSES },
  { key: "priority", label: "Priority", width: 125, type: "select", options: PRIORITIES }, { key: "deadline", label: "Deadline", width: 155, type: "date" },
  { key: "category", label: "Category", width: 155, type: "select", options: TASK_CATEGORIES }, { key: "notes", label: "Notes", width: 300 }];
export const WORK_TYPE_COLUMN: Column = { key: "workType", label: "Work type", width: 160, type: "select", options: WORK_TYPES };
export function fieldValue(row: WorkspaceRecord, key: Column["key"]): string { if (key === "assignedBy") return row.assignment?.assignedBy?.name ?? ""; const value = row[key]; return typeof value === "string" ? value : ""; }
export function optionLabel(column: Column, value: string) { return column.optionLabels?.[value] ?? value; }
export function parseCell(column: Column, value: string): string {
  if (column.readOnly) throw new Error(`${column.label} is recorded automatically and cannot be edited.`);
  const clean = value.trim();
  if (column.type === "select") {
    const match = column.options?.find((v) => v.toLowerCase() === clean.toLowerCase() || optionLabel(column, v).toLowerCase() === clean.toLowerCase() || column.key === "owner" && v === "" && clean.toLowerCase() === "unassigned");
    if (match === undefined) throw new Error(`${column.label}: choose ${column.options?.filter(Boolean).map((value) => optionLabel(column, value)).join(", ")}.`);
    return match;
  }
  if (column.type === "date" && clean) {
    const d = new Date(`${clean}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(clean) || !Number.isFinite(d.getTime()) || d.toISOString().slice(0, 10) !== clean) throw new Error(`${column.label}: use a valid YYYY-MM-DD date.`);
  }
  if (column.key === "name" && !clean) throw new Error("A name is required.");
  const max = column.key === "notes" ? 10000 : column.key === "nextAction" ? 2000 : column.key === "contact" ? 500 : 200;
  if (clean.length > max) throw new Error(`${column.label} is too long (maximum ${max} characters).`);
  return clean;
}
export function newRecord(kind: RecordKind): RecordPatch {
  return kind === "task" ? { name: "Untitled task", owner: "", status: "To do", priority: "Medium", category: "Operations", notes: "", deadline: "", workType: "General", links: [] }
    : { name: "New relationship", company: "", contact: "", owner: "", category: "Customer", status: "New", lastContacted: "", nextAction: "", followUpDate: "", notes: "", links: [] };
}
