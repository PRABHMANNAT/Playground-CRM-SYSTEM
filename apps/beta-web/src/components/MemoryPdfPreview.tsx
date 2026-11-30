import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, LoaderCircle, Minus, Plus } from 'lucide-react';
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { getDocFileBlob } from '../lib/api';

GlobalWorkerOptions.workerSrc = workerUrl;
export default function MemoryPdfPreview({ projectId, docId, title }: { projectId: string; docId: string; title: string }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [width, setWidth] = useState(600);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let alive = true; let task: ReturnType<typeof getDocument> | undefined;
    setError(''); setBusy(true); setPdf(null); setPage(1);
    void getDocFileBlob(projectId, docId).then(async (blob) => {
      if (!alive) return;
      task = getDocument({ data: new Uint8Array(await blob.arrayBuffer()), useSystemFonts: true, cMapUrl: '/pdfjs/cmaps/', cMapPacked: true, standardFontDataUrl: '/pdfjs/standard_fonts/', wasmUrl: '/pdfjs/wasm/', iccUrl: '/pdfjs/iccs/' });
      const document = await task.promise;
      if (document.numPages > 200) throw new Error('This PDF exceeds the 200-page preview limit. Download the original to open it.');
      if (alive) setPdf(document);
    }).catch((e: Error) => { if (alive) { setError(e.message); setBusy(false); } });
    return () => { alive = false; void task?.destroy(); };
  }, [projectId, docId]);
  useEffect(() => {
    if (!surface.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(200, entry.contentRect.width - 40)));
    observer.observe(surface.current); return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!pdf || !canvas.current) return;
    let alive = true; let render: ReturnType<Awaited<ReturnType<PDFDocumentProxy['getPage']>>['render']> | undefined;
    setBusy(true); setError('');
    void pdf.getPage(page).then(async (sheet) => {
      if (!alive || !canvas.current) return;
      const base = sheet.getViewport({ scale: 1 });
      const scale = Math.min(width / base.width, 1.5) * zoom;
      const viewport = sheet.getViewport({ scale });
      const density = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(12_000_000 / (viewport.width * viewport.height)));
      const target = canvas.current;
      target.width = Math.floor(viewport.width * density); target.height = Math.floor(viewport.height * density);
      target.style.width = `${Math.floor(viewport.width)}px`; target.style.height = `${Math.floor(viewport.height)}px`;
      render = sheet.render({ canvas: target, viewport, transform: density === 1 ? undefined : [density, 0, 0, density, 0, 0] });
      await render.promise;
      if (alive) setBusy(false);
    }).catch((e: Error) => { if (alive) { setError(e.message); setBusy(false); } });
    return () => { alive = false; render?.cancel(); };
  }, [pdf, page, width, zoom]);
  return <div className="pg-memory-pdf">
    <div className="pg-memory-pdf-toolbar"><button type="button" className="pg-memory-icon-button" aria-label="Previous PDF page" disabled={!pdf || page === 1} onClick={() => setPage((n) => n - 1)}><ChevronLeft size={18} /></button><span aria-live="polite">{pdf ? `${page} / ${pdf.numPages}` : 'PDF'}</span><button type="button" className="pg-memory-icon-button" aria-label="Next PDF page" disabled={!pdf || page === pdf.numPages} onClick={() => setPage((n) => n + 1)}><ChevronRight size={18} /></button><div className="pg-memory-pdf-toolbar-spacer" /><button type="button" className="pg-memory-icon-button" aria-label="Zoom out" disabled={zoom <= 0.5} onClick={() => setZoom((n) => Math.max(0.5, n - 0.25))}><Minus size={16} /></button><span>{Math.round(zoom * 100)}%</span><button type="button" className="pg-memory-icon-button" aria-label="Zoom in" disabled={zoom >= 2.5} onClick={() => setZoom((n) => Math.min(2.5, n + 0.25))}><Plus size={16} /></button></div>
    <div className="pg-memory-pdf-surface" ref={surface}>{busy && <p className="pg-memory-pdf-loading" role="status"><LoaderCircle className="pg-memory-spin" size={20} />Rendering PDF…</p>}{error && <p role="alert" className="hq-error">{error}</p>}<canvas ref={canvas} role="img" aria-label={`${title}, page ${page}`} style={{ visibility: busy || error ? 'hidden' : 'visible' }} /></div>
  </div>;
}
