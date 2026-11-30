import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Code2, Hash, GitBranch, CalendarDays, Database } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCompany } from "../features/company/CompanyContext";
import { FOUNDERS } from "../features/company/types";
import { FounderAvatar } from "../components/ui/FounderAvatar";
import { useThemeStore } from "../store/themeStore";
import { apiJson, createVsCodePairing, revokeVsCodeConnector, getIntegrationStatuses, getCommunicationReadiness, connectSlack, type CommunicationConnectorReadiness } from "../lib/api";
import type { IntegrationStatus } from "../lib/types";
import { Toaster, useToastStore } from "../components/ui/Toaster";

type CalendarConnection = { id: string; provider: string; status: string; accountLabel: string; lastError: string | null };
export function SettingsPage() {
  const { activeProject, capabilities, ai } = useAuth();
  const { projectId, preview, canEdit } = useCompany();
  const { mode, setMode } = useThemeStore();
  const { add: toast } = useToastStore();
  const [integrations, setIntegrations] = useState<IntegrationStatus[]>([]);
  const [readiness, setReadiness] = useState<CommunicationConnectorReadiness[]>([]);
  const [calendar, setCalendar] = useState<CalendarConnection[]>([]);
  const [github, setGithub] = useState<{ enabled: boolean; configured: boolean } | null>(null);
  const [pairing, setPairing] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let alive = true;
    setError("");
    if (preview || !projectId) return;
    Promise.allSettled([
      getIntegrationStatuses(projectId), getCommunicationReadiness(projectId),
      apiJson<CalendarConnection[]>(`/v1/projects/${projectId}/calendar-connections`),
      apiJson<{ enabled: boolean; configured: boolean }>("/v1/github/readiness")
    ]).then(([editor, communication, calendars, git]) => {
      if (!alive) return;
      if (editor.status === "fulfilled") setIntegrations(editor.value);
      if (communication.status === "fulfilled") setReadiness(communication.value);
      if (calendars.status === "fulfilled") setCalendar(calendars.value);
      if (git.status === "fulfilled") setGithub(git.value);
      const errors = [editor, communication, calendars, git].flatMap((r) => r.status === "rejected" ? [r.reason instanceof Error ? r.reason.message : "Integration status unavailable"] : []);
      setError(errors.join(" · "));
    });
    return () => { alive = false; };
  }, [projectId, preview, revision]);
  const mutate = async (id: string, action: () => Promise<void>) => {
    if (!canEdit || busy) return;
    setBusy(id); setError("");
    try { await action(); setRevision((v) => v + 1); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not update the connection."); }
    finally { setBusy(""); }
  };
  const redirect = (url: string | null | undefined) => {
    if (!url || !/^https?:\/\//.test(url)) throw new Error("The integration did not return a connection URL.");
    window.location.assign(url);
  };
  const editorConnected = integrations.some((i) => i.id === "vscode" && i.connected);
  const slack = readiness.find((r) => r.provider === "slack");
  const google = calendar.find((c) => c.provider === "google_calendar" && c.status !== "revoked");
  const disabled = !canEdit || Boolean(busy);
  return <div className="orch-page"><div className="hq-settings">
    <header className="hq-page-header"><h1>Settings</h1><Link className="workspace-button" to="/settings/profile">Personal settings</Link></header>
    {error && <p className="hq-status hq-error" role="alert">{error}</p>}
    <div className="hq-settings-cols">
      <section className="hq-settings-section"><h2 className="hq-eyebrow">Workspace</h2><div className="hq-settings-card"><p className="text-[19px] font-medium">{activeProject?.name ?? "Playground CRM"}</p>
        <div className="hq-settings-row"><span className="flex items-center gap-2"><Database size={17} />Database</span><span className="hq-metadata">{preview ? "Preview" : "PostgreSQL · Connected"}</span></div>
        <div className="hq-settings-row"><span>Access</span><span className="hq-metadata">{preview ? "Individual local sign-ins" : "Workspace members"}</span></div>
        <div className="hq-settings-row"><span>Socrates</span><span className="hq-metadata">{ai?.available ? ai.provider === "groq" ? "Groq connected" : ai.provider === "openai" ? "OpenAI connected" : "AI connected" : ai?.reason ?? "Checking connection"}</span></div>
        <div className="hq-settings-row"><span>Files</span><span className="hq-metadata">{capabilities?.storage === "s3" ? "Cloud storage" : "Local persistent storage"}</span></div>
        <div className="hq-settings-row"><span>Appearance</span><select aria-label="Appearance" value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}><option value="auto">System</option><option value="light">Light</option><option value="dark">Dark</option></select></div>
      </div></section>
      <section className="hq-settings-section"><h2 className="hq-eyebrow">Founders</h2><div className="hq-settings-card">
        {FOUNDERS.map((founder) => <div className="hq-settings-row" key={founder.id}><div className="pg-founder-settings"><FounderAvatar person={founder.id} size={42} decorative /><div><p>{founder.name} <span className="hq-metadata">{founder.role}</span></p><p className="hq-metadata">{founder.areas.join(" · ")}</p></div></div><Link to={`/dashboard/${founder.id}`} className="hq-metadata underline">Dashboard</Link></div>)}
      </div></section>
    </div>
    <section className="hq-settings-section"><h2 className="hq-eyebrow">Integrations</h2><div className="hq-settings-card">
      <div className="hq-settings-row"><div className="flex items-center gap-3"><Code2 size={20} /><div><p>VS Code</p><p className="hq-metadata">{editorConnected ? "Connected" : "Connect the editor extension"}</p></div></div><div className="flex gap-2"><button className="hq-button" disabled={disabled} onClick={() => void mutate("vscode", async () => { setPairing((await createVsCodePairing(projectId)).pairingCode); })}>Pair</button>{editorConnected && <button className="hq-button" disabled={disabled} onClick={() => void mutate("vscode", async () => { await revokeVsCodeConnector(projectId); })}>Disconnect</button>}</div></div>
      {pairing && <p className="hq-muted py-3">Pairing code: <code>{pairing}</code> <button className="hq-button" onClick={() => void navigator.clipboard.writeText(pairing).then(() => toast("Copied", "success")).catch(() => toast("Could not copy", "error"))}>Copy</button></p>}
      <div className="hq-settings-row"><div className="flex items-center gap-3"><Hash size={20} /><div><p>Slack</p><p className="hq-metadata">{slack?.connectorStatus === "connected" ? "Connected" : slack?.readiness.canConnect ? "Ready to connect" : "OAuth configuration needed"}</p></div></div>{slack?.readiness.canConnect && <button className="hq-button" disabled={disabled} onClick={() => void mutate("slack", async () => redirect((await connectSlack(projectId)).redirectUrl))}>Connect</button>}</div>
      <div className="hq-settings-row"><div className="flex items-center gap-3"><GitBranch size={20} /><div><p>GitHub</p><p className="hq-metadata">{github?.configured && github.enabled ? "Ready to connect" : "GitHub App configuration needed"}</p></div></div>{github?.configured && github.enabled && <button className="hq-button" disabled={disabled} onClick={() => void mutate("github", async () => redirect((await apiJson<{ installUrl: string | null }>("/v1/github/install-url")).installUrl))}>Connect</button>}</div>
      <div className="hq-settings-row"><div className="flex items-center gap-3"><CalendarDays size={20} /><div><p>Google Calendar</p><p className="hq-metadata">{google?.status === "connected" ? google.accountLabel : capabilities?.calendar?.configured ? "Ready to connect" : "OAuth configuration needed"}</p>{google?.lastError && <p className="hq-error">{google.lastError}</p>}</div></div>{google?.status === "connected" ? <button className="hq-button" disabled={disabled} onClick={() => void mutate("calendar", async () => { await apiJson(`/v1/projects/${projectId}/calendar-connections/${google.id}/sync`, { method: "POST" }); toast("Calendar sync queued", "success"); })}>Sync</button> : capabilities?.calendar?.configured && <button className="hq-button" disabled={disabled} onClick={() => void mutate("calendar", async () => redirect((await apiJson<{ redirectUrl: string }>(`/v1/projects/${projectId}/calendar-connections/google_calendar/connect`, { method: "POST" })).redirectUrl))}>Connect</button>}</div>
    </div></section>
    <Toaster />
  </div></div>;
}
