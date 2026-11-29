import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { apiJson, canUseMockFallback, getDocs } from "../../lib/api";
import { useLocalProfiles } from "../accounts/localAccounts";
import type { Doc } from "../../lib/types";
import { knowledgeApi, type KnowledgeEntry } from "./knowledge";
import { buildCompanyPreview } from "./preview";
import { useAuth } from "../../context/AuthContext";
import { useChatStore } from "../../store/chatStore";
import { companyApi } from "./api";
import type { CalendarPayload, Responsibility, CompanyProposal } from "./types";
import { addDays, dateParts, zonedIso, DEFAULT_TIMEZONE } from "../../../../../shared/calendar";

type Snapshot = { projectId: string; calendar: CalendarPayload; responsibilities: Responsibility[]; documents: Doc[]; knowledge: KnowledgeEntry[]; proposals: CompanyProposal[]; error: string | null; loading: boolean };
type CompanyContextValue = Snapshot & { preview: boolean; canEdit: boolean; refresh: () => void; timezone: string; setTimezone: (zone: string) => void };
const Context = createContext<CompanyContextValue | null>(null);
const empty = (projectId: string): Snapshot => ({ projectId, calendar: { days: [] }, responsibilities: [], documents: [], knowledge: [], proposals: [], error: null, loading: false });

export function CompanyProvider({ children }: { children: ReactNode }) {
  const { activeProject, user } = useAuth();
  const projectId = activeProject?.id ?? "";
  const preview = canUseMockFallback();
  const profileZone = useLocalProfiles((state) => state.profiles.find((profile) => profile.id === user?.id || profile.userId === user?.id)?.timezone);
  const previewData = useMemo(buildCompanyPreview, []);
  useLayoutEffect(() => { useChatStore.getState().resetWorkspace(`${user?.id ?? ""}:${projectId}`, preview); }, [user?.id, projectId, preview]);
  // A founder dashboard is a view over this snapshot, never a new workspace.
  const [snapshot, setSnapshot] = useState<Snapshot>(() => empty(projectId));
  const [version, setVersion] = useState(0);
  const [timezone, setTimezone] = useState(DEFAULT_TIMEZONE);
  useEffect(() => { if (profileZone) setTimezone(profileZone); }, [profileZone]);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    setSnapshot({ ...empty(projectId), loading: !preview && Boolean(projectId) });
    if (preview) { setSnapshot({ ...empty(projectId), ...previewData }); return () => controller.abort(); }
    if (!projectId) return () => controller.abort();
    const today = dateParts(new Date(), timezone).date;
    Promise.allSettled([
      companyApi.calendar(projectId, zonedIso(addDays(today, -30), "00:00", timezone), zonedIso(addDays(today, 60), "23:59", timezone), controller.signal),
      companyApi.responsibilities(projectId, controller.signal),
      getDocs(projectId), knowledgeApi.list(projectId, controller.signal),
      apiJson<CompanyProposal[]>(`/v1/projects/${projectId}/change-proposals`, { signal: controller.signal }),
    ]).then(([calendar, responsibilities, documents, knowledge, proposals]) => {
      if (!controller.signal.aborted) setSnapshot({ projectId,
        calendar: calendar.status === "fulfilled" ? calendar.value : { days: [] },
        responsibilities: responsibilities.status === "fulfilled" ? responsibilities.value : [],
        documents: documents.status === "fulfilled" ? documents.value : [],
        knowledge: knowledge.status === "fulfilled" ? knowledge.value : [],
        proposals: proposals.status === "fulfilled" ? proposals.value : [],
        loading: false,
        error: [calendar, responsibilities, documents, knowledge, proposals].flatMap((r) => r.status === "rejected" ? [r.reason instanceof Error ? r.reason.message : "A company source is unavailable"] : []).join(" · ") || null,
      });
    });
    return () => controller.abort();
  }, [projectId, preview, version, timezone, previewData]);
  const projectRole = activeProject?.projectRole ?? activeProject?.members?.find((m) => m.userId === user?.id && m.isActive)?.projectRole;
  const value = useMemo(() => ({
    ...(snapshot.projectId === projectId ? snapshot : empty(projectId)),
    preview, canEdit: !preview && projectRole === "manager", refresh, timezone, setTimezone,
  }), [snapshot, projectId, preview, projectRole, refresh, timezone]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useCompany() {
  const value = useContext(Context);
  if (!value) throw new Error("CompanyProvider is required");
  return value;
}
