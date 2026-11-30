import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  createProject,
  bootstrapWorkspace,
  isWorkspaceMode,
  canUseMockFallback,
  getMe,
  apiJson,
  hasAccessToken,
  joinWorkspace as joinWorkspaceApi,
  loadActiveProject,
  login,
  logout,
  setActiveProject as setActiveProjectApi,
  signup,
  type AuthUser,
  type AiConnection,
  type WorkspaceCapabilities,
  type ProjectSummary
} from "../lib/api";
import { useWorkspaceStore } from "../store/workspaceStore";
import { ACCOUNTS_KEY, asAuthUser, initializeLocalAccounts, localSignIn, localSignOut, sessionProfile, syncLocalAccounts, useLocalProfiles } from "../features/accounts/localAccounts";
import { useThemeStore } from "../store/themeStore";
import type { LocalProfile } from "../features/accounts/localAccounts";

type AuthStatus = "loading" | "anonymous" | "authenticated" | "error";

const DEV_PROJECT: ProjectSummary = { id: "local-project", name: "Playground HQ", projectRole: "manager" };

type AuthContextValue = {
  status: AuthStatus;
  user: AuthUser | null;
  activeProject: ProjectSummary | null;
  projects: ProjectSummary[];
  error: string | null;
  capabilities: WorkspaceCapabilities | null;
  ai: AiConnection | null;
  retry: () => Promise<void>;
  refreshUser: () => Promise<void>;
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
  const profiles = useLocalProfiles((state) => state.profiles);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [activeProject, setActiveProject] = useState<ProjectSummary | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [capabilities, setCapabilities] = useState<WorkspaceCapabilities | null>(null);
  const [projectAi, setProjectAi] = useState<{ scope: string; value: AiConnection } | null>(null);
  const projectId = activeProject?.id;
  const aiScope = user && projectId ? `${user.id}:${projectId}` : "";
  const ai = isWorkspaceMode() ? capabilities?.ai ?? null : projectAi?.scope === aiScope ? projectAi.value : null;
  useEffect(() => {
    if (status !== "authenticated" || !aiScope || !projectId || isWorkspaceMode() || canUseMockFallback()) return;
    const controller = new AbortController();
    void apiJson<{ ai: AiConnection }>(`/v1/projects/${projectId}/socrates/status`, { signal: controller.signal })
      .then(({ ai: value }) => { if (!controller.signal.aborted) setProjectAi({ scope: aiScope, value }); })
      .catch(() => {
        if (!controller.signal.aborted) setProjectAi({ scope: aiScope, value: { available: false, reason: "Could not check the AI connection. Refresh to try again." } });
      });
    return () => controller.abort();
  }, [projectId, aiScope, status]);
  const refreshUser = useCallback(async () => {
    const nextUser = await getMe();
    setUser(nextUser);
    const directory = await apiJson<LocalProfile[]>("/v1/auth/directory");
    useLocalProfiles.setState({ profiles: directory });
    const profile = directory.find((person) => person.userId === nextUser.id);
    if (profile) useThemeStore.getState().setMode(profile.theme);
  }, []);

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
      try {
        await initializeLocalAccounts();
        const profile = sessionProfile();
        setUser(profile ? asAuthUser(profile) : null);
        setProjects(profile ? [DEV_PROJECT] : []);
        setActiveProject(profile ? DEV_PROJECT : null);
        if (profile) setActiveProjectApi(DEV_PROJECT);
        setStatus(profile ? "authenticated" : "anonymous");
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Could not load local accounts.");
        setStatus("error");
      }
      return;
    }

    localSignOut();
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
      await refreshUser();
      const nextProject = await refreshProject();
      setUser(nextUser);
      setActiveProject(nextProject);
      setStatus("authenticated");
      setError(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Session expired");
      await logout().catch(() => undefined);
      setUser(null);
      setActiveProject(null);
      setProjects([]);
      setStatus("anonymous");
    }
  }, [refreshProject, refreshUser]);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);
  useEffect(() => {
    const expired = () => { setUser(null); setActiveProject(null); setProjects([]); setCapabilities(null); setError('Your session expired. Sign in again.'); setStatus('anonymous'); };
    window.addEventListener('playground-session-expired', expired);
    return () => window.removeEventListener('playground-session-expired', expired);
  }, []);

  useEffect(() => {
    if (!canUseMockFallback()) return;
    const sync = (event: StorageEvent) => { if (event.key === ACCOUNTS_KEY) { try { syncLocalAccounts(); } catch { /* Keep the last readable profiles. */ } } };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    if (!canUseMockFallback() || !user) return;
    const profile = profiles.find((p) => p.id === user.id);
    if (!profile) return;
    useWorkspaceStore.getState().setProfile(profile.displayName, profile.email);
    useWorkspaceStore.getState().setUserRole("manager");
    if (profile.displayName !== user.displayName || profile.email !== user.email) setUser(asAuthUser(profile));
    if (profile.theme !== useThemeStore.getState().mode) useThemeStore.getState().setMode(profile.theme);
  }, [profiles, user]);

  const signIn = useCallback(
    async (input: { email: string; password: string }) => {
      setError(null);
      if (canUseMockFallback()) {
        const nextUser = await localSignIn(input.email, input.password);
        setUser(nextUser); setProjects([DEV_PROJECT]); setActiveProject(DEV_PROJECT);
        setActiveProjectApi(DEV_PROJECT); setStatus("authenticated");
        return;
      }
      const nextUser = await login({ email: input.email, password: input.password });
      await refreshUser();
      useWorkspaceStore.getState().clearActiveProject();
      setActiveProject(null);
      setUser(nextUser);
      await refreshProjects();
      setStatus("authenticated");
    },
    [refreshProjects, refreshUser]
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
    if (canUseMockFallback()) {
      localSignOut();
      useWorkspaceStore.getState().clearActiveProject();
      setUser(null); setProjects([]); setActiveProject(null); setError(null); setStatus("anonymous");
      return;
    }
    await disableBackgroundAlerts().catch(() => undefined);
    try { await logout(); } catch { /* logout clears local credentials even when a session has expired. */ }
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
      ai,
      retry: bootstrap,
      refreshUser,
      signIn,
      createAccount,
      joinWorkspace,
      createWorkspace,
      selectProject,
      signOut,
      refreshProject,
      refreshProjects
    }),
    [activeProject, ai, bootstrap, capabilities, createAccount, createWorkspace, error, joinWorkspace, projects, refreshProject, refreshProjects, selectProject, signIn, signOut, status, user, refreshUser]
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
import { disableBackgroundAlerts } from "../features/desktop-alerts/browser";
