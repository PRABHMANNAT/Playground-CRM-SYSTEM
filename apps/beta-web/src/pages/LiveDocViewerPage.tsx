import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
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
  const { docId = "" } = useParams();
  const projectId = useWorkspaceStore((state) => state.activeProjectId);
  const [payload, setPayload] = useState<DocViewerPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!projectId) return;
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
  }, [docId, projectId]);

  useEffect(() => {
    if (!payload || !window.location.hash) return;
    window.setTimeout(() => {
      const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
      target?.scrollIntoView({ block: "start", behavior: "smooth" });
    }, 50);
  }, [payload]);

  const title = payload?.document?.title ?? payload?.title ?? "Uploaded document";
  const status = versionStatus(payload);
  const sections = payload?.sections ?? [];
  const hasExtractedText = sections.some((section) => sectionText(section).length > 0);

  return (
    <section className="h-full overflow-y-auto bg-bg px-8 py-10">
      <div className="mx-auto max-w-[980px]">
        <p className="font-mono text-[11px] tracking-[0.18em] text-[#B8543D]">PROJECT MEMORY</p>
        <h1 className="mt-3 font-sans text-[38px] font-light leading-tight text-[#1A1612]">
          {title}
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-3 font-sans text-[13px] text-[#78716C]">
          <span>Source document view. Socrates citations open back to these uploaded project memory sections.</span>
          {status ? (
            <span className="rounded-full border border-[rgba(26,22,18,0.08)] bg-white px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#5A5450]">
              {status}
            </span>
          ) : null}
        </div>
        {error ? (
          <p className="mt-4 rounded-xl border border-[#9E3B2E]/20 bg-white px-4 py-3 font-sans text-[13px] text-[#9E3B2E]">
            {error}
          </p>
        ) : null}

        <div className="mt-8 rounded-[16px] border border-[rgba(26,22,18,0.08)] bg-white">
          {sections.length && hasExtractedText ? (
            <div className="divide-y divide-[rgba(26,22,18,0.08)]">
              {sections.map((section) => {
                const text = sectionText(section);
                if (!text) return null;
                return (
                <article
                  id={section.anchorId}
                  key={sectionId(section)}
                  className="scroll-mt-10 px-8 py-7 transition-colors target:bg-[#FFF7F2]"
                >
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    {section.pageNumber ? (
                      <span className="rounded-full bg-[#F4EFEA] px-2.5 py-1 font-mono text-[10px] text-[#78716C]">
                        Page {section.pageNumber}
                      </span>
                    ) : null}
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#B8543D]">
                      {sectionTitle(section)}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap font-sans text-[15px] leading-8 text-[#3D3834]">{text}</p>
                </article>
                );
              })}
            </div>
          ) : (
            <div className="px-8 py-8">
              <p className="font-sans text-[14px] leading-7 text-[#78716C]">
                {payload
                  ? "This document is still processing or has no extracted text yet."
                  : "Loading the parsed document text..."}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
