import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Copy,
  Download,
  FileText,
  Hash,
  MoreHorizontal,
  RefreshCw,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SiSlack } from "react-icons/si";
import { TbChevronDown } from "react-icons/tb";
import { useNavigate } from "react-router-dom";
import Avatar from "../components/ui/Avatar";
import { useCompany } from "../features/company/CompanyContext";
import { CompanyKnowledge } from "../features/company/CompanyKnowledge";
import { CommunicationMemory } from "../features/company/CommunicationMemory";
import { getDocs, uploadDoc, getDocFileBlob } from "../lib/api";
import type { Doc } from "../lib/types";
import { useAuth } from "../context/AuthContext";

// ─── Types ────────────────────────────────────────────────────────────────────

type MemoryTab = "all" | "source-docs" | "communications";
type DocStatus = "ready" | "processing" | "failed";

type RichDoc = {
  id: string;
  title: string;
  filename: string;
  description: string;
  sizeLabel: string;
  pageCount: number;
  uploadedAt: string;
  uploadedBy: { name: string; initials: string };
  lastOpenedAt: string;
  status: DocStatus;
  indexed: boolean;
};

type SlackChannel = {
  id: string;
  name: string;
  memberCount: number;
};

function richDoc(doc: Doc): RichDoc {
  return { id: doc.id, title: doc.name, filename: doc.fileName ?? doc.name, description: doc.excerpt,
    sizeLabel: doc.size, pageCount: doc.pages, uploadedAt: doc.uploadedAt,
    uploadedBy: { name: doc.uploadedBy, initials: doc.uploadedBy.split(" ").map((v) => v[0]).join("").slice(0, 2) },
    lastOpenedAt: "", status: doc.status, indexed: doc.status === "ready" };
}

// ─── Mock Data ────────────────────────────────────────────────────────────────



const MOCK_CHANNELS: SlackChannel[] = [
  { id: "c1", name: "engineering", memberCount: 32 },
  { id: "c2", name: "product", memberCount: 28 },
  { id: "c3", name: "design", memberCount: 14 },
  { id: "c4", name: "general", memberCount: 47 },
  { id: "c5", name: "stand-ups", memberCount: 18 },
  { id: "c6", name: "incidents", memberCount: 12 },
];

const SEARCH_PLACEHOLDERS = [
  "Ask anything about uploaded docs or Slack discussions…",
  "What did we decide about OAuth?",
  "Summarize this week's spec changes",
  "Who owns the driver assignment module?",
];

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
          style={{ background: type === "teal" ? "var(--teal)" : "var(--terracotta)" }}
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

// ─── Drop Zone ────────────────────────────────────────────────────────────────

type UploadState = "idle" | "selected" | "uploading" | "success";

