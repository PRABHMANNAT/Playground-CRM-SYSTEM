import { CalendarDays, ChevronLeft, ChevronRight, ContactRound, UsersRound, Database, LayoutGrid, ListChecks, MessagesSquare, Moon, Settings2, Sun, Video } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { create } from "zustand";
import { useId } from "react";
import { useAuth } from "../../context/AuthContext";
import { useThemeStore } from "../../store/themeStore";
import { useRecords } from "../../features/workspace/RecordsContext";
import { FOUNDERS } from "../../features/company/types";
import { useTeamChat } from "../../features/team-chat/store";
import { FounderAvatar } from "../ui/FounderAvatar";
import { SocratesNavIcon } from "../ui/SocratesLogo";
import { Scale } from "lucide-react";

export const COLLAPSED_WIDTH = 76;
export const EXPANDED_WIDTH = 236;
export const useRailStore = create<{ isExpanded: boolean; setExpanded: (value: boolean) => void }>((set) => ({
  isExpanded: true, setExpanded: (isExpanded) => set({ isExpanded }),
}));
const ITEMS = [
  { label: "Overview", route: "/dashboard", Icon: LayoutGrid },
  { label: "Team chat", route: "/team-chat", Icon: MessagesSquare },
  { label: "Connections", route: "/connections", Icon: UsersRound },
  { label: "Pipeline", route: "/pipeline", Icon: ContactRound },
  { label: "Tasks", route: "/tasks", Icon: ListChecks },
  { label: "Conflicts & Doubts", route: "/conflicts", Icon: Scale },
  { label: "Calendar", route: "/calendar", Icon: CalendarDays },
  { label: "Memory", route: "/memory", Icon: Database },
  { label: "Meet", route: "/meet", Icon: Video },
  { label: "Socrates", route: "/socrates", Icon: SocratesNavIcon },
];
export function PlaygroundMark() {
  const maskId = useId();
  return <svg viewBox="80 50 385 385" aria-hidden="true" focusable="false"><defs><mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="500" height="500"><image href="/playground-mark-white.png" width="500" height="500" /></mask></defs><path d="M0 0h500v500H0z" fill="currentColor" mask={`url(#${maskId})`} /></svg>;
}
export function NavRail() {
  const { user } = useAuth();
  const { unreadCount } = useTeamChat();
  const { pathname } = useLocation();
  const { isExpanded, setExpanded } = useRailStore();
  const { mode, cycleMode } = useThemeStore();
  const { tasks } = useRecords();
  const outstanding = tasks.filter((task) => task.status !== "Done").length;
  const completed = tasks.filter((task) => task.status === "Done").length;
  const progress = tasks.length ? Math.round(completed / tasks.length * 100) : 0;
  const name = user?.displayName ?? "Your profile";
  return <aside className={`pg-sidebar ${isExpanded ? "is-expanded" : "is-collapsed"}`} aria-label="Workspace navigation">
    <NavLink to="/dashboard" className="pg-brand" aria-label="Playground home"><span className="pg-brand-mark"><PlaygroundMark /></span><span className="pg-nav-label">playground<span className="pg-brand-dot"></span></span></NavLink>
    <NavLink to="/settings" className="pg-workspace-switch"><span className="pg-workspace-icon">P</span><span className="pg-nav-label"><strong>Playground HQ</strong><small>Company workspace</small></span><ChevronRight size={14} className="pg-nav-label" /></NavLink>
    <p className="pg-nav-heading pg-nav-label">Workspace</p>
    <nav className="pg-navigation" aria-label="Main navigation">{ITEMS.map(({ label, route, Icon }) => <NavLink key={route} to={route} title={label} className={({ isActive }) => `pg-nav-item ${isActive || route === "/socrates" && pathname.startsWith("/chat") ? "is-active" : ""}`}><Icon size={19} strokeWidth={1.65} /><span className="pg-nav-label">{label}</span>{label === "Tasks" && outstanding > 0 && <span className="pg-nav-count pg-nav-label">{outstanding}</span>}{label === "Team chat" && unreadCount > 0 && <span className="pg-nav-count pg-nav-label" aria-label={`${unreadCount} unread messages`}>{unreadCount}</span>}</NavLink>)}</nav>
    <div className="pg-sidebar-bottom">
      <div className="pg-workspace-pulse pg-nav-label"><div><span>This workspace</span><ListChecks size={15} /></div><strong>{completed}<span> / {tasks.length} tasks complete</span></strong><div className="pg-progress-track" role="progressbar" aria-label="Completed workspace tasks" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${progress}%` }} /></div><div className="pg-team-stack">{FOUNDERS.map((founder) => <FounderAvatar key={founder.id} person={founder.id} decorative />)}<small>One team. Shared context.</small></div></div>
      <div className="pg-sidebar-tools"><NavLink to="/settings" className="pg-nav-item" title="Settings"><Settings2 size={19} /><span className="pg-nav-label">Settings</span></NavLink><button onClick={cycleMode} className="pg-theme-toggle" aria-label={`Change theme, currently ${mode}`} title={`Theme: ${mode}`}>{mode === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button></div>
      <NavLink to="/settings/profile" aria-label="Personal settings" className="pg-profile"><FounderAvatar person={user?.id ?? name} className="pg-profile-avatar" decorative /><span className="pg-nav-label"><strong>{name}</strong><small>Personal settings</small></span><ChevronRight className="pg-nav-label" size={15} /></NavLink>
    </div>
    <button className="pg-collapse" aria-label={isExpanded ? "Collapse navigation" : "Expand navigation"} aria-expanded={isExpanded} onClick={() => setExpanded(!isExpanded)}>{isExpanded ? <ChevronLeft size={13} /> : <ChevronRight size={13} />}</button>
  </aside>;
}
