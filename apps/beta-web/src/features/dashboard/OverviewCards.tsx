import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleCheck,
  CalendarDays,
  FileText,
  Flag,
  ListChecks,
  LoaderCircle,
  MessageSquare,
  Plus,
  Quote,
  Send,
  Sparkles,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCompany } from "../company/CompanyContext";
import { FOUNDERS, type CompanyProposal } from "../company/types";
import { useLocalProfiles } from "../accounts/localAccounts";
import { FounderAvatar } from "../../components/ui/FounderAvatar";
import { useRecords } from "../workspace/RecordsContext";
import { useTeamChat, chatPersonName } from "../team-chat/store";
import { attachmentSummary } from "../../../../../shared/chat-media";
import { dateParts } from "../../../../../shared/calendar";
import {
  upcomingTasks,
  dailyStartupQuote,
  yearEndProgress,
} from "../../../../../shared/dashboard";
import { apiJson, getDocFileBlob, getDocViewer, ApiError } from "../../lib/api";
import type { DocSection } from "../../lib/types";

export function OverviewSection({
  title,
  Icon,
  action,
  children,
  className = "",
}: {
  title: string;
  Icon: LucideIcon;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`hq-dash-card ${className}`}>
      <header className="hq-dash-card-head">
        <div>
          <Icon size={17} strokeWidth={1.6} />
          <h2>{title}</h2>
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}
export function useOverviewDay(timezone: string) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = setInterval(tick, 30000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  return dateParts(now, timezone).date;
}
export function YearEndCounter({ date }: { date: string }) {
  const { year, daysLeft, percentage } = yearEndProgress(date);
  return (
    <div className="pg-overview-year" aria-label={`${year} countdown`}>
      <header><span><CalendarDays size={14} aria-hidden="true" />{year} countdown</span><time dateTime={`${year}-12-31`}>31 Dec</time></header>
      <p className="pg-overview-year-value"><strong>{daysLeft}</strong><span>{daysLeft === 1 ? "day" : "days"}<br />remaining</span></p>
      <div
        className="pg-overview-year-progress"
        role="progressbar"
        aria-label={`${year} elapsed`}
        aria-valuenow={Math.round(percentage)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={`${Math.round(percentage)}% of ${year} elapsed; ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} remaining`}
      >
        {Array.from({ length: 12 }, (_, index) => <span key={index} aria-hidden="true"><i style={{ width: `${Math.max(0, Math.min(100, percentage * 12 - index * 100))}%` }} /></span>)}
      </div>
      <footer><span>{Math.round(percentage)}% elapsed</span><span>{year + 1}<ArrowUpRight size={12} aria-hidden="true" /></span></footer>
    </div>
  );
}
function TaskPersonPicker({
  value,
  actor,
  onChange,
}: {
  value: string;
  actor: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const popup = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const profiles = useLocalProfiles((state) => state.profiles);
  const name = (person: string) =>
    profiles.find((profile) => profile.id === person)?.displayName ??
    FOUNDERS.find((founder) => founder.id === person)?.name ??
    person;
  const choices = [
    { id: "mine", label: "My tasks", person: actor },
    ...FOUNDERS.filter((person) => person.id !== actor).map((person) => ({
      id: person.id,
      label: name(person.id),
      person: person.id,
    })),
    { id: "all", label: "Everyone", person: "" },
  ];
  const selected = choices.find((choice) => choice.id === value) ?? choices[0];
  const close = () => {
    popup.current?.hidePopover();
    trigger.current?.focus();
  };
  useEffect(() => {
    const panel = popup.current;
    const toggle = () => setOpen(Boolean(panel?.matches(":popover-open")));
    const hide = () => {
      if (panel?.matches(":popover-open")) panel.hidePopover();
    };
    const scrolled = (event: Event) => {
      if (!(event.target instanceof Node) || !panel?.contains(event.target))
        hide();
    };
    panel?.addEventListener("toggle", toggle);
    window.addEventListener("resize", hide);
    window.addEventListener("scroll", scrolled, true);
    return () => {
      panel?.removeEventListener("toggle", toggle);
      window.removeEventListener("resize", hide);
      window.removeEventListener("scroll", scrolled, true);
    };
  }, []);
  return (
    <div className="pg-overview-person-picker">
      <button
        type="button"
        ref={trigger}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        aria-label={`Task owner: ${selected.label}`}
        onClick={() => {
          if (open) close();
          else {
            const rect = trigger.current!.getBoundingClientRect();
            Object.assign(popup.current!.style, {
              top: `${Math.max(12, Math.min(rect.bottom + 7, window.innerHeight - 230))}px`,
              left: `${Math.max(12, Math.min(rect.right - 190, window.innerWidth - 202))}px`,
            });
            popup.current?.showPopover();
            popup.current
              ?.querySelector<HTMLButtonElement>('[aria-selected="true"]')
              ?.focus();
          }
        }}
      >
        {selected.person ? (
          <FounderAvatar person={selected.person} size={22} decorative />
        ) : (
          <ListChecks size={18} />
        )}
        <span>{selected.label}</span>
        <ChevronDown size={13} />
      </button>
      <div
        id={id}
        ref={popup}
        {...{ popover: "auto" }}
        role="listbox"
        aria-label="Task owner"
        className="pg-overview-person-menu"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            close();
          }
          const buttons = [
            ...(popup.current?.querySelectorAll<HTMLButtonElement>(
              '[role="option"]',
            ) ?? []),
          ];
          const current = buttons.indexOf(
            document.activeElement as HTMLButtonElement,
          );
          const next =
            event.key === "ArrowDown"
              ? (current + 1) % buttons.length
              : event.key === "ArrowUp"
                ? (current - 1 + buttons.length) % buttons.length
                : event.key === "Home"
                  ? 0
                  : event.key === "End"
                    ? buttons.length - 1
                    : -1;
          if (next >= 0) {
            event.preventDefault();
            buttons[next]?.focus();
          }
        }}
      >
        {choices.map((choice) => (
          <button
            type="button"
            key={choice.id}
            role="option"
            aria-selected={value === choice.id}
            tabIndex={-1}
            onClick={() => {
              onChange(choice.id);
              close();
            }}
          >
            {choice.person ? (
              <FounderAvatar person={choice.person} size={25} decorative />
            ) : (
              <ListChecks size={22} />
            )}
            <span>{choice.label}</span>
            {value === choice.id && <Check size={14} />}
          </button>
        ))}
      </div>
    </div>
  );
}
export function OverviewTasks({
  actor,
  date,
}: {
  actor: string;
  date: string;
}) {
  const records = useRecords();
  const [owner, setOwner] = useState("mine");
  const [error, setError] = useState("");
  const effectiveOwner = owner === "mine" ? actor : owner;
  const tasks = upcomingTasks(records.tasks, effectiveOwner);
  const profiles = useLocalProfiles((state) => state.profiles);
  const ownerName = (id: string) =>
    profiles.find((person) => person.id === id)?.displayName ??
    FOUNDERS.find((person) => person.id === id)?.name ??
    "Unassigned";
  function deadline(value: string) {
    const days = Math.round(
      (Date.parse(`${value}T00:00Z`) - Date.parse(`${date}T00:00Z`)) / 86400000,
    );
    return days === 0
      ? "Today"
      : days === 1
        ? "Tomorrow"
        : days < 0
          ? `${-days}d overdue`
          : new Intl.DateTimeFormat("en", {
              month: "short",
              day: "numeric",
              timeZone: "UTC",
            }).format(new Date(`${value}T12:00Z`));
  }
  return (
    <OverviewSection
      title="Upcoming tasks"
      Icon={ListChecks}
      className="pg-overview-tasks"
      action={
        <TaskPersonPicker value={owner} actor={actor} onChange={setOwner} />
      }
    >
      {error && (
        <p role="alert" className="workspace-inline-error">
          {error}
        </p>
      )}
      {records.error ? (
        <div className="hq-dash-empty">
          <p role="alert">Tasks unavailable</p>
          <button type="button" className="hq-button" onClick={records.reload}>
            Retry
          </button>
        </div>
      ) : tasks.length ? (
        <div className="pg-overview-task-list">
          {tasks.slice(0, 5).map((task) => (
            <div className="hq-dash-priority" key={task.id}>
              <button
                type="button"
                className="pg-task-check"
                aria-label={`Complete ${task.name}`}
                disabled={!records.editable || records.busy}
                onClick={() => {
                  setError("");
                  void records
                    .mutate([
                      {
                        kind: "task",
                        op: "update",
                        id: task.id,
                        version: task.version,
                        values: { status: "Done" },
                      },
                    ])
                    .catch((e: Error) => setError(e.message));
                }}
              >
                <Check size={12} />
              </button>
              <div>
                <Link to={`/tasks?record=${task.id}`}>{task.name}</Link>
                <div className="hq-dash-priority-meta">
                  <span className="workspace-status" data-status={task.status}>
                    {task.status}
                  </span>
                  {owner === "all" && (
                    <span className="pg-overview-task-owner">
                      <FounderAvatar person={task.owner} size={17} decorative />
                      {ownerName(task.owner)}
                    </span>
                  )}
                  {task.assignment?.assignedBy && (
                    <span
                      title={`Assigned by ${task.assignment.assignedBy.name}`}
                    >
                      From {task.assignment.assignedBy.name}
                    </span>
                  )}
                </div>
              </div>
              {task.deadline && (
                <time
                  className={`pg-overview-task-due ${task.deadline < date ? "is-overdue" : ""}`}
                  dateTime={task.deadline}
                >
                  {deadline(task.deadline)}
                </time>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="hq-dash-empty">
          {records.loading ? "Loading tasksÃ¢â‚¬Â¦" : "No open tasks"}
        </p>
      )}
      <footer className="pg-overview-card-footer">
        <Link
          to={`/tasks${effectiveOwner === "all" ? "" : `?owner=${effectiveOwner}`}`}
        >
          {tasks.length > 5 ? `View all ${tasks.length} tasks` : "All tasks"}
          <ArrowUpRight size={13} />
        </Link>
      </footer>
    </OverviewSection>
  );
}
export function OverviewMessages() {
  const { conversations, unreadCount, error } = useTeamChat();
  const profiles = useLocalProfiles((state) => state.profiles);
  const messages = conversations
    .flatMap((conversation) =>
      conversation.messages.map((message) => ({ conversation, message })),
    )
    .sort(
      (a, b) =>
        Date.parse(b.message.createdAt) - Date.parse(a.message.createdAt),
    )
    .slice(0, 4);
  return (
    <OverviewSection
      title="Recent messages"
      Icon={MessageSquare}
      className="pg-overview-messages"
      action={
        <Link to="/team-chat">
          {unreadCount ? `${unreadCount} unread` : "Open chat"}
          <ArrowUpRight size={12} />
        </Link>
      }
    >
      {error && (
        <p className="hq-dash-empty" role="status">
          {error}
        </p>
      )}
      {messages.length ? (
        <div>
          {messages.map(({ conversation, message }) => (
            <Link
              key={message.id}
              to={`/team-chat?channel=${encodeURIComponent(conversation.id)}`}
              className={`pg-overview-message ${conversation.unreadCount ? "is-unread" : ""}`}
            >
              <FounderAvatar person={message.sender} size={34} decorative />
              <div>
                <header>
                  <strong>
                    {chatPersonName(
                      message.sender,
                      profiles.find((person) => person.id === message.sender)
                        ?.displayName,
                    )}
                  </strong>
                  <span>{conversation.name}</span>
                  <time dateTime={message.createdAt}>
                    {new Intl.DateTimeFormat("en", {
                      hour: "numeric",
                      minute: "2-digit",
                    }).format(new Date(message.createdAt))}
                  </time>
                </header>
                <p>
                  {message.text ||
                    (message.attachment
                      ? attachmentSummary(message.attachment)
                      : "")}
                </p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        !error && <p className="hq-dash-empty">No messages yet</p>
      )}
    </OverviewSection>
  );
}

type SourceDocument = {
  id: string;
  title: string;
  createdAt: string;
  currentVersion?: { id?: string; mimeType?: string; status?: string };
};
const extensions: Record<string, string> = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "docx",
  "application/vnd.ms-powerpoint": "ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation":
    "pptx",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "text/plain": "txt",
  "text/markdown": "md",
  "text/csv": "csv",
  "application/rtf": "rtf",
  "application/vnd.oasis.opendocument.text": "odt",
  "application/vnd.oasis.opendocument.presentation": "odp",
  "application/vnd.oasis.opendocument.spreadsheet": "ods",
};
function HoverDocument({
  doc,
  projectId,
  timezone,
  preview,
}: {
  doc: SourceDocument;
  projectId: string;
  timezone: string;
  preview: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [html, setHtml] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0, width: 350 });
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const wrapper = useRef<HTMLDivElement>(null);
  const id = useId();
  const objectUrlRef = useRef("");
  useLayoutEffect(() => {
    if (!open || !wrapper.current) return;
    const rect = wrapper.current.getBoundingClientRect();
    const width = Math.min(370, window.innerWidth - 48);
    const height = 288;
    setPosition({
      width,
      left: Math.max(
        24,
        Math.min(rect.right - width, window.innerWidth - width - 24),
      ),
      top: Math.max(
        100,
        Math.min(
          rect.top > height + 110 ? rect.top - height - 8 : rect.bottom + 8,
          window.innerHeight - height - 12,
        ),
      ),
    });
    const closeOnScroll = (event: Event) => {
      if (
        event.target instanceof Node &&
        wrapper.current?.contains(event.target)
      )
        return;
      setOpen(false);
    };
    const close = () => setOpen(false);
    window.addEventListener("scroll", closeOnScroll, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", closeOnScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    },
    [],
  );
  useEffect(() => {
    if (!open || loaded || preview) return;
    let alive = true;
    let objectUrl = "";
    setError("");
    void (async () => {
      try {
        if (doc.currentVersion?.mimeType === "application/pdf") {
          const blob = await getDocFileBlob(projectId, doc.id);
          if (alive) {
            objectUrl = URL.createObjectURL(blob);
            objectUrlRef.current = objectUrl;
            setUrl(objectUrl);
            setLoaded(true);
          }
        } else {
          try {
            const result = await apiJson<{ html: string }>(
              `/v1/projects/${projectId}/documents/${doc.id}/preview`,
            );
            if (alive) {
              setHtml(result.html);
              setLoaded(true);
            }
          } catch (e) {
            if (!(e instanceof ApiError) || e.status !== 404) throw e;
            const data = await getDocViewer(projectId, doc.id);
            if (alive) {
              setText(
                (data.sections ?? [])
                  .map(
                    (section: DocSection) =>
                      section.text ?? section.content ?? "",
                  )
                  .join("\n\n")
                  .slice(0, 5000),
              );
              setLoaded(true);
            }
          }
        }
      } catch (e) {
        if (alive)
          setError(e instanceof Error ? e.message : "Preview unavailable");
      }
    })();
    return () => {
      alive = false;
    };
  }, [open, loaded, doc.id, doc.currentVersion?.mimeType, projectId, preview]);
  const extension = extensions[doc.currentVersion?.mimeType ?? ""];
  const name =
    extension && !doc.title.toLowerCase().endsWith(`.${extension}`)
      ? `${doc.title}.${extension}`
      : doc.title;
  function show() {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(true), 350);
  }
  function hide() {
    clearTimeout(timer.current);
    setOpen(false);
  }
  return (
    <div
      ref={wrapper}
      className="pg-overview-source"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={() => setOpen(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) hide();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          hide();
        }
      }}
    >
      <Link
        to={`/memory/docs/${doc.id}/view`}
        aria-describedby={open ? id : undefined}
      >
        <span className="pg-overview-source-icon">
          <FileText size={18} />
        </span>
        <div>
          <strong>{name}</strong>
          <time dateTime={doc.createdAt}>
            Uploaded{" "}
            {new Intl.DateTimeFormat("en", {
              timeZone: timezone,
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            }).format(new Date(doc.createdAt))}
          </time>
        </div>
        <ArrowUpRight size={13} />
      </Link>
      {open && (
        <div
          id={id}
          className="pg-overview-source-preview"
          style={position}
          role="region"
          aria-label={`Preview of ${name}`}
        >
          <header>
            <span>{name}</span>
            <Link
              to={`/memory/docs/${doc.id}/view`}
              aria-label={`Open ${name}`}
            >
              <ArrowUpRight size={15} />
            </Link>
          </header>
          {preview ? (
            <p>Demo document</p>
          ) : url ? (
            <iframe
              src={`${url}#toolbar=0&navpanes=0&view=FitH`}
              title={`${name} preview`}
            />
          ) : html ? (
            <iframe
              srcDoc={html}
              sandbox=""
              title={`${name} preview`}
              referrerPolicy="no-referrer"
            />
          ) : error ? (
            <p role="status">{error}</p>
          ) : loaded ? (
            <pre>
              {text ||
                "No extracted text yet. Open the document to view the original."}
            </pre>
          ) : (
            <p role="status">
              <LoaderCircle className="animate-spin" size={18} />
              Loading previewÃ¢â‚¬Â¦
            </p>
          )}
        </div>
      )}
    </div>
  );
}
export function OverviewDocuments() {
  const { projectId, documents, preview, timezone, loading } = useCompany();
  const [sources, setSources] = useState<SourceDocument[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    setSources([]);
    setError("");
    if (preview) {
      setSources(
        documents.slice(0, 4).map((doc) => ({
          id: doc.id,
          title: doc.name,
          createdAt: new Date().toISOString(),
        })),
      );
      return;
    }
    void apiJson<SourceDocument[]>(`/v1/projects/${projectId}/documents`)
      .then((rows) => {
        if (alive)
          setSources(
            [...rows]
              .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
              .slice(0, 4),
          );
      })
      .catch((e: Error) => {
        if (alive) setError(e.message);
      });
    return () => {
      alive = false;
    };
  }, [projectId, documents, preview]);
  return (
    <OverviewSection
      title="Recent documents"
      Icon={FileText}
      className="pg-overview-documents"
      action={
        <Link to="/memory">
          Memory
          <ArrowUpRight size={12} />
        </Link>
      }
    >
      {error ? (
        <p className="hq-dash-empty" role="alert">
          {error}
        </p>
      ) : sources.length ? (
        sources.map((doc) => (
          <HoverDocument
            key={`${projectId}:${doc.id}:${doc.currentVersion?.id ?? doc.createdAt}`}
            doc={doc}
            projectId={projectId}
            timezone={timezone}
            preview={preview}
          />
        ))
      ) : (
        <p className="hq-dash-empty">
          {loading ? "Loading documentsÃ¢â‚¬Â¦" : "No documents yet"}
        </p>
      )}
    </OverviewSection>
  );
}
export function OverviewQuote({ date }: { date: string }) {
  return (
    <section className="pg-overview-quote" aria-label="Daily startup quote">
      <header>
        <span>
          <Sparkles size={16} />
          Daily spark
        </span>
        <Quote size={21} strokeWidth={1.4} />
      </header>
      <blockquote key={date}>{dailyStartupQuote(date)}</blockquote>
      <footer>
        <span>Playground</span>
        <time dateTime={date}>
          {new Intl.DateTimeFormat("en", {
            month: "short",
            day: "numeric",
            timeZone: "UTC",
          }).format(new Date(`${date}T12:00Z`))}
        </time>
      </footer>
    </section>
  );
}

type Decision = CompanyProposal & {
  updatedAt?: string;
  proposalType?: string;
  newUnderstandingJson?: {
    manualResolution?: { actorUserId: string; submittedAt: string };
  };
};
export function OverviewDecisions() {
  const { projectId, proposals, refresh, canEdit, preview, loading } =
    useCompany();
  const { user } = useAuth();
  const [edited, setEdited] = useState<Decision | null>(null);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [opening, setOpening] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const submission = useRef("");
  const currentProject = useRef(projectId);
  currentProject.current = projectId;
  const list = [...proposals]
    .filter((proposal) => !["rejected", "superseded"].includes(proposal.status))
    .sort(
      (a, b) =>
        Number(a.status === "accepted") - Number(b.status === "accepted") ||
        Date.parse(b.createdAt) - Date.parse(a.createdAt),
    )
    .slice(0, 4);
  useEffect(() => {
    dialog.current?.close();
    setEdited(null);
    setCreating(false);
    setMessage("");
    setError("");
  }, [projectId]);
  async function open(proposal?: CompanyProposal) {
    setError("");
    setMessage("");
    setAnswer("");
    setTitle("");
    submission.current = crypto.randomUUID();
    if (!proposal) {
      setCreating(true);
      setEdited(null);
      dialog.current?.showModal();
      dialog.current?.querySelector<HTMLInputElement>("input")?.focus();
      return;
    }
    setOpening(proposal.id);
    try {
      const latest = await apiJson<Decision>(
        `/v1/projects/${projectId}/change-proposals/${proposal.id}`,
      );
      if (currentProject.current !== projectId) return;
      setEdited(latest);
      setCreating(false);
      dialog.current?.showModal();
      dialog.current?.querySelector<HTMLTextAreaElement>("textarea")?.focus();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOpening("");
    }
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || preview || !canEdit) return;
    setBusy(true);
    setError("");
    try {
      await apiJson(
        `/v1/projects/${projectId}/${creating ? "dashboard/decisions" : `change-proposals/${edited!.id}/resolve`}`,
        {
          method: "POST",
          body: JSON.stringify({
            submissionId: submission.current,
            answer: answer.trim(),
            ...(creating
              ? { title: title.trim() }
              : { expectedUpdatedAt: edited!.updatedAt }),
          }),
        },
      );
      if (currentProject.current !== projectId) return;
      dialog.current?.close();
      setAnswer("");
      setMessage(creating ? "Decision saved" : "Resolution saved");
      refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <OverviewSection
      title="Decisions & conflicts"
      Icon={Flag}
      className="pg-overview-decisions"
      action={
        <button
          className="pg-overview-text-button"
          type="button"
          disabled={!canEdit || preview || busy}
          onClick={() => void open()}
        >
          <Plus size={14} />
          Add decision
        </button>
      }
    >
      {message && (
        <p role="status" className="pg-overview-saved">
          <CircleCheck size={15} />
          {message}
        </p>
      )}
      {error && !dialog.current?.open && (
        <p role="alert" className="workspace-inline-error">
          {error}
        </p>
      )}
      {list.length ? (
        list.map((proposal) => (
          <div key={proposal.id} className="pg-overview-decision">
            <Link to={`/memory?panel=timeline&event=${proposal.id}`}>
              <span
                className={`hq-dash-decision-icon ${proposal.status === "accepted" ? "is-resolved" : ""}`}
              >
                {proposal.status === "accepted" ? (
                  <Check size={14} />
                ) : (
                  <Flag size={14} />
                )}
              </span>
              <div>
                <strong>{proposal.title}</strong>
                <p>
                  {proposal.status === "accepted"
                    ? proposal.summary
                    : "Needs your decision"}
                </p>
              </div>
            </Link>
            {proposal.status !== "accepted" && (
              <button
                type="button"
                className="pg-overview-resolve"
                disabled={!canEdit || preview || Boolean(opening)}
                onClick={() => void open(proposal)}
              >
                {opening === proposal.id ? (
                  <LoaderCircle className="animate-spin" size={13} />
                ) : (
                  "Answer"
                )}
                <ArrowUpRight size={12} />
              </button>
            )}
          </div>
        ))
      ) : (
        <p className="hq-dash-empty">
          {loading ? "Loading decisionsÃ¢â‚¬Â¦" : "No pending decisions"}
        </p>
      )}
      <footer className="pg-overview-card-footer">
        <Link to="/memory?panel=timeline">
          Timeline
          <ArrowUpRight size={13} />
        </Link>
      </footer>
      <dialog
        ref={dialog}
        className="hq-dialog pg-overview-decision-dialog"
        aria-labelledby="overview-decision-title"
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <form onSubmit={submit}>
          <header>
            <span className="pg-overview-dialog-icon">
              <Flag size={20} />
            </span>
            <h2 id="overview-decision-title">
              {creating ? "Record a decision" : "Resolve this decision"}
            </h2>
            <button
              type="button"
              className="pg-overview-dialog-close"
              aria-label="Close decision"
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              <X size={19} />
            </button>
          </header>
          {creating ? (
            <label>
              Decision title
              <input
                autoFocus
                required
                minLength={2}
                maxLength={200}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="What are we deciding?"
                disabled={busy}
              />
            </label>
          ) : (
            <div className="pg-overview-decision-question">
              <h3>{edited?.title}</h3>
              <p>{edited?.summary}</p>
            </div>
          )}
          <label>
            Your answer
            <textarea
              required
              minLength={2}
              maxLength={8000}
              rows={5}
              autoFocus={!creating}
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              disabled={busy}
              placeholder="Write the decision and next step"
            />
          </label>
          <div className="pg-overview-decision-attribution">
            <FounderAvatar
              person={user?.founderId ?? user?.id ?? "prabh"}
              size={24}
              decorative
            />
            <span>Recorded as your decision</span>
          </div>
          {error && (
            <p role="alert" className="hq-error">
              {error}
            </p>
          )}
          <footer>
            <button
              type="button"
              className="hq-button"
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="hq-button hq-primary"
              disabled={busy || !answer.trim() || (creating && !title.trim())}
            >
              {busy ? (
                <LoaderCircle className="animate-spin" size={16} />
              ) : (
                <Send size={15} />
              )}
              {busy ? "Saving..." : "Submit decision"}
            </button>
          </footer>
        </form>
      </dialog>
    </OverviewSection>
  );
}
