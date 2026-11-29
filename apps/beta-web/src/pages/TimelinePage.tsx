import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeftRight,
  Brain,
  ChevronDown,
  FileText,
  GitCommit,
  MessageSquare,
  Plus,
  Scale,
  SearchX,
  Sparkles,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Avatar from "../components/ui/Avatar";
import { useCompany } from "../features/company/CompanyContext";
import { knowledgeApi } from "../features/company/knowledge";
import { apiJson } from "../lib/api";
import type { TimelineEvent, TimelineSource } from "../lib/types/timeline";
import type { FilterAnimState, FilterChip } from "../store/timelineFilterStore";
import { useTimelineFilterStore } from "../store/timelineFilterStore";

// ─── Constants ────────────────────────────────────────────────────────────────

const SOURCE_COLORS: Record<TimelineSource, string> = {
  slack: "#7C6FD9",
  github: "#D97757",
  manual: "var(--teal)",
  socrates: "#A89BE0",
};

const SOURCE_BG: Record<TimelineSource, string> = {
  slack: "rgba(124,111,217,0.08)",
  github: "rgba(217,119,87,0.08)",
  manual: "rgba(42,157,143,0.08)",
  socrates: "rgba(168,155,224,0.1)",
};

const SOURCE_LABELS: Record<TimelineSource, string> = {
  slack: "Slack",
  github: "GitHub",
  manual: "Manual",
  socrates: "Socrates",
};

