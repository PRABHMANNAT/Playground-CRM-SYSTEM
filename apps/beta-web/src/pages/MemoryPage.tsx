import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TbChevronDown } from "react-icons/tb";
import { useNavigate } from "react-router-dom";
import { FileTextIcon, SearchIcon } from "../components/ui/AppIcons";
import { useAuth } from "../context/AuthContext";
import {
  createJoinCode,
  getCommunicationThreads,
  getDocs,
  listJoinCodes,
  revokeJoinCode,
  uploadDoc,
  type CommunicationThreadSummary,
  type ProjectJoinCode
} from "../lib/api";
import type { Doc } from "../lib/types";
import { useWorkspaceStore } from "../store/workspaceStore";

type MemoryTab = "all" | "source-docs" | "communications";

type TypeVisual = {
  bg: string;
  iconColor: string;
};

const tabOptions: Array<{ id: MemoryTab; label: string }> = [
  { id: "all", label: "ALL" },
  { id: "source-docs", label: "SOURCE DOCS" },
  { id: "communications", label: "COMMUNICATIONS" }
];

const typeVisuals: Record<Doc["type"], TypeVisual> = {
  prd: { bg: "rgba(45,74,62,0.10)", iconColor: "#B8543D" },
  srs: { bg: "rgba(45,74,62,0.10)", iconColor: "#B8543D" },
  spec: { bg: "rgba(120,113,108,0.10)", iconColor: "#5A5450" }
};

const extensionMap: Record<Doc["type"], string> = {
  prd: ".pdf",
  srs: ".pdf",
  spec: ".pdf"
};

function getDocTab(doc: Doc): Exclude<MemoryTab, "all" | "communications"> {
  void doc;
  return "source-docs";
}

function asText(value: unknown) {
  if (typeof value === "string") return value;
  if (value === null || value === undefined) return "";
  return String(value);
}

function isDocArray(value: unknown): value is Doc[] {
  return Array.isArray(value);
}

function isCommunicationThreadArray(value: unknown): value is CommunicationThreadSummary[] {
  return Array.isArray(value);
}

function getFilename(doc: Doc) {
  const name = asText(doc.fileName || doc.name || "Untitled source");
  if (doc.fileName) return name;
  return `${name}${extensionMap[doc.type] ?? ".pdf"}`;
}

