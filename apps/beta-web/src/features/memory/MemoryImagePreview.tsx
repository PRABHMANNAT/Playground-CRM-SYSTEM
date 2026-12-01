import { useEffect, useState } from 'react';
import { getDocFileBlob } from '../../lib/api';

type MemoryImageSource = { url: string } | { projectId: string; docId: string };

export function MemoryImagePreview({ source, title, className = 'pg-memory-uploaded-image' }: { source: MemoryImageSource; title: string; className?: string }) {
  const [fileUrl, setFileUrl] = useState('');
  const [error, setError] = useState('');
  const publicUrl = 'url' in source ? source.url : '';
  const projectId = 'projectId' in source ? source.projectId : '';
  const docId = 'docId' in source ? source.docId : '';

  useEffect(() => {
    if (!projectId || !docId) return;
    let active = true;
    let objectUrl = '';
    void getDocFileBlob(projectId, docId).then((blob) => {
      if (!active) return;
      objectUrl = URL.createObjectURL(blob);
      setFileUrl(objectUrl);
    }).catch((failure: Error) => { if (active) setError(failure.message); });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [projectId, docId]);

  const url = publicUrl || fileUrl;
  return <div className={className}>
    {url && !error ? <img src={url} alt={title} onError={() => setError('This image could not be displayed.')} />
      : <p role={error ? 'alert' : 'status'}>{error || 'Loading image…'}</p>}
  </div>;
}
