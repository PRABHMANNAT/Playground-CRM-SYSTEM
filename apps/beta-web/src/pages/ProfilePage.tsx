import { AnimatePresence, motion } from "framer-motion";
import Avatar from "../components/ui/Avatar";
import {
  Camera,
  Globe,
  ImagePlus,
  Laptop,
  Lock,
  Mail,
  Minus,
  Plus,
  Shield,
  Smartphone,
  Tablet,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import type { Area, Point } from "react-easy-crop";
import { SiGithub, SiGoogle } from "react-icons/si";
import type {
  LinkedAccount,
  NotificationPref,
  Session,
  User,
  Workspace,
} from "../lib/types/profile";
import {
  getWorkspaces as getMockWorkspaces,
  getLinkedAccounts as getMockLinked,
  getCurrentUser as getMockUser,
  getNotificationPrefs as getMockPrefs,
  getActiveSessions as getMockSessions,
  updateUser as mockUpdateUser,
  updateNotificationPref as mockUpdatePref,
  revokeSession as mockRevokeSession,
  switchWorkspace as mockSwitchWorkspace,
  connectAccount as mockConnectAccount,
  disconnectAccount as mockDisconnectAccount,
} from "../lib/mock/profile";
import { Toaster, useToastStore } from "../components/ui/Toaster";
import { useThemeStore } from "../store/themeStore";

// ─── Constants ────────────────────────────────────────────────────────────────

const CARD = "card-hover rounded-xl border border-[var(--border-soft)] bg-[var(--bg-card)] transition-all duration-150";
const EYEBROW = "font-mono text-[12px] uppercase tracking-[0.18em] text-[#C84A1F]";
const EYEBROW_MUTED = "font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A8378]";
const TIMEZONES = ["Asia/Kolkata · GMT+5:30","America/New_York · GMT-5:00","America/Los_Angeles · GMT-8:00","Europe/London · GMT+0:00","Europe/Paris · GMT+1:00","Asia/Tokyo · GMT+9:00","Australia/Sydney · GMT+11:00"];

// ─── Canvas crop helper ───────────────────────────────────────────────────────

async function getCroppedImg(imageSrc: string, pixelCrop: Area): Promise<string> {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = imageSrc;
  });
  const canvas = document.createElement("canvas");
  const SIZE = 240;
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas context");
  ctx.drawImage(image, pixelCrop.x, pixelCrop.y, pixelCrop.width, pixelCrop.height, 0, 0, SIZE, SIZE);
  return canvas.toDataURL("image/jpeg", 0.92);
}

// ─── Toggle Switch ────────────────────────────────────────────────────────────

