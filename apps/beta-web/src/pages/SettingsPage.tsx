import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarDays,
  Check,
  Code2,
  Copy,
  GitBranch,
  Globe,
  Hash,
  Lock,
  RefreshCw,
  Shield,
  UserPlus,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { SiGithub, SiGoogle } from "react-icons/si";

import { useAuth } from "../context/AuthContext";
import { useThemeStore } from "../store/themeStore";
import {
  connectIntegration,
  disconnectIntegration,
  getIntegrations,
  getMembers,
  getWorkspaceSettings,
  inviteMember,
  removeMember,
  updateMemberRole,
  updateWorkspace,
} from "../lib/mock/integrations";
import {
  getActiveSessions,
  getCurrentUser,
  getLinkedAccounts,
  connectAccount as mockConnectAccount,
  disconnectAccount as mockDisconnectAccount,
  revokeSession as mockRevokeSession,
} from "../lib/mock/profile";
import type { Integration, Member, Workspace as IntWorkspace } from "../lib/types/integrations";
import type { LinkedAccount, Session, User } from "../lib/types/profile";
import { Toaster, useToastStore } from "../components/ui/Toaster";

// ─── Constants ────────────────────────────────────────────────────────────────

const CARD = "rounded-xl border border-[var(--border-soft)] bg-[var(--bg-card)]";
const EYEBROW = "font-mono text-[11px] uppercase tracking-[0.18em] text-[#C84A1F]";
const EYEBROW_MUTED = "font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]";

// ─── Integration icon ─────────────────────────────────────────────────────────

function IntegrationIcon({ kind }: { kind: Integration["kind"] }) {
  const configs: Record<Integration["kind"], { bg: string; color: string; icon: React.ReactNode }> = {
    vscode: { bg: "rgba(0,122,204,0.08)", color: "#007ACC", icon: <Code2 size={18} strokeWidth={1.8} /> },
    slack: { bg: "rgba(74,21,75,0.06)", color: "#4A154B", icon: <Hash size={18} strokeWidth={1.8} /> },
    github: { bg: "rgba(26,22,18,0.06)", color: "var(--text-default)", icon: <GitBranch size={18} strokeWidth={1.8} /> },
    calendar: { bg: "rgba(66,133,244,0.08)", color: "#4285F4", icon: <CalendarDays size={18} strokeWidth={1.8} /> },
  };
  const { bg, color, icon } = configs[kind];
  return (
    <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg" style={{ background: bg, color }}>
      {icon}
    </div>
  );
}

// ─── Integrations section ─────────────────────────────────────────────────────

