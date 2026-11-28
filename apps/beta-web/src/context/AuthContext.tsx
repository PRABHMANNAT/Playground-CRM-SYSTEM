import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  createProject,
  bootstrapWorkspace,
  isWorkspaceMode,
  canUseMockFallback,
  getMe,
  hasAccessToken,
  joinWorkspace as joinWorkspaceApi,
  loadActiveProject,
  login,
  logout,
  setActiveProject as setActiveProjectApi,
  signup,
  type AuthUser,
  type WorkspaceCapabilities,
  type ProjectSummary
} from "../lib/api";
import { useWorkspaceStore } from "../store/workspaceStore";

type AuthStatus = "loading" | "anonymous" | "authenticated" | "error";

const DEV_USER = { id: "local", orgId: "local-org", email: "dev@local", displayName: "Local Dev", globalRole: "owner", workspaceRoleDefault: "manager" as const };
const DEV_PROJECT: ProjectSummary = { id: "local-project", name: "Playground HQ", projectRole: "manager" };

type AuthContextValue = {
  status: AuthStatus;
  user: AuthUser | null;
  activeProject: ProjectSummary | null;
  projects: ProjectSummary[];
  error: string | null;
  capabilities: WorkspaceCapabilities | null;
  retry: () => Promise<void>;
  signIn: (input: { email: string; password: string }) => Promise<void>;
  createAccount: (input: { orgName: string; displayName: string; email: string; password: string; projectName: string }) => Promise<void>;
  joinWorkspace: (input: { email: string; code: string }) => Promise<void>;
  createWorkspace: (input: { name: string }) => Promise<ProjectSummary>;
  selectProject: (projectId: string) => Promise<ProjectSummary | null>;
  signOut: () => Promise<void>;
  refreshProject: () => Promise<ProjectSummary | null>;
  refreshProjects: () => Promise<ProjectSummary[]>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [activeProject, setActiveProject] = useState<ProjectSummary | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [capabilities, setCapabilities] = useState<WorkspaceCapabilities | null>(null);

  const refreshProject = useCallback(async () => {
    if (canUseMockFallback()) return DEV_PROJECT;
    const { activeProject: nextProject, projects: nextProjects } = await loadActiveProject();
    setProjects(nextProjects);
    setActiveProject(nextProject);
    return nextProject;
  }, []);

  const refreshProjects = useCallback(async () => {
    if (canUseMockFallback()) return [DEV_PROJECT];
    const { activeProject: nextProject, projects: nextProjects } = await loadActiveProject();
    setProjects(nextProjects);
    setActiveProject(nextProject);
    return nextProjects;
  }, []);

  const bootstrap = useCallback(async () => {
    setStatus("loading");
    setError(null);
    // Sample data is opt-in; a disconnected backend must never become a demo.
    if (canUseMockFallback()) {
      setUser(DEV_USER);
      setProjects([DEV_PROJECT]);
      setActiveProject(DEV_PROJECT);
      setActiveProjectApi(DEV_PROJECT);
      setStatus("authenticated");
      return;
    }

    if (isWorkspaceMode()) {
      try {
        const workspace = await bootstrapWorkspace();
        setUser(workspace.user);
        setProjects([workspace.project]);
        setActiveProject(workspace.project);
        setCapabilities(workspace.capabilities);
        setStatus("authenticated");
      } catch (caught) {
        setUser(null); setActiveProject(null); setProjects([]); setCapabilities(null);
        setError(caught instanceof Error ? caught.message : "Could not connect to the workspace.");
        setStatus("error");
      }
      return;
    }

    if (!hasAccessToken()) {
      setStatus("anonymous");
      setUser(null);
      setActiveProject(null);
      setProjects([]);
      return;
    }

    try {
      const nextUser = await getMe();
      const nextProject = await refreshProject();
      setUser(nextUser);
      setActiveProject(nextProject);
      setStatus("authenticated");
      setError(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Session expired");
      await logout();
      setUser(null);
      setActiveProject(null);
      setProjects([]);
      setStatus("anonymous");
    }
  }, [refreshProject]);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  const signIn = useCallback(
    async (input: { email: string; password: string }) => {
      setError(null);
      const nextUser = await login({ email: input.email, password: input.password });
      useWorkspaceStore.getState().clearActiveProject();
      setActiveProject(null);
      setUser(nextUser);
      await refreshProjects();
      setStatus("authenticated");
    },
    [refreshProjects]
  );

  const createAccount = useCallback(
    async (input: { orgName: string; displayName: string; email: string; password: string; projectName: string }) => {
      setError(null);
      const nextUser = await signup({
        orgName: input.orgName,
        displayName: input.displayName,
        email: input.email,
        password: input.password
      });
      useWorkspaceStore.getState().clearActiveProject();
      setActiveProject(null);
      setUser(nextUser);
      await createProject({
        name: input.projectName,
        description: "Playground HQ project memory workspace"
      });
      await refreshProjects();
      setStatus("authenticated");
    },
    [refreshProjects]
  );

  const joinWorkspace = useCallback(
    async (input: { email: string; code: string }) => {
      setError(null);
      const nextUser = await joinWorkspaceApi(input);
      useWorkspaceStore.getState().clearActiveProject();
      setActiveProject(null);
      setUser(nextUser);
      await refreshProjects();
      setStatus("authenticated");
    },
    [refreshProjects]
  );

  const createWorkspace = useCallback(
    async (input: { name: string }) => {
      // DEV: create the workspace locally instead of calling the backend
      if (canUseMockFallback()) {
        const project: ProjectSummary = { id: `local-${Date.now()}`, name: input.name };
        setProjects((current) => [...current, project]);
        setActiveProjectApi(project);
        setActiveProject(project);
        return project;
      }
      const project = await createProject({
        name: input.name,
        description: "Playground HQ project memory workspace"
      });
      setActiveProjectApi(project);
      setActiveProject(project);
      await refreshProjects();
      return project;
    },
    [refreshProjects]
  );

  const selectProject = useCallback(
    async (projectId: string) => {
      const project = projects.find((item) => item.id === projectId) ?? null;
      if (!project) return null;
      setActiveProjectApi(project);
      setActiveProject(project);
      return project;
    },
    [projects]
  );

  const signOut = useCallback(async () => {
    // DEV: auth is disabled, so signing out just resets the demo session
    if (canUseMockFallback()) {
      setUser(DEV_USER);
      setProjects([DEV_PROJECT]);
      setActiveProject(DEV_PROJECT);
      setActiveProjectApi(DEV_PROJECT);
      return;
    }
    await logout();
    useWorkspaceStore.getState().clearActiveProject();
    setUser(null);
    setActiveProject(null);
    setProjects([]);
    setStatus("anonymous");
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      activeProject,
      projects,
      error,
      capabilities,
      retry: bootstrap,
      signIn,
      createAccount,
      joinWorkspace,
      createWorkspace,
      selectProject,
      signOut,
      refreshProject,
      refreshProjects
    }),
    [activeProject, bootstrap, capabilities, createAccount, createWorkspace, error, joinWorkspace, projects, refreshProject, refreshProjects, selectProject, signIn, signOut, status, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
