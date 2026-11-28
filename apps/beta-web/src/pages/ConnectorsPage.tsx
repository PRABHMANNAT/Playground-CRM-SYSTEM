import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarDays,
  Check,
  ChevronDown,
  Code2,
  Copy,
  GitBranch,
  Hash,
  RefreshCw,
  UserPlus,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Avatar from "../components/ui/Avatar";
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
import type {
  Integration,
  Member,
  MemberRole,
  Workspace,
} from "../lib/types/integrations";

// ─── Constants ────────────────────────────────────────────────────────────────

const CARD = "rounded-xl border border-[#E8E0D3] bg-white";
const EYEBROW = "font-mono text-[12px] uppercase tracking-[0.18em] text-[#C84A1F]";
const EYEBROW_MUTED = "font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A8378]";

// ─── Toast ────────────────────────────────────────────────────────────────────

function Toast({ message, visible, type = "teal" }: { message: string; visible: boolean; type?: "teal" | "terracotta" }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          className="fixed right-6 top-6 z-[600] flex items-center gap-2 rounded-xl px-4 py-3 shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
          style={{ background: type === "teal" ? "#2A9D8F" : "#C84A1F" }}
        >
          <Check size={13} strokeWidth={2} className="text-white" />
          <span className="font-sans text-[14px] font-medium text-white">{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function useToast() {
  const [state, setState] = useState({ visible: false, message: "", type: "teal" as "teal" | "terracotta" });
  const show = (message: string, type: "teal" | "terracotta" = "teal") => {
    setState({ visible: true, message, type });
    setTimeout(() => setState((s) => ({ ...s, visible: false })), 2500);
  };
  return { toastState: state, showToast: show };
}

// ─── Confirm Modal ────────────────────────────────────────────────────────────

type ConfirmConfig = { title: string; message: string; confirmLabel: string; onConfirm: () => void };

function ConfirmModal({ config, onClose }: { config: ConfirmConfig; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center">
      <div className="absolute inset-0 bg-[#1A1714]/40" onClick={onClose} />
      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.15 }} className="relative z-10 w-full max-w-[420px] rounded-2xl bg-white p-8 shadow-[0_24px_64px_rgba(0,0,0,0.12)]">
        <p className={`${EYEBROW} mb-3`}>{config.title}</p>
        <p className="font-sans text-[15px] leading-relaxed text-[#1A1714]">{config.message}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button type="button" onClick={onClose} className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#8A8378] hover:text-[#1A1714]">Cancel</button>
          <button type="button" onClick={() => { config.onConfirm(); onClose(); }} className="rounded-full bg-[#C84A4A] px-5 py-2.5 font-mono text-[12px] uppercase tracking-[0.14em] text-white hover:opacity-90">
            {config.confirmLabel}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Integration Icons ────────────────────────────────────────────────────────

function IntegrationIcon({ kind }: { kind: Integration["kind"] }) {
  const configs: Record<Integration["kind"], { bg: string; color: string; icon: React.ReactNode }> = {
    vscode: { bg: "rgba(0,122,204,0.08)", color: "#007ACC", icon: <Code2 size={20} strokeWidth={1.8} /> },
    slack: { bg: "rgba(74,21,75,0.06)", color: "#4A154B", icon: <Hash size={20} strokeWidth={1.8} /> },
    github: { bg: "rgba(26,22,18,0.06)", color: "#1A1714", icon: <GitBranch size={20} strokeWidth={1.8} /> },
    calendar: { bg: "rgba(66,133,244,0.08)", color: "#4285F4", icon: <CalendarDays size={20} strokeWidth={1.8} /> },
  };
  const { bg, color, icon } = configs[kind];
  return (
    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg" style={{ background: bg, color }}>
      {icon}
    </div>
  );
}

// ─── Slack Manage Modal ───────────────────────────────────────────────────────

function SlackManageModal({ onClose, onDisconnect }: { onClose: () => void; onDisconnect: () => void }) {
  const channels = ["#engineering", "#product", "#design"];
  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center">
      <div className="absolute inset-0 bg-[#1A1714]/40" onClick={onClose} />
      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} className="relative z-10 w-full max-w-[560px] rounded-2xl bg-white p-8 shadow-[0_24px_64px_rgba(0,0,0,0.12)]">
        <div className="mb-6 flex items-center gap-3">
          <IntegrationIcon kind="slack" />
          <p className="flex-1 font-sans text-[19px] font-medium text-[#1A1714]">Slack</p>
          <button type="button" onClick={onClose} className="text-[#8A8378] hover:text-[#1A1714]"><X size={15} /></button>
        </div>
        <p className={`mb-3 ${EYEBROW_MUTED}`}>Connected Channels</p>
        <div className="flex flex-col gap-3 rounded-xl border border-[#E8E0D3] p-4">
          {channels.map((ch) => (
            <div key={ch} className="flex items-center justify-between">
              <span className="font-mono text-[14px] text-[#1A1714]">{ch}</span>
              <div className="flex items-center gap-3">
                <span className="font-mono text-[11px] text-[#8A8378]">synced 2h ago</span>
                <button type="button" className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#C84A4A] hover:underline">Remove</button>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6 flex items-center justify-between">
          <button type="button" onClick={() => { onDisconnect(); onClose(); }} className="font-mono text-[12px] uppercase tracking-[0.12em] text-[#C84A4A] hover:underline">Disconnect Slack</button>
          <button type="button" onClick={onClose} className="rounded-full bg-[#C84A1F] px-5 py-2.5 font-mono text-[12px] uppercase tracking-[0.14em] text-white hover:opacity-90">Done</button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── GitHub Manage Modal ──────────────────────────────────────────────────────

function GitHubManageModal({ onClose, onDisconnect }: { onClose: () => void; onDisconnect: () => void }) {
  const [syncPRs, setSyncPRs] = useState(true);
  const [syncCommits, setSyncCommits] = useState(true);
  const [syncIssues, setSyncIssues] = useState(false);

  const SmallToggle = ({ on, setOn }: { on: boolean; setOn: (v: boolean) => void }) => (
    <button type="button" role="switch" aria-checked={on} onClick={() => setOn(!on)} className="relative flex h-5 w-9 flex-shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200" style={{ background: on ? "#C84A1F" : "#E8E0D3" }}>
      <span className="absolute h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200" style={{ transform: on ? "translateX(18px)" : "translateX(2px)" }} />
    </button>
  );

  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center">
      <div className="absolute inset-0 bg-[#1A1714]/40" onClick={onClose} />
      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} className="relative z-10 w-full max-w-[560px] rounded-2xl bg-white p-8 shadow-[0_24px_64px_rgba(0,0,0,0.12)]">
        <div className="mb-6 flex items-center gap-3">
          <IntegrationIcon kind="github" />
          <p className="flex-1 font-sans text-[19px] font-medium text-[#1A1714]">GitHub</p>
          <button type="button" onClick={onClose} className="text-[#8A8378] hover:text-[#1A1714]"><X size={15} /></button>
        </div>
        <div className="flex flex-col gap-4">
          <div>
            <p className={`mb-1.5 ${EYEBROW_MUTED}`}>Repository</p>
            <select className="w-full rounded-lg border border-[#E8E0D3] bg-white px-3 py-2.5 font-mono text-[13px] text-[#1A1714] outline-none focus:border-[#C84A1F]">
              <option>orchestra-app/web</option>
              <option>orchestra-app/api</option>
              <option>orchestra-app/mobile</option>
            </select>
          </div>
          <div>
            <p className={`mb-1.5 ${EYEBROW_MUTED}`}>Branch</p>
            <select className="w-full rounded-lg border border-[#E8E0D3] bg-white px-3 py-2.5 font-mono text-[13px] text-[#1A1714] outline-none focus:border-[#C84A1F]">
              <option>main</option>
              <option>develop</option>
              <option>feature/socrates-panel</option>
            </select>
          </div>
          <div className="flex flex-col gap-3 rounded-xl border border-[#E8E0D3] p-4">
            {([["Sync pull requests", syncPRs, setSyncPRs], ["Sync commits to timeline", syncCommits, setSyncCommits], ["Sync issues", syncIssues, setSyncIssues]] as [string, boolean, (v: boolean) => void][]).map(([label, on, setOn]) => (
              <div key={label} className="flex items-center justify-between">
                <span className="font-sans text-[14px] text-[#1A1714]">{label}</span>
                <SmallToggle on={on} setOn={setOn} />
              </div>
            ))}
          </div>
        </div>
        <div className="mt-6 flex items-center justify-between">
          <button type="button" onClick={() => { onDisconnect(); onClose(); }} className="font-mono text-[12px] uppercase tracking-[0.12em] text-[#C84A4A] hover:underline">Disconnect GitHub</button>
          <button type="button" onClick={onClose} className="rounded-full bg-[#C84A1F] px-5 py-2.5 font-mono text-[12px] uppercase tracking-[0.14em] text-white hover:opacity-90">Save</button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Calendar Manage Modal ────────────────────────────────────────────────────

function CalendarManageModal({ onClose, onDisconnect }: { onClose: () => void; onDisconnect: () => void }) {
  const [cals, setCals] = useState<Record<string, boolean>>({ Engineering: true, Product: true, Personal: false, Holidays: false });
  const [dashboard, setDashboard] = useState(true);

  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center">
      <div className="absolute inset-0 bg-[#1A1714]/40" onClick={onClose} />
      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} className="relative z-10 w-full max-w-[560px] rounded-2xl bg-white p-8 shadow-[0_24px_64px_rgba(0,0,0,0.12)]">
        <div className="mb-6 flex items-center gap-3">
          <IntegrationIcon kind="calendar" />
          <p className="flex-1 font-sans text-[19px] font-medium text-[#1A1714]">Google Calendar</p>
          <button type="button" onClick={onClose} className="text-[#8A8378] hover:text-[#1A1714]"><X size={15} /></button>
        </div>
        <p className={`mb-3 ${EYEBROW_MUTED}`}>Synced Calendars</p>
        <div className="flex flex-col gap-2.5 rounded-xl border border-[#E8E0D3] p-4">
          {Object.entries(cals).map(([name, checked]) => (
            <label key={name} className="flex cursor-pointer items-center gap-3">
              <input type="checkbox" checked={checked} onChange={() => setCals((c) => ({ ...c, [name]: !c[name] }))} className="h-4 w-4 accent-[#C84A1F]" />
              <span className="font-sans text-[14px] text-[#1A1714]">{name}</span>
            </label>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between rounded-xl border border-[#E8E0D3] px-4 py-3">
          <span className="font-sans text-[14px] text-[#1A1714]">Show meetings on dashboard</span>
          <button type="button" role="switch" aria-checked={dashboard} onClick={() => setDashboard(!dashboard)} className="relative flex h-5 w-9 flex-shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200" style={{ background: dashboard ? "#C84A1F" : "#E8E0D3" }}>
            <span className="absolute h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200" style={{ transform: dashboard ? "translateX(18px)" : "translateX(2px)" }} />
          </button>
        </div>
        <div className="mt-6 flex items-center justify-between">
          <button type="button" onClick={() => { onDisconnect(); onClose(); }} className="font-mono text-[12px] uppercase tracking-[0.12em] text-[#C84A4A] hover:underline">Disconnect Calendar</button>
          <button type="button" onClick={onClose} className="rounded-full bg-[#C84A1F] px-5 py-2.5 font-mono text-[12px] uppercase tracking-[0.14em] text-white hover:opacity-90">Save</button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Integration Card ─────────────────────────────────────────────────────────

function IntegrationCard({
  integration,
  onConnect,
  onManage,
}: {
  integration: Integration;
  onConnect: () => Promise<void>;
  onManage: () => void;
}) {
  const [connecting, setConnecting] = useState(false);
  const [justConnected, setJustConnected] = useState(false);
  const connected = integration.status === "connected";

  const handleConnect = async () => {
    setConnecting(true);
    await onConnect();
    setConnecting(false);
    setJustConnected(true);
    setTimeout(() => setJustConnected(false), 1600);
  };

  return (
    <div className={`${CARD} relative flex min-h-[220px] flex-col overflow-hidden p-6 transition-all duration-200 hover:-translate-y-px hover:shadow-[0_4px_16px_rgba(0,0,0,0.04)]`}>
      <AnimatePresence>
        {justConnected && (
          <motion.div
            initial={{ opacity: 0.7, scale: 1 }}
            animate={{ opacity: 0, scale: 1.04 }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            className="pointer-events-none absolute inset-0 rounded-xl border-2 border-[#2A9D8F]"
          />
        )}
      </AnimatePresence>

      <div className="flex items-center gap-3">
        <IntegrationIcon kind={integration.kind} />
        <p className="font-sans text-[19px] font-medium text-[#1A1714]">{integration.name}</p>
      </div>

      <p className="mt-3 line-clamp-3 font-sans text-[14px] leading-relaxed text-[#8A8378]">{integration.description}</p>

      <div className="mt-4">
        <motion.span
          layout
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em]"
          animate={connected
            ? { backgroundColor: "rgba(42,157,143,0.08)", color: "#2A9D8F" }
            : { backgroundColor: "rgba(200,74,31,0.08)", color: "#C84A1F" }}
          transition={{ type: "spring", stiffness: 260, damping: 22 }}
        >
          {connected && <Check size={10} strokeWidth={2.5} />}
          {connected ? "Connected" : "Not Configured"}
        </motion.span>
      </div>

      <AnimatePresence>
        {connected && integration.meta && (
          <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-1.5 font-mono text-[11px] text-[#8A8378]">
            {integration.meta}
          </motion.p>
        )}
      </AnimatePresence>

      <div className="flex-1" />

      <div className="mt-4">
        {connected ? (
          <button type="button" onClick={integration.kind === "vscode" ? () => {} : onManage}
            className="w-full rounded-full border border-[#1A1714] py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#1A1714] transition-colors hover:bg-[#FAF7F1]">
            {integration.kind === "vscode" ? "Open in VS Code" : "Manage"}
          </button>
        ) : (
          <button type="button" onClick={() => void handleConnect()} disabled={connecting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#C84A1F] py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-white transition-opacity hover:opacity-90 disabled:opacity-60">
            {connecting ? <RefreshCw size={12} strokeWidth={2} className="animate-spin" /> : `Connect ${integration.name}`}
          </button>
        )}
        {!connected && integration.disclaimer && (
          <p className="mt-2 font-mono text-[10px] leading-relaxed text-[#C8C0B8]">{integration.disclaimer}</p>
        )}
      </div>
    </div>
  );
}

// ─── Workspace Settings Card ──────────────────────────────────────────────────

function InlineField({ label, value, onChange, readOnly, mono }: {
  label: string; value: string; onChange?: (v: string) => void; readOnly?: boolean; mono?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [temp, setTemp] = useState(value);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (editing) ref.current?.focus(); }, [editing]);
  const save = () => { onChange?.(temp); setEditing(false); };

  return (
    <div>
      <p className={`mb-1.5 ${EYEBROW_MUTED}`}>{label}</p>
      {editing ? (
        <input ref={ref} value={temp} onChange={(e) => setTemp(e.target.value)} onBlur={save}
          onKeyDown={(e) => { if (e.key === "Enter") save(); if (e.key === "Escape") { setTemp(value); setEditing(false); } }}
          className={`border-b border-[#C84A1F] bg-transparent pb-0.5 outline-none ${mono ? "font-mono text-[14px]" : "font-sans text-[16px] font-medium"} text-[#1A1714]`} />
      ) : (
        <span onClick={readOnly ? undefined : () => setEditing(true)}
          className={`${readOnly ? "" : "cursor-pointer border-b border-transparent hover:border-[#E8E0D3]"} ${mono ? "font-mono text-[14px] text-[#8A8378]" : "font-sans text-[16px] font-medium text-[#1A1714]"}`}>
          {value}
        </span>
      )}
    </div>
  );
}

function WorkspaceSettingsCard({ workspace, onUpdate, onShowToast }: {
  workspace: Workspace; onUpdate: (w: Workspace) => void; onShowToast: (msg: string) => void;
}) {
  const [name, setName] = useState(workspace.name);
  const [showDelete, setShowDelete] = useState(false);
  const [deleteInput, setDeleteInput] = useState("");

  const handleNameSave = async (v: string) => {
    setName(v);
    const updated = await updateWorkspace({ name: v });
    onUpdate(updated);
    onShowToast("Workspace name updated");
  };

  const createdDaysAgo = Math.floor((Date.now() - new Date(workspace.createdAt).getTime()) / 86400000);
  const createdFormatted = new Date(workspace.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  return (
    <>
      <div className={`${CARD} p-7`}>
        <p className={`${EYEBROW} mb-1`}>Workspace Settings</p>
        <p className="font-sans text-[20px] font-medium text-[#1A1714]">Identity</p>
        <div className="mt-6 flex flex-col gap-5">
          <InlineField label="Workspace Name" value={name} onChange={(v) => void handleNameSave(v)} />
          <div>
            <p className={`mb-1.5 ${EYEBROW_MUTED}`}>Workspace Slug</p>
            <div className="flex items-center gap-3">
              <span className="font-mono text-[14px] text-[#8A8378]">{workspace.slug}</span>
              <button type="button" onClick={() => navigator.clipboard?.writeText(workspace.slug)} className="flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.1em] text-[#8A8378] hover:text-[#1A1714]">
                <Copy size={11} strokeWidth={1.8} /> Copy
              </button>
            </div>
          </div>
          <InlineField label="Created" value={`${createdFormatted} · ${createdDaysAgo} days ago`} readOnly mono />
          <div>
            <p className={`mb-1.5 ${EYEBROW_MUTED}`}>Plan</p>
            <span className="rounded-full bg-[rgba(200,74,31,0.08)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[#C84A1F]">{workspace.plan}</span>
          </div>
        </div>
        <div className="mt-6 border-t border-[#F2EDE6] pt-4">
          <button type="button" onClick={() => setShowDelete(true)} className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#C84A4A] hover:underline">
            Delete Workspace
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showDelete && (
          <div className="fixed inset-0 z-[500] flex items-center justify-center">
            <div className="absolute inset-0 bg-[#1A1714]/40" onClick={() => setShowDelete(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} className="relative z-10 w-full max-w-[480px] rounded-2xl bg-white p-8 shadow-[0_24px_64px_rgba(0,0,0,0.12)]">
              <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-[#C84A4A]">Delete Workspace</p>
              <p className="mt-3 font-sans text-[15px] leading-relaxed text-[#1A1714]">
                This will permanently delete all project memory, timeline events, and artifacts. <strong>This cannot be undone.</strong>
              </p>
              <p className="mt-4 font-sans text-[14px] text-[#8A8378]">Type <span className="font-mono font-medium text-[#1A1714]">{name}</span> to confirm.</p>
              <input value={deleteInput} onChange={(e) => setDeleteInput(e.target.value)} className="mt-2 w-full rounded-lg border border-[#E8E0D3] bg-[#FAF7F1] px-3 py-2.5 font-mono text-[14px] text-[#1A1714] outline-none focus:border-[#C84A4A]" placeholder={name} />
              <div className="mt-6 flex items-center justify-end gap-3">
                <button type="button" onClick={() => { setDeleteInput(""); setShowDelete(false); }} className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#8A8378] hover:text-[#1A1714]">Cancel</button>
                <button type="button" disabled={deleteInput !== name} className="rounded-full bg-[#C84A4A] px-5 py-2.5 font-mono text-[12px] uppercase tracking-[0.14em] text-white disabled:cursor-not-allowed disabled:opacity-40 hover:opacity-90">
                  Delete Forever
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

// ─── Role Dropdown ────────────────────────────────────────────────────────────

function RoleDropdown({ role, onChange, locked }: { role: MemberRole; onChange: (r: MemberRole) => void; locked?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => !locked && setOpen((o) => !o)}
        className={`flex items-center gap-1 rounded-full border border-[#E8E0D3] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] ${locked ? "cursor-default text-[#8A8378]" : "text-[#5A5450] hover:border-[#C84A1F]"}`}>
        {role}
        {!locked && <ChevronDown size={10} strokeWidth={2} />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} transition={{ duration: 0.1 }}
            className="absolute right-0 top-full z-10 mt-1 overflow-hidden rounded-lg border border-[#E8E0D3] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
            {(["admin", "member"] as MemberRole[]).map((r) => (
              <button key={r} type="button" onClick={() => { onChange(r); setOpen(false); }}
                className={`flex w-full items-center gap-2 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.1em] hover:bg-[#FAF7F1] ${r === role ? "text-[#C84A1F]" : "text-[#5A5450]"}`}>
                {r === role && <Check size={10} strokeWidth={2.5} />}
                {r}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Invite Modal ─────────────────────────────────────────────────────────────

function InviteModal({ onClose, onSend }: { onClose: () => void; onSend: (email: string, role: MemberRole) => Promise<void> }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<MemberRole>("member");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailValid || busy) return;
    setBusy(true);
    await onSend(email, role);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center">
      <div className="absolute inset-0 bg-[#1A1714]/40" onClick={onClose} />
      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} className="relative z-10 w-full max-w-[480px] rounded-2xl bg-white p-8 shadow-[0_24px_64px_rgba(0,0,0,0.12)]">
        <div className="mb-1 flex items-center justify-between">
          <p className="font-sans text-[23px] font-medium text-[#1A1714]">Invite teammate</p>
          <button type="button" onClick={onClose} className="text-[#8A8378] hover:text-[#1A1714]"><X size={15} /></button>
        </div>
        <p className="mb-6 font-sans text-[14px] text-[#8A8378]">They'll get an email with a join link.</p>
        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
          <div>
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="name@company.com"
              className="w-full rounded-full border border-[#E8E0D3] bg-white px-4 py-3 font-sans text-[14px] text-[#1A1714] outline-none placeholder:text-[#C8C0B8] focus:border-[#C84A1F]" />
            {email && !emailValid && <p className="mt-1 font-mono text-[11px] text-[#C84A4A]">Enter a valid email address</p>}
          </div>
          <select value={role} onChange={(e) => setRole(e.target.value as MemberRole)}
            className="w-full rounded-full border border-[#E8E0D3] bg-white px-4 py-3 font-mono text-[13px] text-[#1A1714] outline-none focus:border-[#C84A1F]">
            <option value="member">Member</option>
            <option value="admin">Admin</option>
          </select>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Add a note (optional)"
            className="w-full resize-none rounded-xl border border-[#E8E0D3] bg-[#FAF7F1] px-4 py-3 font-sans text-[14px] text-[#1A1714] outline-none placeholder:text-[#C8C0B8] focus:border-[#C84A1F]" />
          <div className="flex items-center justify-end gap-3 pt-1">
            <button type="button" onClick={onClose} className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#8A8378] hover:text-[#1A1714]">Cancel</button>
            <button type="submit" disabled={!emailValid || busy}
              className="flex items-center gap-2 rounded-full bg-[#C84A1F] px-5 py-2.5 font-mono text-[12px] uppercase tracking-[0.14em] text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
              {busy && <RefreshCw size={11} strokeWidth={2} className="animate-spin" />}
              Send Invite
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

// ─── Invite & Access Card ─────────────────────────────────────────────────────

function InviteAccessCard({ onShowToast }: { onShowToast: (msg: string, type?: "teal" | "terracotta") => void }) {
  const [members, setMembers] = useState<Member[]>([]);
  const [showInvite, setShowInvite] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmConfig | null>(null);

  useEffect(() => { setMembers(getMembers()); }, []);

  const handleRoleChange = async (id: string, role: MemberRole) => {
    const updated = await updateMemberRole(id, role);
    setMembers((prev) => prev.map((m) => m.id === id ? { ...m, role: updated.role } : m));
  };

  const handleRemove = (member: Member) => {
    setConfirm({
      title: "Remove Member",
      message: `Remove ${member.name} from this workspace? They'll lose access immediately.`,
      confirmLabel: "Remove",
      onConfirm: async () => {
        await removeMember(member.id);
        setMembers((prev) => prev.filter((m) => m.id !== member.id));
        onShowToast(`${member.name} removed`, "terracotta");
      },
    });
  };

  const handleInviteSend = async (email: string, role: MemberRole) => {
    const newMember = await inviteMember(email, role);
    setMembers((prev) => [...prev, newMember]);
    onShowToast(`Invite sent to ${email}`);
  };

  return (
    <>
      <div id="team-section" className={`${CARD} p-7`}>
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className={`${EYEBROW} mb-1`}>Invite & Access</p>
            <p className="font-sans text-[20px] font-medium text-[#1A1714]">Team members</p>
          </div>
          <span className="rounded-full border border-[#E8E0D3] bg-[#FAF7F1] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[#5A5450]">
            {members.length} members
          </span>
        </div>

        <div className="flex flex-col">
          {members.map((member, i) => (
            <div key={member.id}>
              {i > 0 && <div className="h-px bg-[#F2EDE6]" />}
              <div className="group flex items-center gap-3 py-3.5">
                <Avatar seed={member.name} size={36} name={member.name} role={member.role} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-sans text-[14px] font-medium text-[#1A1714]">{member.name}</span>
                    <span className="text-[#C8C0B8]">·</span>
                    <span className="font-mono text-[12px] text-[#8A8378]">{member.email}</span>
                  </div>
                  {member.status === "pending" && (
                    <span className="mt-1 inline-block rounded-full bg-[rgba(229,166,99,0.12)] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#E5A663]">
                      Pending Invite
                    </span>
                  )}
                </div>
                <RoleDropdown role={member.role} onChange={(r) => void handleRoleChange(member.id, r)} locked={member.isCurrentUser} />
                {!member.isCurrentUser && (
                  <button type="button" onClick={() => handleRemove(member)}
                    className="ml-1 opacity-0 transition-opacity group-hover:opacity-100 font-mono text-[11px] uppercase tracking-[0.1em] text-[#C84A4A] hover:underline">
                    Remove
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 border-t border-[#F2EDE6] pt-4">
          <button type="button" onClick={() => setShowInvite(true)}
            className="flex items-center gap-2 rounded-full border border-[#C84A1F] px-5 py-2.5 font-mono text-[12px] uppercase tracking-[0.14em] text-[#C84A1F] transition-colors hover:bg-[rgba(200,74,31,0.04)]">
            <UserPlus size={13} strokeWidth={2} />
            Invite New Member
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showInvite && <InviteModal onClose={() => setShowInvite(false)} onSend={handleInviteSend} />}
        {confirm && <ConfirmModal config={confirm} onClose={() => setConfirm(null)} />}
      </AnimatePresence>
    </>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function ConnectorsPage() {
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [activeModal, setActiveModal] = useState<"slack" | "github" | "calendar" | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const { toastState, showToast } = useToast();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    setIntegrations(getIntegrations());
    setWorkspace(getWorkspaceSettings());
  }, []);

  useEffect(() => {
    const focus = searchParams.get("focus");
    if (!focus) return;
    if (focus === "team") {
      setTimeout(() => document.getElementById("team-section")?.scrollIntoView({ behavior: "smooth", block: "start" }), 200);
      return;
    }
    setFocusedId(focus);
    setTimeout(() => setFocusedId(null), 2000);
  }, [searchParams]);

  const handleConnect = async (id: string) => {
    const updated = await connectIntegration(id);
    setIntegrations((prev) => prev.map((i) => i.id === id ? updated : i));
    showToast(`${updated.name} connected`);
  };

  const handleDisconnect = async (id: string) => {
    const updated = await disconnectIntegration(id);
    setIntegrations((prev) => prev.map((i) => i.id === id ? updated : i));
    showToast(`${updated.name} disconnected`, "terracotta");
  };

  return (
    <main className="h-full overflow-y-auto px-8 py-8">
      <header>
        <p className={EYEBROW}>Integrations</p>
        <h1 className="mt-2 font-sans text-[48px] font-medium leading-none tracking-tight text-[#1A1714]">Integrations</h1>
        <div className="mt-2.5 flex flex-col gap-1">
          <div className="h-px w-20 bg-[#C84A1F]" />
          <div className="h-px w-10 bg-[#E8E0D3]" />
        </div>
        <p className="mt-3 max-w-prose font-sans text-[15px] text-[#8A8378]">
          Connect external tools to the same project memory Socrates uses.
        </p>
      </header>

      <div className="mt-10">
        <p className={`mb-4 ${EYEBROW_MUTED}`}>Connected Tools</p>
        <div className="grid grid-cols-2 gap-5">
          {integrations.map((integration) => (
            <div key={integration.id} className="relative">
              {/* Focus pulse ring from dashboard deep-link */}
              <AnimatePresence>
                {focusedId === integration.id && (
                  <motion.div
                    initial={{ opacity: 0.8, scale: 1 }}
                    animate={{ opacity: 0, scale: 1.03 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                    className="pointer-events-none absolute inset-0 rounded-xl border-2 border-[#C84A1F]"
                  />
                )}
              </AnimatePresence>
              <IntegrationCard
                integration={integration}
                onConnect={() => handleConnect(integration.id)}
                onManage={() => {
                  if (integration.kind === "slack") setActiveModal("slack");
                  if (integration.kind === "github") setActiveModal("github");
                  if (integration.kind === "calendar") setActiveModal("calendar");
                }}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-14">
        <p className={`mb-1 ${EYEBROW_MUTED}`}>Settings</p>
        <h2 className="font-sans text-[30px] font-medium text-[#1A1714]">Workspace</h2>
        <p className="mt-1 font-sans text-[14px] text-[#8A8378]">Manage your workspace and team access.</p>
        <div className="mt-6 flex flex-col gap-6">
          {workspace && <WorkspaceSettingsCard workspace={workspace} onUpdate={setWorkspace} onShowToast={showToast} />}
          <InviteAccessCard onShowToast={showToast} />
        </div>
      </div>

      <AnimatePresence>
        {activeModal === "slack" && <SlackManageModal onClose={() => setActiveModal(null)} onDisconnect={() => void handleDisconnect("slack")} />}
        {activeModal === "github" && <GitHubManageModal onClose={() => setActiveModal(null)} onDisconnect={() => void handleDisconnect("github")} />}
        {activeModal === "calendar" && <CalendarManageModal onClose={() => setActiveModal(null)} onDisconnect={() => void handleDisconnect("calendar")} />}
      </AnimatePresence>

      <Toast message={toastState.message} visible={toastState.visible} type={toastState.type} />
    </main>
  );
}
