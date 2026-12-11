import { lazy, Suspense } from "react";
import { Navigate, Outlet, Route, Routes, useParams } from "react-router-dom";
import { AppShell } from "./components/shell/AppShell";
import { FounderDashboardPage } from "./pages/FounderDashboardPage";
import { SocratesPage as ChatPage } from "./features/copilot/Copilot";
import { LocalLoginPage } from "./pages/LocalLoginPage";
import { useAuth } from "./context/AuthContext";

const LiveDocViewerPage = lazy(() => import("./pages/LiveDocViewerPage").then((page) => ({ default: page.LiveDocViewerPage })));
const CalendarPage = lazy(() => import("./pages/CalendarPage").then((page) => ({ default: page.CalendarPage })));
const MeetPage = lazy(() => import("./pages/MeetPage").then((page) => ({ default: page.MeetPage })));
const RecordsPage = lazy(() => import("./pages/RecordsPage").then((page) => ({ default: page.RecordsPage })));
const MemoryTimelinePage = lazy(() => import("./pages/MemoryTimelinePage").then((page) => ({ default: page.MemoryTimelinePage })));
const SettingsPage = lazy(() => import("./pages/SettingsPage").then((page) => ({ default: page.SettingsPage })));
const ProfileSettingsPage = lazy(() => import("./pages/ProfileSettingsPage").then((page) => ({ default: page.ProfileSettingsPage })));
const ProgressPage = lazy(() => import("./pages/ProgressPage").then((page) => ({ default: page.ProgressPage })));
const ConnectionsPage = lazy(() => import("./pages/ConnectionsPage").then((page) => ({ default: page.ConnectionsPage })));
const DiscussionsPage = lazy(() => import("./pages/DiscussionsPage").then((page) => ({ default: page.DiscussionsPage })));

const TeamChatPage = lazy(() => import("./pages/TeamChatPage").then((page) => ({ default: page.TeamChatPage })));

function AuthenticatedRoute() {
  const { status } = useAuth();
  if (status === "loading") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-bg px-6 py-10">
        <p className="font-sans text-[15px] text-[#78716C]">Loading Playground HQ...</p>
      </main>
    );
  }
  if (status !== "authenticated") {
    return status === "anonymous" ? <Navigate to="/login" replace /> : <WorkspaceConnection />;
  }
  return <Outlet />;
}

function ProjectRoute() {
  const { status, activeProject } = useAuth();
  if (status === "loading") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-bg px-6 py-10">
        <p className="font-sans text-[15px] text-[#78716C]">Loading Playground HQ...</p>
      </main>
    );
  }
  if (status !== "authenticated") {
    return status === "anonymous" ? <Navigate to="/login" replace /> : <WorkspaceConnection />;
  }
  if (!activeProject) {
    return <WorkspaceConnection />;
  }
  return <Outlet />;
}

function LegacyDocRedirect() {
  const { docId = "1" } = useParams();
  return <Navigate to={`/memory/docs/${docId}/view`} replace />;
}

function EntryRoute() {
  const { status } = useAuth();
  if (status === "loading") return <main className="grid min-h-screen place-items-center">Loading Playground HQ…</main>;
  return status === "authenticated" ? <Navigate to="/dashboard" replace /> : status === "anonymous" ? <Navigate to="/login" replace /> : <WorkspaceConnection />;
}

function WorkspaceConnection() {
  const { error, retry } = useAuth();
  return <main className="grid min-h-screen place-items-center bg-[var(--bg-page)] px-6 text-[var(--text-default)]"><div className="max-w-md space-y-4"><h1 className="text-2xl font-semibold">Workspace unavailable</h1><p className="text-[var(--text-muted)]">Could not connect to the Playground backend.</p>{error && <p role="alert" className="text-sm text-[var(--text-muted)]">{error}</p>}<button className="hq-button" onClick={() => void retry()}>Retry connection</button></div></main>;
}

