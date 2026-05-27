import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  createProject,
  getMe,
  hasAccessToken,
  loadActiveProject,
  login,
  logout,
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
  error: string | null;
  signIn: (input: { email: string; password: string; projectName?: string }) => Promise<void>;
  createAccount: (input: { orgName: string; displayName: string; email: string; password: string; projectName: string }) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProject: () => Promise<ProjectSummary | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [activeProject, setActiveProject] = useState<ProjectSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refreshProject = useCallback(async () => {
    const { activeProject: nextProject } = await loadActiveProject();
    setActiveProject(nextProject);
    return nextProject;
  }, []);

  const bootstrap = useCallback(async () => {
    if (!hasAccessToken()) {
      setStatus("anonymous");
      setUser(null);
      setActiveProject(null);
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

  const signOut = useCallback(async () => {
    await logout();
    setUser(null);
    setActiveProject(null);
    setStatus("anonymous");
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      activeProject,
      error,
      signIn,
      createAccount,
      signOut,
      refreshProject
    }),
    [activeProject, createAccount, error, refreshProject, signIn, signOut, status, user]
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
