import { useEffect, useRef, useState } from 'react';
import { Download, FileText, X } from 'lucide-react';
import { chatMediaKind } from '../../../../../shared/chat-media';
import { apiJson } from '../../lib/api';
import { attachmentUrl, chatPath } from './media';
import type { ChatAttachment } from './store';
import { ChatSticker } from './ChatSticker';

export function ChatAttachmentView({ scope, conversationId, attachment }: { scope: string; conversationId: string; attachment: ChatAttachment }) {
  if (attachment.stickerId) return <ChatSticker id={attachment.stickerId} />;
  return <UploadedAttachmentView scope={scope} conversationId={conversationId} attachment={attachment} />;
}

function UploadedAttachmentView({ scope, conversationId, attachment }: { scope: string; conversationId: string; attachment: ChatAttachment }) {
  const [url, setUrl] = useState(''); const [error, setError] = useState(''); const [text, setText] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const kind = chatMediaKind(attachment.mime ?? attachment.dataUrl?.split(';')[0].slice(5) ?? '');
  useEffect(() => {
    let alive = true; let loaded = '';
    setUrl(''); setError(''); setText(null);
    attachmentUrl(scope, conversationId, attachment).then((value) => { loaded = value; if (alive) setUrl(value); else if (value.startsWith('blob:')) URL.revokeObjectURL(value); }).catch((caught) => { if (alive) setError((caught as Error).message); });
    return () => { alive = false; if (loaded.startsWith('blob:')) URL.revokeObjectURL(loaded); };
  }, [scope, conversationId, attachment.id, attachment.dataUrl]);
  async function open() {
    dialog.current?.showModal();
    if (kind === 'document' && attachment.id && /\.(docx|txt|md|csv)$/i.test(attachment.name) && text === null) {
      try { const result = await apiJson<{ text: string }>(`${chatPath(scope, conversationId)}/attachments/${attachment.id}/preview`); setText(result.text || 'This document has no text.'); }
      catch (caught) { setText((caught as Error).message); }
    }
  }
  const media = kind === 'image' ? <button type="button" onClick={() => void open()} aria-label={`Preview ${attachment.name}`}><img src={url} alt={attachment.name} loading="lazy" /></button> : kind === 'video' ? <video src={url} controls preload="metadata" /> : kind === 'audio' ? <audio src={url} controls preload="metadata" /> : null;
  return <div className="pg-media-attachment">{url && media}<div className="pg-media-file"><button type="button" onClick={() => void open()} disabled={!url}><FileText size={18} /><span>{attachment.name}<small>{(attachment.size / 1024).toFixed(0)} KB</small></span></button>{url && <a href={url} download={attachment.name} target="_blank" rel="noreferrer" aria-label={`Download ${attachment.name}`}><Download size={16} /></a>}</div>{!url && <small>{error || 'Loading attachment…'}</small>}
    <dialog ref={dialog} className="hq-dialog pg-media-dialog" aria-label={`Preview ${attachment.name}`}><div className="pg-media-dialog-content"><header><h2>{attachment.name}</h2><button className="pg-icon-button" aria-label="Close file preview" onClick={() => dialog.current?.close()}><X size={18} /></button></header><div className="pg-media-full-preview">{kind === 'image' ? <img src={url} alt={attachment.name} /> : kind === 'video' ? <video src={url} controls /> : kind === 'audio' ? <audio src={url} controls /> : kind === 'pdf' ? <iframe src={url} title={attachment.name} /> : <pre>{text ?? (/\.(docx|txt|md|csv)$/i.test(attachment.name) ? 'Loading preview…' : 'Download this file to open it in its application.')}</pre>}</div><footer><a className="hq-button" href={url} download={attachment.name} target="_blank" rel="noreferrer"><Download size={15} />Download</a></footer></div></dialog>
  </div>;
}