export function MemoryPage() {
  const navigate = useNavigate();
  const { activeProject, projects, selectProject } = useAuth();
  const id = useWorkspaceStore((state) => state.activeProjectId);
  const quickFileRef = useRef<HTMLInputElement | null>(null);

  const [docs, setDocs] = useState<Doc[]>([]);
  const [communicationThreads, setCommunicationThreads] = useState<CommunicationThreadSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<MemoryTab>("all");
  const [isUploading, setIsUploading] = useState(false);
  const [quickMode, setQuickMode] = useState<"pdf" | "docx">("pdf");
  const [quickFile, setQuickFile] = useState<File | null>(null);
  const [joinCodes, setJoinCodes] = useState<ProjectJoinCode[]>([]);
  const [newJoinCode, setNewJoinCode] = useState<ProjectJoinCode | null>(null);
  const [joinCodeError, setJoinCodeError] = useState<string | null>(null);
  const [joinCodeBusy, setJoinCodeBusy] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);

  const loadDocs = useCallback(async () => {
    if (!id) return;
    const [docItems, threadItems] = await Promise.all([
      getDocs(id),
      getCommunicationThreads(id).catch(() => [] as CommunicationThreadSummary[])
    ]);
    setDocs(isDocArray(docItems) ? docItems.map((item) => ({ ...item })) : []);
    setCommunicationThreads(isCommunicationThreadArray(threadItems) ? threadItems : []);
    setLoadError(null);
  }, [id]);

  useEffect(() => {
    let isCancelled = false;
    void loadDocs().catch((error) => {
      if (!isCancelled) setLoadError(error instanceof Error ? error.message : "Could not load project memory.");
    });

    return () => {
      isCancelled = true;
    };
  }, [loadDocs]);

  useEffect(() => {
    let isCancelled = false;
    if (!id) return;
    void listJoinCodes(id)
      .then((codes) => {
        if (!isCancelled) {
          setJoinCodes(codes);
          setJoinCodeError(null);
        }
      })
      .catch(() => {
        if (!isCancelled) setJoinCodes([]);
      });
    return () => {
      isCancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!id || !docs.some((doc) => doc.status === "processing")) return;
    const intervalId = window.setInterval(() => {
      void loadDocs().catch((error) => setLoadError(error instanceof Error ? error.message : "Could not refresh document status."));
    }, 3000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [docs, id, loadDocs]);

  const visibleDocs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return docs.filter((doc) => {
      const matchesTab = activeTab === "all" ? true : activeTab === "communications" ? false : getDocTab(doc) === activeTab;
      if (!matchesTab) {
        return false;
      }

      if (!query) {
        return true;
      }

      return [doc.name, doc.excerpt, doc.uploadedBy, doc.uploadedAt].some((value) =>
        asText(value).toLowerCase().includes(query)
      );
    });
  }, [activeTab, docs, searchQuery]);

  const visibleCommunicationThreads = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (activeTab === "source-docs") return [];
    return communicationThreads.filter((thread) => {
      if (activeTab !== "all" && activeTab !== "communications") return false;
      if (!query) return true;
      return [
        thread.subject ?? "",
        thread.accountLabel,
        thread.latestMessage?.senderLabel ?? "",
        thread.latestMessage?.excerpt ?? ""
      ].some((value) => asText(value).toLowerCase().includes(query));
    });
  }, [activeTab, communicationThreads, searchQuery]);

  const handleQuickFileSelect = (file: File | null) => {
    if (!file) return;
    const isPdf = file.name.toLowerCase().endsWith(".pdf");
    const isDocx = file.name.toLowerCase().endsWith(".docx");
    if ((quickMode === "pdf" && !isPdf) || (quickMode === "docx" && !isDocx)) {
      setQuickFile(null);
      setUploadError(`Select a ${quickMode.toUpperCase()} file for this upload mode.`);
      if (quickFileRef.current) quickFileRef.current.value = "";
      return;
    }
    setUploadError(null);
    setQuickFile(file);
  };

  const handleQuickUpload = async () => {
    if (isUploading) return;

    setIsUploading(true);
    setUploadError(null);
    try {
      if (!id) throw new Error("No active beta project is selected.");
      if (!quickFile) return;
      const nextDoc = await uploadDoc(id, quickFile);
      setDocs((current) => [{ ...nextDoc }, ...current]);
      void loadDocs().catch(() => undefined);
      setQuickFile(null);
      if (quickFileRef.current) quickFileRef.current.value = "";
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleCreateJoinCode = async () => {
    if (!id || joinCodeBusy) return;
    setJoinCodeBusy(true);
    setJoinCodeError(null);
    try {
      const code = await createJoinCode(id);
      setNewJoinCode(code);
      setJoinCodes((current) => [code, ...current]);
      await navigator.clipboard?.writeText(code.code ?? "").catch(() => undefined);
    } catch (error) {
      setJoinCodeError(error instanceof Error ? error.message : "Could not create workspace code.");
    } finally {
      setJoinCodeBusy(false);
    }
  };

  const handleRevokeJoinCode = async (codeId: string) => {
    if (!id) return;
    try {
      await revokeJoinCode(id, codeId);
      setJoinCodes((current) => current.map((code) => (code.id === codeId ? { ...code, revokedAt: new Date().toISOString() } : code)));
    } catch (error) {
      setJoinCodeError(error instanceof Error ? error.message : "Could not revoke workspace code.");
    }
  };

  return (
    <section className="relative h-full overflow-y-auto bg-bg">
      <div className="flex min-h-full">
        <div className="flex-1 px-12 py-10">
          <div className="max-w-[920px]">
            <div>
              <p className="mb-2 font-sans text-[11px] tracking-[0.18em] text-[#5A5450]">MEMORY</p>
              <h1 className="font-sans text-[56px] leading-none text-[#1A1612]">Project memory</h1>
              <div className="mt-3 flex items-center gap-2">
                <span className="h-[3px] w-10 rounded-full bg-[#5A5450]" />
                <span className="h-[3px] w-5 rounded-full bg-[rgba(26,22,18,0.08)]" />
              </div>
              <p className="mb-10 mt-4 max-w-[760px] font-sans text-[15px] leading-7 text-[#78716C]">
                Upload project docs, connect selected Slack discussions, and ask Socrates from one shared project memory.
              </p>
              {projects.length > 1 ? (
                <div className="relative mb-8 max-w-[460px]">
                  <p className="font-mono text-[11px] tracking-[0.16em] text-[#78716C]">WORKSPACE</p>
                  <button
                    type="button"
                    onClick={() => setWorkspaceMenuOpen((open) => !open)}
                    className="mt-2 flex w-full items-center justify-between gap-4 rounded-2xl border border-[rgba(26,22,18,0.10)] bg-white px-4 py-3.5 text-left font-sans text-[14px] text-[#1A1612] shadow-[0_8px_24px_rgba(26,22,18,0.04)] transition-colors hover:border-[#B8543D]/40"
                  >
                    <span className="truncate">{activeProject?.name ?? "Choose workspace"}</span>
                    <TbChevronDown
                      aria-hidden="true"
                      className={[
                        "h-4 w-4 flex-shrink-0 text-[#B8543D] transition-transform",
                        workspaceMenuOpen ? "rotate-180" : ""
                      ].join(" ")}
                    />
                  </button>
                  <AnimatePresence>
                    {workspaceMenuOpen ? (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.16 }}
                        className="absolute z-30 mt-2 max-h-[280px] w-full overflow-y-auto rounded-2xl border border-[rgba(26,22,18,0.10)] bg-white p-2 shadow-[0_18px_50px_rgba(26,22,18,0.12)]"
                      >
                        {projects.map((project) => (
                          <button
                            key={project.id}
                            type="button"
                            onClick={() => {
                              void selectProject(project.id);
                              setWorkspaceMenuOpen(false);
                            }}
                            className={[
                              "block w-full rounded-xl px-3 py-2.5 text-left font-sans text-[13px] transition-colors",
                              activeProject?.id === project.id
                                ? "bg-[#1A1612] text-white"
                                : "text-[#3D3834] hover:bg-[#FAF8F5]"
                            ].join(" ")}
                          >
                            <span className="block truncate">{project.name}</span>
                          </button>
                        ))}
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              ) : null}
            </div>

            <div className="mb-10 rounded-[20px] border border-[rgba(26,22,18,0.08)] bg-white p-6 shadow-[0_4px_20px_rgba(26,22,18,0.04)]">
              <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] tracking-[0.16em] text-[rgba(120,113,108,0.65)]">UPLOAD</p>
                  <p className="mt-2 font-sans text-[18px] font-medium text-[#1A1612]">Add project documents</p>
                  <p className="mt-2 max-w-[520px] font-sans text-[13px] leading-6 text-[#78716C]">
                    Upload PDF or DOCX documents. Socrates answers only from uploaded project memory in this beta.
                  </p>
                </div>
                <div className="flex flex-shrink-0 items-center gap-2">
                  {([
                    { id: "pdf" as const, label: "PDF" },
                    { id: "docx" as const, label: "DOCX" }
                  ] as const).map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        setQuickMode(option.id);
                        setQuickFile(null);
                        if (quickFileRef.current) quickFileRef.current.value = "";
                      }}
                      className={[
                        "rounded-full px-3 py-1.5 font-sans text-[12px] transition-colors",
                        quickMode === option.id
                          ? "bg-[rgba(184,84,61,0.12)] text-[#B8543D]"
                          : "bg-[#FAF8F5] text-[#5A5450] hover:bg-[rgba(26,22,18,0.06)]"
                      ].join(" ")}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <input
                    ref={quickFileRef}
                    type="file"
                    accept={quickMode === "pdf" ? ".pdf,application/pdf" : ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"}
                    onChange={(e) => handleQuickFileSelect(e.target.files?.[0] ?? null)}
                    className="w-full rounded-xl border border-[rgba(26,22,18,0.08)] bg-white px-4 py-3 font-sans text-[13px] text-[#1A1612]"
                  />
                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span className="truncate font-sans text-[12px] text-[#78716C]">
                      {quickFile ? quickFile.name : "No file selected"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="font-sans text-[12px] text-[#78716C]">
                  Stored as immutable project memory evidence.
                </p>
                <button
                  type="button"
                  disabled={isUploading || quickFile === null}
                  onClick={() => void handleQuickUpload()}
                  className="inline-flex items-center justify-center rounded-xl bg-[#1A1612] px-5 py-3 font-sans text-[13px] font-medium text-white transition-colors hover:bg-[#2A241F] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isUploading ? "Uploading…" : "Upload"}
                </button>
              </div>
              {uploadError ? (
                <p className="mt-3 rounded-xl border border-[#9E3B2E]/20 bg-[#9E3B2E]/5 px-4 py-3 font-sans text-[13px] text-[#9E3B2E]">
                  {uploadError}
                </p>
              ) : null}
            </div>

            <div className="mb-10 rounded-[20px] border border-[rgba(26,22,18,0.08)] bg-white p-6 shadow-[0_4px_20px_rgba(26,22,18,0.04)]">
              <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="font-mono text-[11px] tracking-[0.16em] text-[rgba(120,113,108,0.65)]">SHARE WORKSPACE</p>
                  <p className="mt-2 font-sans text-[18px] font-medium text-[#1A1612]">Invite a teammate</p>
                  <p className="mt-2 max-w-[560px] font-sans text-[13px] leading-6 text-[#78716C]">
                    Generate a one-time code so another email can join this workspace and see the same uploaded docs.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCreateJoinCode()}
                  disabled={joinCodeBusy || !id}
                  className="inline-flex items-center justify-center rounded-xl bg-[#1A1612] px-5 py-3 font-sans text-[13px] font-medium text-white transition-colors hover:bg-[#2A241F] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {joinCodeBusy ? "Creating..." : "Create code"}
                </button>
              </div>
              {newJoinCode?.code ? (
                <div className="mt-5 rounded-2xl border border-[#B8543D]/20 bg-[#FFF7F2] p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#B8543D]">Shown once</p>
                  <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <code className="font-mono text-[18px] tracking-[0.08em] text-[#1A1612]">{newJoinCode.code}</code>
                    <button
                      type="button"
                      onClick={() => void navigator.clipboard?.writeText(newJoinCode.code ?? "")}
                      className="rounded-xl border border-[rgba(26,22,18,0.08)] bg-white px-4 py-2 font-sans text-[12px] text-[#1A1612] hover:bg-[#FAF8F5]"
                    >
                      Copy
                    </button>
                  </div>
                  <p className="mt-2 font-sans text-[12px] text-[#78716C]">
                    Expires {new Date(newJoinCode.expiresAt).toLocaleString()}. Grants dev access.
                  </p>
                </div>
              ) : null}
              {joinCodes.length ? (
                <div className="mt-5 space-y-2">
                  {joinCodes.slice(0, 4).map((code) => {
                    const inactive = Boolean(code.revokedAt) || code.useCount >= code.maxUses || new Date(code.expiresAt).getTime() < Date.now();
                    return (
                      <div key={code.id} className="flex items-center justify-between gap-3 rounded-xl border border-[rgba(26,22,18,0.08)] px-4 py-3">
                        <div>
                          <p className="font-mono text-[11px] tracking-[0.12em] text-[#5A5450]">{code.codePrefix}...</p>
                          <p className="mt-1 font-sans text-[12px] text-[#78716C]">
                            {inactive ? "Inactive" : "Active"} · {code.useCount}/{code.maxUses} used
                          </p>
                        </div>
                        {!inactive ? (
                          <button
                            type="button"
                            onClick={() => void handleRevokeJoinCode(code.id)}
                            className="rounded-lg px-3 py-2 font-sans text-[12px] text-[#9E3B2E] hover:bg-[#9E3B2E]/5"
                          >
                            Revoke
                          </button>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ) : null}
              {joinCodeError ? (
                <p className="mt-3 rounded-xl border border-[#9E3B2E]/20 bg-[#9E3B2E]/5 px-4 py-3 font-sans text-[13px] text-[#9E3B2E]">
                  {joinCodeError}
                </p>
              ) : null}
            </div>

            <div
              className="mb-10 flex h-16 items-center gap-4 rounded-[20px] border-[1.5px] border-[rgba(255,255,255,0.9)] bg-[rgba(255,255,255,0.7)] px-6"
            >
              <div className="flex-shrink-0 text-[rgba(120,113,108,0.6)]">
                <SearchIcon className="h-5 w-5" />
              </div>
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Ask anything about uploaded docs or Slack discussions..."
                className="min-w-0 flex-1 bg-transparent font-sans text-[15px] text-[#1A1612] outline-none placeholder:text-[rgba(120,113,108,0.6)]"
              />
              <span className="rounded-lg border border-[rgba(26,22,18,0.08)] bg-[rgba(0,0,0,0.04)] px-[10px] py-1 font-mono text-[12px] text-[rgba(120,113,108,0.6)]">
                CMD K
              </span>
            </div>

            <div className="mb-6 flex overflow-x-auto border-b border-[rgba(26,22,18,0.08)]">
              {tabOptions.map((tab) => {
                const active = tab.id === activeTab;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={[
                      "border-b-2 px-5 py-3 font-sans text-[12px] tracking-[0.12em] transition-colors",
                      active ? "border-[#5A5450] text-[#1A1612]" : "border-transparent text-[#78716C] hover:text-[#1A1612]"
                    ].join(" ")}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <p className="mb-4 font-sans text-[11px] tracking-[0.18em] text-[#78716C]">
              {activeTab === "communications" ? "COMMUNICATIONS" : "SOURCE DOCUMENTS"}
            </p>
            {loadError ? (
              <div className="mb-4 rounded-[16px] border border-[#9E3B2E]/20 bg-white px-6 py-4">
                <p className="font-sans text-[13px] leading-5 text-[#9E3B2E]">{loadError}</p>
              </div>
            ) : null}

            <AnimatePresence mode="popLayout">
              {visibleDocs.length > 0 || visibleCommunicationThreads.length > 0 ? (
                <div>
                  {visibleDocs.map((doc, index) => {
                    const visual = typeVisuals[doc.type];
                    const roundedClass =
                      visibleDocs.length + visibleCommunicationThreads.length === 1
                        ? "rounded-[16px]"
                        : index === 0
                          ? "rounded-t-[16px]"
                          : index === visibleDocs.length + visibleCommunicationThreads.length - 1
                            ? "rounded-b-[16px]"
                            : "";

                    return (
                      <motion.article
                        key={doc.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.22, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
                        className={[
                          "relative cursor-pointer border border-[rgba(26,22,18,0.08)] bg-white px-6 py-5 transition-colors hover:bg-[#FAF8F5]",
                          roundedClass,
                          index > 0 ? "-mt-px" : ""
                        ].join(" ")}
                        onClick={() => navigate(`/memory/docs/${doc.id}/view`)}
                      >
                        <div className="flex items-start gap-4">
                          <div
                            className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl"
                            style={{ background: visual.bg, color: visual.iconColor }}
                          >
                            <FileTextIcon className="h-[18px] w-[18px]" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="min-w-0 truncate font-sans text-[15px] font-medium text-[#1A1612]">{doc.name}</p>
                              {doc.status === "processing" ? (
                                <motion.span
                                  className="ml-auto h-1.5 w-1.5 rounded-full bg-[#B8543D]"
                                  animate={{ scale: [1, 1.35, 1], opacity: [1, 0.55, 1] }}
                                  transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                                />
                              ) : (
                                <span
                                  className="ml-auto h-1.5 w-1.5 rounded-full"
                                  style={{ background: doc.status === "ready" ? "#B8543D" : "#9E3B2E" }}
                                />
                              )}
                            </div>

                            <div className="mt-1 flex flex-wrap items-center font-mono text-[12px] text-[#78716C]">
                              <span>{getFilename(doc)}</span>
                              <span className="mx-[6px]">·</span>
                              <span>{asText(doc.uploadedAt) || "Uploaded"}</span>
                            </div>

                            <p
                              className="mt-[10px] font-sans text-[13px] leading-[1.6] text-[#5A5450]"
                              style={{
                                display: "-webkit-box",
                                overflow: "hidden",
                                WebkitBoxOrient: "vertical",
                                WebkitLineClamp: 2
                              }}
                            >
                              {asText(doc.excerpt) || "Uploaded project memory document."}
                            </p>
                          </div>
                        </div>
                      </motion.article>
                    );
                  })}
                  {visibleCommunicationThreads.map((thread, threadIndex) => {
                    const index = visibleDocs.length + threadIndex;
                    const itemCount = visibleDocs.length + visibleCommunicationThreads.length;
                    const roundedClass =
                      itemCount === 1
                        ? "rounded-[16px]"
                        : index === 0
                          ? "rounded-t-[16px]"
                          : index === itemCount - 1
                            ? "rounded-b-[16px]"
                            : "";
                    return (
                      <motion.article
                        key={thread.threadId}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.22, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
                        className={[
                          "relative border border-[rgba(26,22,18,0.08)] bg-white px-6 py-5",
                          roundedClass,
                          index > 0 ? "-mt-px" : ""
                        ].join(" ")}
                      >
                        <div className="flex items-start gap-4">
                          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-[rgba(45,74,62,0.10)] text-[#2D4A3E]">
                            <span className="font-sans text-[16px] font-medium">#</span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="min-w-0 truncate font-sans text-[15px] font-medium text-[#1A1612]">
                                {thread.subject ?? "Slack conversation"}
                              </p>
                              <span className="ml-auto rounded-full bg-[#2D4A3E]/10 px-2 py-1 font-sans text-[11px] text-[#2D4A3E]">
                                Slack
                              </span>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center font-mono text-[12px] text-[#78716C]">
                              <span>{asText(thread.accountLabel) || "Slack"}</span>
                              {thread.lastMessageAt ? (
                                <>
                                  <span className="mx-[6px]">·</span>
                                  <span>{new Date(thread.lastMessageAt).toLocaleDateString()}</span>
                                </>
                              ) : null}
                            </div>
                            <p
                              className="mt-[10px] font-sans text-[13px] leading-[1.6] text-[#5A5450]"
                              style={{
                                display: "-webkit-box",
                                overflow: "hidden",
                                WebkitBoxOrient: "vertical",
                                WebkitLineClamp: 2
                              }}
                            >
                              {thread.latestMessage?.excerpt
                                ? `${asText(thread.latestMessage.senderLabel) || "Slack"}: ${asText(thread.latestMessage.excerpt)}`
                                : "Synced Slack communication memory."}
                            </p>
                          </div>
                        </div>
                      </motion.article>
                    );
                  })}
                </div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-[16px] border border-[rgba(26,22,18,0.08)] bg-white px-6 py-8"
                >
                  <p className="font-sans text-[16px] tracking-[0.08em] text-[#1A1612]">
                    {activeTab === "communications" ? "No communications found" : "No memory found"}
                  </p>
                  <p className="mt-2 font-sans text-[13px] text-[#78716C]">
                    {activeTab === "communications"
                      ? "Communication memory has not been connected for this workspace yet."
                      : "Try a different query or switch tabs."}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