function IntegrationsSection() {
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [connecting, setConnecting] = useState<string | null>(null);
  const { add: showToast } = useToastStore();

  useEffect(() => { setIntegrations(getIntegrations()); }, []);

  const handleConnect = async (id: string) => {
    setConnecting(id);
    try {
      const updated = await connectIntegration(id);
      setIntegrations((prev) => prev.map((i) => (i.id === id ? updated : i)));
      showToast(`${updated.name} connected`, "success");
    } catch {
      showToast("Connection failed", "error");
    } finally {
      setConnecting(null);
    }
  };

  const handleDisconnect = async (id: string) => {
    try {
      const updated = await disconnectIntegration(id);
      setIntegrations((prev) => prev.map((i) => (i.id === id ? updated : i)));
      showToast("Disconnected", "success");
    } catch {
      showToast("Failed to disconnect", "error");
    }
  };

  return (
    <section>
      <p className={`${EYEBROW} mb-4`}>Integrations</p>
      <div className="grid grid-cols-2 gap-3">
        {integrations.map((intg) => (
          <div key={intg.id} className={`${CARD} p-4`}>
            <div className="flex items-start gap-3">
              <IntegrationIcon kind={intg.kind} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-sans text-[13px] font-medium text-[var(--text-default)]">{intg.name}</p>
                  <span
                    className="flex-shrink-0 rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em]"
                    style={
                      intg.status === "connected"
                        ? { background: "rgba(42,157,143,0.08)", color: "#2A9D8F" }
                        : { background: "var(--bg-inset)", color: "var(--text-faint)" }
                    }
                  >
                    {intg.status === "connected" ? "connected" : "not connected"}
                  </span>
                </div>
                <p className="mt-1 font-sans text-[11px] leading-relaxed text-[var(--text-muted)]">{intg.description}</p>
                {intg.meta && (
                  <p className="mt-1.5 font-mono text-[10px] text-[var(--text-faint)]">{intg.meta}</p>
                )}
                {intg.disclaimer && intg.status !== "connected" && (
                  <p className="mt-1.5 font-sans text-[10px] italic text-[var(--text-faint)]">{intg.disclaimer}</p>
                )}
              </div>
            </div>
            <div className="mt-3 flex justify-end">
              {intg.status === "connected" ? (
                <button
                  type="button"
                  onClick={() => void handleDisconnect(intg.id)}
                  className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)] transition-colors hover:text-[#C84A4A]"
                >
                  Disconnect
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleConnect(intg.id)}
                  disabled={connecting === intg.id}
                  className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#C84A1F] transition-opacity disabled:opacity-50 hover:opacity-80"
                >
                  {connecting === intg.id && <RefreshCw size={10} className="animate-spin" />}
                  Connect
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── Workspace section ────────────────────────────────────────────────────────

function WorkspaceSection() {
  const [workspace, setWorkspace] = useState<IntWorkspace | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [editingName, setEditingName] = useState(false);
  const [nameValue, setNameValue] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [showInvite, setShowInvite] = useState(false);
  const [copied, setCopied] = useState(false);
  const { add: showToast } = useToastStore();

  useEffect(() => {
    const ws = getWorkspaceSettings();
    setWorkspace(ws);
    setNameValue(ws.name);
    setMembers(getMembers());
  }, []);

  const handleNameSave = async () => {
    if (!workspace) return;
    const updated = await updateWorkspace({ name: nameValue });
    setWorkspace(updated);
    setEditingName(false);
    showToast("Workspace name updated", "success");
  };

  const handleCopySlug = () => {
    if (!workspace) return;
    navigator.clipboard?.writeText(workspace.slug);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleInvite = async () => {
    if (!inviteEmail.trim()) return;
    await inviteMember(inviteEmail.trim(), "member");
    setInviteEmail("");
    setShowInvite(false);
    showToast(`Invite sent to ${inviteEmail.trim()}`, "success");
  };

  const handleRemove = async (id: string, name: string) => {
    await removeMember(id);
    setMembers((prev) => prev.filter((m) => m.id !== id));
    showToast(`${name} removed`, "success");
  };

  const handleRoleChange = async (id: string, role: "admin" | "member") => {
    const updated = await updateMemberRole(id, role);
    setMembers((prev) => prev.map((m) => (m.id === id ? updated : m)));
    showToast("Role updated", "success");
  };

  if (!workspace) return null;

  return (
    <section>
      <p className={`${EYEBROW} mb-4`}>Workspace</p>
      <div className={`${CARD} p-6`}>
        {/* Name */}
        <div className="flex items-center gap-3">
          {editingName ? (
            <input
              value={nameValue}
              onChange={(e) => setNameValue(e.target.value)}
              className="flex-1 rounded-lg border border-[var(--terracotta)] bg-[var(--bg-page)] px-3 py-2 font-sans text-[14px] text-[var(--text-default)] outline-none"
              autoFocus
              onKeyDown={(e) => { if (e.key === "Enter") void handleNameSave(); if (e.key === "Escape") setEditingName(false); }}
            />
          ) : (
            <p className="flex-1 font-sans text-[16px] font-medium text-[var(--text-default)]">{workspace.name}</p>
          )}
          {editingName ? (
            <div className="flex gap-2">
              <button type="button" onClick={() => setEditingName(false)} className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">Cancel</button>
              <button type="button" onClick={() => void handleNameSave()} className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#C84A1F]">Save</button>
            </div>
          ) : (
            <button type="button" onClick={() => setEditingName(true)} className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)] hover:text-[#C84A1F]">Edit</button>
          )}
        </div>

        {/* Slug */}
        <div className="mt-3 flex items-center gap-2">
          <Globe size={12} strokeWidth={1.7} style={{ color: "var(--text-faint)" }} />
          <span className="font-mono text-[11px] text-[var(--text-faint)]">{workspace.slug}</span>
          <button type="button" onClick={handleCopySlug} className="ml-1 text-[var(--text-faint)] transition-colors hover:text-[var(--text-default)]">
            {copied ? <Check size={11} strokeWidth={2} className="text-[#2A9D8F]" /> : <Copy size={11} strokeWidth={1.7} />}
          </button>
          <span className="ml-auto rounded-full bg-[var(--tint-terracotta)] px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-[#C84A1F]">
            {workspace.plan}
          </span>
        </div>

        {/* Divider */}
        <div className="my-5 h-px bg-[var(--border-divider)]" />

        {/* Members */}
        <div className="flex items-center justify-between mb-3">
          <p className={EYEBROW_MUTED}>Team ({members.length})</p>
          <button type="button" onClick={() => setShowInvite(!showInvite)} className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#C84A1F] hover:opacity-80">
            <UserPlus size={11} strokeWidth={1.8} /> Invite
          </button>
        </div>

        <AnimatePresence>
          {showInvite && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="mb-3 flex gap-2">
                <input
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="name@example.com"
                  type="email"
                  className="flex-1 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-page)] px-3 py-2 font-sans text-[12px] text-[var(--text-default)] outline-none focus:border-[#C84A1F]"
                />
                <button type="button" onClick={() => void handleInvite()} className="rounded-lg bg-[#C84A1F] px-4 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-white hover:opacity-90">
                  Send
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex flex-col gap-2">
          {members.map((m) => (
            <div key={m.id} className="flex items-center gap-3">
              <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full font-sans text-[10px] font-medium text-white" style={{ background: m.avatarColor }}>
                {m.initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-sans text-[12px] font-medium text-[var(--text-default)]">{m.name}</p>
                <p className="font-mono text-[10px] text-[var(--text-faint)]">{m.email}</p>
              </div>
              <select
                value={m.role}
                onChange={(e) => void handleRoleChange(m.id, e.target.value as "admin" | "member")}
                disabled={m.isCurrentUser}
                className="font-mono text-[10px] uppercase text-[var(--text-muted)] bg-transparent border-0 outline-none cursor-pointer disabled:cursor-default"
              >
                <option value="admin">Admin</option>
                <option value="member">Member</option>
              </select>
              {!m.isCurrentUser && (
                <button type="button" onClick={() => void handleRemove(m.id, m.name)} className="text-[var(--text-faint)] transition-colors hover:text-[#C84A4A]">
                  <X size={13} strokeWidth={1.7} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Account section ──────────────────────────────────────────────────────────

function AccountSection() {
  const { user: authUser } = useAuth();
  const { mode: themeMode, setMode } = useThemeStore();
  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [linked, setLinked] = useState<LinkedAccount[]>([]);
  const { add: showToast } = useToastStore();

  useEffect(() => {
    setProfileUser(getCurrentUser());
    setSessions(getActiveSessions());
    setLinked(getLinkedAccounts());
  }, []);

  const handleLinkedToggle = async (id: string, service: string, connected: boolean) => {
    try {
      if (connected) {
        await mockDisconnectAccount(id);
        setLinked((prev) => prev.map((a) => (a.id === id ? { ...a, connected: false } : a)));
        showToast(`${service} disconnected`, "success");
      } else {
        const updated = await mockConnectAccount(id);
        setLinked((prev) => prev.map((a) => (a.id === id ? updated : a)));
        showToast(`${service} connected`, "success");
      }
    } catch {
      showToast("Failed", "error");
    }
  };

  const handleRevokeSession = async (id: string) => {
    await mockRevokeSession(id);
    setSessions((prev) => prev.filter((s) => s.id !== id));
    showToast("Session revoked", "success");
  };

  const displayName = profileUser?.name ?? authUser?.displayName ?? "User";
  const displayEmail = profileUser?.email ?? authUser?.email ?? "";
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <section>
      <p className={`${EYEBROW} mb-4`}>Account</p>
      <div className={`${CARD} p-6`}>
        {/* Identity */}
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full font-sans text-[15px] font-medium text-white" style={{ background: "#C84A1F" }}>
            {initials}
          </div>
          <div>
            <p className="font-sans text-[15px] font-medium text-[var(--text-default)]">{displayName}</p>
            <p className="font-mono text-[11px] text-[var(--text-muted)]">{displayEmail}</p>
          </div>
        </div>

        <div className="my-5 h-px bg-[var(--border-divider)]" />

        {/* Linked accounts */}
        <p className={`${EYEBROW_MUTED} mb-3`}>Linked Accounts</p>
        <div className="flex flex-col gap-2">
          {linked.map((a) => {
            const serviceIcon = a.service === "google"
              ? <SiGoogle size={14} color="#4285F4" />
              : a.service === "github"
              ? <SiGithub size={14} className="github-dark-invert text-[var(--text-default)]" />
              : <Globe size={14} strokeWidth={1.7} style={{ color: "var(--text-muted)" }} />;

            return (
              <div key={a.id} className="flex items-center gap-3">
                {serviceIcon}
                <span className="flex-1 font-sans text-[12px] text-[var(--text-default)] capitalize">
                  {a.service}
                  {a.accountIdentifier && (
                    <span className="ml-1 font-mono text-[10px] text-[var(--text-faint)]">{a.accountIdentifier}</span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => void handleLinkedToggle(a.id, a.service, a.connected)}
                  className="font-mono text-[10px] uppercase tracking-[0.12em] transition-colors"
                  style={{ color: a.connected ? "var(--text-muted)" : "#C84A1F" }}
                >
                  {a.connected ? "Disconnect" : "Connect"}
                </button>
              </div>
            );
          })}
        </div>

        <div className="my-5 h-px bg-[var(--border-divider)]" />

        {/* Appearance */}
        <p className={`${EYEBROW_MUTED} mb-3`}>Appearance</p>
        <div className="flex gap-2">
          {(["light", "dark", "auto"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className="flex-1 rounded-lg border py-2.5 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors"
              style={{
                borderColor: themeMode === m ? "var(--terracotta)" : "var(--border-soft)",
                background: themeMode === m ? "var(--tint-terracotta)" : "var(--bg-page)",
                color: themeMode === m ? "var(--terracotta)" : "var(--text-muted)",
              }}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="my-5 h-px bg-[var(--border-divider)]" />

        {/* Security */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[var(--text-muted)]">
            <Shield size={14} strokeWidth={1.7} />
            <p className={EYEBROW_MUTED}>Security</p>
          </div>
          <div className="flex items-center gap-1.5 text-[var(--text-faint)]">
            <Lock size={11} strokeWidth={1.7} />
            <span className="font-mono text-[10px]">{sessions.length} active session{sessions.length !== 1 ? "s" : ""}</span>
          </div>
        </div>
        {sessions.filter((s) => !s.isCurrent).length > 0 && (
          <button
            type="button"
            onClick={() => {
              sessions.filter((s) => !s.isCurrent).forEach((s) => void handleRevokeSession(s.id));
            }}
            className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#C84A4A] hover:underline"
          >
            Revoke all other sessions
          </button>
        )}
      </div>
    </section>
  );
}

// ─── Settings page ────────────────────────────────────────────────────────────

export function SettingsPage() {
  return (
    <div className="orch-page">
      <div className="mx-auto w-full max-w-4xl px-8 py-8">
        {/* Header */}
        <header className="mb-8">
          <p className={EYEBROW}>Settings</p>
          <h1 className="mt-1.5 font-sans text-[28px] font-medium leading-none tracking-tight text-[var(--text-default)]">
            Settings
          </h1>
          <p className="mt-1.5 font-sans text-[13px] text-[var(--text-muted)]">
            Workspace · Integrations · Account
          </p>
        </header>

        <div className="flex flex-col gap-10">
          <IntegrationsSection />
          <div className="grid grid-cols-2 gap-6">
            <WorkspaceSection />
            <AccountSection />
          </div>
        </div>
      </div>
      <Toaster />
    </div>
  );
}