function DropZone({
  onUploaded,
  showToast,
}: {
  onUploaded: (doc: RichDoc) => void;
  showToast: (msg: string, type?: "teal" | "terracotta") => void;
}) {
  const { projectId, preview } = useCompany();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [progress, setProgress] = useState(0);

  const handleFile = (file: File) => {
    const ok = file.name.toLowerCase().endsWith(".pdf") || file.name.toLowerCase().endsWith(".docx");
    if (!ok) { showToast("Only PDF or DOCX files are supported.", "terracotta"); return; }
    if (file.size > 25 * 1024 * 1024) { showToast("File must be under 25 MB.", "terracotta"); return; }
    setSelectedFile(file);
    setUploadState("selected");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile || uploadState === "uploading") return;
    setUploadState("uploading");
    setProgress(0);
    if (!preview) {
      try { const document = await uploadDoc(projectId, selectedFile); onUploaded(richDoc(document)); setProgress(100); setUploadState("success"); setSelectedFile(null); showToast("Document stored in company Memory."); }
      catch (error) { setUploadState("selected"); showToast(error instanceof Error ? error.message : "Upload failed", "terracotta"); }
      return;
    }

    const interval = setInterval(() => setProgress((p) => Math.min(p + 7, 92)), 80);

    setTimeout(() => {
      clearInterval(interval);
      setProgress(100);
      setTimeout(() => {
        setUploadState("success");
        const sizeMB = (selectedFile.size / 1024 / 1024).toFixed(1);
        const newDoc: RichDoc = {
          id: `new-${Date.now()}`,
          title: selectedFile.name.replace(/\.(pdf|docx)$/i, ""),
          filename: selectedFile.name,
          description: "Newly uploaded project memory document.",
          sizeLabel: `${sizeMB} MB`,
          pageCount: 0,
          uploadedAt: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
          uploadedBy: { name: "Local Dev", initials: "LD" },
          lastOpenedAt: "just now",
          status: "processing",
          indexed: false,
        };
        onUploaded(newDoc);
        showToast("Document uploaded — processing…");
        setTimeout(() => {
          setUploadState("idle");
          setSelectedFile(null);
          setProgress(0);
        }, 900);
      }, 400);
    }, 2100);
  };

  const formatBytes = (b: number) => b < 1024 * 1024 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`;

  return (
    <div>
      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className="relative flex h-[148px] flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition-all duration-150"
        style={{
          borderColor: isDragging ? "var(--terracotta)" : uploadState === "success" ? "var(--teal)" : "var(--border-stronger)",
          background: isDragging ? "var(--tint-terracotta)" : uploadState === "success" ? "rgba(42,157,143,0.04)" : "var(--bg-inset)",
        }}
      >
        {uploadState === "uploading" ? (
          <div className="flex w-full flex-col items-center gap-3 px-8">
            <RefreshCw size={24} strokeWidth={1.7} className="animate-spin text-[var(--terracotta)]" />
            <p className="font-sans text-[14px] font-medium text-[var(--text-default)]">Uploading {selectedFile?.name}</p>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-soft)]">
              <motion.div
                className="h-full rounded-full bg-[var(--terracotta)]"
                animate={{ width: `${progress}%` }}
                transition={{ ease: "linear", duration: 0.1 }}
              />
            </div>
            <p className="font-mono text-[11px] text-[var(--text-muted)]">{progress}%</p>
          </div>
        ) : uploadState === "selected" && selectedFile ? (
          <div className="flex items-center gap-4 px-6">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-[var(--tint-terracotta)]">
              <FileText size={20} strokeWidth={1.7} className="text-[var(--terracotta)]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-sans text-[15px] font-medium text-[var(--text-default)]">{selectedFile.name}</p>
              <p className="mt-0.5 font-mono text-[12px] text-[var(--text-muted)]">
                {formatBytes(selectedFile.size)} · {selectedFile.name.toLowerCase().endsWith(".pdf") ? "PDF" : "DOCX"}
              </p>
            </div>
            <button type="button" onClick={() => { setSelectedFile(null); setUploadState("idle"); }} className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)] hover:text-[#C84A4A]">
              Remove ✕
            </button>
          </div>
        ) : uploadState === "success" ? (
          <div className="flex flex-col items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[rgba(42,157,143,0.12)]">
              <Check size={20} strokeWidth={2} className="text-[var(--teal)]" />
            </div>
            <p className="font-sans text-[14px] font-medium text-[var(--teal)]">Upload complete</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <UploadCloud size={28} strokeWidth={1.4} style={{ color: isDragging ? "var(--terracotta)" : "var(--text-muted)" }} />
            <p className="font-sans text-[14px] font-medium" style={{ color: isDragging ? "var(--terracotta)" : "var(--text-default)" }}>
              Drag and drop your PDF or DOCX here
            </p>
            <p className="font-sans text-[12px] text-[var(--text-muted)]">or</p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-full border border-[var(--text-default)] bg-transparent px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-default)] transition-colors hover:bg-[var(--bg-page)]"
            >
              Choose File
            </button>
          </div>
        )}
        <input ref={fileInputRef} type="file" accept=".pdf,.docx" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }} />
      </div>
      <p className="mt-2 text-center font-mono text-[11px] text-[var(--text-faint)]">Max 25 MB · PDF or DOCX only</p>

      {/* Upload button row */}
      <AnimatePresence>
        {uploadState === "selected" && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 flex items-center justify-between overflow-hidden"
          >
            <p className="font-mono text-[11px] text-[var(--text-muted)]">Stored as immutable project memory evidence.</p>
            <button
              type="button"
              onClick={handleUpload}
              className="rounded-full bg-[var(--terracotta)] px-6 py-2.5 font-mono text-[12px] uppercase tracking-[0.14em] text-white transition-opacity hover:opacity-90"
            >
              Upload
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Doc Context Menu ─────────────────────────────────────────────────────────

function DocMenu({ doc, onRemove, showToast }: { doc: RichDoc; onRemove: () => void; showToast: (m: string, t?: "teal" | "terracotta") => void }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { projectId, preview } = useCompany();
  const download = async () => {
    if (preview) { showToast("Original file unavailable in this demo", "terracotta"); return; }
    try { const blob = await getDocFileBlob(projectId, doc.id); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = doc.filename; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
    catch (e) { showToast(e instanceof Error ? e.message : "Download failed", "terracotta"); }
  };
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  return (
    <div ref={ref} className="relative" onClick={(e) => e.stopPropagation()}>
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-page)] hover:text-[var(--text-default)]">
        <MoreHorizontal size={16} strokeWidth={1.8} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} transition={{ duration: 0.1 }}
            className="absolute right-0 top-full z-50 mt-1 min-w-[160px] overflow-hidden rounded-xl border border-[var(--border-soft)] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
            {[
              { label: "Open", icon: FileText, action: () => { navigate(`/memory/docs/${doc.id}/view`); setOpen(false); } },
              { label: "Download original", icon: Download, action: () => { void download(); setOpen(false); } },
              { label: "Copy doc ID", icon: Copy, action: () => { navigator.clipboard?.writeText(doc.id); showToast("Copied to clipboard"); setOpen(false); } },
            ].map(({ label, icon: Icon, action }) => (
              <button key={label} type="button" onClick={action} className="flex w-full items-center gap-3 px-4 py-2.5 font-sans text-[14px] text-[var(--text-default)] hover:bg-[var(--bg-page)]">
                <Icon size={14} strokeWidth={1.7} className="text-[var(--text-muted)]" /> {label}
              </button>
            ))}
            <div className="h-px bg-[var(--bg-inset)]" />
            <button type="button" disabled={!preview} title={!preview ? "Document deletion is not exposed by this backend" : undefined} onClick={() => { onRemove(); setOpen(false); }} className="flex w-full items-center gap-3 px-4 py-2.5 font-sans text-[14px] text-[#C84A4A] hover:bg-[rgba(200,74,74,0.04)]">
              <X size={14} strokeWidth={1.7} /> Remove from memory
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Doc Card ─────────────────────────────────────────────────────────────────

function DocCard({ doc, onRemove, showToast }: { doc: RichDoc; onRemove: (id: string) => void; showToast: (m: string, t?: "teal" | "terracotta") => void }) {
  const navigate = useNavigate();
  const [showConfirm, setShowConfirm] = useState(false);

  return (
    <>
      <motion.div
        layout
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97 }}
        transition={{ duration: 0.18 }}
        className="group cursor-pointer rounded-xl border border-[var(--border-soft)] bg-white p-5 transition-all duration-150 hover:-translate-y-px hover:border-[var(--border-stronger)] hover:shadow-[0_4px_16px_rgba(0,0,0,0.04)]"
        onClick={() => navigate(`/memory/docs/${doc.id}/view`)}
      >
        <div className="flex items-start gap-4">
          {/* Icon */}
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-[var(--tint-terracotta)]">
            <FileText size={20} strokeWidth={1.7} className="text-[var(--terracotta)]" />
          </div>

          {/* Content */}
          <div className="min-w-0 flex-1">
            <p className="font-sans text-[16px] font-medium text-[var(--text-default)]">{doc.title}</p>
            <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)]">
              <span>{doc.filename}</span>
              <span>·</span>
              <span>{doc.uploadedAt}</span>
            </div>
            <p className="mt-2 line-clamp-2 font-sans text-[13px] leading-relaxed text-[var(--text-muted)]">{doc.description}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-[var(--text-muted)]">
              <span>{doc.sizeLabel}</span>
              {doc.pageCount > 0 && <><span>·</span><span>{doc.pageCount} pages</span></>}
              <span>·</span>
              <span className="flex items-center gap-1">
                <Avatar seed={doc.uploadedBy.name} size={14} name={doc.uploadedBy.name} />
                by {doc.uploadedBy.name}
              </span>
              <span>·</span>
              {doc.lastOpenedAt && <span>Last opened {doc.lastOpenedAt}</span>}
            </div>
          </div>

          {/* Right column */}
          <div className="flex flex-col items-end gap-2 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
            {/* Status */}
            {doc.status === "processing" ? (
              <div className="flex items-center gap-1.5 rounded-full bg-[rgba(229,166,99,0.1)] px-2.5 py-1">
                <motion.span className="h-1.5 w-1.5 rounded-full bg-[#E5A663]" animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 1.2, repeat: Infinity }} />
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#E5A663]">Processing</span>
              </div>
            ) : doc.status === "failed" ? (
              <span className="rounded-full bg-[var(--tint-terracotta)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--terracotta)]">Failed</span>
            ) : (
              <span className="rounded-full bg-[rgba(42,157,143,0.08)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--teal)]">Ready</span>
            )}
            {/* Socrates indexed */}
            {doc.indexed && (
              <div title="Indexed by Socrates" className="flex items-center gap-1 text-[var(--terracotta)] opacity-80 hover:opacity-100">
                <Sparkles size={12} strokeWidth={1.8} />
              </div>
            )}
            {/* Menu */}
            <DocMenu doc={doc} onRemove={() => setShowConfirm(true)} showToast={showToast} />
          </div>
        </div>
      </motion.div>

      {/* Remove confirmation */}
      <AnimatePresence>
        {showConfirm && (
          <div className="fixed inset-0 z-[500] flex items-center justify-center">
            <div className="absolute inset-0 bg-[var(--text-default)]/40" onClick={() => setShowConfirm(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="relative z-10 w-full max-w-[400px] rounded-2xl bg-white p-8 shadow-[0_24px_64px_rgba(0,0,0,0.12)]">
              <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-[var(--terracotta)]">Remove Document</p>
              <p className="mt-3 font-sans text-[15px] leading-relaxed text-[var(--text-default)]">
                Remove <strong>{doc.title}</strong> from project memory? Socrates will no longer be able to reference it.
              </p>
              <div className="mt-6 flex items-center justify-end gap-3">
                <button type="button" onClick={() => setShowConfirm(false)} className="font-mono text-[12px] uppercase tracking-[0.14em] text-[var(--text-muted)] hover:text-[var(--text-default)]">Cancel</button>
                <button type="button" onClick={() => { onRemove(doc.id); setShowConfirm(false); showToast(`${doc.title} removed`, "terracotta"); }} className="rounded-full bg-[#C84A4A] px-5 py-2.5 font-mono text-[12px] uppercase tracking-[0.14em] text-white hover:opacity-90">
                  Remove
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

// ─── Channel Picker ───────────────────────────────────────────────────────────

function ChannelPicker({ connectedIds, onToggle }: { connectedIds: Set<string>; onToggle: (id: string) => void }) {
  const navigate = useNavigate();
  const connected = MOCK_CHANNELS.filter((c) => connectedIds.has(c.id));
  const available = MOCK_CHANNELS.filter((c) => !connectedIds.has(c.id));

  return (
    <div className="flex flex-col items-center">
      {/* Header */}
      <div className="mb-8 flex flex-col items-center gap-3">
        <SiSlack size={32} color="#4A154B" />
        <p className="font-sans text-[21px] font-medium text-[var(--text-default)]">
          {connectedIds.size > 0 ? "Slack channels" : "Connect Slack channels"}
        </p>
        <p className="max-w-prose text-center font-sans text-[14px] leading-relaxed text-[var(--text-muted)]">
          Choose which channels Socrates should learn from. Messages stay in Slack — Socrates only indexes content for retrieval.
        </p>
      </div>

      {/* Connected section */}
      <AnimatePresence>
        {connected.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full">
            <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">Connected</p>
            <div className="mb-6 flex flex-col gap-2">
              {connected.map((ch) => (
                <motion.div
                  key={ch.id}
                  layout
                  className="flex items-center gap-3 rounded-lg border-l-[3px] border-[var(--teal)] bg-white px-4 py-3"
                  style={{ borderTopLeftRadius: 0, borderBottomLeftRadius: 0, borderRight: "1px solid var(--border-soft)", borderTop: "1px solid var(--border-soft)", borderBottom: "1px solid var(--border-soft)" }}
                >
                  <Hash size={14} strokeWidth={1.8} className="text-[var(--teal)]" />
                  <div className="flex-1">
                    <span className="font-mono text-[14px] text-[var(--text-default)]">#{ch.name}</span>
                    <span className="ml-2 font-mono text-[11px] text-[var(--text-muted)]">{ch.memberCount} members</span>
                  </div>
                  <span className="flex items-center gap-1 font-mono text-[11px] text-[var(--teal)]">
                    <Check size={11} strokeWidth={2.5} /> Connected
                  </span>
                  <button type="button" onClick={() => onToggle(ch.id)} className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--text-muted)] opacity-0 transition-opacity hover:text-[#C84A4A] group-hover:opacity-100 hover:opacity-100">
                    Disconnect
                  </button>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Available section */}
      {available.length > 0 && (
        <div className="w-full">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">Available Channels</p>
          <div className="grid grid-cols-2 gap-3">
            {available.map((ch) => (
              <div key={ch.id} className="flex items-center gap-3 rounded-lg border border-[var(--border-soft)] bg-white px-4 py-3.5 transition-all hover:-translate-y-px hover:border-[var(--border-stronger)]">
                <Hash size={14} strokeWidth={1.8} className="text-[var(--text-muted)]" />
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[13px] text-[var(--text-default)]">#{ch.name}</p>
                  <p className="font-mono text-[11px] text-[var(--text-muted)]">{ch.memberCount} members</p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggle(ch.id)}
                  className="rounded-full border border-[var(--border-soft)] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)] transition-colors hover:border-[var(--terracotta)] hover:text-[var(--terracotta)]"
                >
                  + Connect
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Go to connectors link */}
      <div className="mt-8 w-full rounded-xl border border-[rgba(200,74,31,0.2)] bg-[#FBEEE8] px-5 py-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-sans text-[14px] font-medium text-[var(--text-default)]">Slack OAuth not configured yet?</p>
            <p className="mt-0.5 font-sans text-[13px] text-[var(--text-muted)]">Connect your Slack workspace first in Integrations.</p>
          </div>
          <button type="button" onClick={() => navigate("/connectors?focus=slack")} className="flex-shrink-0 rounded-full bg-[var(--terracotta)] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-white hover:opacity-90">
            Connect Slack →
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function MemoryPage() {
  const { projectId, preview, documents: sharedDocuments, refresh } = useCompany();
  const [loadError, setLoadError] = useState("");
  const navigate = useNavigate();
  const { activeProject, projects, selectProject } = useAuth();
  const searchRef = useRef<HTMLInputElement>(null);
  const [docs, setDocs] = useState<RichDoc[]>(preview ? sharedDocuments.map(richDoc) : []);
  const [activeTab, setActiveTab] = useState<MemoryTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [connectedChannels, setConnectedChannels] = useState<Set<string>>(new Set());
  const [communicationCount, setCommunicationCount] = useState(0);
  const { toastState, showToast } = useToast();

  useEffect(() => {
    let alive = true;
    setDocs(preview ? sharedDocuments.map(richDoc) : []); setLoadError("");
    if (!preview) getDocs(projectId).then((data) => { if (alive) setDocs(data.map(richDoc)); }).catch((error: Error) => { if (alive) setLoadError(error.message); });
    return () => { alive = false; };
  }, [projectId, preview, sharedDocuments]);

  useEffect(() => {
    if (preview || !docs.some((doc) => doc.status === "processing")) return;
    let alive = true;
    const timer = window.setInterval(() => { void getDocs(projectId).then((rows) => { if (alive) setDocs(rows.map(richDoc)); }).catch((e: Error) => { if (alive) setLoadError(e.message); }); }, 4000);
    return () => { alive = false; clearInterval(timer); };
  }, [preview, projectId, docs.some((doc) => doc.status === "processing")]);

  // Cycle search placeholder
  useEffect(() => {
    if (searchFocused || searchQuery) return;
    const t = setInterval(() => setPlaceholderIndex((i) => (i + 1) % SEARCH_PLACEHOLDERS.length), 4000);
    return () => clearInterval(t);
  }, [searchFocused, searchQuery]);

  // CMD+K focus
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); searchRef.current?.focus(); }
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, []);

  // Only demonstration documents simulate processing. Real status comes from the API.
  useEffect(() => {
    if (!preview) return;
    const processingIds = docs.filter((d) => d.status === "processing").map((d) => d.id);
    if (processingIds.length === 0) return;
    const timers = processingIds.map((docId) =>
      window.setTimeout(() => {
        setDocs((prev) => prev.map((d) => d.id === docId ? { ...d, status: "ready" as DocStatus, indexed: true } : d));
      }, 2500)
    );
    return () => timers.forEach(clearTimeout);
  }, [docs.map((d) => d.id + d.status).join(",")]); // eslint-disable-line

  const handleSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && searchQuery.trim()) {
      navigate(`/socrates?prefill=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleUploaded = (newDoc: RichDoc) => {
    setDocs((prev) => [newDoc, ...prev]);
    if (!preview) refresh();
  };

  const handleRemoveDoc = (docId: string) => {
    setDocs((prev) => prev.filter((d) => d.id !== docId));
  };

  const toggleChannel = (channelId: string) => {
    if (!preview) { showToast("Manage Slack through Settings. This channel picker is a demo.", "terracotta"); return; }
    setConnectedChannels((prev) => {
      const next = new Set(prev);
      if (next.has(channelId)) next.delete(channelId);
      else next.add(channelId);
      return next;
    });
    const ch = MOCK_CHANNELS.find((c) => c.id === channelId);
    if (ch) showToast(connectedChannels.has(channelId) ? `#${ch.name} disconnected` : `#${ch.name} connected`);
  };

  const filteredDocs = docs.filter((d) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return [d.title, d.filename, d.description, d.uploadedBy.name].some((s) => s.toLowerCase().includes(q));
  });

  const showAll = activeTab === "all";
  const showDocs = activeTab === "source-docs" || showAll;
  const showComms = activeTab === "communications" || showAll;
  const docsInAll = showAll ? filteredDocs.slice(0, 3) : filteredDocs;

  return (
    <section className="relative h-full overflow-y-auto" style={{ background: "var(--bg-page)" }}>
      <div className="flex min-h-full">
        <div className="flex-1 px-10 py-10">
          <div className="max-w-[900px]">

            {/* Page header */}
            <div className="mb-8 flex items-start justify-between">
              <div>
                <h1 className="font-sans text-[30px] font-semibold tracking-tight text-[var(--text-default)]">Memory</h1>
              </div>
              <p className="mt-2 flex-shrink-0 font-mono text-[11px] text-[var(--text-muted)]">
                {docs.length} docs · {preview ? "Demo library" : "Shared company sources"}
              </p>
            </div>

            {/* Workspace selector (multi-project) */}
            {projects.length > 1 && (
              <div className="relative mb-8 max-w-[460px]">
                <p className="font-mono text-[12px] tracking-[0.16em] text-[var(--text-muted)]">WORKSPACE</p>
                <button type="button" onClick={() => setWorkspaceMenuOpen((o) => !o)}
                  className="mt-2 flex w-full items-center justify-between gap-4 rounded-2xl border border-[var(--border-soft)] bg-white px-4 py-3.5 font-sans text-[15px] text-[var(--text-default)] shadow-[0_4px_20px_rgba(0,0,0,0.04)] transition-colors hover:border-[var(--terracotta)]/40">
                  <span className="truncate">{activeProject?.name ?? "Choose workspace"}</span>
                  <TbChevronDown className={`h-4 w-4 flex-shrink-0 text-[var(--terracotta)] transition-transform ${workspaceMenuOpen ? "rotate-180" : ""}`} />
                </button>
                <AnimatePresence>
                  {workspaceMenuOpen && (
                    <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.14 }}
                      className="absolute z-30 mt-2 w-full overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-white p-2 shadow-[0_18px_50px_rgba(0,0,0,0.12)]">
                      {projects.map((p) => (
                        <button key={p.id} type="button" onClick={() => { void selectProject(p.id); setWorkspaceMenuOpen(false); }}
                          className={`block w-full rounded-xl px-3 py-2.5 text-left font-sans text-[14px] transition-colors ${activeProject?.id === p.id ? "bg-[var(--text-default)] text-white" : "text-[#3D3834] hover:bg-[var(--bg-page)]"}`}>
                          {p.name}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            <CompanyKnowledge query={searchQuery} />
            {loadError && <p className="hq-status hq-error" role="alert">Memory unavailable: {loadError}</p>}
            {preview && <p className="hq-metadata mb-4">Demo documents and Slack channels · Uploads and channel connections are simulated in local preview.</p>}
            {/* Upload card */}
            <div className="mb-8 rounded-xl border border-[var(--border-soft)] bg-white p-7 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
              <div className="mb-5 flex items-start justify-between">
                <div>
                  <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[var(--text-muted)]">Upload</p>
                  <p className="mt-1.5 font-sans text-[19px] font-medium text-[var(--text-default)]">Add project documents</p>
                  <p className="mt-1.5 font-sans text-[14px] leading-relaxed text-[var(--text-muted)]">
                    Documents are stored in the shared workspace.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {["PDF", "DOCX"].map((f) => (
                    <span key={f} className="rounded-full bg-[rgba(200,74,31,0.06)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--terracotta)]">{f}</span>
                  ))}
                </div>
              </div>
              <DropZone onUploaded={handleUploaded} showToast={showToast} />
            </div>

            {/* Search bar */}
            <div className="mb-7 flex h-14 items-center gap-3 rounded-xl border px-5 transition-all duration-150"
              style={{ background: "var(--bg-card)", borderColor: searchFocused ? "var(--terracotta)" : "var(--border-soft)", boxShadow: searchFocused ? "0 0 0 2px rgba(200,74,31,0.15)" : "0 2px 8px rgba(0,0,0,0.04)" }}>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" style={{ color: searchFocused ? "var(--terracotta)" : "var(--text-muted)", flexShrink: 0, transition: "color 150ms" }}>
                <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.6" />
                <path d="M12.5 12.5L15.5 15.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <input
                ref={searchRef}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                onKeyDown={handleSearchKey}
                placeholder={SEARCH_PLACEHOLDERS[placeholderIndex]}
                className="min-w-0 flex-1 bg-transparent font-sans text-[15px] text-[var(--text-default)] outline-none placeholder:text-[var(--text-faint)] placeholder:transition-all"
              />
              <kbd className="flex-shrink-0 rounded-md border border-[var(--border-soft)] bg-[var(--bg-page)] px-2.5 py-1 font-mono text-[12px] text-[var(--text-muted)]">⌘K</kbd>
            </div>

            {/* Tabs */}
            <div className="mb-7 flex border-b border-[var(--border-soft)]">
              {(["all", "source-docs", "communications"] as MemoryTab[]).map((tab) => {
                const labels = { all: "All", "source-docs": "Source Docs", communications: "Communications" };
                const count = preview ? connectedChannels.size : communicationCount;
                const counts = { all: docs.length + count, "source-docs": docs.length, communications: count };
                const active = tab === activeTab;
                return (
                  <div key={tab} className="relative">
                    <button
                      type="button"
                      onClick={() => setActiveTab(tab)}
                      className={`px-5 py-3 font-mono text-[12px] uppercase tracking-[0.14em] transition-colors ${active ? "text-[var(--text-default)]" : "text-[var(--text-muted)] hover:text-[var(--text-muted)]"}`}
                    >
                      {labels[tab]}
                      <span className={`ml-1.5 ${active ? "text-[var(--text-muted)]" : "text-[var(--text-faint)]"}`}>({counts[tab]})</span>
                    </button>
                    {active && (
                      <motion.div layoutId="tab-underline" className="absolute bottom-[-1px] left-0 right-0 h-[2px] rounded-full bg-[var(--terracotta)]" />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Content area */}
            <AnimatePresence mode="wait">
              {/* Source docs section */}
              {(showDocs) && (
                <motion.div key="docs-section" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mb-8">
                  {showAll && <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">Source Documents</p>}
                  <div className="flex flex-col gap-3">
                    <AnimatePresence mode="popLayout">
                      {docsInAll.map((doc) => (
                        <DocCard key={doc.id} doc={doc} onRemove={handleRemoveDoc} showToast={showToast} />
                      ))}
                    </AnimatePresence>
                    {docs.length === 0 && (
                      <div className="rounded-xl border border-[var(--border-soft)] bg-white px-6 py-8 text-center">
                        <p className="font-sans text-[15px] text-[var(--text-muted)]">No documents uploaded yet. Drag a PDF or DOCX above to get started.</p>
                      </div>
                    )}
                  </div>
                  {showAll && filteredDocs.length > 3 && (
                    <button type="button" onClick={() => setActiveTab("source-docs")} className="mt-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--terracotta)] hover:underline">
                      Show all {filteredDocs.length} docs →
                    </button>
                  )}
                </motion.div>
              )}

              {/* Communications section */}
              {showComms && (
                <motion.div key="comms-section" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {showAll && <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">Communications</p>}
                  <div className="rounded-xl border border-[var(--border-soft)] bg-white p-7">
                    {preview ? <ChannelPicker connectedIds={connectedChannels} onToggle={toggleChannel} /> : <CommunicationMemory onCount={setCommunicationCount} />}
                  </div>
                  {showAll && connectedChannels.size > 0 && (
                    <button type="button" onClick={() => setActiveTab("communications")} className="mt-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--terracotta)] hover:underline">
                      Show all channels →
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

          </div>
        </div>
      </div>
      <Toast message={toastState.message} visible={toastState.visible} type={toastState.type} />
    </section>
  );
}
