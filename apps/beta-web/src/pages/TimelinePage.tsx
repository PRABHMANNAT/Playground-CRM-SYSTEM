import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeftRight,
  Brain,
  Check,
  ChevronDown,
  FileText,
  GitCommit,
  MessageSquare,
  Plus,
  Scale,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { getTimelineEvents } from "../lib/mock/timeline";
import type { TimelineEvent, TimelineSource } from "../lib/types/timeline";

// ─── Constants ────────────────────────────────────────────────────────────────

const SOURCE_COLORS: Record<TimelineSource, string> = {
  slack: "#7C6FD9",
  github: "#D97757",
  manual: "#2A9D8F",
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
      className="rounded-full px-2.5 py-[3px] font-mono text-[9px] uppercase tracking-[0.14em]"
      style={{ background: SOURCE_BG[source], color: SOURCE_COLORS[source] }}
    >
      {SOURCE_LABELS[source]}
    </span>
  );
}

// ─── Diff Block ───────────────────────────────────────────────────────────────

function DiffBlock({ diffs }: { diffs: NonNullable<TimelineEvent["diff"]> }) {
  return (
    <div className="mt-3 rounded-md bg-[#FAF7F1] px-3 py-2.5">
      {diffs.map((d, i) => (
        <div key={i} className="flex flex-wrap items-baseline gap-x-2 font-mono text-[12px]">
          {d.field && <span className="text-[10px] uppercase tracking-[0.1em] text-[#8A8378]">{d.field}:</span>}
          <span className="text-[#8A8378] line-through">{d.old}</span>
          <span className="text-[#8A8378]">→</span>
          <span className="font-medium text-[#1A1714]">{d.new}</span>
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
    <div className="mt-3 border-t border-[#F2EDE6] pt-3">
      <div className="flex items-center gap-2">
        <div
          className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full font-mono text-[8px] font-medium text-white"
          style={{ background: event.author.color }}
        >
          {event.author.initials}
        </div>
        <span className="font-sans text-[12px] font-medium text-[#1A1714]">{event.author.name}</span>
        <span className="text-[#C8C0B8]">·</span>
        <span className="font-mono text-[10px] text-[#8A8378]">{displayRef}</span>
        <span className="ml-auto font-mono text-[10px] text-[#8A8378]">{timeAgo(event.timestamp)}</span>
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
        className="rounded-full bg-[#2A9D8F] px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white transition-opacity hover:opacity-90"
      >
        Approve
      </button>
      <button
        type="button"
        onClick={onReject}
        className="rounded-full border border-[rgba(158,59,46,0.2)] px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#9E3B2E] transition-colors hover:border-[#9E3B2E]"
      >
        Reject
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
}: {
  event: TimelineEvent;
  isRight: boolean;
  isDetailed: boolean;
  approved: boolean;
  onApprove: () => void;
  onReject: () => void;
}) {
  const sourceColor = SOURCE_COLORS[event.source];
  const isPending = event.status === "pending" && !approved;
  const TypeIcon = TYPE_ICONS[event.type] ?? FileText;
  const pad = isDetailed ? "p-4" : "p-5";

  return (
    <motion.div
      layout
      className={[
        "max-w-[420px] rounded-xl transition-all duration-300",
        isRight ? "border-l-[3px]" : "border-r-[3px]",
        isPending
          ? "border border-dashed bg-[#FDF8F4]"
          : "border border-[#E8E0D3] bg-white hover:shadow-[0_4px_16px_rgba(0,0,0,0.04)]",
        pad,
      ].join(" ")}
      style={{ borderColor: sourceColor }}
    >
      {/* Top row */}
      <div className="flex items-center justify-between gap-2">
        <SourceBadge source={event.source} />
        <div className="flex items-center gap-2">
          {isPending && (
            <span className="rounded-full bg-[rgba(200,74,31,0.08)] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-[#C84A1F]">
              Pending approval
            </span>
          )}
          <TypeIcon size={13} strokeWidth={1.7} className="text-[#C8C0B8]" />
        </div>
      </div>

      {/* Title */}
      <p className={["mt-2 font-sans font-medium text-[#1A1714]", isDetailed ? "text-[13px]" : "text-[14px]"].join(" ")}>
        {event.title}
      </p>

      {/* Description */}
      <p className={["mt-1 leading-relaxed text-[#8A8378] line-clamp-2", isDetailed ? "text-[12px]" : "text-[13px]"].join(" ")}>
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
}: {
  onClose: () => void;
  onSubmit: (e: NewEvent) => void;
}) {
  const [form, setForm] = useState<NewEvent>({
    title: "",
    description: "",
    source: "manual",
    tier: "milestone",
    sourceRef: "",
  });

  const handleSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!form.title.trim()) return;
    onSubmit(form);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center">
      <div className="absolute inset-0 bg-[#1A1714]/40" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ duration: 0.18 }}
        className="relative z-10 w-full max-w-[520px] rounded-2xl bg-white p-8 shadow-[0_24px_64px_rgba(0,0,0,0.12)]"
      >
        <div className="mb-6 flex items-center justify-between">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#C84A1F]">Add Event</p>
          <button type="button" onClick={onClose} className="text-[#8A8378] hover:text-[#1A1714]">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            autoFocus
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="Event title"
            className="w-full border-0 border-b border-[#E8E0D3] bg-transparent pb-2 font-sans text-[20px] text-[#1A1714] outline-none placeholder:text-[#C8C0B8] focus:border-[#C84A1F]"
          />
          <textarea
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="What changed? Why does it matter?"
            rows={3}
            className="w-full resize-none rounded-lg border border-[#E8E0D3] bg-[#FAF7F1] p-3 font-sans text-[13px] text-[#1A1714] outline-none placeholder:text-[#C8C0B8] focus:border-[#C84A1F]"
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#8A8378]">Source</p>
              <select
                value={form.source}
                onChange={(e) => setForm((f) => ({ ...f, source: e.target.value as TimelineSource }))}
                className="w-full rounded-lg border border-[#E8E0D3] bg-white px-3 py-2 font-mono text-[12px] text-[#1A1714] outline-none focus:border-[#C84A1F]"
              >
                <option value="manual">Manual</option>
                <option value="slack">Slack</option>
                <option value="github">GitHub</option>
                <option value="socrates">Socrates</option>
              </select>
            </div>
            <div>
              <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#8A8378]">Tier</p>
              <div className="flex rounded-lg border border-[#E8E0D3] p-0.5">
                {(["milestone", "atomic"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, tier: t }))}
                    className={[
                      "flex-1 rounded-md py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-all",
                      form.tier === t ? "bg-[#1A1714] text-white shadow-sm" : "text-[#8A8378]",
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
            className="w-full rounded-lg border border-[#E8E0D3] bg-[#FAF7F1] px-3 py-2 font-mono text-[12px] text-[#1A1714] outline-none placeholder:text-[#C8C0B8] focus:border-[#C84A1F]"
          />
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={onClose}
              className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A8378] hover:text-[#1A1714]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!form.title.trim()}
              className="rounded-full bg-[#C84A1F] px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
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
        <circle cx="20" cy="8" r="5" fill="#E8E0D3" />
        <line x1="20" y1="13" x2="20" y2="23" stroke="#E8E0D3" strokeWidth="2" />
        <circle cx="20" cy="28" r="5" fill="#E8E0D3" />
        <line x1="20" y1="33" x2="20" y2="43" stroke="#E8E0D3" strokeWidth="2" />
        <circle cx="20" cy="48" r="5" fill="#E8E0D3" />
      </svg>
      <p className="font-sans text-[14px] text-[#8A8378]">No events match this filter</p>
      <button
        type="button"
        onClick={onClear}
        className="rounded-full border border-[#2A9D8F]/30 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#2A9D8F] transition-colors hover:border-[#2A9D8F]"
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
      className="mb-6 flex items-start justify-between rounded-lg border-l-[3px] border-[#C84A1F] bg-[#FBEEE8] px-5 py-3.5"
    >
      <div>
        <div className="flex items-center gap-2">
          <Sparkles size={12} strokeWidth={1.8} className="text-[#C84A1F]" />
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C84A1F]">Generated View</p>
        </div>
        <p className="mt-1 font-sans text-[13px] text-[#1A1714]">{query}</p>
      </div>
      <button
        type="button"
        onClick={onClear}
        className="ml-6 flex-shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-[#C84A1F] hover:underline"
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
        className="flex items-center gap-2 rounded-full border border-[#E8E0D3] bg-white px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#5A5450] transition-colors hover:border-[#C84A1F]"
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
            className="absolute right-0 top-full z-50 mt-1 min-w-[140px] overflow-hidden rounded-xl border border-[#E8E0D3] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.06)]"
          >
            {SOURCE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => { onChange(opt.value); setOpen(false); }}
                className={[
                  "flex w-full items-center px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors hover:bg-[#FAF7F1]",
                  value === opt.value ? "text-[#C84A1F]" : "text-[#5A5450]",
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
}: {
  events: TimelineEvent[];
  isDetailed: boolean;
  isNarrow: boolean;
  approvedIds: Set<string>;
  rejectedIds: Set<string>;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}) {
  const gap = isDetailed ? "gap-5" : "gap-8";

  if (isNarrow) {
    return (
      <div className="relative pl-12">
        {/* Spine */}
        <div
          className="absolute left-5 top-0 w-0.5 bg-[#E8E0D3]"
          style={{
            height: "100%",
            WebkitMaskImage: "linear-gradient(to bottom, transparent, black 40px, black calc(100% - 40px), transparent)",
            maskImage: "linear-gradient(to bottom, transparent, black 40px, black calc(100% - 40px), transparent)",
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
                  layout
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.18 }}
                  className="relative flex items-start gap-3"
                >
                  {/* Node */}
                  <div
                    className="absolute -left-[30px] top-5 flex h-3.5 w-3.5 flex-shrink-0 items-center justify-center rounded-full bg-white"
                    style={{ border: `2px solid ${sourceColor}` }}
                  />
                  {/* Inline date */}
                  <div className="flex flex-col">
                    <span className="mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#8A8378]">
                      {formatEventDate(event.timestamp)}
                    </span>
                    <EventCard
                      event={event}
                      isRight={true}
                      isDetailed={isDetailed}
                      approved={approvedIds.has(event.id)}
                      onApprove={() => onApprove(event.id)}
                      onReject={() => onReject(event.id)}
                    />
                  </div>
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
        className="pointer-events-none absolute left-1/2 top-0 w-0.5 -translate-x-1/2 bg-[#E8E0D3]"
        style={{
          height: "100%",
          WebkitMaskImage: "linear-gradient(to bottom, transparent, black 40px, black calc(100% - 40px), transparent)",
          maskImage: "linear-gradient(to bottom, transparent, black 40px, black calc(100% - 40px), transparent)",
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
                layout
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="grid"
                style={{ gridTemplateColumns: "1fr 48px 1fr" }}
              >
                {/* Left side */}
                <div className="flex items-start justify-end">
                  {isRight ? (
                    <span className="pr-8 pt-5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#8A8378]">
                      {formatEventDate(event.timestamp)}
                    </span>
                  ) : (
                    <div className="flex items-start">
                      <EventCard
                        event={event}
                        isRight={false}
                        isDetailed={isDetailed}
                        approved={approvedIds.has(event.id)}
                        onApprove={() => onApprove(event.id)}
                        onReject={() => onReject(event.id)}
                      />
                      <div
                        className="mt-5 h-0.5 w-6 flex-shrink-0"
                        style={{ background: sourceColor }}
                      />
                    </div>
                  )}
                </div>

                {/* Node */}
                <div className="flex justify-center pt-[18px]">
                  <div
                    className="h-3.5 w-3.5 rounded-full bg-white transition-shadow hover:shadow-[0_0_0_4px_rgba(0,0,0,0.06)]"
                    style={{ border: `2px solid ${sourceColor}` }}
                  />
                </div>

                {/* Right side */}
                <div className="flex items-start">
                  {isRight ? (
                    <div className="flex items-start">
                      <div
                        className="mt-5 h-0.5 w-6 flex-shrink-0"
                        style={{ background: sourceColor }}
                      />
                      <EventCard
                        event={event}
                        isRight={true}
                        isDetailed={isDetailed}
                        approved={approvedIds.has(event.id)}
                        onApprove={() => onApprove(event.id)}
                        onReject={() => onReject(event.id)}
                      />
                    </div>
                  ) : (
                    <span className="pl-8 pt-5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#8A8378]">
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
  const containerRef = useRef<HTMLDivElement>(null);
  const [isNarrow, setIsNarrow] = useState(false);
  const [viewMode, setViewMode] = useState<"summary" | "detailed">("summary");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [socratesView, setSocratesView] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [allEvents, setAllEvents] = useState<TimelineEvent[]>([]);
  const [approvedIds, setApprovedIds] = useState<Set<string>>(new Set());
  const [rejectedIds, setRejectedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    setAllEvents(getTimelineEvents());
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setIsNarrow(entry.contentRect.width < 860);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const filteredEvents = useMemo(() => {
    let events = allEvents.filter((e) => !rejectedIds.has(e.id));
    if (sourceFilter !== "all") events = events.filter((e) => e.source === sourceFilter);
    if (viewMode === "summary") events = events.filter((e) => e.tier === "milestone" || e.type === "decision");
    if (socratesView) events = events.filter((e) => e.category === "frontend");
    return events;
  }, [allEvents, sourceFilter, viewMode, socratesView, rejectedIds]);

  const handleApprove = (id: string) => {
    setApprovedIds((prev) => new Set([...prev, id]));
  };

  const handleReject = (id: string) => {
    setRejectedIds((prev) => new Set([...prev, id]));
  };

  const handleAddEvent = (form: {
    title: string;
    description: string;
    source: TimelineEvent["source"];
    tier: TimelineEvent["tier"];
    sourceRef: string;
  }) => {
    const newEvent: TimelineEvent = {
      id: `new-${Date.now()}`,
      title: form.title,
      description: form.description,
      source: form.source,
      sourceRef: form.sourceRef || "added manually",
      author: { name: "Local Dev", initials: "LD", color: "#8A8378" },
      timestamp: new Date().toISOString(),
      tier: form.tier,
      type: "note",
      status: "pending",
    };
    setAllEvents((prev) => [newEvent, ...prev]);
  };

  return (
    <main ref={containerRef} className="h-full overflow-y-auto px-8 py-8">
      {/* Header */}
      <header className="flex items-start justify-between gap-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#C84A1F]">Timeline</p>
          <h1 className="mt-2 font-sans text-[46px] font-medium leading-none tracking-tight text-[#1A1714]">
            Project memory
          </h1>
          <div className="mt-2.5 flex flex-col gap-1">
            <div className="h-px w-20 bg-[#C84A1F]" />
            <div className="h-px w-10 bg-[#E8E0D3]" />
          </div>
          <p className="mt-3 font-sans text-[14px] text-[#8A8378]">
            Every decision, every change, every source. One thread of truth.
          </p>
        </div>

        <div className="flex flex-shrink-0 flex-wrap items-center gap-3 pt-2">
          {/* View mode toggle */}
          <div className="flex rounded-full border border-[#E8E0D3] bg-[#FAF7F1] p-0.5">
            {(["summary", "detailed"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={[
                  "rounded-full px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-all duration-150",
                  viewMode === mode
                    ? "bg-white font-medium text-[#1A1714] shadow-sm"
                    : "text-[#8A8378] hover:text-[#5A5450]",
                ].join(" ")}
              >
                {mode}
              </button>
            ))}
          </div>

          <SourceFilter value={sourceFilter} onChange={setSourceFilter} />

          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 rounded-full bg-[#C84A1F] px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-white transition-opacity hover:opacity-90"
          >
            <Plus size={13} strokeWidth={2.2} />
            Add Event
          </button>

          {/* Dev helper: toggle Socrates view */}
          <button
            type="button"
            onClick={() => setSocratesView((v) => (v ? null : SOCRATES_DEMO_QUERY))}
            title="Toggle Socrates view (dev)"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8E0D3] text-[#A89BE0] transition-colors hover:border-[#A89BE0]"
          >
            <Brain size={14} strokeWidth={1.7} />
          </button>
        </div>
      </header>

      <div className="mt-10">
        {/* Socrates view banner */}
        <AnimatePresence>
          {socratesView && (
            <SocratesViewBanner query={socratesView} onClear={() => setSocratesView(null)} />
          )}
        </AnimatePresence>

        {/* Timeline or empty state */}
        {filteredEvents.length === 0 ? (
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
          />
        )}
      </div>

      {/* Add event modal */}
      <AnimatePresence>
        {showModal && (
          <AddEventModal onClose={() => setShowModal(false)} onSubmit={handleAddEvent} />
        )}
      </AnimatePresence>
    </main>
  );
}