function ToggleSwitch({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
  return (
    <motion.button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={onToggle}
      className="relative flex h-[22px] w-10 flex-shrink-0 cursor-pointer items-center rounded-full overflow-hidden"
      animate={{ backgroundColor: enabled ? "var(--terracotta)" : "var(--bg-hover)" }}
      transition={{ duration: 0.2 }}
      style={{ boxShadow: enabled ? "0 0 0 3px rgba(200,74,31,0.12)" : "none" }}
    >
      <AnimatePresence>
        {enabled && (
          <motion.span
            key="pulse"
            className="pointer-events-none absolute inset-0 rounded-full bg-[#C84A1F]"
            initial={{ scale: 1, opacity: 0.4 }}
            animate={{ scale: 2, opacity: 0 }}
            exit={{}}
            transition={{ duration: 0.3 }}
          />
        )}
      </AnimatePresence>
      <motion.span
        className="absolute h-[18px] w-[18px] rounded-full bg-[var(--bg-card)] shadow-sm"
        animate={{ x: enabled ? 20 : 2 }}
        transition={{ type: "spring", stiffness: 500, damping: 28 }}
      />
    </motion.button>
  );
}

// ─── Avatar Upload Modal ──────────────────────────────────────────────────────

function AvatarUploadModal({ onSave, onClose, hasExisting }: { onSave: (url: string) => void; onClose: () => void; hasExisting: boolean }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedArea, setCroppedArea] = useState<Area | null>(null);
  const [saving, setSaving] = useState(false);
  const toast = useToastStore((s) => s.add);

  const loadFile = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => setImageSrc(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!imageSrc || !croppedArea) return;
    setSaving(true);
    const url = await getCroppedImg(imageSrc, croppedArea);
    onSave(url);
    toast("Photo updated", "success");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[400] flex items-center justify-center">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" onClick={onClose} />
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.2 }}
        className="relative z-10 w-full max-w-[480px] rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-elevated)] p-8 shadow-[var(--shadow-elevated)]">
        <div className="mb-1 flex items-center justify-between">
          <p className="font-sans text-[21px] font-medium text-[var(--text-default)]">Update profile photo</p>
          <button type="button" onClick={onClose} className="text-[var(--text-muted)] hover:text-[var(--text-default)]"><X size={15} /></button>
        </div>
        <p className="mb-6 font-sans text-[14px] text-[var(--text-muted)]">Choose an image and adjust the crop.</p>

        {imageSrc ? (
          <div>
            <div className="relative mx-auto h-[280px] w-[280px] overflow-hidden rounded-xl">
              <Cropper image={imageSrc} crop={crop} zoom={zoom} aspect={1} cropShape="round" showGrid={false}
                onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_, area) => setCroppedArea(area)} />
            </div>
            <div className="mt-4 flex items-center gap-3">
              <Minus size={14} className="text-[var(--text-muted)]" />
              <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))}
                className="flex-1 accent-[#C84A1F]" />
              <Plus size={14} className="text-[var(--text-muted)]" />
            </div>
          </div>
        ) : (
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => { e.preventDefault(); setIsDragging(false); const f = e.dataTransfer.files[0]; if (f) loadFile(f); }}
            className="flex h-[240px] flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed transition-all duration-150"
            style={{
              borderColor: isDragging ? "var(--terracotta)" : "var(--border-stronger)",
              background: isDragging ? "var(--tint-terracotta)" : "var(--bg-inset)"
            }}
          >
            <ImagePlus size={32} strokeWidth={1.4} style={{ color: isDragging ? "var(--terracotta)" : "var(--text-muted)" }} />
            <p className="font-sans text-[14px] font-medium text-[var(--text-default)]">Drag and drop an image</p>
            <p className="font-sans text-[13px] text-[var(--text-muted)]">or</p>
            <button type="button" onClick={() => fileRef.current?.click()}
              className="rounded-full border border-[var(--border-stronger)] px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-default)] hover:bg-[var(--bg-hover)]">
              Choose Image
            </button>
            <p className="font-mono text-[11px] text-[var(--text-muted)]">Max 5 MB · PNG, JPG, or WEBP</p>
          </div>
        )}
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); }} />

        <div className="mt-6 flex items-center justify-between">
          <div className="flex gap-2">
            {hasExisting && <button type="button" onClick={() => { onSave(""); onClose(); }} className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#C84A4A] hover:underline">Remove photo</button>}
          </div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={onClose} className="font-mono text-[12px] uppercase tracking-[0.14em] text-[var(--text-muted)] hover:text-[var(--text-default)]">Cancel</button>
            <button type="button" onClick={() => void handleSave()} disabled={!imageSrc || saving}
              className="flex items-center gap-2 rounded-full bg-[var(--terracotta)] px-5 py-2.5 font-mono text-[12px] uppercase tracking-[0.14em] text-white hover:opacity-90 disabled:opacity-40">
              {saving && <motion.span animate={{ rotate: 360 }} transition={{ duration: 0.6, repeat: Infinity, ease: "linear" }} className="h-3 w-3 rounded-full border-2 border-white border-t-transparent" />}
              Save
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Edit Profile Modal ───────────────────────────────────────────────────────

function EditProfileModal({ user, onSave, onClose }: { user: User; onSave: (u: User) => void; onClose: () => void }) {
  const [form, setForm] = useState({ name: user.name, title: user.title ?? "", timezone: user.timezone, bio: user.bio ?? "" });
  const [saving, setSaving] = useState(false);
  const toast = useToastStore((s) => s.add);
  const isDirty = form.name !== user.name || form.title !== (user.title ?? "") || form.timezone !== user.timezone || form.bio !== (user.bio ?? "");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDirty) return;
    setSaving(true);
    await new Promise((r) => setTimeout(r, 400));
    const updated = await mockUpdateUser({ name: form.name, title: form.title, timezone: form.timezone, bio: form.bio });
    onSave(updated);
    toast("Profile updated", "success");
    onClose();
  };

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const inputCls = "w-full rounded-full border border-[#E8E0D3] bg-white px-4 py-2.5 font-sans text-[14px] text-[#1A1714] outline-none focus:border-[#C84A1F]";

  return (
    <div className="fixed inset-0 z-[400] flex items-center justify-center">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-[#1A1714]/50" onClick={onClose} />
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.2 }}
        className="relative z-10 w-full max-w-[560px] rounded-2xl bg-white p-8 shadow-[0_24px_64px_rgba(0,0,0,0.16)]">
        <div className="mb-1 flex items-center justify-between">
          <p className="font-sans text-[21px] font-medium text-[#1A1714]">Edit profile</p>
          <button type="button" onClick={onClose} className="text-[#8A8378] hover:text-[#1A1714]"><X size={15} /></button>
        </div>
        <p className="mb-6 font-sans text-[14px] text-[#8A8378]">Update how you appear in this workspace.</p>
        <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-4">
          {[{ key: "name", label: "Name" }, { key: "title", label: "Title" }].map(({ key, label }) => (
            <div key={key}>
              <p className={`mb-1.5 ${EYEBROW_MUTED}`}>{label}</p>
              <input value={form[key as keyof typeof form]} onChange={set(key)} className={inputCls} />
            </div>
          ))}
          <div>
            <p className={`mb-1.5 ${EYEBROW_MUTED}`}>Timezone</p>
            <select value={form.timezone} onChange={set("timezone")} className={inputCls.replace("rounded-full", "rounded-xl")}>
              {TIMEZONES.map((tz) => <option key={tz}>{tz}</option>)}
            </select>
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <p className={EYEBROW_MUTED}>Bio</p>
              <span className="font-mono text-[11px] text-[#C8C0B8]">{form.bio.length} / 200</span>
            </div>
            <textarea value={form.bio} onChange={set("bio")} rows={3} maxLength={200}
              className="w-full resize-none rounded-2xl border border-[#E8E0D3] bg-white px-4 py-3 font-sans text-[14px] text-[#1A1714] outline-none focus:border-[#C84A1F]" />
          </div>
          <div className="flex items-center justify-end gap-3 pt-1">
            <button type="button" onClick={onClose} className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#8A8378] hover:text-[#1A1714]">Cancel</button>
            <button type="submit" disabled={!isDirty || saving}
              className="flex items-center gap-2 rounded-full bg-[#C84A1F] px-5 py-2.5 font-mono text-[12px] uppercase tracking-[0.14em] text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
              {saving && <motion.span animate={{ rotate: 360 }} transition={{ duration: 0.6, repeat: Infinity, ease: "linear" }} className="h-3 w-3 rounded-full border-2 border-white border-t-transparent" />}
              Save Changes
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

