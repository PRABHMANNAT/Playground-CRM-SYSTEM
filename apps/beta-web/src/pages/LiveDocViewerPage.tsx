import { useCompany } from "../features/company/CompanyContext";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { useAddSelectionToChat } from "../hooks/useAddSelectionToChat";
import { getDocViewer } from "../lib/api";
import type { DocSection, DocViewerPayload } from "../lib/types";
import { useWorkspaceStore } from "../store/workspaceStore";

function sectionId(section: DocSection) {
  return section.sectionId ?? section.id ?? section.anchorId;
}

function sectionText(section: DocSection) {
  return (section.text ?? section.content ?? "").trim();
}

function sectionTitle(section: DocSection) {
  if (section.headingPath?.length) {
    return section.headingPath.join(" / ");
  }
  if (section.type === "heading") {
    return sectionText(section);
  }
  return section.citationLabel ?? "Document section";
}

function versionStatus(payload: DocViewerPayload | null): string | null {
  const version = payload?.version;
  if (!version) {
    return null;
  }
  if (typeof version === "string") {
    return version;
  }
  return version.status;
}

export function LiveDocViewerPage() {
  const { preview, documents } = useCompany();
  const { docId = "" } = useParams();
  const location = useLocation();
  const projectId = useWorkspaceStore((state) => state.activeProjectId);
  const selectionChat = useAddSelectionToChat();
  const [payload, setPayload] = useState<DocViewerPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"text" | "pdf">("text");

  useEffect(() => {
    let cancelled = false;
    if (!projectId) return;
    const sample = preview ? documents.find((doc) => doc.id === docId) : undefined;
    if (sample) {
      setPayload({ id: sample.id, title: sample.name, version: "Illustrative preview", sections: [
        { anchorId: "preview", type: "paragraph", text: sample.excerpt },
        { anchorId: "preview-source", type: "paragraph", text: "This is an illustrative company source, not an uploaded original document. Connect your workspace to view real evidence." },
      ] }); setError(null);
      return;
    }
    void getDocViewer(projectId, docId)
      .then((nextPayload) => {
        if (!cancelled) {
          setPayload(nextPayload);
          setError(null);
        }
      })
      .catch((caught) => {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "Could not open document.");
      });
    return () => {
      cancelled = true;
    };
  }, [docId, projectId, preview, documents]);

  useEffect(() => {
    if (!payload || !location.hash) return;
    window.setTimeout(() => {
      const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      target?.scrollIntoView({ block: "start", behavior: "smooth" });
    }, 50);
  }, [location.hash, payload]);

  const title = payload?.document?.title ?? payload?.title ?? "Uploaded document";
  const status = versionStatus(payload);
  const sections = payload?.sections ?? [];
  const hasExtractedText = sections.some((section) => sectionText(section).length > 0);
  const activeAnchor = location.hash ? decodeURIComponent(location.hash.slice(1)) : null;
  const isPdf = useMemo(() => {
    const version = payload?.version;
    return typeof version !== "string" && version?.mimeType === "application/pdf";
  }, [payload]);

  return (
    <section
      className="h-full overflow-y-auto bg-bg px-8 py-10"
      onMouseUp={selectionChat.captureSelection}
      onKeyUp={selectionChat.captureSelection}
      onBlur={selectionChat.clearSelectionBubble}
    >
      {selectionChat.bubbleElement}
      <div className="mx-auto max-w-[980px]">
        <p className="font-mono text-[12px] tracking-[0.18em] text-[var(--terracotta)]">PROJECT MEMORY</p>
        <h1 className="mt-3 font-sans text-[40px] font-light leading-tight text-[#1A1612]">
          {title}
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-3 font-sans text-[14px] text-[#78716C]">
          <span>Source document view. Socrates citations open back to these uploaded project memory sections.</span>
          {status ? (
            <span className="rounded-full border border-[rgba(26,22,18,0.08)] bg-white px-3 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
              {status}
            </span>
          ) : null}
        </div>
        {isPdf ? (
          <div className="mt-6 inline-flex rounded-full border border-[rgba(26,22,18,0.08)] bg-white p-1">
            {([
              { id: "text" as const, label: "Extracted text" },
              { id: "pdf" as const, label: "PDF preview" }
            ] as const).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setViewMode(option.id)}
                className={[
                  "rounded-full px-4 py-2 font-sans text-[13px] transition-colors",
                  viewMode === option.id ? "bg-[#1A1612] text-white" : "text-[var(--text-muted)] hover:bg-[var(--bg-page)]"
                ].join(" ")}
              >
                {option.label}
              </button>
            ))}
          </div>
        ) : null}
        {error ? (
          <p className="mt-4 rounded-xl border border-[#9E3B2E]/20 bg-white px-4 py-3 font-sans text-[14px] text-[#9E3B2E]">
            {error}
          </p>
        ) : null}

        <div className="mt-8 rounded-[16px] border border-[rgba(26,22,18,0.08)] bg-white">
          {viewMode === "pdf" && isPdf ? (
            sections.length && hasExtractedText ? (
              <PdfStylePreview sections={sections} activeAnchor={activeAnchor} />
            ) : (
              <EmptyDocumentState loaded={Boolean(payload)} />
            )
          ) : sections.length && hasExtractedText ? (
            <div className="divide-y divide-[rgba(26,22,18,0.08)]">
              {sections.map((section) => {
                const text = sectionText(section);
                if (!text) return null;
                return (
                <article
                  id={section.anchorId}
                  key={sectionId(section)}
                  className={[
                    "scroll-mt-10 px-8 py-7 transition-colors target:bg-[#FFF7F2]",
                    activeAnchor === section.anchorId
                      ? "bg-[#FFF7F2] outline outline-2 outline-[var(--terracotta)]/40"
                      : ""
                  ].join(" ")}
                >
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    {section.pageNumber ? (
                      <span className="rounded-full bg-[#F4EFEA] px-2.5 py-1 font-mono text-[11px] text-[#78716C]">
                        Page {section.pageNumber}
                      </span>
                    ) : null}
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--terracotta)]">
                      {sectionTitle(section)}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap font-sans text-[16px] leading-8 text-[#3D3834]">{text}</p>
                </article>
                );
              })}
            </div>
          ) : (
            <EmptyDocumentState loaded={Boolean(payload)} />
          )}
        </div>
      </div>
    </section>
  );
}

