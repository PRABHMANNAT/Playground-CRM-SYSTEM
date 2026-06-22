import { Navigate, Outlet, Route, Routes, useParams } from "react-router-dom";
import { AppShell } from "./components/shell/AppShell";
import { LoginPage } from "./pages/LoginPage";
import { LiveDocViewerPage } from "./pages/LiveDocViewerPage";
import { DashboardPage } from "./pages/DashboardPage";
import { ChatPage } from "./pages/ChatPage";
import { MemoryTimelinePage } from "./pages/MemoryTimelinePage";
import { SettingsPage } from "./pages/SettingsPage";
import { OnboardingPage } from "./pages/OnboardingPage";
import { WorkspacesPage } from "./pages/WorkspacesPage";
import { useAuth } from "./context/AuthContext";

function AuthenticatedRoute() {
  const { status } = useAuth();
  if (status === "loading") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-bg px-6 py-10">
        <p className="font-sans text-[14px] text-[#78716C]">Loading OrchestraOS...</p>
      </main>
    );
  }
  if (status !== "authenticated") {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}

function ProjectRoute() {
  const { status, activeProject } = useAuth();
  if (status === "loading") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-bg px-6 py-10">
        <p className="font-sans text-[14px] text-[#78716C]">Loading Orchestra Beta...</p>
      </main>
    );
  }
  if (status !== "authenticated") {
    return <Navigate to="/" replace />;
  }
  if (!activeProject) {
    return <Navigate to="/workspaces" replace />;
  }
  return <Outlet />;
}

function LegacyDocRedirect() {
  const { docId = "1" } = useParams();
  return <Navigate to={`/memory/docs/${docId}/view`} replace />;
}

export default function App() {
  return (
    <Routes>
      {/* ── Auth ── */}
      <Route path="/" element={import.meta.env.DEV ? <Navigate to="/dashboard" replace /> : <LoginPage />} />

      <Route element={<AuthenticatedRoute />}>
        <Route path="/workspaces" element={<WorkspacesPage />} />
        <Route path="/workspaces/" element={<WorkspacesPage />} />
      </Route>

      <Route element={<ProjectRoute />}>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/onboarding/" element={<OnboardingPage />} />

        {/* ── 4 primary routes ── */}
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/dashboard/" element={<DashboardPage />} />

          <Route path="/chat" element={<ChatPage />} />
          <Route path="/chat/" element={<ChatPage />} />
          <Route path="/chat/:conversationId" element={<ChatPage />} />

          <Route path="/memory" element={<MemoryTimelinePage />} />
          <Route path="/memory/" element={<MemoryTimelinePage />} />
          <Route path="/memory/docs/:docId/view" element={<LiveDocViewerPage />} />
          <Route path="/memory/docs/:docId/view/" element={<LiveDocViewerPage />} />

          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/settings/" element={<SettingsPage />} />

          {/* ── Legacy redirects ── */}
          <Route path="/socrates" element={<Navigate to="/chat" replace />} />
          <Route path="/socrates/" element={<Navigate to="/chat" replace />} />
          <Route path="/timeline" element={<Navigate to="/memory" replace />} />
          <Route path="/timeline/" element={<Navigate to="/memory" replace />} />
          <Route path="/suggestions" element={<Navigate to="/dashboard" replace />} />
          <Route path="/suggestions/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/github" element={<Navigate to="/dashboard" replace />} />
          <Route path="/github/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/profile" element={<Navigate to="/settings" replace />} />
          <Route path="/profile/" element={<Navigate to="/settings" replace />} />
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
      <Route path="*" element={<Navigate to={import.meta.env.DEV ? "/dashboard" : "/workspaces"} replace />} />
    </Routes>
  );
}
