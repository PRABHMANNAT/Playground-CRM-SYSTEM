import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownToLine, ArrowUpRight, ImageIcon, Maximize2, X } from 'lucide-react';
import { memoryExtension } from '../../../../../shared/document-files';
import { MEMORY_ASSETS } from '../../../../../shared/memory-library';
import { useCompany } from '../company/CompanyContext';
import { MemoryImagePreview } from '../memory/MemoryImagePreview';
import { memoryLibraryApi } from '../memory/library';

type ImageItem = { id: string; title: string; format: string } & (
  { url: string; fileName: string; logo: boolean; dark?: boolean } | { docId: string }
);

export function OverviewImages() {
  const { documents, projectId, preview } = useCompany();
  const [library, setLibrary] = useState<{ projectId: string; assets: typeof MEMORY_ASSETS }>();
  const [selected, setSelected] = useState<ImageItem | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!projectId || preview) return;
    const controller = new AbortController();
    void memoryLibraryApi.list(projectId, controller.signal).then(({ assets }) => {
      if (!controller.signal.aborted) setLibrary({ projectId, assets });
    }).catch(() => { /* The bundled images remain available when Memory cannot be reached. */ });
    return () => controller.abort();
  }, [projectId, preview]);

  useEffect(() => {
    if (selected) dialog.current?.showModal();
  }, [selected]);

  const assets = library?.projectId === projectId ? library.assets : MEMORY_ASSETS;
  const uploaded = preview ? [] : documents.filter((doc) => doc.mimeType?.startsWith('image/'));
  const recent: ImageItem[] = [
    ...uploaded.map((doc) => ({ id: doc.id, docId: doc.id, title: doc.name, format: memoryExtension(doc.mimeType!).toUpperCase() })),
    ...assets.flatMap((asset) => asset.url ? [{
      id: asset.id, title: asset.name, format: asset.fileName.split('.').pop()!.toUpperCase(), url: asset.url,
      fileName: asset.fileName, logo: asset.kind === 'logo', dark: asset.darkPreview,
    }] : []),
  ].slice(0, 3);

  return <section className="pg-overview-images" aria-label="Recent images">
    <h3>Images</h3>
    <div className="pg-overview-image-grid">
      {recent.map((image) => <button type="button" key={image.id} aria-label={`Preview ${image.title}`} onClick={() => setSelected(image)}>
        <span className={`pg-overview-image-tile ${'url' in image && image.logo ? 'is-logo' : ''} ${'url' in image && image.dark ? 'is-dark' : ''}`}>
          {'url' in image ? <img src={image.url} alt="" loading="lazy" /> : <ImageIcon size={23} aria-hidden="true" />}
          <Maximize2 size={13} className="pg-overview-image-expand" aria-hidden="true" />
        </span>
        <strong title={image.title}>{image.title}</strong>
        <span className="pg-overview-image-format">{image.format}</span>
      </button>)}
    </div>
    {selected && <dialog ref={dialog} className="hq-dialog pg-overview-image-dialog" aria-labelledby="overview-image-title" onClose={() => setSelected(null)}>
      <header><div><h2 id="overview-image-title">{selected.title}</h2><span>{selected.format}</span></div>
        <button type="button" className="hq-icon-button" aria-label="Close image preview" onClick={() => dialog.current?.close()}><X size={19} /></button>
      </header>
      <MemoryImagePreview title={selected.title} source={'url' in selected ? { url: selected.url } : { projectId, docId: selected.docId }}
        className={`pg-overview-image-preview ${'url' in selected && selected.dark ? 'is-dark' : ''}`} />
      <footer>{'url' in selected
        ? <a className="hq-button" href={selected.url} download={selected.fileName}><ArrowDownToLine size={15} />Download</a>
        : <Link className="hq-button" to={`/memory/docs/${selected.docId}/view`} onClick={() => dialog.current?.close()}>Open in Memory<ArrowUpRight size={15} /></Link>}
      </footer>
    </dialog>}
  </section>;
}
