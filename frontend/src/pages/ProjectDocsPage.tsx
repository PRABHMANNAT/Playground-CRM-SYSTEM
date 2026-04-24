import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FileTextIcon, SearchIcon, UploadCloudIcon, UploadIcon } from "../components/ui/AppIcons";
import { useAuth } from "../hooks/useAuth";
import { apiGetDocument, apiRebuildBrain, apiReprocessDocument, apiUploadDocument } from "../lib/api/documents";
import { getDocs } from "../lib/api";
import type { Doc } from "../lib/types";

type MemoryTab = "all" | "source-docs" | "communications" | "decisions" | "changes";

type TypeVisual = { bg: string; iconColor: string };

const POLL_INTERVAL_MS = 3000;

const tabOptions: Array<{ id: MemoryTab; label: string }> = [
  { id: "all", label: "ALL" },
  { id: "source-docs", label: "SOURCE DOCS" },
  { id: "communications", label: "COMMUNICATIONS" },
  { id: "decisions", label: "DECISIONS" },
  { id: "changes", label: "CHANGES" }
];

const kindUploadOptions: Array<{ id: Doc["kind"]; label: string }> = [
  { id: "prd", label: "PRD" },
  { id: "srs", label: "SRS" },
  { id: "spec", label: "SPEC" },
  { id: "transcript", label: "TRANSCRIPT" },
  { id: "audio", label: "AUDIO" },
  { id: "image", label: "IMAGE" },
  { id: "change", label: "CHANGE" },
  { id: "decision", label: "DECISION" }
];

