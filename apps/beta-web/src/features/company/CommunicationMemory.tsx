import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useCompany } from "./CompanyContext";
import { getCommunicationThreads, listCommunicationConnectors, syncCommunicationConnector, type CommunicationThreadSummary, type CommunicationConnector } from "../../lib/api";

export function CommunicationMemory({ onCount }: { onCount: (count: number) => void }) {
  const { projectId, canEdit } = useCompany();
  const [threads, setThreads] = useState<CommunicationThreadSummary[]>([]);
  const [connectors, setConnectors] = useState<CommunicationConnector[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let alive = true;
    setLoading(true); setError(""); setThreads([]); onCount(0);
    Promise.all([listCommunicationConnectors(projectId), getCommunicationThreads(projectId)]).then(([connections, messages]) => {
      if (!alive) return;
      setConnectors(connections.filter((c) => c.provider === "slack" && c.status === "connected"));
      setThreads(messages); onCount(messages.length);
    }).catch((e) => { if (alive) setError(e instanceof Error ? e.message : "Could not load communication sources."); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [projectId, onCount]);
  async function sync() {
    if (syncing || !canEdit) return;
    setSyncing(true); setError("");
    try { await Promise.all(connectors.map((c) => syncCommunicationConnector(projectId, c.id))); setMessage("Sync queued. New messages will appear after processing."); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not sync Slack."); }
    finally { setSyncing(false); }
  }
  return <div className="text-[var(--text-default)]">
    {loading ? <p className="hq-muted">Loading communications…</p> : <>
      {error && <p role="alert" className="hq-error">{error}</p>}
      <div className="flex items-center justify-between gap-3"><p className="hq-muted">{connectors.length ? `${connectors.length} Slack connection${connectors.length === 1 ? "" : "s"}` : "Slack is not connected."}</p>{connectors.length ? <button className="hq-button" disabled={!canEdit || syncing} onClick={() => void sync()}>{syncing ? "Syncing…" : "Sync messages"}</button> : <Link className="hq-button" to="/settings">Integrations</Link>}</div>
      {message && <p role="status" className="hq-metadata mt-3">{message}</p>}
      {threads.map((thread) => <article key={thread.threadId} className="border-t border-[var(--border-soft)] py-4"><p className="font-medium">{thread.subject || "Slack conversation"}</p><p className="hq-metadata">{thread.accountLabel}{thread.latestMessage ? ` · ${thread.latestMessage.senderLabel}` : ""}</p>{thread.latestMessage?.excerpt && <p className="mt-2 whitespace-pre-wrap text-sm">{thread.latestMessage.excerpt}</p>}</article>)}
      {connectors.length > 0 && threads.length === 0 && <p className="hq-empty">No messages have been imported yet.</p>}
    </>}
  </div>;
}