function EmptyDocumentState({ loaded }: { loaded: boolean }) {
  return (
    <div className="px-8 py-8">
      <p className="font-sans text-[15px] leading-7 text-[#78716C]">
        {loaded
          ? "This document is still processing or has no extracted text yet."
          : "Loading the parsed document text..."}
      </p>
    </div>
  );
}

function PdfStylePreview({ sections, activeAnchor }: { sections: DocSection[]; activeAnchor: string | null }) {
  const pages = new Map<string, DocSection[]>();
  for (const section of sections) {
    if (!sectionText(section)) continue;
    const pageKey = section.pageNumber ? String(section.pageNumber) : "Document";
    pages.set(pageKey, [...(pages.get(pageKey) ?? []), section]);
  }

  return (
    <div className="space-y-8 bg-[#EDE8E2] px-5 py-8 md:px-10">
      {Array.from(pages.entries()).map(([pageLabel, pageSections], pageIndex) => (
        <article
          key={pageLabel}
          className="mx-auto min-h-[820px] max-w-[760px] rounded-sm bg-white px-12 py-12 shadow-[0_16px_45px_rgba(26,22,18,0.16)]"
        >
          <div className="mb-8 flex items-center justify-between border-b border-[rgba(26,22,18,0.08)] pb-3">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--terracotta)]">
              {pageLabel === "Document" ? `Page ${pageIndex + 1}` : `Page ${pageLabel}`}
            </span>
            <span className="font-mono text-[11px] text-[#B8AEA7]">Project memory preview</span>
          </div>
          <div className="space-y-7">
            {pageSections.map((section) => {
              const text = sectionText(section);
              return (
                <section
                  id={section.anchorId}
                  key={sectionId(section)}
                  className={[
                    "scroll-mt-10 rounded-md px-2 py-1 transition-colors target:bg-[#FFF7F2]",
                    activeAnchor === section.anchorId ? "bg-[#FFF7F2] outline outline-2 outline-[var(--terracotta)]/40" : ""
                  ].join(" ")}
                >
                  <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--terracotta)]">
                    {sectionTitle(section)}
                  </p>
                  <p className="whitespace-pre-wrap font-serif text-[17px] leading-8 text-[#201B17]">{text}</p>
                </section>
              );
            })}
          </div>
        </article>
      ))}
    </div>
  );
}
