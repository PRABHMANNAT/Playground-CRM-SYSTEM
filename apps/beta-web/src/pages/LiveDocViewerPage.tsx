import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getDocViewer } from "../lib/api";
import type { DocViewerPayload } from "../lib/types";
import { useWorkspaceStore } from "../store/workspaceStore";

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
    const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    target?.scrollIntoView({ block: "start" });
  }, [payload]);

  return (
    <section className="h-full overflow-y-auto bg-bg px-10 py-10">
      <div className="mx-auto max-w-[840px]">
        <p className="font-mono text-[11px] tracking-[0.18em] text-[#B8543D]">PROJECT MEMORY</p>
        <h1 className="mt-3 font-sans text-[38px] font-light leading-tight text-[#1A1612]">
          {payload?.title ?? "Uploaded document"}
        </h1>
        <p className="mt-2 font-sans text-[13px] text-[#78716C]">
          Source document view. Socrates citations open back to these uploaded project memory sections.
        </p>
        {error ? (
          <p className="mt-4 rounded-xl border border-[#9E3B2E]/20 bg-white px-4 py-3 font-sans text-[13px] text-[#9E3B2E]">
            {error}
          </p>
        ) : null}

        <div className="mt-8 rounded-[16px] border border-[rgba(26,22,18,0.08)] bg-white px-8 py-8">
          {payload?.sections?.length ? (
            <div className="space-y-5">
              {payload.sections.map((section) => (
                <article id={section.anchorId} key={section.id} className="scroll-mt-8">
                  {section.type === "heading" ? (
                    <h2 className="font-sans text-[22px] font-medium text-[#1A1612]">{section.content}</h2>
                  ) : (
                    <p className="font-sans text-[14px] leading-7 text-[#5A5450]">{section.content}</p>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <p className="font-sans text-[14px] leading-7 text-[#78716C]">
              This document is still processing or has no extracted text yet.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