// ─── Identity Card ────────────────────────────────────────────────────────────

function IdentityCard({ user, onEditAvatar, onEditProfile }: { user: User; onEditAvatar: () => void; onEditProfile: () => void }) {
  const joinedDaysAgo = Math.floor((Date.now() - new Date(user.joinedAt).getTime()) / 86400000);
  const joinedFormatted = new Date(user.joinedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className={`${CARD} p-5`}>
      {/* A — Avatar */}
      <div className="flex flex-col items-center pt-3">
        <motion.div
          whileHover={{ scale: 1.02 }}
          transition={{ duration: 0.15 }}
          className="group relative h-24 w-24 cursor-pointer rounded-full"
          onClick={onEditAvatar}
        >
          {user.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.name} className="h-full w-full rounded-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center rounded-full text-2xl font-medium text-white"
              style={{ background: `linear-gradient(135deg, ${user.avatarColor}, #E5A663)` }}>
              {user.initials}
            </div>
          )}
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-full bg-black/40 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
            <Camera size={20} className="text-white" />
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-white">Change</span>
          </div>
        </motion.div>
        <div className="mt-2 flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#2A9D8F]" />
          <span className="font-mono text-[11px] text-[#8A8378]">Active now</span>
        </div>
      </div>

      {/* B — Name + email */}
      <div className="mt-4 flex flex-col items-center gap-1.5">
        <p className="font-sans text-xl font-medium text-[#1A1714]">{user.name}</p>
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <Mail size={12} strokeWidth={1.7} className="text-[#8A8378]" />
          <span className="font-mono text-[12px] text-[#8A8378]">{user.email}</span>
          {user.emailVerified && (
            <span className="rounded-full bg-[rgba(42,157,143,0.08)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#2A9D8F]">Verified</span>
          )}
        </div>
        <span className="rounded-full bg-[rgba(200,74,31,0.08)] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#C84A1F]">
          {user.role} · Playground HQ
        </span>
      </div>

      <div className="my-4 h-px bg-[#E8E0D3]" />

      {/* C — 2-column field grid */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-3">
        <div>
          <p className={`mb-0.5 ${EYEBROW_MUTED}`}>Title</p>
          <p className="font-sans text-[14px] text-[#1A1714]">{user.title ?? "—"}</p>
        </div>
        <div>
          <p className={`mb-0.5 ${EYEBROW_MUTED}`}>Timezone</p>
          <p className="font-mono text-[11px] text-[#8A8378]">{user.timezone}</p>
        </div>
        <div>
          <p className={`mb-0.5 ${EYEBROW_MUTED}`}>Joined</p>
          <p className="font-mono text-[11px] text-[#8A8378]">{joinedFormatted} · {joinedDaysAgo}d ago</p>
        </div>
        <div>
          <p className={`mb-0.5 ${EYEBROW_MUTED}`}>Role</p>
          <span className="inline-block rounded-full bg-[rgba(200,74,31,0.08)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#C84A1F]">{user.role}</span>
        </div>
      </div>
      <div className="mt-3">
        <p className={`mb-0.5 ${EYEBROW_MUTED}`}>Bio</p>
        <p className="font-sans text-[13px] italic leading-relaxed text-[#5A5450]">{user.bio ?? "—"}</p>
      </div>

      <div className="my-4 h-px bg-[#E8E0D3]" />

      {/* D — Linked accounts preview */}
      <div>
        <p className={`mb-2 ${EYEBROW_MUTED}`}>Linked Accounts</p>
        <div className="flex flex-wrap gap-2">
          {[
            { label: "Google", Icon: <SiGoogle size={12} color="#4285F4" /> },
            { label: "GitHub", Icon: <SiGithub size={12} className="github-dark-invert text-[var(--text-default)]" /> },
          ].map(({ label, Icon }) => (
            <div key={label} className="flex items-center gap-1.5 rounded-full border border-[#E8E0D3] bg-[#FAF7F1] px-2.5 py-1">
              {Icon}
              <span className="font-mono text-[11px] text-[#1A1714]">{label}</span>
              <span className="h-1.5 w-1.5 rounded-full bg-[#2A9D8F]" />
            </div>
          ))}
          <button type="button" onClick={() => scrollTo("linked-accounts-section")}
            className="flex items-center gap-1 rounded-full border border-dashed border-[#D4CABA] px-2.5 py-1 font-mono text-[11px] text-[#8A8378] transition-colors hover:border-[#C84A1F] hover:text-[#C84A1F]">
            + Connect more
          </button>
        </div>
      </div>

      <div className="my-4 h-px bg-[#E8E0D3]" />

      {/* E — Quick actions */}
      <div className="flex gap-2">
        <button type="button" onClick={onEditProfile}
          className="flex-1 rounded-full bg-[#C84A1F] py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-white transition-opacity hover:opacity-90">
          Edit Profile
        </button>
        <button type="button" onClick={() => scrollTo("workspaces-section")}
          className="flex-1 rounded-full border border-[#1A1714] py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#1A1714] transition-colors hover:bg-[#FAF7F1]">
          Workspaces
        </button>
      </div>
    </div>
  );
}