const typeVisuals: Record<Doc["kind"], TypeVisual> = {
  prd: { bg: "#f4f4f5", iconColor: "#111827" },
  srs: { bg: "#f4f4f5", iconColor: "#111827" },
  spec: { bg: "#f4f2fc", iconColor: "#8b7fd4" },
  transcript: { bg: "#fef6ec", iconColor: "#f59340" },
  audio: { bg: "#fef6ec", iconColor: "#f59340" },
  image: { bg: "#fff0f8", iconColor: "#e05590" },
  change: { bg: "#fff0f0", iconColor: "#e05555" },
  decision: { bg: "#f4f2fc", iconColor: "#8b7fd4" }
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatFileSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function getDocTab(doc: Doc): Exclude<MemoryTab, "all"> {
  if (doc.kind === "change") return "changes";
  if (doc.kind === "decision") return "decisions";
  if (doc.kind === "transcript" || doc.kind === "audio") return "communications";
  return "source-docs";
}

function parseStatusColor(status: Doc["parseStatus"]): string {
  if (status === "ready") return "#111827";
  if (status === "partial") return "#f59340";
  if (status === "failed") return "#e05555";
  return "transparent";
}

export function ProjectMemoryPage() {
  const navigate = useNavigate();
  const { id: projectId = "1" } = useParams();
  const { user } = useAuth();
  const isManager = user?.workspaceRoleDefault === "manager";
  const inputRef = useRef<HTMLInputElement | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [docs, setDocs] = useState<Doc[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<MemoryTab>("all");
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedKind, setSelectedKind] = useState<Doc["kind"] | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDropActive, setIsDropActive] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [rebuildingBrain, setRebuildingBrain] = useState(false);
  const [reprocessingIds, setReprocessingIds] = useState<Set<string>>(new Set());

  const hasPending = useMemo(
    () => docs.some((d) => d.parseStatus === "pending" || d.parseStatus === "processing"),
    [docs]
  );

  const startPolling = useCallback(() => {
    if (pollTimerRef.current) return;
    pollTimerRef.current = setInterval(() => {
      void (async () => {
        const updated = await getDocs(projectId);
        setDocs(updated);
        const stillPending = updated.some(
          (d) => d.parseStatus === "pending" || d.parseStatus === "processing"
        );
        if (!stillPending && pollTimerRef.current) {
          clearInterval(pollTimerRef.current);
          pollTimerRef.current = null;
        }
      })();
    }, POLL_INTERVAL_MS);
  }, [projectId]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const items = await getDocs(projectId);
      if (!cancelled) setDocs(items);
    })();
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  useEffect(() => {
    if (hasPending) {
      startPolling();
    } else if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, [hasPending, startPolling]);

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, []);

  const visibleDocs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return docs.filter((doc) => {
      const matchesTab = activeTab === "all" ? true : getDocTab(doc) === activeTab;
      if (!matchesTab) return false;
      if (!query) return true;
      return [doc.title, doc.kind, doc.visibility].some((v) => v?.toLowerCase().includes(query));
    });
  }, [activeTab, docs, searchQuery]);

  const closeUploadModal = () => {
    setIsUploadOpen(false);
    setSelectedKind(null);
    setSelectedFile(null);
    setIsDropActive(false);
    setIsUploading(false);
    setUploadError(null);
  };

  const handleFileSelection = (file: File | null) => {
    if (!file) return;
    setSelectedFile(file);
    setIsDropActive(false);
    setUploadError(null);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFileSelection(e.target.files?.[0] ?? null);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDropActive(false);
    handleFileSelection(e.dataTransfer.files?.[0] ?? null);
  };

  const handleUpload = async () => {
    if (!selectedFile || !selectedKind) return;
    setIsUploading(true);
    setUploadError(null);
    try {
      const fd = new FormData();
      fd.append("file", selectedFile);
      fd.append("kind", selectedKind);
      fd.append("title", selectedFile.name.replace(/\.[^.]+$/, ""));
      fd.append("visibility", "internal");
      const { documentId } = await apiUploadDocument(projectId, fd);

      const optimistic: Doc = {
        id: documentId,
        projectId,
        title: selectedFile.name.replace(/\.[^.]+$/, ""),
        kind: selectedKind,
        visibility: "internal",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        parseStatus: "pending",
        lastProcessedAt: null,
        currentVersion: null
      };
      setDocs((prev) => [optimistic, ...prev]);
      closeUploadModal();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
      setIsUploading(false);
    }
  };

  const handleReprocess = async (doc: Doc) => {
    if (!isManager || reprocessingIds.has(doc.id)) return;
    setReprocessingIds((prev) => new Set(prev).add(doc.id));
    try {
      await apiReprocessDocument(projectId, doc.id);
      const refreshed = await apiGetDocument(projectId, doc.id);
      setDocs((prev) => prev.map((d) => (d.id === doc.id ? refreshed : d)));
    } finally {
      setReprocessingIds((prev) => {
        const next = new Set(prev);
        next.delete(doc.id);
        return next;
      });
    }
  };

  const handleRebuildBrain = async () => {
    if (!isManager || rebuildingBrain) return;
    setRebuildingBrain(true);
    try {
      await apiRebuildBrain(projectId);
    } finally {
      setRebuildingBrain(false);
    }
  };

  return (
    <section className="relative h-full overflow-y-auto bg-[#f0efe8]">
      <div className="flex min-h-full">
        <div className="flex-1 px-12 py-10">
          <div className="max-w-[920px]">
            <div>
              <p className="mb-2 font-bebas text-[11px] tracking-[0.18em] text-[#8b7fd4]">MEMORY</p>
              <h1 className="font-bebas text-[56px] leading-none text-[#0a0a0a]">PROJECT MEMORY</h1>
              <div className="mt-3 flex items-center gap-2">
                <span className="h-[3px] w-10 rounded-full bg-[#8b7fd4]" />
                <span className="h-[3px] w-5 rounded-full bg-[#e5e5e0]" />
              </div>
              <p className="mb-6 mt-4 max-w-[760px] font-syne text-[15px] leading-7 text-[#888888]">
                Search decisions, changes, client messages, briefs, and source material from one evidence trail.
              </p>
              {isManager && (
                <div className="mb-8 flex gap-3">
                  <motion.button
                    type="button"
                    onClick={() => void handleRebuildBrain()}
                    disabled={rebuildingBrain}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="rounded-xl border border-[#e5e5e0] bg-white px-4 py-2 font-bebas text-[12px] tracking-[0.1em] text-[#333333] transition-colors hover:border-[#8b7fd4] hover:text-[#8b7fd4] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {rebuildingBrain ? "REBUILDING…" : "REBUILD BRAIN"}
                  </motion.button>
                </div>
              )}
            </div>

            <div className="mb-10 flex h-16 items-center gap-4 rounded-[20px] border-[1.5px] border-[rgba(255,255,255,0.9)] bg-[rgba(255,255,255,0.7)] px-6 shadow-[0_4px_24px_rgba(0,0,0,0.06)] backdrop-blur-[20px]">
              <div className="flex-shrink-0 text-[#bbbbbb]">
                <SearchIcon className="h-5 w-5" />
              </div>
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search documents by name, kind, or visibility…"
                className="min-w-0 flex-1 bg-transparent font-syne text-[15px] text-[#333333] outline-none placeholder:text-[#aaaaaa]"
              />
              <span className="rounded-lg border border-[#e5e5e0] bg-[rgba(0,0,0,0.04)] px-[10px] py-1 font-mono text-[12px] text-[#bbbbbb]">
                CMD K
              </span>
            </div>

            <div className="mb-6 flex overflow-x-auto border-b border-[#e5e5e0]">
              {tabOptions.map((tab) => {
                const active = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={[
                      "border-b-2 px-5 py-3 font-bebas text-[12px] tracking-[0.12em] transition-colors",
                      active ? "border-[#8b7fd4] text-[#0a0a0a]" : "border-transparent text-[#888888] hover:text-[#333333]"
                    ].join(" ")}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <p className="mb-4 font-bebas text-[11px] tracking-[0.18em] text-[#888888]">SOURCE DOCUMENTS</p>

            <AnimatePresence mode="popLayout">
              {visibleDocs.length > 0 ? (
                <div>
                  {visibleDocs.map((doc, index) => {
                    const visual = typeVisuals[doc.kind];
                    const isProcessing = doc.parseStatus === "pending" || doc.parseStatus === "processing";
                    const isFailed = doc.parseStatus === "failed";
                    const isPartial = doc.parseStatus === "partial";
                    const roundedClass =
                      visibleDocs.length === 1
                        ? "rounded-[16px]"
                        : index === 0
                          ? "rounded-t-[16px]"
                          : index === visibleDocs.length - 1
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
                          "relative border border-[#e8e8e4] bg-white px-6 py-5 transition-colors",
                          roundedClass,
                          index > 0 ? "-mt-px" : "",
                          !isProcessing ? "cursor-pointer hover:bg-[#fafaf8]" : "cursor-default"
                        ].join(" ")}
                        onClick={() => {
                          if (!isProcessing) navigate(`/projects/${projectId}/docs/${doc.id}/view`);
                        }}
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
                              <p className="min-w-0 truncate font-syne text-[15px] font-semibold text-[#0a0a0a]">
                                {doc.title}
                              </p>
                              {isProcessing ? (
                                <motion.span
                                  className="ml-auto h-1.5 w-1.5 rounded-full bg-[#f59340]"
                                  animate={{ scale: [1, 1.35, 1], opacity: [1, 0.55, 1] }}
                                  transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                                />
                              ) : (
                                <span
                                  className="ml-auto h-1.5 w-1.5 rounded-full"
                                  style={{ background: parseStatusColor(doc.parseStatus) }}
                                />
                              )}
                            </div>

                            <div className="mt-1 flex flex-wrap items-center gap-x-[6px] font-mono text-[12px] text-[#888888]">
                              <span className="uppercase">{doc.kind}</span>
                              <span>·</span>
                              <span>{formatDate(doc.createdAt)}</span>
                              {doc.currentVersion && (
                                <>
                                  <span>·</span>
                                  <span>{formatFileSize(0)}</span>
                                </>
                              )}
                              {doc.visibility === "client" && (
                                <>
                                  <span>·</span>
                                  <span className="text-[#8b7fd4]">CLIENT VISIBLE</span>
                                </>
                              )}
                            </div>

                            {isProcessing && (
                              <p className="mt-2 font-syne text-[13px] text-[#aaaaaa]">Processing document…</p>
                            )}
                            {isFailed && (
                              <div className="mt-2 flex items-center gap-3">
                                <p className="font-syne text-[13px] text-[#e05555]">Processing failed.</p>
                                {isManager && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      void handleReprocess(doc);
                                    }}
                                    disabled={reprocessingIds.has(doc.id)}
                                    className="font-bebas text-[11px] tracking-[0.1em] text-[#8b7fd4] underline disabled:opacity-50"
                                  >
                                    {reprocessingIds.has(doc.id) ? "REPROCESSING…" : "REPROCESS"}
                                  </button>
                                )}
                              </div>
                            )}
                            {isPartial && (
                              <div className="mt-2 flex items-center gap-3">
                                <p className="font-syne text-[13px] text-[#f59340]">Partially processed.</p>
                                {isManager && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      void handleReprocess(doc);
                                    }}
                                    disabled={reprocessingIds.has(doc.id)}
                                    className="font-bebas text-[11px] tracking-[0.1em] text-[#8b7fd4] underline disabled:opacity-50"
                                  >
                                    {reprocessingIds.has(doc.id) ? "REPROCESSING…" : "REPROCESS"}
                                  </button>
                                )}
                              </div>
                            )}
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
                  className="rounded-[16px] border border-[#e8e8e4] bg-white px-6 py-8"
                >
                  <p className="font-bebas text-[16px] tracking-[0.08em] text-[#0a0a0a]">NO DOCUMENTS FOUND</p>
                  <p className="mt-2 font-syne text-[13px] text-[#888888]">Try a different query or switch tabs.</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {isManager && (
        <motion.button
          type="button"
          onClick={() => setIsUploadOpen(true)}
          whileHover={{ scale: 1.04, backgroundColor: "#111827" }}
          whileTap={{ scale: 0.98 }}
          className="fixed bottom-8 z-20 inline-flex items-center gap-2 rounded-full bg-[#0a0a0a] px-6 py-[14px] font-bebas text-[14px] tracking-[0.08em] text-white shadow-[0_8px_32px_rgba(0,0,0,0.2)]"
          style={{ right: "340px" }}
        >
          <UploadIcon className="h-4 w-4" />
          UPLOAD
        </motion.button>
      )}

      <AnimatePresence>
        {isUploadOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeUploadModal}
            className="fixed inset-0 z-30 flex items-center justify-center bg-[rgba(0,0,0,0.4)] backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[420px] rounded-2xl bg-white p-8 shadow-[0_24px_80px_rgba(0,0,0,0.2)]"
            >
              <p className="font-bebas text-[20px] tracking-[0.06em] text-[#0a0a0a]">UPLOAD DOCUMENT</p>
              <p className="mb-5 mt-2 font-syne text-[13px] text-[#888888]">Add a new file to the project docs library.</p>

              <div
                role="presentation"
                onDragOver={(e) => { e.preventDefault(); setIsDropActive(true); }}
                onDragLeave={() => setIsDropActive(false)}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
                className="cursor-pointer rounded-2xl border-2 border-dashed bg-[#fafaf8] px-6 py-8 text-center transition-colors"
                style={{
                  borderColor: isDropActive ? "#111827" : "#e5e5e0",
                  background: isDropActive ? "rgba(17,24,39,0.04)" : "#fafaf8"
                }}
              >
                <div className="flex justify-center text-[#cccccc]">
                  <UploadCloudIcon className="h-8 w-8" />
                </div>

                {selectedFile ? (
                  <>
                    <p className="mt-3 font-syne text-[14px] font-semibold text-[#0a0a0a]">{selectedFile.name}</p>
                    <p className="mt-1 font-mono text-[11px] text-[#bbbbbb]">{formatFileSize(selectedFile.size)}</p>
                  </>
                ) : (
                  <>
                    <p className="mt-2 font-syne text-[14px] text-[#888888]">Drop files here</p>
                    <p className="mt-1 font-syne text-[12px] text-[#111827] underline">or click to browse</p>
                    <p className="mt-2 font-mono text-[11px] text-[#bbbbbb]">PDF · DOCX · TXT · MP3 · MP4 · PNG · JPG</p>
                  </>
                )}

                <input
                  ref={inputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.mp3,.mp4,.png,.jpg,.jpeg"
                  className="hidden"
                  onChange={handleInputChange}
                />
              </div>

              <div className="mt-5">
                <p className="mb-2 font-bebas text-[10px] tracking-[0.16em] text-[#999999]">DOCUMENT TYPE</p>
                <div className="grid grid-cols-4 gap-2">
                  {kindUploadOptions.map((opt) => {
                    const active = selectedKind === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedKind(opt.id)}
                        className={[
                          "rounded-xl border px-3 py-3 text-center font-bebas text-[11px] tracking-[0.1em] transition-colors",
                          active
                            ? "border-[#111827] bg-[rgba(17,24,39,0.06)] text-[#0a0a0a]"
                            : "border-[#e5e5e0] bg-white text-[#666666] hover:border-[#111827]"
                        ].join(" ")}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {uploadError && (
                <p className="mt-3 font-syne text-[13px] text-[#e05555]">{uploadError}</p>
              )}

              <div className="mt-6 flex justify-end gap-3">
                <button type="button" onClick={closeUploadModal} className="font-syne text-[13px] text-[#888888]">
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!selectedFile || !selectedKind || isUploading}
                  onClick={() => void handleUpload()}
                  className="rounded-xl bg-[#0a0a0a] px-5 py-2.5 font-bebas text-[13px] tracking-[0.08em] text-white transition-colors hover:bg-[#111827] disabled:cursor-not-allowed disabled:bg-[#cfcfcb]"
                >
                  {isUploading ? "UPLOADING…" : "UPLOAD"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