export default function App() {
  return (
    <Routes>
      {/* ── Auth ── */}
      <Route path="/login" element={<LocalLoginPage />} />
      <Route path="/signup" element={<Navigate to="/login" replace />} />
      <Route path="/" element={<EntryRoute />} />

      <Route element={<AuthenticatedRoute />}>
        <Route path="/workspaces" element={<Navigate to="/dashboard" replace />} />
        <Route path="/workspaces/" element={<Navigate to="/dashboard" replace />} />
      </Route>

      <Route element={<ProjectRoute />}>
        <Route path="/onboarding" element={<Navigate to="/dashboard" replace />} />
        <Route path="/onboarding/" element={<Navigate to="/dashboard" replace />} />

        {/* ── Eight company areas; legacy links remain supported. ── */}
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<FounderDashboardPage />} />
          <Route path="/dashboard/:founderId" element={<FounderDashboardPage />} />
          <Route path="/connections" element={<Suspense fallback={<div role="status">Opening connections…</div>}><ConnectionsPage /></Suspense>} />
          <Route path="/pipeline" element={<RecordsPage key="pipeline" kind="relationship" />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/tasks" element={<RecordsPage key="tasks" kind="task" />} />
          <Route path="/conflicts" element={<Suspense fallback={<div role="status">Opening discussions…</div>}><DiscussionsPage /></Suspense>} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/meet" element={<MeetPage />} />
          <Route path="/team-chat" element={<Suspense fallback={<div className="pg-chat-loading" role="status">Opening team chat…</div>}><TeamChatPage /></Suspense>} />
          <Route path="/dashboard/" element={<FounderDashboardPage />} />

          <Route path="/chat" element={<ChatPage />} />
          <Route path="/chat/" element={<ChatPage />} />
          <Route path="/chat/:conversationId" element={<ChatPage />} />

          <Route path="/memory" element={<MemoryTimelinePage />} />
          <Route path="/memory/" element={<MemoryTimelinePage />} />
          <Route path="/memory/docs/:docId/view" element={<LiveDocViewerPage />} />
          <Route path="/memory/docs/:docId/view/" element={<LiveDocViewerPage />} />

          <Route path="/settings/profile" element={<ProfileSettingsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/settings/" element={<SettingsPage />} />

          {/* ── Legacy redirects ── */}
          <Route path="/socrates" element={<ChatPage />} />
          <Route path="/socrates/:conversationId" element={<ChatPage />} />
          <Route path="/socrates/" element={<ChatPage />} />
          <Route path="/timeline" element={<Navigate to="/memory" replace />} />
          <Route path="/timeline/" element={<Navigate to="/memory" replace />} />
          <Route path="/suggestions" element={<Navigate to="/dashboard" replace />} />
          <Route path="/suggestions/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/github" element={<Navigate to="/dashboard" replace />} />
          <Route path="/github/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/profile" element={<Navigate to="/settings/profile" replace />} />
          <Route path="/profile/" element={<Navigate to="/settings/profile" replace />} />
          <Route path="/connectors" element={<Navigate to="/settings" replace />} />
          <Route path="/connectors/" element={<Navigate to="/settings" replace />} />
          <Route path="/integrations" element={<Navigate to="/settings" replace />} />
          <Route path="/integrations/" element={<Navigate to="/settings" replace />} />
          <Route path="/artifacts" element={<Navigate to="/chat" replace />} />
          <Route path="/artifacts/" element={<Navigate to="/chat" replace />} />
        </Route>
      </Route>

      {/* ── Legacy deep-link redirects ── */}
      <Route path="/projects" element={<Navigate to="/workspaces" replace />} />
      <Route path="/projects/:id" element={<Navigate to="/memory" replace />} />
      <Route path="/projects/:id/memory" element={<Navigate to="/memory" replace />} />
      <Route path="/projects/:id/connectors" element={<Navigate to="/settings" replace />} />
      <Route path="/projects/:id/docs/:docId/view" element={<LegacyDocRedirect />} />
      <Route path="/projects/:id/*" element={<Navigate to="/memory" replace />} />
      <Route path="/requests" element={<Navigate to="/memory" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