// ─── Workspaces Card ──────────────────────────────────────────────────────────

function WorkspacesCard() {
  const toast = useToastStore((s) => s.add);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [switching, setSwitching] = useState<string | null>(null);

  useEffect(() => { setWorkspaces(getMockWorkspaces()); }, []);

  const handleSwitch = async (ws: Workspace) => {
    if (ws.isCurrent) return;
    setSwitching(ws.id);
    await mockSwitchWorkspace(ws.id);
    setWorkspaces((prev) => prev.map((w) => ({ ...w, isCurrent: w.id === ws.id })));
    setSwitching(null);
    toast(`Switched to ${ws.name}`, "success");
  };

  return (
    <div id="workspaces-section" className={`${CARD} p-5`}>
      <div className="flex items-start justify-between">
        <div>
          <p className={`${EYEBROW} mb-0.5`}>Workspaces</p>
          <p className="font-sans text-[16px] font-medium text-[#1A1714]">Your workspaces</p>
          <p className="font-sans text-[12px] leading-tight text-[#8A8378]">Switch between teams you belong to.</p>
        </div>
        <button type="button" onClick={() => toast("Workspace creation coming soon", "info")}
          className="flex-shrink-0 rounded-full border border-[#C84A1F] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#C84A1F] transition-colors hover:bg-[rgba(200,74,31,0.04)]">
          + Create
        </button>
      </div>
      <div className="mt-3 flex flex-col gap-1.5">
        {workspaces.map((ws) => (
          <div key={ws.id} className={`flex items-center gap-2.5 rounded-lg border border-transparent px-3 py-2.5 transition-all duration-150 ${!ws.isCurrent ? "hover:border-[#D4CABA] hover:bg-[#FAF7F1] cursor-pointer" : "bg-[#FAF7F1] border-[#E8E0D3]"}`}
            onClick={() => void handleSwitch(ws)}>
            <div className="flex-shrink-0 overflow-hidden rounded-lg">
              <Avatar seed={ws.name} size={32} name={ws.name} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-sans text-[13px] font-medium text-[#1A1714]">{ws.name}</p>
              <span className="rounded-full px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em]"
                style={ws.role === "admin" ? { background: "rgba(200,74,31,0.08)", color: "#C84A1F" } : { background: "rgba(120,113,108,0.08)", color: "#8A8378" }}>
                {ws.role}
              </span>
            </div>
            {ws.isCurrent ? (
              <span className="rounded-full bg-[rgba(42,157,143,0.08)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#2A9D8F]">Current</span>
            ) : switching === ws.id ? (
              <motion.span animate={{ rotate: 360 }} transition={{ duration: 0.6, repeat: Infinity, ease: "linear" }} className="h-3 w-3 rounded-full border-2 border-[#C84A1F] border-t-transparent" />
            ) : (
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#5A5450]">Switch →</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Notifications Card ───────────────────────────────────────────────────────

function NotificationsCard() {
  const [prefs, setPrefs] = useState<NotificationPref[]>([]);
  const toast = useToastStore((s) => s.add);

  useEffect(() => { setPrefs(getMockPrefs()); }, []);

  const handleToggle = async (key: string) => {
    const pref = prefs.find((p) => p.key === key);
    if (!pref) return;
    setPrefs((prev) => prev.map((p) => p.key === key ? { ...p, enabled: !p.enabled } : p));
    await mockUpdatePref(key, !pref.enabled);
    toast("Preference saved", "subtle");
  };

  return (
    <div className={`${CARD} p-5`}>
      <p className={`${EYEBROW} mb-0.5`}>Notifications</p>
      <p className="font-sans text-[16px] font-medium text-[var(--text-default)]">How we reach you</p>
      <p className="font-sans text-[12px] leading-tight text-[var(--text-muted)]">Choose what shows up in your inbox.</p>
      <div className="mt-3 flex flex-col">
        {prefs.map((pref, i) => (
          <NotifRow key={pref.key} pref={pref} onToggle={() => void handleToggle(pref.key)} isLast={i === prefs.length - 1} />
        ))}
      </div>
    </div>
  );
}

function NotifRow({ pref, onToggle, isLast }: { pref: NotificationPref; onToggle: () => void; isLast: boolean }) {
  const [highlighted, setHighlighted] = useState(false);
  const handle = () => {
    onToggle();
    setHighlighted(true);
    setTimeout(() => setHighlighted(false), 400);
  };
  return (
    <motion.div
      animate={{ backgroundColor: highlighted ? "var(--bg-hover)" : "var(--bg-card)" }}
      transition={{ duration: 0.4 }}
      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 ${!isLast ? "mb-1" : ""}`}
      style={{ border: "1px solid var(--border-divider)" }}
    >
      <div className="min-w-0 flex-1">
        <p className="font-sans text-[13px] font-medium text-[var(--text-default)]">{pref.label}</p>
        <p className="mt-0.5 line-clamp-2 font-sans text-[11px] leading-tight text-[var(--text-muted)]">{pref.description}</p>
      </div>
      <ToggleSwitch enabled={pref.enabled} onToggle={handle} />
    </motion.div>
  );
}

// ─── Linked Accounts Card ─────────────────────────────────────────────────────

function MicrosoftIcon() {
  return (
    <div className="grid grid-cols-2 gap-[2px]" style={{ width: 22, height: 22 }}>
      {["#F25022","#7FBA00","#00A4EF","#FFB900"].map((c, i) => <div key={i} style={{ background: c }} />)}
    </div>
  );
}

export function LinkedAccountsCard() {
  const [accounts, setAccounts] = useState<LinkedAccount[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<LinkedAccount | null>(null);
  const toast = useToastStore((s) => s.add);

  useEffect(() => { setAccounts(getMockLinked()); }, []);

  const serviceLabel: Record<string, string> = { google: "Google", github: "GitHub", microsoft: "Microsoft" };
  const ServiceIcon = ({ service }: { service: string }) => {
    if (service === "google") return <SiGoogle size={22} color="#4285F4" />;
    if (service === "github") return <SiGithub size={22} className="github-dark-invert text-[var(--text-default)]" />;
    return <MicrosoftIcon />;
  };

  const handleConnect = async (acc: LinkedAccount) => {
    setBusy(acc.id);
    const updated = await mockConnectAccount(acc.id);
    setAccounts((prev) => prev.map((a) => a.id === acc.id ? updated : a));
    setBusy(null);
    toast(`Connected to ${serviceLabel[acc.service]}`, "success");
  };

  const handleDisconnect = async () => {
    if (!confirm) return;
    const updated = await mockDisconnectAccount(confirm.id);
    setAccounts((prev) => prev.map((a) => a.id === confirm.id ? updated : a));
    setConfirm(null);
    toast(`Disconnected from ${serviceLabel[confirm.service]}`, "info");
  };

  return (
    <>
      <div id="linked-accounts-section" className={`${CARD} p-5`}>
        <p className={`${EYEBROW} mb-0.5`}>Linked Accounts</p>
        <p className="font-sans text-[16px] font-medium text-[#1A1714]">Connected services</p>
        <p className="font-sans text-[12px] leading-tight text-[#8A8378]">Sign in faster using a linked account.</p>
        <div className="mt-3 flex flex-col gap-2">
          {accounts.map((acc) => (
            <div key={acc.id} className="flex items-center gap-3 rounded-lg bg-[#FAF7F1] px-3 py-2.5">
              <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center">
                <ServiceIcon service={acc.service} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-sans text-[14px] font-medium text-[#1A1714]">{serviceLabel[acc.service]}</p>
                <p className="font-mono text-[11px] text-[#8A8378]">
                  {acc.connected ? `${acc.accountIdentifier} · Connected` : "Not connected"}
                </p>
              </div>
              {acc.connected ? (
                <button type="button" onClick={() => setConfirm(acc)} className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#C84A4A] hover:underline">Disconnect</button>
              ) : (
                <button type="button" onClick={() => void handleConnect(acc)} disabled={busy === acc.id}
                  className="flex items-center gap-1.5 rounded-full border border-[#E8E0D3] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.1em] text-[#5A5450] hover:border-[#C84A1F] disabled:opacity-50">
                  {busy === acc.id ? <motion.span animate={{ rotate: 360 }} transition={{ duration: 0.6, repeat: Infinity }} className="h-2.5 w-2.5 rounded-full border border-[#C84A1F] border-t-transparent" /> : "Connect"}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
      <AnimatePresence>
        {confirm && (
          <div className="fixed inset-0 z-[400] flex items-center justify-center">
            <div className="absolute inset-0 bg-[#1A1714]/50" onClick={() => setConfirm(null)} />
            <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
              className="relative z-10 w-full max-w-[400px] rounded-2xl bg-white p-8 shadow-[0_24px_64px_rgba(0,0,0,0.12)]">
              <p className={`${EYEBROW} mb-3`}>Disconnect {serviceLabel[confirm.service]}?</p>
              <p className="font-sans text-[14px] text-[#1A1714]">You can reconnect anytime from this page.</p>
              <div className="mt-5 flex justify-end gap-3">
                <button type="button" onClick={() => setConfirm(null)} className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#8A8378]">Cancel</button>
                <button type="button" onClick={() => void handleDisconnect()} className="rounded-full bg-[#C84A4A] px-5 py-2.5 font-mono text-[12px] uppercase tracking-[0.14em] text-white hover:opacity-90">Disconnect</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

// ─── Appearance Card ──────────────────────────────────────────────────────────

function ThemePreview({ theme }: { theme: "light" | "dark" | "auto" }) {
  if (theme === "light") return (
    <div className="h-14 w-full overflow-hidden rounded-md bg-[#FAF7F1] p-1.5">
      <div className="mb-1 h-1 w-1/3 rounded-full bg-[#C84A1F]" />
      <div className="mb-1 h-2 w-2/3 rounded-sm bg-white" />
      <div className="flex gap-1"><div className="h-5 flex-1 rounded-sm bg-white" /><div className="h-5 flex-1 rounded-sm bg-white" /></div>
    </div>
  );
  if (theme === "dark") return (
    <div className="h-14 w-full overflow-hidden rounded-md bg-[#1A1714] p-1.5">
      <div className="mb-1 h-1 w-1/3 rounded-full bg-[#C84A1F]" />
      <div className="mb-1 h-2 w-2/3 rounded-sm bg-[#2A241F]" />
      <div className="flex gap-1"><div className="h-5 flex-1 rounded-sm bg-[#2A241F]" /><div className="h-5 flex-1 rounded-sm bg-[#2A241F]" /></div>
    </div>
  );
  return (
    <div className="relative h-14 w-full overflow-hidden rounded-md">
      <div className="absolute inset-0 bg-[#FAF7F1]" />
      <div className="absolute inset-0 bg-[#1A1714]" style={{ clipPath: "polygon(100% 0, 100% 100%, 0 100%)" }} />
      <div className="absolute left-1.5 top-1.5 h-1 w-5 rounded-full bg-[#C84A1F]" />
    </div>
  );
}

function AppearanceCard() {
  const { mode, setMode } = useThemeStore();
  const [reduceMotion, setReduceMotion] = useState(() => localStorage.getItem("orchestra-reduce-motion") === "true");
  const toast = useToastStore((s) => s.add);

  const toggleReduceMotion = () => {
    const next = !reduceMotion;
    setReduceMotion(next);
    localStorage.setItem("orchestra-reduce-motion", String(next));
    toast("Preference saved", "subtle");
  };

  return (
    <div className={`${CARD} p-5`}>
      <p className={`${EYEBROW} mb-0.5`}>Appearance</p>
      <p className="font-sans text-[16px] font-medium text-[#1A1714]">Theme</p>
      <p className="font-sans text-[12px] leading-tight text-[#8A8378]">Light, dark, or auto.</p>
      <div className="mt-3 flex gap-2">
        {(["light", "dark", "auto"] as const).map((t) => (
          <button key={t} type="button" onClick={() => setMode(t)}
            className="flex-1 overflow-hidden rounded-lg border-2 p-2 text-center transition-all duration-200"
            style={{ borderColor: mode === t ? "#C84A1F" : "#E8E0D3", background: mode === t ? "var(--tint-terracotta)" : "var(--bg-card)" }}>
            <ThemePreview theme={t} />
            <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#1A1714]">{t}</p>
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between rounded-lg border border-[#E8E0D3] px-3 py-2.5">
        <div>
          <p className="font-sans text-[13px] font-medium text-[#1A1714]">Reduce motion</p>
          <p className="font-sans text-[11px] leading-tight text-[#8A8378]">Minimize animations across the app.</p>
        </div>
        <ToggleSwitch enabled={reduceMotion} onToggle={toggleReduceMotion} />
      </div>
    </div>
  );
}

// ─── Security Card ────────────────────────────────────────────────────────────

function DeviceIcon({ type }: { type: Session["deviceType"] }) {
  const icons = { laptop: Laptop, phone: Smartphone, tablet: Tablet, browser: Globe };
  const Icon = icons[type] ?? Globe;
  return <Icon size={16} strokeWidth={1.7} className="flex-shrink-0 text-[#C84A1F]" />;
}

function SecurityCard() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [showPwModal, setShowPwModal] = useState(false);
  const [twoFaEnabled] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [revokeAll, setRevokeAll] = useState(false);
  const [signOutAll, setSignOutAll] = useState(false);
  const [deleteAccount, setDeleteAccount] = useState(false);
  const [deleteInput, setDeleteInput] = useState("");
  const toast = useToastStore((s) => s.add);

  useEffect(() => { setSessions(getMockSessions()); }, []);

  const handleRevoke = async (id: string) => {
    await mockRevokeSession(id);
    setSessions((prev) => prev.filter((s) => s.id !== id));
    toast("Session revoked", "info");
  };

  const handleRevokeAll = async () => {
    const others = sessions.filter((s) => !s.isCurrent).map((s) => s.id);
    for (const id of others) await mockRevokeSession(id);
    setSessions((prev) => prev.filter((s) => s.isCurrent));
    toast("All other sessions revoked", "info");
  };

  const ConfirmModal = ({ title, message, confirmLabel, onConfirm, extra }: { title: string; message: string; confirmLabel: string; onConfirm: () => void; extra?: React.ReactNode }) => (
    <div className="fixed inset-0 z-[400] flex items-center justify-center">
      <div className="absolute inset-0 bg-[#1A1714]/50" onClick={() => { setConfirm(null); setRevokeAll(false); setSignOutAll(false); setDeleteAccount(false); setDeleteInput(""); }} />
      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
        className="relative z-10 w-full max-w-[420px] rounded-2xl bg-white p-8 shadow-[0_24px_64px_rgba(0,0,0,0.12)]">
        <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-[#C84A4A] mb-3">{title}</p>
        <p className="font-sans text-[15px] leading-relaxed text-[#1A1714]">{message}</p>
        {extra}
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={() => { setConfirm(null); setRevokeAll(false); setSignOutAll(false); setDeleteAccount(false); setDeleteInput(""); }} className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#8A8378]">Cancel</button>
          <button type="button" onClick={onConfirm} className="rounded-full bg-[#C84A4A] px-5 py-2.5 font-mono text-[12px] uppercase tracking-[0.14em] text-white hover:opacity-90">{confirmLabel}</button>
        </div>
      </motion.div>
    </div>
  );

  return (
    <>
      <div className={`${CARD} p-5`}>
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-[rgba(200,74,31,0.06)]">
            <Shield size={14} strokeWidth={1.7} className="text-[#C84A1F]" />
          </div>
          <div>
            <p className={`${EYEBROW} mb-0.5`}>Security</p>
            <p className="font-sans text-[16px] font-medium text-[#1A1714]">Account security</p>
          </div>
        </div>

        {/* Password */}
        <div className="flex items-center justify-between py-2.5">
          <div>
            <p className="font-sans text-[13px] font-medium text-[#1A1714]">Password</p>
            <p className="font-mono text-[11px] text-[#8A8378]">Last changed 47 days ago</p>
          </div>
          <button type="button" onClick={() => setShowPwModal(true)}
            className="flex items-center gap-1.5 rounded-full border border-[#1A1714] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#1A1714] hover:bg-[#FAF7F1]">
            <Lock size={10} strokeWidth={2} /> Change
          </button>
        </div>
        <div className="h-px bg-[#F2EDE6]" />

        {/* 2FA */}
        <div className="flex items-center justify-between py-2.5">
          <div>
            <p className="font-sans text-[13px] font-medium text-[#1A1714]">Two-factor authentication</p>
            <p className="font-mono text-[11px]" style={{ color: twoFaEnabled ? "#2A9D8F" : "#8A8378" }}>
              {twoFaEnabled ? "Enabled · authenticator app" : "Not enabled"}
            </p>
          </div>
          <button type="button" className="rounded-full border border-[#C84A1F] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#C84A1F] hover:bg-[rgba(200,74,31,0.04)]">
            {twoFaEnabled ? "Manage" : "Enable 2FA"}
          </button>
        </div>
        <div className="h-px bg-[#F2EDE6]" />

        {/* Sessions */}
        <div className="py-2.5">
          <p className={`mb-2 ${EYEBROW_MUTED}`}>Active Sessions</p>
          <div className="flex flex-col gap-1.5">
            <AnimatePresence mode="popLayout">
              {sessions.map((s) => (
                <motion.div key={s.id} layout exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.18 }}
                  className={`rounded-lg px-3 py-2 transition-colors ${s.isCurrent ? "border border-[#E8E0D3] bg-[#FAF7F1]" : "border border-transparent bg-[#FAF7F1] hover:border-[#E8E0D3]"}`}>
                  <div className="flex items-center gap-2">
                    <DeviceIcon type={s.deviceType} />
                    <p className="flex-1 font-sans text-[12px] font-medium text-[#1A1714]">{s.device}</p>
                    {s.isCurrent ? (
                      <span className="rounded-full bg-[rgba(42,157,143,0.08)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#2A9D8F]">Current</span>
                    ) : (
                      <button type="button" onClick={() => setConfirm(s.id)} className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#C84A4A] hover:underline">Revoke</button>
                    )}
                  </div>
                  <p className="mt-0.5 font-mono text-[10px] text-[#8A8378]">{s.location} · {s.lastActiveAt}</p>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          <button type="button" onClick={() => setRevokeAll(true)} className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#C84A4A] hover:underline">
            Revoke all other sessions
          </button>
        </div>
        <div className="h-px bg-[#F2EDE6]" />

        {/* Danger zone */}
        <div className="pt-3">
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#C84A4A]">Danger Zone</p>
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-sans text-[13px] font-medium text-[#1A1714]">Sign out everywhere</p>
                <p className="font-sans text-[11px] leading-tight text-[#8A8378]">Signs you out of all devices including this one</p>
              </div>
              <button type="button" onClick={() => setSignOutAll(true)} className="flex-shrink-0 rounded-full border border-[#C84A4A] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#C84A4A] hover:bg-[rgba(200,74,74,0.04)]">
                Sign Out All
              </button>
            </div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-sans text-[13px] font-medium text-[#C84A4A]">Delete account</p>
                <p className="font-sans text-[11px] leading-tight text-[#8A8378]">Permanently delete your account and remove all workspace access</p>
              </div>
              <button type="button" onClick={() => setDeleteAccount(true)} className="flex-shrink-0 rounded-full border border-[#C84A4A] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#C84A4A] hover:bg-[rgba(200,74,74,0.06)]">
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Password modal */}
      <AnimatePresence>
        {showPwModal && (
          <div className="fixed inset-0 z-[400] flex items-center justify-center">
            <div className="absolute inset-0 bg-[#1A1714]/50" onClick={() => setShowPwModal(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
              className="relative z-10 w-full max-w-[480px] rounded-2xl bg-white p-8 shadow-[0_24px_64px_rgba(0,0,0,0.12)]">
              <div className="mb-6 flex items-center justify-between">
                <p className={EYEBROW}>Change Password</p>
                <button type="button" onClick={() => setShowPwModal(false)} className="text-[#8A8378]"><X size={15} /></button>
              </div>
              {["Current password","New password","Confirm new password"].map((label) => (
                <div key={label} className="mb-4">
                  <p className={`mb-1.5 ${EYEBROW_MUTED}`}>{label}</p>
                  <input type="password" className="w-full rounded-xl border border-[#E8E0D3] bg-[#FAF7F1] px-3 py-2.5 font-sans text-[14px] outline-none focus:border-[#C84A1F]" />
                </div>
              ))}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowPwModal(false)} className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#8A8378]">Cancel</button>
                <button type="button" onClick={() => setShowPwModal(false)} className="rounded-full bg-[#C84A1F] px-5 py-2.5 font-mono text-[12px] uppercase tracking-[0.14em] text-white hover:opacity-90">Update</button>
              </div>
            </motion.div>
          </div>
        )}
        {confirm && <ConfirmModal title="Revoke Session" message="This device will be signed out immediately." confirmLabel="Revoke" onConfirm={() => { void handleRevoke(confirm); setConfirm(null); }} />}
        {revokeAll && <ConfirmModal title="Revoke All Sessions" message="All other devices will be signed out. Your current session stays active." confirmLabel="Revoke All" onConfirm={() => { void handleRevokeAll(); setRevokeAll(false); }} />}
        {signOutAll && <ConfirmModal title="Sign Out Everywhere" message="You'll be signed out of all devices including this one." confirmLabel="Sign Out All" onConfirm={() => { toast("Signed out of all devices", "info"); setSignOutAll(false); }} />}
        {deleteAccount && (
          <ConfirmModal title="Delete Account" message="This is permanent. Type your workspace name to confirm."
            confirmLabel="Delete Forever" onConfirm={() => { toast("Account deletion requested", "info"); setDeleteAccount(false); setDeleteInput(""); }}
            extra={<input value={deleteInput} onChange={(e) => setDeleteInput(e.target.value)} placeholder="Playground HQ · Beta Team" className="mt-3 w-full rounded-lg border border-[#E8E0D3] bg-[#FAF7F1] px-3 py-2 font-mono text-[13px] outline-none focus:border-[#C84A4A]" />} />
        )}
      </AnimatePresence>
    </>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  useEffect(() => {
    setUser(getMockUser());
  }, []);

  if (!user) {
    return (
      <main className="flex h-full items-center justify-center">
        <p className="font-mono text-[13px] uppercase tracking-[0.16em] text-[#8A8378]">Loading…</p>
      </main>
    );
  }

  return (
    <main className="h-full overflow-y-auto px-8 py-8">
      {/* Header */}
      <header className="mb-6 flex items-center justify-between">
        <div>
          <p className={EYEBROW}>Profile</p>
          <h1 className="mt-1.5 font-sans text-[38px] font-medium leading-none tracking-tight text-[#1A1714]">Your profile</h1>
          <div className="mt-2 flex flex-col gap-1">
            <div className="h-[3px] w-16 rounded-full bg-[#C84A1F]" />
            <div className="h-[3px] w-8 rounded-full bg-[#E8E0D3]" />
          </div>
          <p className="mt-2 font-sans text-[14px] text-[#8A8378]">Manage how you appear in this workspace and how you're notified.</p>
        </div>
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A8378]">Last sign-in · Active now</p>
      </header>

      {/* Grid */}
      <div className="grid grid-cols-12 gap-4">
        {/* Left: identity · appearance · security */}
        <div className="col-span-6 flex flex-col gap-3">
          <IdentityCard user={user} onEditAvatar={() => setShowAvatarModal(true)} onEditProfile={() => setShowEditModal(true)} />
          <AppearanceCard />
          <SecurityCard />
        </div>
        {/* Right: workspaces · notifications */}
        <div className="col-span-6 flex flex-col gap-3">
          <WorkspacesCard />
          <NotificationsCard />
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {showAvatarModal && (
          <AvatarUploadModal
            hasExisting={!!user.avatarUrl}
            onSave={(url) => setUser((u) => u ? { ...u, avatarUrl: url || undefined } : u)}
            onClose={() => setShowAvatarModal(false)}
          />
        )}
        {showEditModal && (
          <EditProfileModal
            user={user}
            onSave={(updated) => setUser(updated)}
            onClose={() => setShowEditModal(false)}
          />
        )}
      </AnimatePresence>

      <Toaster />
    </main>
  );
}
