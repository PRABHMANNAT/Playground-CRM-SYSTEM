import { useCallback, useEffect, useState } from "react";
import { apiJson } from "../../lib/api";
import { applyPipelineChange, emptyPipelineSettings, type PipelineChange, type PipelineSettings } from "../../../../../shared/pipeline";

export function usePipelineSettings(projectId: string, preview: boolean) {
  const url = `/v1/projects/${projectId}/workspace/pipeline`;
  const storageKey = `playground:pipeline:${projectId}`;
  const [snapshot, setSnapshot] = useState<{ projectId: string; value: PipelineSettings }>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const settings = snapshot?.projectId === projectId ? snapshot.value : undefined;
  const reload = useCallback(() => setRefresh((version) => version + 1), []);

  useEffect(() => {
    if (!projectId) return;
    const controller = new AbortController();
    setError("");
    async function read() {
      if (preview) {
        const local = localStorage.getItem(storageKey);
        return local ? JSON.parse(local) as PipelineSettings : emptyPipelineSettings();
      }
      return apiJson<PipelineSettings>(url, { signal: controller.signal });
    }
    void read().then((value) => {
      if (!controller.signal.aborted) setSnapshot({ projectId, value });
    }).catch((failure: Error) => {
      if (!controller.signal.aborted) setError(failure.message);
    });
    return () => controller.abort();
  }, [projectId, preview, refresh, storageKey, url]);

  async function mutate(change: PipelineChange) {
    if (!settings || busy) throw new Error("Wait for Pipeline to finish loading.");
    setBusy(true);
    try {
      let value: PipelineSettings;
      if (preview) {
        value = applyPipelineChange(settings, change, crypto.randomUUID());
        localStorage.setItem(storageKey, JSON.stringify(value));
      } else {
        value = await apiJson<PipelineSettings>(url, {
          method: "PATCH",
          body: JSON.stringify({ revision: settings.revision, change }),
        });
      }
      setSnapshot((current) => current?.projectId === projectId ? { projectId, value } : current);
      return value;
    } catch (failure) {
      if ((failure as { status?: number }).status === 409) reload();
      throw failure;
    } finally {
      setBusy(false);
    }
  }
  return { settings, busy, error, mutate, reload };
}
