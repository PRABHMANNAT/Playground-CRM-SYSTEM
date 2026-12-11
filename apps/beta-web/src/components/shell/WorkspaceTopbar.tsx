import { useEffect, useRef, useState } from "react";
import { AtSign, Bell, ChevronRight, Command, FileText, Search, X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useRecords } from "../../features/workspace/RecordsContext";
import { useCompany } from "../../features/company/CompanyContext";
import { FOUNDERS } from "../../features/company/types";
import { FounderAvatar } from "../ui/FounderAvatar";
import { dateParts } from "../../../../../shared/calendar";
import { useTeamChat } from "../../features/team-chat/store";
import { useAuth } from "../../context/AuthContext";
import { useDiscussionNotices } from "../../features/discussions/notices";
import { useDesktopAlerts } from "../../features/desktop-alerts/useDesktopAlerts";
import { chatMentionPath } from "../../../../../shared/chat-mentions";

const PAGES: Record<string, string> = { dashboard: "Overview", progress: "Progress updates", connections: "Connections", pipeline: "Pipeline", tasks: "Tasks", conflicts: "Conflicts & Doubts", calendar: "Calendar", "team-chat": "Team chat", memory: "Memory", meet: "Meet", socrates: "Socrates", chat: "Socrates", settings: "Settings" };
export function WorkspaceTopbar() {
  const { conversations, mentions, unreadCount } = useTeamChat();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const { tasks, relationships, reload } = useRecords();
  const { documents, proposals, timezone, projectId, preview } = useCompany();
  const discussionNotices = useDiscussionNotices(preview ? "" : `${projectId}:${user?.id ?? ""}`, projectId);
  const desktopAlerts = useDesktopAlerts(projectId, preview ? "" : user?.id ?? "", reload);
  const [query, setQuery] = useState("");
  const [notifications, setNotifications] = useState(false);
  const searchDialog = useRef<HTMLDialogElement>(null);
  const notificationPanel = useRef<HTMLDivElement>(null);
  const today = dateParts(new Date(), timezone).date;
  const due = tasks.filter((task) => task.status !== "Done" && task.deadline && task.deadline <= today);
  const decisions = proposals.filter((proposal) => proposal.status === "needs_review");
  const noticeCount = due.length + decisions.length + unreadCount + discussionNotices.reduce((count, item) => count + item.count, 0);
  const allResults = [
    ...Object.entries(PAGES).filter(([key]) => key !== "chat").map(([key, name]) => ({ id: key, name, type: "Page", url: `/${key}` })),
    ...tasks.map((task) => ({ id: task.id, name: task.name, type: "Task", url: `/tasks?record=${task.id}` })),
    ...relationships.map((record) => ({ id: record.id, name: record.name, type: "Relationship", url: `/pipeline?record=${record.id}` })),
    ...documents.map((doc) => ({ id: doc.id, name: doc.name, type: "Document", url: `/memory/docs/${doc.id}/view` })),
    { id: "profile", name: "Personal settings", type: "Page", url: "/settings/profile" },
  ];
  const results = allResults.filter((result) => result.name.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 12);
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); searchDialog.current?.showModal(); } if (event.key === "Escape") setNotifications(false); };
    const outside = (event: PointerEvent) => { if (!notificationPanel.current?.contains(event.target as Node)) setNotifications(false); };
    document.addEventListener("keydown", key); document.addEventListener("pointerdown", outside);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", outside); };
  }, []);
  useEffect(() => { searchDialog.current?.close(); setNotifications(false); }, [pathname]);
  return <>
    <header className="pg-topbar"><div className="pg-breadcrumb"><span>Workspace</span><ChevronRight size={13} /><strong>{PAGES[pathname.split("/")[1]] ?? "Playground HQ"}</strong></div><div className="pg-topbar-actions"><button className="pg-global-search" onClick={() => searchDialog.current?.showModal()} aria-label="Search workspace"><Search size={16} /><span>Search anything...</span><kbd><Command size={10} /> K</kbd></button><div className="pg-notification-wrap" ref={notificationPanel}><button className="pg-icon-button" aria-label={mentions.length ? "Workspace notifications, " + mentions.length + " unread mentions" : "Workspace notifications"} aria-expanded={notifications} onClick={() => setNotifications((value) => !value)}><Bell size={18} />{mentions.length > 0 ? <span className="pg-bell-mention-count" aria-hidden="true">{mentions.length}</span> : noticeCount > 0 && <i />}</button>{notifications && <div className="pg-notifications"><header><strong>Needs your attention</strong><span>{noticeCount}</span></header>{mentions.length > 0 && <section className="pg-bell-mentions" aria-label="Unread mentions">
      {mentions.map((mention) => <Link key={mention.id} to={chatMentionPath(mention)} onClick={() => setNotifications(false)}><AtSign size={16} /><div><strong>{mention.sender} mentioned you</strong><small>{mention.text}</small></div><ChevronRight size={14} /></Link>)}
    </section>}{!preview && desktopAlerts.supported && <section className="pg-desktop-alert-controls" aria-label="Desktop alert preferences">
      <div>
        <button type="button" className="hq-button" disabled={desktopAlerts.busy} onClick={() => void desktopAlerts.toggle()}>
          {desktopAlerts.enabled ? "Turn off desktop alerts" : "Enable desktop alerts"}
        </button>
        {desktopAlerts.enabled && <button type="button" className="hq-button" onClick={desktopAlerts.toggleSound}>
          {desktopAlerts.sound ? "Mute chimes" : "Unmute chimes"}
        </button>}
      </div>
      {desktopAlerts.message ? <p role="status">{desktopAlerts.message}</p> : desktopAlerts.enabled && <p>{desktopAlerts.background ? "Background alerts are on." : "Alerts are on while the workspace is open."}</p>}
    </section>}{conversations.filter((conversation) => conversation.unreadCount).map((conversation) => <Link key={conversation.id} to={`/team-chat?channel=${encodeURIComponent(conversation.id)}`} onClick={() => setNotifications(false)}><span className="pg-notification-dot" /><div><strong>{conversation.name}</strong><small>{conversation.unreadCount} unread · {conversation.messages.at(-1)?.text || conversation.messages.at(-1)?.attachment?.name}</small></div><ChevronRight size={14} /></Link>)}{due.map((task) => <Link key={task.id} to={`/tasks?record=${task.id}`} onClick={() => setNotifications(false)}><span className="pg-notification-dot" /><div><strong>{task.name}</strong><small>Due {task.deadline}</small></div><ChevronRight size={14} /></Link>)}{decisions.map((decision) => <Link key={decision.id} to={`/memory?panel=timeline&event=${decision.id}`} onClick={() => setNotifications(false)}><span className="pg-notification-dot is-purple" /><div><strong>{decision.title}</strong><small>Decision awaiting review</small></div><ChevronRight size={14} /></Link>)}{discussionNotices.map((item) => (
      <Link key={item.id} to={`/conflicts?discussion=${item.id}`} onClick={() => setNotifications(false)}>
        <span className="pg-notification-dot is-purple" />
        <div><strong>{item.title}</strong><small>{item.count} new {item.count === 1 ? "reply" : "replies"}</small></div>
        <ChevronRight size={14} />
      </Link>
    ))}{noticeCount === 0 && <p>You’re all caught up.</p>}</div>}</div><Link className="pg-topbar-team" to="/team-chat" aria-label="Open team chat">{FOUNDERS.map((founder) => <FounderAvatar key={founder.id} person={founder.id} decorative />)}</Link></div></header>
    <dialog ref={searchDialog} className="pg-search-dialog" aria-labelledby="workspace-search-title" onClick={(event) => { if (event.target === event.currentTarget) searchDialog.current?.close(); }}><div className="pg-search-dialog-input"><Search size={20} /><label className="sr-only" id="workspace-search-title" htmlFor="global-search">Search workspace</label><input id="global-search" placeholder="Search pages, tasks, people, and documents" value={query} onChange={(event) => setQuery(event.target.value)} autoComplete="off" /><button className="pg-icon-button" onClick={() => searchDialog.current?.close()} aria-label="Close search"><X size={18} /></button></div><div className="pg-search-results">{results.length ? results.map((result) => <Link key={`${result.type}-${result.id}`} to={result.url} onClick={() => { searchDialog.current?.close(); setQuery(""); }}><FileText size={16} /><span>{result.name}</span><small>{result.type}</small><ChevronRight size={14} /></Link>) : <p>No matches for “{query}”.</p>}</div><footer>Search your current workspace <kbd>esc to close</kbd></footer></dialog>
  </>;
}
