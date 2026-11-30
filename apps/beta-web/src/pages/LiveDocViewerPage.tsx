import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowDownToLine, ArrowLeft, FileText, LoaderCircle, ScanEye } from "lucide-react";
import { useCompany } from "../features/company/CompanyContext";
import { useAddSelectionToChat } from "../hooks/useAddSelectionToChat";
import { getDocFileBlob, getDocPreview, getDocViewer } from "../lib/api";
import type { DocSection, DocViewerPayload } from "../lib/types";
import { memoryExtension } from "../../../../shared/document-files";
import "../styles/memory.css";

const sectionText = (section: DocSection) => (section.text ?? section.content ?? "").trim();
const PdfPreview = lazy(() => import('../components/MemoryPdfPreview'));
function ImagePreview({ projectId, docId, title }: { projectId: string; docId: string; title: string }) {
  const [url, setUrl] = useState(''); const [error, setError] = useState('');
  useEffect(() => {
    let alive = true; let objectUrl = '';
    void getDocFileBlob(projectId, docId).then((blob) => { if (alive) { objectUrl = URL.createObjectURL(blob); setUrl(objectUrl); } }).catch((failure: Error) => { if (alive) setError(failure.message); });
    return () => { alive = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [projectId, docId]);
  return <div className="pg-memory-uploaded-image">{url ? <img src={url} alt={title} /> : <p role={error ? 'alert' : 'status'}>{error || 'Loading image…'}</p>}</div>;
}
function OriginalPreview({ projectId, docId, mime, title }: { projectId: string; docId: string; mime: string; title: string }) {
  const [html, setHtml] = useState("");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const pdf = mime === "application/pdf";
  const image = mime.startsWith('image/');
  useEffect(() => {
    let alive = true;
    setHtml(""); setError("");
    if (pdf || image) return;
    const load = async () => {
      try {
        const data = await getDocPreview(projectId, docId); if (alive) setHtml(data.html);
      } catch (e) { if (alive) setError(e instanceof Error ? e.message : "Could not load preview."); }
    };
    void load();
    return () => { alive = false; };
  }, [projectId, docId, pdf, image, attempt]);
  if (image) return <ImagePreview projectId={projectId} docId={docId} title={title} />;
  if (pdf) return <Suspense fallback={<div className="pg-memory-preview-loading" role="status">Loading PDF viewer...</div>}><PdfPreview projectId={projectId} docId={docId} title={title} /></Suspense>;
  if (error) return <div className="pg-memory-preview-loading"><FileText size={28} /><p role="alert">{error}</p><button className="hq-button" type="button" onClick={() => setAttempt((n) => n + 1)}>Try again</button></div>;
  if (!html) return <div className="pg-memory-preview-loading" role="status"><LoaderCircle className="pg-memory-spin" size={25} /><p>Preparing preview…</p></div>;
  return <iframe className="pg-memory-preview-frame" title={`${title} document preview`} sandbox="" referrerPolicy="no-referrer" srcDoc={html} />;
}
export function LiveDocViewerPage() {
  const { projectId, preview, documents } = useCompany();
  const { docId = "" } = useParams();
  const location = useLocation();
  const selectionChat = useAddSelectionToChat();
  const [payload, setPayload] = useState<DocViewerPayload | null>(null);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [view, setView] = useState<"preview" | "text">(location.hash || preview ? "text" : "preview");
  useEffect(() => {
    let alive = true;
    setPayload(null); setError(""); setView(location.hash || preview ? "text" : "preview");
    if (!projectId) return;
    const sample = preview ? documents.find((doc) => doc.id === docId) : undefined;
    if (sample) { setPayload({ id: sample.id, title: sample.name, version: "Demo document", sections: [{ anchorId: "preview", type: "paragraph", text: sample.excerpt }] }); return; }
    void getDocViewer(projectId, docId).then((data) => { if (alive) setPayload(data); }).catch((e: Error) => { if (alive) setError(e.message); });
    return () => { alive = false; };
  }, [docId, projectId, preview, documents]);
  useEffect(() => { if (location.hash) setView("text"); }, [location.hash]);
  useEffect(() => {
    if (!payload || !location.hash || view !== "text") return;
    const timer = setTimeout(() => { try { document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); } catch { /* Ignore a malformed anchor. */ } }, 50);
    return () => clearTimeout(timer);
  }, [payload, location.hash, view]);
  const version = payload?.version;
  const mime = typeof version === "object" ? version.mimeType ?? "" : "";
  const title = payload?.document?.title ?? payload?.title ?? "Document";
  async function download() {
    if (preview || downloading) return;
    setDownloading(true); setError("");
    try { const blob = await getDocFileBlob(projectId, docId); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `${title}.${memoryExtension(mime)}`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
    catch (e) { setError((e as Error).message); } finally { setDownloading(false); }
  }
  return <section className="pg-memory-viewer" onMouseUp={selectionChat.captureSelection} onKeyUp={selectionChat.captureSelection} onBlur={selectionChat.clearSelectionBubble}>
    {selectionChat.bubbleElement}
    <header className="pg-memory-viewer-header"><Link className="pg-memory-icon-button" to="/memory?panel=memory" aria-label="Back to Memory"><ArrowLeft size={20} /></Link><div><h1>{title}</h1>{typeof version === "object" && version.status !== "ready" && <p className="hq-metadata">{version.status === "failed" ? "Text indexing failed" : "Text indexing in progress"}</p>}</div><button className="hq-button" type="button" disabled={preview || downloading || !payload} onClick={() => void download()}>{downloading ? <LoaderCircle className="pg-memory-spin" size={16} /> : <ArrowDownToLine size={16} />}<span>Download</span></button></header>
    <div className="pg-memory-viewer-toolbar"><div className="pg-memory-filters">{([{ id: "preview", label: "Preview", Icon: ScanEye }, { id: "text", label: mime.startsWith("image/") ? "Details" : "Source text", Icon: FileText }] as const).map(({ id, label, Icon }) => <button key={id} type="button" disabled={preview && id === "preview"} aria-pressed={view === id} onClick={() => setView(id)}><Icon size={16} />{label}</button>)}</div>{mime && <span className="pg-memory-format">{memoryExtension(mime).toUpperCase()}</span>}</div>
    {error && <p className="hq-error" role="alert">{error}</p>}
    <div className="pg-memory-viewer-content">{!payload ? <div className="pg-memory-preview-loading" role="status">{error ? "Document unavailable" : <><LoaderCircle className="pg-memory-spin" size={24} />Loading document…</>}</div> : view === "preview" && !preview ? <OriginalPreview key={`${projectId}:${docId}`} projectId={projectId} docId={docId} mime={mime} title={title} /> : <div className="pg-memory-source-text">{payload.sections?.some((section) => sectionText(section)) ? payload.sections.map((section) => sectionText(section) && <article id={section.anchorId} key={section.sectionId ?? section.id ?? section.anchorId}><h2>{section.headingPath?.join(" / ") || section.citationLabel || "Document section"}</h2><p>{sectionText(section)}</p></article>) : <p className="hq-muted">No extracted text yet. You can still open the preview or download the original.</p>}</div>}</div>
  </section>;
}
