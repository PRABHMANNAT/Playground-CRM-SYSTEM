import { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback, type ReactNode } from "react";
import { apiJson } from "../../lib/api";
import { useCompany } from "../company/CompanyContext";
import { useAuth } from "../../context/AuthContext";
import { taskPlanError, type TaskActor, type RecordOperation, type WorkspaceBatchResult, type WorkspaceRecord, type WorkspaceSnapshot } from "../../../../../shared/workspace";
import { newRecord } from "./columns";
import { withTaskAssignment } from "./taskAssignment";
const EMPTY: WorkspaceSnapshot = { relationships: [], tasks: [], truncated: false };
const PREVIEW_KEY = "playground-hq-records-preview-v1";
type Value = WorkspaceSnapshot & { loading: boolean; error: string; saveStatus: string; editable: boolean; busy: boolean; reload: () => void; mutate: (ops: RecordOperation[]) => Promise<WorkspaceBatchResult>; undo: () => Promise<void>; canUndo: boolean; taskActor: TaskActor };
const Context = createContext<Value | null>(null);
function applyResult(snapshot: WorkspaceSnapshot, result: WorkspaceBatchResult) {
  const next = { ...snapshot, relationships: [...snapshot.relationships], tasks: [...snapshot.tasks] };
  for (const { kind, record, deleted } of result.records) {
    const key = kind === "task" ? "tasks" : "relationships"; const index = next[key].findIndex((r) => r.id === record.id);
    if (deleted) next[key] = next[key].filter((r) => r.id !== record.id);
    else if (index === -1) next[key].push(record); else next[key][index] = record;
  }
  return next;
}
export function RecordsProvider({ children }: { children: ReactNode }) {
  const { projectId, preview, canEdit, refresh: refreshCompany, responsibilities } = useCompany();
  const { user } = useAuth(); const scope = `${user?.id}:${projectId}`;
  const taskActor = useMemo<TaskActor>(() => ({ id: user?.id ?? "", name: user?.displayName ?? "Workspace member" }), [user?.id, user?.displayName]);
  const [state, setState] = useState({ scope, snapshot: EMPTY });
  const [loading, setLoading] = useState(false); const [error, setError] = useState("");
  const [saveStatus, setSaveStatus] = useState(""); const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0); const [undoOps, setUndoOps] = useState<RecordOperation[]>([]);
  const activeScope = useRef(scope); activeScope.current = scope;
  const snapshotRef = useRef(EMPTY); const deletedPreview = useRef(new Map<string, WorkspaceRecord>());
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const previewSeedReady = preview ? responsibilities.length : 0;
  const reload = useCallback(() => setRevision((v) => v + 1), []);
  useEffect(() => { if (!preview) return; const sync = (event: StorageEvent) => { if (event.key === PREVIEW_KEY) reload(); }; window.addEventListener("storage", sync); return () => window.removeEventListener("storage", sync); }, [preview, reload]);
  useEffect(() => {
    const abort = new AbortController(); setBusy(false); setLoading(!preview); setError(""); setSaveStatus(""); setUndoOps([]); setState({ scope, snapshot: EMPTY }); snapshotRef.current = EMPTY;
    if (preview) {
      let snapshot: WorkspaceSnapshot = EMPTY;
      try { const raw = localStorage.getItem(PREVIEW_KEY); if (raw) { const saved = JSON.parse(raw); if (Array.isArray(saved.relationships) && Array.isArray(saved.tasks)) snapshot = saved; } } catch { /* Preview storage is optional. */ }
      if (!snapshot.tasks.length && !localStorage.getItem(PREVIEW_KEY)) {
        snapshot = { ...snapshot, tasks: responsibilities.map((r, i) => ({ ...newRecord("task"), id: `preview-task-${i}`, name: r.title, owner: (r.assigneeName ?? "").toLowerCase(), status: ({ open: "To do", in_progress: "In progress", blocked: "Blocked", done: "Done" } as Record<string,string>)[r.status] ?? "To do", category: /backend|api|ai|devops/.test(r.area) ? "Engineering" : r.area === "product" ? "Product" : "Operations", notes: r.description ?? "", version: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } as WorkspaceRecord)) };
      }
      snapshotRef.current = snapshot; setState({ scope, snapshot }); setLoading(false);
    } else if (projectId) {
      apiJson<WorkspaceSnapshot>(`/v1/projects/${projectId}/workspace/records`, { signal: abort.signal }).then((snapshot) => { if (!abort.signal.aborted) { snapshotRef.current = snapshot; setState({ scope, snapshot }); } }).catch((e) => { if (!abort.signal.aborted) setError(e.message); }).finally(() => { if (!abort.signal.aborted) setLoading(false); });
    }
    return () => abort.abort();
  // Preview is seeded once; live responsibilities are read from the same database by this endpoint.
  }, [scope, projectId, preview, revision, previewSeedReady]);
  const mutate = useCallback((operations: RecordOperation[]): Promise<WorkspaceBatchResult> => {
    const requestedScope = scope;
    const run = async () => {
      if (activeScope.current !== requestedScope) throw new Error("Workspace changed. Please retry in the current workspace.");
      if (!preview && !canEdit) throw new Error("A workspace manager is required to edit these records.");
      setBusy(true); setError(""); setSaveStatus("Saving…");
      try {
        let result: WorkspaceBatchResult;
        if (preview) {
          result = { records: [], undo: [] };
          for (const op of operations) {
            const rows = op.kind === "task" ? snapshotRef.current.tasks : snapshotRef.current.relationships;
            const existing = rows.find((r) => r.id === op.id) ?? deletedPreview.current.get(op.id ?? "");
            if (op.op !== "create" && (!existing || existing.version !== op.version)) throw new Error("This row changed. Refresh and try again.");
            if (op.kind === "task" && op.values) {
              const error = taskPlanError(op.values, existing);
              if (error) throw new Error(error.message);
            }
            let record = { ...newRecord(op.kind), ...existing, ...op.values, id: existing?.id ?? crypto.randomUUID(), version: (existing?.version ?? 0) + 1, createdAt: existing?.createdAt ?? new Date().toISOString(), updatedAt: new Date().toISOString() } as WorkspaceRecord;
            if (op.kind === "task" && (op.op === "create" || op.op === "update")) record = withTaskAssignment(record, existing, taskActor);
            const inverse: RecordOperation = { kind: op.kind, id: record.id, version: record.version, op: op.op === "create" ? "delete" : op.op === "delete" ? "restore" : op.op === "restore" ? "delete" : "update" };
            if (op.op === "update") inverse.values = Object.fromEntries(Object.keys(op.values ?? {}).map((key) => [key, key === "plannedDate" ? existing?.plannedDate ?? "" : key === "planLocked" ? existing?.planLocked ?? false : existing?.[key as keyof WorkspaceRecord]]));
            result.records.push({ kind: op.kind, record, deleted: op.op === "delete" }); result.undo.unshift(inverse);
          }
          for (const item of result.records) if (item.deleted) deletedPreview.current.set(item.record.id, item.record);
        } else result = await apiJson<WorkspaceBatchResult>(`/v1/projects/${projectId}/workspace/records/batch`, { method: "POST", body: JSON.stringify({ operations }) });
        if (activeScope.current !== requestedScope) return result;
        const snapshot = applyResult(snapshotRef.current, result);
        if (preview) localStorage.setItem(PREVIEW_KEY, JSON.stringify(snapshot));
        snapshotRef.current = snapshot; setState({ scope, snapshot }); setUndoOps(result.undo); setSaveStatus(preview ? "Saved in this browser" : "All changes saved");
        if (!preview) refreshCompany();
        return result;
      } catch (e) { if (activeScope.current === requestedScope) { setError(e instanceof Error ? e.message : "Could not save changes"); setSaveStatus("Not saved"); } throw e; }
      finally { if (activeScope.current === requestedScope) setBusy(false); }
    };
    const pending = queue.current.then(run, run); queue.current = pending.catch(() => {}); return pending;
  }, [scope, projectId, preview, canEdit, refreshCompany, taskActor]);
  const undo = useCallback(async () => { if (undoOps.length) { await mutate(undoOps); setUndoOps([]); } }, [undoOps, mutate]);
  const value = useMemo(() => ({ ...(state.scope === scope ? state.snapshot : EMPTY), loading, error, saveStatus, busy, editable: (preview || canEdit) && !loading, mutate, reload, undo, canUndo: undoOps.length > 0, taskActor }), [state, scope, loading, error, saveStatus, busy, preview, canEdit, mutate, reload, undo, undoOps, taskActor]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useRecords() { const value = useContext(Context); if (!value) throw new Error("RecordsProvider is required"); return value; }