const TYPE_ICONS = {
  decision: Scale,
  change: ArrowLeftRight,
  commit: GitCommit,
  message: MessageSquare,
  note: FileText,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatEventDate(iso: string): string {
  const d = new Date(iso);
  const month = d.toLocaleString("en-US", { month: "short" }).toUpperCase();
  const day = d.getDate();
  const h = d.getHours();
  const m = d.getMinutes().toString().padStart(2, "0");
  const ampm = h >= 12 ? "PM" : "AM";
  return `${month} ${day} · ${h % 12 || 12}:${m} ${ampm}`;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return mins <= 1 ? "just now" : `${mins}m ago`;
  const hours = Math.floor(diff / 3600000);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(diff / 86400000);
  if (days < 7) return `${days}d ago`;
  return `${Math.floor(days / 7)}w ago`;
}

// ─── Source Badge ─────────────────────────────────────────────────────────────

function SourceBadge({ source }: { source: TimelineSource }) {
  return (
    <span
      className="rounded-full px-2.5 py-[3px] font-mono text-[10px] uppercase tracking-[0.14em]"
      style={{ background: SOURCE_BG[source], color: SOURCE_COLORS[source] }}
    >
      {SOURCE_LABELS[source]}
    </span>
  );
}

// ─── Diff Block ───────────────────────────────────────────────────────────────

function DiffBlock({ diffs }: { diffs: NonNullable<TimelineEvent["diff"]> }) {
  return (
    <div className="mt-2 rounded-md bg-[var(--bg-page)] px-2.5 py-1.5">
      {diffs.map((d, i) => (
        <div key={i} className="flex flex-wrap items-baseline gap-x-1.5 font-mono text-[12px]">
          {d.field && <span className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">{d.field}:</span>}
          <span className="text-[var(--text-muted)] line-through">{d.old}</span>
          <span className="text-[var(--text-muted)]">→</span>
          <span className="font-medium text-[var(--text-default)]">{d.new}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Attribution ──────────────────────────────────────────────────────────────

function Attribution({
  event,
  approved,
}: {
  event: TimelineEvent;
  approved: boolean;
}) {
  const displayRef = approved ? `approved by ${event.approvedBy ?? "admin"} · just now` : event.sourceRef;
  return (
    <div className="mt-2.5 border-t border-[var(--bg-inset)] pt-2.5">
      <div className="flex min-w-0 items-center gap-1.5 overflow-hidden">
        <Avatar seed={event.author.name} size={18} name={event.author.name} />
        <span className="flex-shrink-0 font-sans text-[12px] font-medium text-[var(--text-default)]">{event.author.name}</span>
        <span className="flex-shrink-0 text-[var(--text-faint)]">·</span>
        <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-[var(--text-muted)]">{displayRef}</span>
        <span className="ml-1 flex-shrink-0 font-mono text-[11px] text-[var(--text-muted)]">{timeAgo(event.timestamp)}</span>
      </div>
    </div>
  );
}

// ─── Pending Actions ──────────────────────────────────────────────────────────

function PendingActions({
  onApprove,
  onReject,
}: {
  onApprove: () => void;
  onReject: () => void;
}) {
  return (
    <div className="mt-3 flex items-center gap-2">
      <button
        type="button"
        onClick={onApprove}
        className="rounded-full bg-[var(--teal)] px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-white transition-opacity hover:opacity-90"
      >
        Approve
      </button>
      <button
        type="button"
        onClick={onReject}
        className="rounded-full border border-[rgba(158,59,46,0.2)] px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#9E3B2E] transition-colors hover:border-[#9E3B2E]"
      >
        Reject
      </button>
    </div>
  );
}

// ─── Category Metadata ───────────────────────────────────────────────────────

const CATEGORY_META: Record<string, { label: string; bg: string; text: string }> = {
  frontend: { label: "FRONTEND", bg: "#ECE9FB", text: "#7C6FD9" },
  backend: { label: "BACKEND", bg: "#E0F2F0", text: "var(--teal)" },
  database: { label: "DATABASE", bg: "#FAEEDB", text: "#B47A1F" },
  design: { label: "DESIGN", bg: "#FBEEE8", text: "var(--terracotta)" },
  product: { label: "PRODUCT", bg: "#E8F0E0", text: "#5A8A3A" },
};
const ALL_CATEGORIES = Object.keys(CATEGORY_META);

function eventMatchesChips(event: TimelineEvent, chips: FilterChip[]): boolean {
  if (chips.length === 0) return true;
  return chips.some((chip) => {
    if (chip.type === "category") {
      const cats = event.categories ?? (event.category ? [event.category] : []);
      return cats.includes(chip.value as any);
    }
    const q = chip.value.toLowerCase();
    const names = ["maya", "sarah", "devraj", "priya"];
    const matched = names.find((n) => q.includes(n));
    if (matched) return event.author.name.toLowerCase().includes(matched);
    if (q.includes("auth") || q.includes("oauth"))
      return event.title.toLowerCase().includes("auth") || event.description.toLowerCase().includes("auth");
    if (q.includes("pending")) return event.status === "pending";
    if (q.includes("socrates")) return event.source === "socrates";
    return event.title.toLowerCase().includes(q) || event.description.toLowerCase().includes(q);
  });
}

// ─── Filter Chips Bar ─────────────────────────────────────────────────────────

function FilterChipsBar({
  chips, animState, onRemove, onClearAll, onAddChip,
}: {
  chips: FilterChip[]; animState: FilterAnimState;
  onRemove: (v: string) => void; onClearAll: () => void;
  onAddChip: (chip: FilterChip) => void;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const addRef = useRef<HTMLDivElement>(null);
  const usedCategories = chips.filter((c) => c.type === "category").map((c) => c.value);
  const remaining = ALL_CATEGORIES.filter((c) => !usedCategories.includes(c));

  useEffect(() => {
    const h = (e: MouseEvent) => { if (addRef.current && !addRef.current.contains(e.target as Node)) setAddOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2 }}
      className="mb-6 rounded-xl bg-[#FBEEE8] px-5 py-4"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles size={12} strokeWidth={1.8} className="text-[var(--terracotta)]" />
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--terracotta)]">
            {animState === "thinking" ? "Slicing timeline…" : "Filtered View"}
          </p>
          {animState === "thinking" && (
            <div className="flex items-center gap-1">
              {[0,1,2].map((i) => (
                <motion.span key={i} className="h-1 w-1 rounded-full bg-[var(--terracotta)]"
                  animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.25 }} />
              ))}
            </div>
          )}
        </div>
        <button type="button" onClick={onClearAll} className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--terracotta)] hover:underline">
          Clear All ✕
        </button>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        {chips.map((chip) => {
          const meta = chip.type === "category" ? CATEGORY_META[chip.value] : null;
          return (
            <span key={chip.value} className="flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em]"
              style={{ background: meta?.bg ?? "#F0E9DC", color: meta?.text ?? "var(--text-muted)" }}>
              {chip.type === "text" ? `"${chip.label}"` : chip.label}
              <button type="button" onClick={() => onRemove(chip.value)} className="hover:opacity-70">✕</button>
            </span>
          );
        })}
        {remaining.length > 0 && (
          <div ref={addRef} className="relative">
            <button type="button" onClick={() => setAddOpen((o) => !o)}
              className="flex items-center gap-1 rounded-full border border-[rgba(200,74,31,0.3)] bg-white px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--terracotta)] hover:bg-[#FBEEE8]">
              + Stack Another <ChevronDown size={10} strokeWidth={2} />
            </button>
            <AnimatePresence>
              {addOpen && (
                <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} transition={{ duration: 0.1 }}
                  className="absolute left-0 top-full z-50 mt-1 overflow-hidden rounded-xl border border-[var(--border-soft)] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
                  {remaining.map((cat) => {
                    const m = CATEGORY_META[cat];
                    return (
                      <button key={cat} type="button" onClick={() => { onAddChip({ type: "category", value: cat, label: m.label }); setAddOpen(false); }}
                        className="flex w-full items-center gap-2 whitespace-nowrap px-4 py-2.5 hover:bg-[var(--bg-page)]">
                        <span className="h-2 w-2 rounded-full" style={{ background: m.text }} />
                        <span className="font-mono text-[11px] uppercase tracking-[0.12em]" style={{ color: m.text }}>{m.label}</span>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </motion.div>
  );
}

// ─── Slice Empty State ────────────────────────────────────────────────────────

function SliceEmptyState({ onClearFilters }: { onClearFilters: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 py-24">
      <SearchX size={32} strokeWidth={1.4} className="text-[var(--text-faint)]" />
      <p className="font-sans text-[15px] text-[var(--text-muted)]">No events match these filters</p>
      <button type="button" onClick={onClearFilters}
        className="rounded-full border border-[var(--terracotta)]/30 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--terracotta)] transition-colors hover:border-[var(--terracotta)]">
        Clear filters
      </button>
    </div>
  );
}

// ─── Event Card ───────────────────────────────────────────────────────────────

function EventCard({
  event,
  isRight,
  isDetailed,
  approved,
  onApprove,
  onReject,
  dimmed = false,
  pulseIndex = -1,
}: {
  event: TimelineEvent;
  isRight: boolean;
  isDetailed: boolean;
  approved: boolean;
  onApprove: () => void;
  onReject: () => void;
  dimmed?: boolean;
  pulseIndex?: number;
}) {
  const sourceColor = SOURCE_COLORS[event.source];
  const isPending = event.status === "pending" && !approved;
  const TypeIcon = TYPE_ICONS[event.type] ?? FileText;
  const pad = isDetailed ? "px-[14px] py-3" : "px-[18px] py-4";

  return (
    <motion.div
      layout
      animate={{ opacity: dimmed ? 0.15 : 1 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className={[
        "relative w-full max-w-[520px] rounded-xl transition-colors duration-300",
        isRight ? "border-l-[3px]" : "border-r-[3px]",
        isPending
          ? "border border-dashed bg-[#FDF8F4]"
          : "border border-[var(--border-soft)] bg-white hover:shadow-[0_4px_16px_rgba(0,0,0,0.04)]",
        pad,
      ].join(" ")}
      style={{ borderColor: sourceColor }}
    >
      {pulseIndex >= 0 && (
        <motion.div
          initial={{ boxShadow: "0 0 0 0 rgba(200,74,31,0.45)" }}
          animate={{ boxShadow: "0 0 0 10px rgba(200,74,31,0)" }}
          transition={{ duration: 0.55, ease: "easeOut", delay: pulseIndex * 0.08 }}
          className="pointer-events-none absolute -inset-px rounded-xl"
        />
      )}
      {/* Top row */}
      <div className="flex items-center justify-between gap-2">
        <SourceBadge source={event.source} />
        <div className="flex items-center gap-2">
          {event.evidenceKind && <span className="hq-metadata">{event.evidenceKind === "source" ? "Source evidence" : event.evidenceKind === "approved" ? "Approved decision" : "Interpretation · review required"}</span>}
          {isPending && (
            <span className="rounded-full bg-[var(--tint-terracotta)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--terracotta)]">
              Pending approval
            </span>
          )}
          <TypeIcon size={13} strokeWidth={1.7} className="text-[var(--text-faint)]" />
        </div>
      </div>

      {/* Title */}
      <p className={["mt-2 font-sans font-medium text-[var(--text-default)]", isDetailed ? "text-[14px]" : "text-[15px]"].join(" ")}>
        {event.title}
      </p>

      {/* Description */}
      <p className={["mt-1 leading-relaxed text-[var(--text-muted)] line-clamp-2", isDetailed ? "text-[13px]" : "text-[14px]"].join(" ")}>
        {event.description}
      </p>

      {/* Diff */}
      {event.diff && event.diff.length > 0 && <DiffBlock diffs={event.diff} />}

      {/* Pending actions */}
      {isPending && <PendingActions onApprove={onApprove} onReject={onReject} />}

      {/* Attribution */}
      <Attribution event={event} approved={approved} />
    </motion.div>
  );
}

// ─── Add Event Modal ──────────────────────────────────────────────────────────

type NewEvent = {
  title: string;
  description: string;
  source: TimelineSource;
  tier: "milestone" | "atomic";
  sourceRef: string;
};

function AddEventModal({
  onClose,
  onSubmit,
  initialForm,
}: {
  onClose: () => void;
  onSubmit: (e: NewEvent) => void;
  initialForm?: Partial<NewEvent>;
}) {
  const [form, setForm] = useState<NewEvent>({
    title: initialForm?.title ?? "",
    description: initialForm?.description ?? "",
    source: initialForm?.source ?? "manual",
    tier: initialForm?.tier ?? "milestone",
    sourceRef: initialForm?.sourceRef ?? "",
  });

  const handleSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!form.title.trim()) return;
    onSubmit(form);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center">
      <div className="absolute inset-0 bg-[var(--text-default)]/40" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ duration: 0.18 }}
        className="relative z-10 w-full max-w-[520px] rounded-2xl bg-white p-8 shadow-[0_24px_64px_rgba(0,0,0,0.12)]"
      >
        <div className="mb-6 flex items-center justify-between">
          <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-[var(--terracotta)]">Add Event</p>
          <button type="button" onClick={onClose} className="text-[var(--text-muted)] hover:text-[var(--text-default)]">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            autoFocus
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="Event title"
            className="w-full border-0 border-b border-[var(--border-soft)] bg-transparent pb-2 font-sans text-[21px] text-[var(--text-default)] outline-none placeholder:text-[var(--text-faint)] focus:border-[var(--terracotta)]"
          />
          <textarea
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="What changed? Why does it matter?"
            rows={3}
            className="w-full resize-none rounded-lg border border-[var(--border-soft)] bg-[var(--bg-page)] p-3 font-sans text-[14px] text-[var(--text-default)] outline-none placeholder:text-[var(--text-faint)] focus:border-[var(--terracotta)]"
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="mb-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">Source</p>
              <select
                value={form.source}
                onChange={(e) => setForm((f) => ({ ...f, source: e.target.value as TimelineSource }))}
                className="w-full rounded-lg border border-[var(--border-soft)] bg-white px-3 py-2 font-mono text-[13px] text-[var(--text-default)] outline-none focus:border-[var(--terracotta)]"
              >
                <option value="manual">Manual</option>
                <option value="slack">Slack</option>
                <option value="github">GitHub</option>
                <option value="socrates">Socrates</option>
              </select>
            </div>
            <div>
              <p className="mb-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">Tier</p>
              <div className="flex rounded-lg border border-[var(--border-soft)] p-0.5">
                {(["milestone", "atomic"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, tier: t }))}
                    className={[
                      "flex-1 rounded-md py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-all",
                      form.tier === t ? "bg-[var(--text-default)] text-white shadow-sm" : "text-[var(--text-muted)]",
                    ].join(" ")}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <input
            value={form.sourceRef}
            onChange={(e) => setForm((f) => ({ ...f, sourceRef: e.target.value }))}
            placeholder="URL or commit hash (optional)"
            className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--bg-page)] px-3 py-2 font-mono text-[13px] text-[var(--text-default)] outline-none placeholder:text-[var(--text-faint)] focus:border-[var(--terracotta)]"
          />
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={onClose}
              className="font-mono text-[12px] uppercase tracking-[0.14em] text-[var(--text-muted)] hover:text-[var(--text-default)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!form.title.trim()}
              className="rounded-full bg-[var(--terracotta)] px-5 py-2.5 font-mono text-[12px] uppercase tracking-[0.14em] text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              + Add to timeline
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────

function EmptyState({ onClear }: { onClear: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 py-24">
      <svg width="40" height="56" viewBox="0 0 40 56" fill="none">
        <circle cx="20" cy="8" r="5" fill="var(--border-soft)" />
        <line x1="20" y1="13" x2="20" y2="23" stroke="var(--border-soft)" strokeWidth="2" />
        <circle cx="20" cy="28" r="5" fill="var(--border-soft)" />
        <line x1="20" y1="33" x2="20" y2="43" stroke="var(--border-soft)" strokeWidth="2" />
        <circle cx="20" cy="48" r="5" fill="var(--border-soft)" />
      </svg>
      <p className="font-sans text-[15px] text-[var(--text-muted)]">No events match this filter</p>
      <button
        type="button"
        onClick={onClear}
        className="rounded-full border border-[var(--teal)]/30 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--teal)] transition-colors hover:border-[var(--teal)]"
      >
        Clear filters
      </button>
    </div>
  );
}

// ─── Socrates View Banner ─────────────────────────────────────────────────────

function SocratesViewBanner({ query, onClear }: { query: string; onClear: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="mb-6 flex items-start justify-between rounded-lg border-l-[3px] border-[var(--terracotta)] bg-[#FBEEE8] px-5 py-3.5"
    >
      <div>
        <div className="flex items-center gap-2">
          <Sparkles size={12} strokeWidth={1.8} className="text-[var(--terracotta)]" />
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--terracotta)]">Generated View</p>
        </div>
        <p className="mt-1 font-sans text-[14px] text-[var(--text-default)]">{query}</p>
      </div>
      <button
        type="button"
        onClick={onClear}
        className="ml-6 flex-shrink-0 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--terracotta)] hover:underline"
      >
        Clear View ✕
      </button>
    </motion.div>
  );
}

// ─── Source Filter Dropdown ───────────────────────────────────────────────────

const SOURCE_OPTIONS = [
  { value: "all", label: "All Sources" },
  { value: "slack", label: "Slack" },
  { value: "github", label: "GitHub" },
  { value: "manual", label: "Manual" },
  { value: "socrates", label: "Socrates" },
];

function SourceFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const label = SOURCE_OPTIONS.find((o) => o.value === value)?.label ?? "All Sources";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-[38px] items-center gap-2 rounded-full border border-[var(--border-soft)] bg-white px-4 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)] transition-colors hover:border-[var(--terracotta)]"
      >
        {label}
        <ChevronDown size={12} strokeWidth={2} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.12 }}
            className="absolute right-0 top-full z-50 mt-1 min-w-[140px] overflow-hidden rounded-xl border border-[var(--border-soft)] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.06)]"
          >
            {SOURCE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => { onChange(opt.value); setOpen(false); }}
                className={[
                  "flex w-full items-center px-4 py-2.5 font-mono text-[12px] uppercase tracking-[0.12em] transition-colors hover:bg-[var(--bg-page)]",
                  value === opt.value ? "text-[var(--terracotta)]" : "text-[var(--text-muted)]",
                ].join(" ")}
              >
                {opt.value !== "all" && (
                  <span className="mr-2 h-1.5 w-1.5 rounded-full" style={{ background: SOURCE_COLORS[opt.value as TimelineSource] }} />
                )}
                {opt.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Timeline ─────────────────────────────────────────────────────────────────

function TimelineList({
  events,
  isDetailed,
  isNarrow,
  approvedIds,
  rejectedIds,
  onApprove,
  onReject,
  matchingIds,
  animState,
  chips,
}: {
  events: TimelineEvent[];
  isDetailed: boolean;
  isNarrow: boolean;
  approvedIds: Set<string>;
  rejectedIds: Set<string>;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  matchingIds: Set<string>;
  animState: FilterAnimState;
  chips: FilterChip[];
}) {
  // Title sits at: top-padding(16) + badge(~18) + margin(8) = ~42px from card top
  const NODE_OFFSET = 42;
  const gap = isDetailed ? "gap-3" : "gap-5";
  const isHighlighting = chips.length > 0 && animState === "highlighting";
  const matchingArr = Array.from(matchingIds);

  if (isNarrow) {
    return (
      <div className="relative pl-8">
        {/* Spine */}
        <div
          className="absolute left-3 top-0 w-0.5 bg-[var(--border-soft)]"
          style={{
            height: "100%",
            WebkitMaskImage: "linear-gradient(to bottom, transparent, black 32px, black calc(100% - 32px), transparent)",
            maskImage: "linear-gradient(to bottom, transparent, black 32px, black calc(100% - 32px), transparent)",
          }}
        />
        <div className={`flex flex-col ${gap}`}>
          <AnimatePresence mode="popLayout">
            {events.map((event) => {
              if (rejectedIds.has(event.id)) return null;
              const sourceColor = SOURCE_COLORS[event.source];
              return (
                <motion.div
                  key={event.id}
                  id={`event-${event.id}`}
                  layout
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.18 }}
                  className="relative"
                >
                  {/* Node aligned with title row */}
                  <div
                    className="absolute -left-5 flex h-3 w-3 flex-shrink-0 items-center justify-center rounded-full bg-white"
                    style={{ border: `2px solid ${sourceColor}`, top: NODE_OFFSET + "px", transform: "translateY(-50%)" }}
                  />
                  {/* Date above card */}
                  <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                    {formatEventDate(event.timestamp)}
                  </span>
                  <EventCard
                    event={event}
                    isRight={true}
                    isDetailed={isDetailed}
                    approved={approvedIds.has(event.id)}
                    onApprove={() => onApprove(event.id)}
                    onReject={() => onReject(event.id)}
                    dimmed={isHighlighting && !matchingIds.has(event.id)}
                    pulseIndex={isHighlighting && matchingIds.has(event.id) ? matchingArr.indexOf(event.id) : -1}
                  />
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Spine */}
      <div
        className="pointer-events-none absolute left-1/2 top-0 w-0.5 -translate-x-1/2 bg-[var(--border-soft)]"
        style={{
          height: "100%",
          WebkitMaskImage: "linear-gradient(to bottom, transparent, black 32px, black calc(100% - 32px), transparent)",
          maskImage: "linear-gradient(to bottom, transparent, black 32px, black calc(100% - 32px), transparent)",
        }}
      />

      <div className={`flex flex-col ${gap}`}>
        <AnimatePresence mode="popLayout">
          {events.map((event, index) => {
            if (rejectedIds.has(event.id)) return null;
            const isRight = index % 2 === 0;
            const sourceColor = SOURCE_COLORS[event.source];

            return (
              <motion.div
                key={event.id}
                id={`event-${event.id}`}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="grid"
                style={{ gridTemplateColumns: "1fr 40px 1fr" }}
              >
                {/* Left side */}
                <div className="flex items-start justify-end">
                  {isRight ? (
                    /* Date — aligned with card's title row */
                    <span
                      className="whitespace-nowrap pr-5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]"
                      style={{ paddingTop: NODE_OFFSET + "px", transform: "translateY(-50%)" }}
                    >
                      {formatEventDate(event.timestamp)}
                    </span>
                  ) : (
                    <div className="flex items-start justify-end">
                      <EventCard
                        event={event}
                        isRight={false}
                        isDetailed={isDetailed}
                        approved={approvedIds.has(event.id)}
                        onApprove={() => onApprove(event.id)}
                        onReject={() => onReject(event.id)}
                        dimmed={isHighlighting && !matchingIds.has(event.id)}
                        pulseIndex={isHighlighting && matchingIds.has(event.id) ? matchingArr.indexOf(event.id) : -1}
                      />
                      {/* Connector line at title height */}
                      <div
                        className="h-0.5 w-5 flex-shrink-0"
                        style={{ background: sourceColor, marginTop: NODE_OFFSET + "px", transform: "translateY(-50%)" }}
                      />
                    </div>
                  )}
                </div>

                {/* Node — aligned with title row */}
                <div className="flex justify-center">
                  <div
                    className="h-3.5 w-3.5 flex-shrink-0 rounded-full bg-white transition-shadow hover:shadow-[0_0_0_4px_rgba(0,0,0,0.06)]"
                    style={{ border: `2px solid ${sourceColor}`, marginTop: NODE_OFFSET + "px", transform: "translateY(-50%)" }}
                  />
                </div>

                {/* Right side */}
                <div className="flex items-start">
                  {isRight ? (
                    <div className="flex items-start">
                      {/* Connector line at title height */}
                      <div
                        className="h-0.5 w-5 flex-shrink-0"
                        style={{ background: sourceColor, marginTop: NODE_OFFSET + "px", transform: "translateY(-50%)" }}
                      />
                      <EventCard
                        event={event}
                        isRight={true}
                        isDetailed={isDetailed}
                        approved={approvedIds.has(event.id)}
                        onApprove={() => onApprove(event.id)}
                        onReject={() => onReject(event.id)}
                        dimmed={isHighlighting && !matchingIds.has(event.id)}
                        pulseIndex={isHighlighting && matchingIds.has(event.id) ? matchingArr.indexOf(event.id) : -1}
                      />
                    </div>
                  ) : (
                    /* Date — aligned with card's title row */
                    <span
                      className="whitespace-nowrap pl-5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]"
                      style={{ paddingTop: NODE_OFFSET + "px", transform: "translateY(-50%)" }}
                    >
                      {formatEventDate(event.timestamp)}
                    </span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const SOCRATES_DEMO_QUERY = "Showing only frontend changes from the last 30 days";

export function TimelinePage() {
  const { projectId, preview, proposals: sharedProposals, knowledge: sharedKnowledge, refresh } = useCompany();
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [searchParams] = useSearchParams();
  const prefersReducedMotion = useReducedMotion();
  const { chips, animState, addChip, removeChip, clearAll, setAnimState } = useTimelineFilterStore();
  const [isNarrow, setIsNarrow] = useState(false);
  const [viewMode, setViewMode] = useState<"summary" | "detailed">("summary");
  const [sourceFilter, setSourceFilter] = useState(() => searchParams.get("source") ?? "all");
  const [socratesView, setSocratesView] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [modalInitialForm, setModalInitialForm] = useState<Partial<NewEvent> | undefined>();
  const [allEvents, setAllEvents] = useState<TimelineEvent[]>([]);
  const [approvedIds, setApprovedIds] = useState<Set<string>>(new Set());
  const [rejectedIds, setRejectedIds] = useState<Set<string>>(new Set());
  const [matchingIds, setMatchingIds] = useState<Set<string>>(new Set());
  // Proactive suggestion — pulse panel once after scrolling past 3 events
  const panelPulsedRef = useRef(false);
  const scrollCountRef = useRef(0);

  useEffect(() => {
    let alive = true;
    setAllEvents([]); setApprovedIds(new Set()); setRejectedIds(new Set()); setLoadError("");
    const source = preview ? Promise.resolve([sharedProposals, sharedKnowledge] as const) : Promise.all([
      apiJson<Array<{ id: string; title: string; summary: string; status: string; createdAt: string; acceptedAt?: string; acceptedBy?: string }>>(`/v1/projects/${projectId}/change-proposals`),
      knowledgeApi.list(projectId),
    ]);
    source.then(([proposals, notes]) => {
      if (!alive) return;
      const events: TimelineEvent[] = proposals.filter((p) => !["rejected", "superseded"].includes(p.status)).map((p) => ({
        id: p.id, title: p.title, description: p.summary, source: "socrates", sourceRef: `Proposal ${p.id}`,
        author: { name: "Project record", initials: "PR", color: "#7C6FD9" }, timestamp: p.acceptedAt ?? p.createdAt,
        tier: "milestone", type: "decision", status: p.status === "accepted" ? "approved" : "pending",
        evidenceKind: p.status === "accepted" ? "approved" : "interpretation",
      }));
      events.push(...notes.map((n): TimelineEvent => ({ id: n.id, title: n.title, description: n.body, source: "manual", sourceRef: `Source evidence · ${n.tags.join(", ") || n.type}`,
        author: { name: "Company memory", initials: "CM", color: "var(--teal)" }, timestamp: n.createdAt,
        tier: "milestone", type: "note", status: "approved", evidenceKind: "source" })));
      setAllEvents(events.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)));
    }).catch((error: Error) => { if (alive) setLoadError(error.message); });
    if (searchParams.get("source")) setViewMode("detailed");
    return () => { alive = false; };
  }, [projectId, preview, sharedProposals, sharedKnowledge]); // eslint-disable-line

  useEffect(() => {
    const eventId = searchParams.get("event");
    if (!eventId || allEvents.length === 0) return;
    setTimeout(() => {
      document.getElementById(`event-${eventId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 300);
  }, [allEvents, searchParams]);

  useEffect(() => {
    if (searchParams.get("addEvent") !== "1") return;
    setModalInitialForm({
      title: searchParams.get("title") ?? "",
      description: searchParams.get("description") ?? "",
      source: (searchParams.get("source") as TimelineSource) || "socrates",
      tier: "milestone",
      sourceRef: "from suggestions"
    });
    setShowModal(true);
  }, [searchParams]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setIsNarrow(entry.contentRect.width < 860));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Cleanup store on unmount
  useEffect(() => () => { clearAll(); }, []); // eslint-disable-line

  // Scroll-based proactive suggestion
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handler = () => {
      if (panelPulsedRef.current || chips.length > 0) return;
      const items = el.querySelectorAll("[id^='event-']");
      let visible = 0;
      items.forEach((item) => {
        const rect = item.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) visible++;
      });
      if (visible >= 3 && scrollCountRef.current === 0) {
        scrollCountRef.current = 1;
        panelPulsedRef.current = true;
        window.dispatchEvent(new CustomEvent("timeline:suggest-filter"));
      }
    };
    el.addEventListener("scroll", handler, { passive: true });
    return () => el.removeEventListener("scroll", handler);
  }, [chips.length]);

  const computeMatchingIds = useCallback(() => {
    const base = allEvents.filter((e) => !rejectedIds.has(e.id));
    return new Set(base.filter((e) => eventMatchesChips(e, chips)).map((e) => e.id));
  }, [allEvents, rejectedIds, chips]);

  // 2-stage animation pipeline
  useEffect(() => {
    if (animState === "thinking") {
      if (prefersReducedMotion) {
        setMatchingIds(computeMatchingIds());
        setAnimState("filtered");
        return;
      }
      const t = setTimeout(() => setAnimState("highlighting"), 1200);
      return () => clearTimeout(t);
    }
    if (animState === "highlighting") {
      setMatchingIds(computeMatchingIds());
      if (prefersReducedMotion) { setAnimState("filtered"); return; }
      const t = setTimeout(() => setAnimState("filtered"), 900);
      return () => clearTimeout(t);
    }
    if (animState === "idle") setMatchingIds(new Set());
  }, [animState, computeMatchingIds, prefersReducedMotion, setAnimState]);

  const preFilteredEvents = useMemo(() => {
    let events = allEvents.filter((e) => !rejectedIds.has(e.id));
    if (sourceFilter !== "all") events = events.filter((e) => e.source === sourceFilter);
    if (viewMode === "summary") events = events.filter((e) => e.tier === "milestone" || e.type === "decision");
    if (socratesView) events = events.filter((e) => e.categories?.includes("frontend") ?? e.category === "frontend");
    return events;
  }, [allEvents, rejectedIds, sourceFilter, viewMode, socratesView]);

  const filteredEvents = useMemo(() => {
    if (chips.length > 0 && animState === "filtered") {
      return preFilteredEvents.filter((e) => eventMatchesChips(e, chips));
    }
    return preFilteredEvents;
  }, [preFilteredEvents, chips, animState]);

  const handleApprove = async (id: string) => {
    if (saving) return;
    if (preview) { setApprovedIds((prev) => new Set([...prev, id])); return; }
    setSaving(true); setLoadError("");
    try { await apiJson(`/v1/projects/${projectId}/change-proposals/${id}/accept`, { method: "POST" }); refresh(); setAllEvents((events) => events.map((event) => event.id === id ? { ...event, status: "approved", evidenceKind: "approved" } : event)); }
    catch (e) { setLoadError(e instanceof Error ? e.message : "Approval was not confirmed."); }
    finally { setSaving(false); }
  };

  const handleReject = async (id: string) => {
    if (saving) return;
    setSaving(true); setLoadError("");
    try { if (!preview) await apiJson(`/v1/projects/${projectId}/change-proposals/${id}/reject`, { method: "POST" }); setRejectedIds((prev) => new Set([...prev, id])); }
    catch (e) { setLoadError(e instanceof Error ? e.message : "Rejection was not confirmed."); }
    finally { setSaving(false); }
  };

  const handleAddEvent = async (form: {
    title: string;
    description: string;
    source: TimelineEvent["source"];
    tier: TimelineEvent["tier"];
    sourceRef: string;
  }) => {
    let savedId = `new-${Date.now()}`;
    if (!preview) {
      try { const note = await knowledgeApi.create(projectId, { title: form.title, body: form.description || form.title, collection: "Internal notes" }); savedId = note.id; }
      catch (e) { setLoadError(e instanceof Error ? e.message : "Could not save note."); return; }
    }
    const newEvent: TimelineEvent = {
      id: savedId,
      title: form.title,
      description: form.description,
      source: form.source,
      sourceRef: form.sourceRef || "added manually",
      author: { name: "Local Dev", initials: "LD", color: "var(--text-muted)" },
      timestamp: new Date().toISOString(),
      tier: form.tier,
      type: "note",
      status: preview ? "pending" : "approved",
      evidenceKind: preview ? undefined : "source",
    };
    setAllEvents((prev) => [newEvent, ...prev]);
    if (!preview) refresh();
  };

  return (
    <div ref={containerRef} className="h-full overflow-y-auto px-8 py-6">
      <p className="hq-metadata mb-4">{preview ? "Demo Timeline · Events and approvals are simulated." : "Shared company records · Source evidence, interpretations and approved decisions. Approval authority is enforced by the server."}</p>
      {loadError && <p role="alert" className="hq-status hq-error">{loadError}</p>}
      {saving && <p role="status" className="hq-metadata">Saving review decision…</p>}
      {/* Header */}
      <header className="flex items-center justify-between gap-6">
        <div>
          <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-[var(--terracotta)]">Timeline</p>
          <h1 className="mt-1.5 font-sans text-[38px] font-medium leading-none tracking-tight text-[var(--text-default)]">
            Project memory
          </h1>
          <div className="mt-2 flex flex-col gap-1">
            <div className="h-px w-16 bg-[var(--terracotta)]" />
            <div className="h-px w-8 bg-[var(--border-soft)]" />
          </div>
          <p className="mt-2 font-sans text-[14px] text-[var(--text-muted)]">
            Every decision, every change, every source. One thread of truth.
          </p>
        </div>

        <div className="flex flex-shrink-0 flex-wrap items-center gap-3">
          {/* View mode toggle */}
          <div className="flex h-[38px] items-center rounded-full border border-[var(--border-soft)] bg-[var(--bg-page)] px-0.5">
            {(["summary", "detailed"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={[
                  "h-[30px] rounded-full px-3 font-mono text-[11px] uppercase tracking-[0.12em] transition-all duration-150",
                  viewMode === mode
                    ? "bg-white font-medium text-[var(--text-default)] shadow-sm"
                    : "text-[var(--text-muted)] hover:text-[var(--text-muted)]",
                ].join(" ")}
              >
                {mode}
              </button>
            ))}
          </div>

          <SourceFilter value={sourceFilter} onChange={setSourceFilter} />

          <button
            type="button"
            onClick={() => {
              setModalInitialForm(undefined);
              setShowModal(true);
            }}
            className="flex h-[38px] items-center gap-1.5 rounded-full bg-[var(--terracotta)] px-4 font-mono text-[11px] uppercase tracking-[0.14em] text-white transition-opacity hover:opacity-90"
          >
            <Plus size={12} strokeWidth={2.2} />
            Add Event
          </button>

          {/* Preview-only illustration. */}
          {preview && <button
            type="button"
            onClick={() => setSocratesView((v) => (v ? null : SOCRATES_DEMO_QUERY))}
            title="Preview Socrates view"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-soft)] text-[#A89BE0] transition-colors hover:border-[#A89BE0]"
          >
            <Brain size={14} strokeWidth={1.7} />
          </button>}
        </div>
      </header>

      <div className="mt-6">
        {/* Socrates view banner */}
        <AnimatePresence>
          {socratesView && (
            <SocratesViewBanner query={socratesView} onClear={() => setSocratesView(null)} />
          )}
        </AnimatePresence>

        {/* Filter chips bar */}
        <AnimatePresence>
          {chips.length > 0 && (
            <FilterChipsBar
              chips={chips}
              animState={animState}
              onRemove={removeChip}
              onClearAll={clearAll}
              onAddChip={(chip) => addChip(chip, false)}
            />
          )}
        </AnimatePresence>

        {/* Timeline or empty state */}
        {filteredEvents.length === 0 && chips.length > 0 && animState === "filtered" ? (
          <SliceEmptyState onClearFilters={clearAll} />
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            onClear={() => {
              setSourceFilter("all");
              setSocratesView(null);
            }}
          />
        ) : (
          <TimelineList
            events={filteredEvents}
            isDetailed={viewMode === "detailed"}
            isNarrow={isNarrow}
            approvedIds={approvedIds}
            rejectedIds={rejectedIds}
            onApprove={handleApprove}
            onReject={handleReject}
            matchingIds={matchingIds}
            animState={animState}
            chips={chips}
          />
        )}
      </div>

      {/* Add event modal */}
      <AnimatePresence>
        {showModal && (
          <AddEventModal onClose={() => setShowModal(false)} onSubmit={handleAddEvent} initialForm={modalInitialForm} />
        )}
      </AnimatePresence>
    </div>
  );
}
