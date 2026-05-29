import { Navigate, Outlet, Route, Routes, useParams } from "react-router-dom";
import { AppShell } from "./components/shell/AppShell";
import { SocratesFullPage } from "./components/shell/SocratesPanel";
import { LoginPage } from "./pages/LoginPage";
import { LiveDocViewerPage } from "./pages/LiveDocViewerPage";
import { MemoryPage } from "./pages/MemoryPage";
import { ConnectorsPage } from "./pages/ConnectorsPage";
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
      <Route path="/" element={<LoginPage />} />
      <Route element={<AuthenticatedRoute />}>
        <Route path="/workspaces" element={<WorkspacesPage />} />
        <Route path="/workspaces/" element={<WorkspacesPage />} />
      </Route>
      <Route element={<ProjectRoute />}>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/onboarding/" element={<OnboardingPage />} />
        <Route element={<AppShell />}>
          <Route path="/memory" element={<MemoryPage />} />
          <Route path="/memory/" element={<MemoryPage />} />
          <Route path="/memory/docs/:docId/view" element={<LiveDocViewerPage />} />
          <Route path="/memory/docs/:docId/view/" element={<LiveDocViewerPage />} />
          <Route path="/connectors" element={<ConnectorsPage />} />
          <Route path="/connectors/" element={<ConnectorsPage />} />
          <Route path="/socrates" element={<SocratesFullPage />} />
          <Route path="/socrates/" element={<SocratesFullPage />} />
        </Route>
      </Route>
      <Route path="/dashboard" element={<Navigate to="/memory" replace />} />
      <Route path="/settings" element={<Navigate to="/memory" replace />} />
      <Route path="/projects" element={<Navigate to="/workspaces" replace />} />
      <Route path="/projects/:id" element={<Navigate to="/memory" replace />} />
      <Route path="/projects/:id/memory" element={<Navigate to="/memory" replace />} />
      <Route path="/projects/:id/connectors" element={<Navigate to="/connectors" replace />} />
      <Route path="/projects/:id/docs/:docId/view" element={<LegacyDocRedirect />} />
      <Route path="/projects/:id/*" element={<Navigate to="/memory" replace />} />
      <Route path="/requests" element={<Navigate to="/memory" replace />} />
      <Route path="*" element={<Navigate to="/workspaces" replace />} />
    </Routes>
  );
}
