import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRightIcon } from "../components/ui/AppIcons";
import OmniLogo from "../components/ui/OmniLogo";
import { useAuth } from "../context/AuthContext";
import { getDocs, type ProjectSummary } from "../lib/api";

function projectRole(project: ProjectSummary, userId?: string) {
  return (
    project.projectRole ??
    project.members?.find((member) => member.userId === userId && member.isActive)?.projectRole ??
    "dev"
  );
}

function roleLabel(role: string) {
  if (role === "manager") return "Manager";
  if (role === "client") return "Client";
  return "Dev";
}

export function WorkspacesPage() {
  const navigate = useNavigate();
  const { user, projects, refreshProjects, selectProject, createWorkspace, signOut } = useAuth();
  const [docCounts, setDocCounts] = useState<Record<string, number>>({});
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [busyProjectId, setBusyProjectId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void refreshProjects().catch(() => undefined);
  }, [refreshProjects]);

  useEffect(() => {
    let cancelled = false;
    void Promise.all(
      projects.map(async (project) => {
        try {
          const docs = await getDocs(project.id);
          return [project.id, docs.length] as const;
        } catch {
          return [project.id, 0] as const;
        }
      })
    ).then((entries) => {
      if (!cancelled) setDocCounts(Object.fromEntries(entries));
    });
    return () => {
      cancelled = true;
    };
  }, [projects]);

  const sortedProjects = useMemo(() => [...projects], [projects]);

  const openWorkspace = async (projectId: string) => {
    if (busyProjectId) return;
    setBusyProjectId(projectId);
    setError(null);
    try {
      const selected = await selectProject(projectId);
      if (!selected) throw new Error("Workspace access is no longer available.");
      navigate("/memory", { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not open workspace.");
    } finally {
      setBusyProjectId(null);
    }
  };

  const handleCreateWorkspace = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = newWorkspaceName.trim();
    if (name.length < 2 || creating) return;
    setCreating(true);
    setError(null);
    try {
      await createWorkspace({ name });
      setNewWorkspaceName("");
      await refreshProjects();
      navigate("/memory", { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create workspace.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <main className="min-h-screen bg-bg px-6 py-10">
      <section className="mx-auto flex w-full max-w-[980px] flex-col gap-8">
        <header className="flex flex-col gap-6 rounded-[24px] border border-[rgba(26,22,18,0.08)] bg-white px-8 py-8 shadow-[0_18px_60px_rgba(26,22,18,0.06)] md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 items-center gap-5">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F7F3EC]">
              <OmniLogo size={50} />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#B8543D]">Workspace access</p>
              <h1 className="mt-2 font-sans text-[38px] leading-none text-[#1A1612]">Choose a workspace</h1>
              <p className="mt-2 font-sans text-[14px] text-[#78716C]">
                Signed in as {user?.email}. Workspaces are shared projects; documents live inside the selected workspace.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            className="rounded-xl border border-[rgba(26,22,18,0.08)] bg-white px-4 py-2.5 font-sans text-[13px] text-[#5A5450] transition-colors hover:border-[#B8543D]/40 hover:text-[#1A1612]"
          >
            Log out
          </button>
        </header>

        {error ? (
          <div className="rounded-xl border border-[#9E3B2E]/20 bg-[#9E3B2E]/5 px-4 py-3">
            <p className="font-sans text-[13px] leading-5 text-[#9E3B2E]">{error}</p>
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2">
          {sortedProjects.map((project, index) => {
            const role = projectRole(project, user?.id);
            return (
              <motion.button
                key={project.id}
                type="button"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: index * 0.03 }}
                onClick={() => void openWorkspace(project.id)}
                className="group rounded-[18px] border border-[rgba(26,22,18,0.08)] bg-white p-5 text-left shadow-[0_10px_36px_rgba(26,22,18,0.04)] transition-colors hover:border-[#B8543D]/50 hover:bg-[#FFFDFB]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="truncate font-sans text-[20px] font-medium text-[#1A1612]">{project.name}</p>
                    <p className="mt-2 font-sans text-[13px] leading-6 text-[#78716C]">
                      {docCounts[project.id] ?? 0} source docs · {roleLabel(role)} access
                    </p>
                  </div>
                  <span className="mt-1 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[#FAF8F5] text-[#B8543D] transition-transform group-hover:translate-x-0.5">
                    <ArrowRightIcon className="h-4 w-4" />
                  </span>
                </div>
                {busyProjectId === project.id ? (
                  <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.16em] text-[#B8543D]">Opening...</p>
                ) : null}
              </motion.button>
            );
          })}
        </div>

        <form onSubmit={(event) => void handleCreateWorkspace(event)} className="rounded-[20px] border border-[rgba(26,22,18,0.08)] bg-white p-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#B8543D]">Create new workspace</p>
          <div className="mt-4 flex flex-col gap-3 md:flex-row">
            <input
              value={newWorkspaceName}
              onChange={(event) => setNewWorkspaceName(event.target.value)}
              placeholder={projects.length ? "New project workspace name" : "Create your first project workspace"}
              className="min-h-[48px] flex-1 rounded-xl border border-[rgba(26,22,18,0.08)] bg-white px-4 font-sans text-[14px] text-[#1A1612] outline-none transition-colors focus:border-[#B8543D]"
            />
            <button
              type="submit"
              disabled={newWorkspaceName.trim().length < 2 || creating}
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#1A1612] px-5 font-sans text-[13px] font-medium text-white transition-colors hover:bg-[#2A241F] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {creating ? "Creating..." : "Create workspace"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
