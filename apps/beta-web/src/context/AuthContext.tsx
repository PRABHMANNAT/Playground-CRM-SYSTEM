import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  createProject,
  getMe,
  hasAccessToken,
  joinWorkspace as joinWorkspaceApi,
  loadActiveProject,
  login,
  logout,
  setActiveProject as setActiveProjectApi,
  signup,
  type AuthUser,
  type ProjectSummary
} from "../lib/api";
import { useWorkspaceStore } from "../store/workspaceStore";

type AuthStatus = "loading" | "anonymous" | "authenticated";

type AuthContextValue = {
  status: AuthStatus;
  user: AuthUser | null;
  activeProject: ProjectSummary | null;
  projects: ProjectSummary[];
  error: string | null;
  signIn: (input: { email: string; password: string; projectName?: string }) => Promise<void>;
  createAccount: (input: { orgName: string; displayName: string; email: string; password: string; projectName: string }) => Promise<void>;
  joinWorkspace: (input: { email: string; password: string; code: string }) => Promise<void>;
  selectProject: (projectId: string) => Promise<ProjectSummary | null>;
  signOut: () => Promise<void>;
  refreshProject: () => Promise<ProjectSummary | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [activeProject, setActiveProject] = useState<ProjectSummary | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refreshProject = useCallback(async () => {
    const { activeProject: nextProject, projects: nextProjects } = await loadActiveProject();
    setProjects(nextProjects);
    setActiveProject(nextProject);
    return nextProject;
  }, []);

  const bootstrap = useCallback(async () => {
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

  const ensureProject = useCallback(
    async (projectName?: string) => {
      const loaded = await refreshProject();
      if (loaded) return loaded;
      const name = projectName?.trim();
      if (!name) {
        throw new Error("No beta project is available for this account.");
      }
      const project = await createProject({
        name,
        description: "Orchestra Beta project memory workspace"
      });
      useWorkspaceStore.getState().setActiveProject(project.id, project.name);
      setActiveProject(project);
      return project;
    },
    [refreshProject]
  );

  const signIn = useCallback(
    async (input: { email: string; password: string; projectName?: string }) => {
      setError(null);
      const nextUser = await login({ email: input.email, password: input.password });
      setUser(nextUser);
      await ensureProject(input.projectName);
      setStatus("authenticated");
    },
    [ensureProject]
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
      setUser(nextUser);
      await ensureProject(input.projectName);
      setStatus("authenticated");
    },
    [ensureProject]
  );

  const joinWorkspace = useCallback(
    async (input: { email: string; password: string; code: string }) => {
      setError(null);
      const nextUser = await joinWorkspaceApi(input);
      setUser(nextUser);
      await refreshProject();
      setStatus("authenticated");
    },
    [refreshProject]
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
    await logout();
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
      signIn,
      createAccount,
      joinWorkspace,
      selectProject,
      signOut,
      refreshProject
    }),
    [activeProject, createAccount, error, joinWorkspace, projects, refreshProject, selectProject, signIn, signOut, status, user]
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
