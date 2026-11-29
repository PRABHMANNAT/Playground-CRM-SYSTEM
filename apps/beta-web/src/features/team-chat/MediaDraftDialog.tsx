import { useEffect, useRef, useState } from 'react';
import Cropper, { type Area } from 'react-easy-crop';
import { Crop, FileText, RotateCw, X } from 'lucide-react';
import { chatMediaKind } from '../../../../../shared/chat-media';
import { uploadChatFile } from './media';
import type { ChatAttachment } from './store';

async function croppedFile(file: File, url: string, area: Area, rotation: number) {
  const image = new Image(); image.src = url; await image.decode();
  const radians = rotation * Math.PI / 180;
  const rotated = document.createElement('canvas'); rotated.width = Math.round(Math.abs(image.width * Math.cos(radians)) + Math.abs(image.height * Math.sin(radians))); rotated.height = Math.round(Math.abs(image.width * Math.sin(radians)) + Math.abs(image.height * Math.cos(radians)));
  const context = rotated.getContext('2d')!; context.fillStyle = '#fff'; context.fillRect(0, 0, rotated.width, rotated.height); context.translate(rotated.width / 2, rotated.height / 2); context.rotate(radians); context.drawImage(image, -image.width / 2, -image.height / 2);
  const canvas = document.createElement('canvas'); const scale = Math.min(1, 2000 / Math.max(area.width, area.height)); canvas.width = Math.max(1, Math.round(area.width * scale)); canvas.height = Math.max(1, Math.round(area.height * scale));
  canvas.getContext('2d')!.drawImage(rotated, area.x, area.y, area.width, area.height, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error('Could not crop this image.')), 'image/jpeg', .9));
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
}

export function MediaDraftDialog({ initialFile, scope, conversationId, preview, onClose, onAttached }: { initialFile: File; scope: string; conversationId: string; preview: boolean; onClose: () => void; onAttached: (attachment: ChatAttachment) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [file, setFile] = useState(initialFile); const [url, setUrl] = useState('');
  const [cropping, setCropping] = useState(false); const [crop, setCrop] = useState({ x: 0, y: 0 }); const [zoom, setZoom] = useState(1); const [rotation, setRotation] = useState(0); const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false); const [progress, setProgress] = useState(0); const [error, setError] = useState('');
  const kind = chatMediaKind(file.type);
  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => { const value = URL.createObjectURL(file); setUrl(value); return () => URL.revokeObjectURL(value); }, [file]);
  return <dialog className="hq-dialog pg-media-dialog" ref={dialog} aria-labelledby="media-draft-title" onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}><div className="pg-media-dialog-content"><header><div><h2 id="media-draft-title">{cropping ? 'Crop image' : 'Preview attachment'}</h2><p>{file.name} · {(file.size / 1048576).toFixed(1)} MB</p></div><button type="button" className="pg-icon-button" aria-label="Close attachment preview" disabled={busy} onClick={onClose}><X size={18} /></button></header>
    <div className={`pg-media-draft-preview ${cropping ? 'is-cropping' : ''}`}>{url && (cropping ? <Cropper image={url} crop={crop} zoom={zoom} rotation={rotation} aspect={1} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_, pixels) => setArea(pixels)} /> : kind === 'image' ? <img src={url} alt="Attachment preview" /> : kind === 'video' ? <video src={url} controls preload="metadata" /> : kind === 'audio' ? <audio src={url} controls preload="metadata" /> : kind === 'pdf' ? <iframe src={url} title="PDF attachment preview" /> : <div className="pg-document-placeholder"><FileText size={42} /><strong>{file.name}</strong><span>Document previews are available after attaching.</span></div>)}</div>
    {kind === 'image' && <div className="pg-image-tools">{cropping ? <><label>Zoom<input type="range" min="1" max="3" step=".05" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /></label><button type="button" className="hq-button" onClick={() => setRotation((value) => (value + 90) % 360)}><RotateCw size={15} />Rotate</button><button type="button" className="hq-button" disabled={!area || busy} onClick={async () => { if (!area) return; setBusy(true); try { setFile(await croppedFile(file, url, area, rotation)); setCropping(false); setZoom(1); setRotation(0); } catch (caught) { setError((caught as Error).message); } finally { setBusy(false); } }}>Apply crop</button></> : <button type="button" className="hq-button" onClick={() => { setCropping(true); setCrop({ x: 0, y: 0 }); }}><Crop size={15} />Crop image</button>}<button type="button" className="pg-text-button" disabled={busy} onClick={() => { setFile(initialFile); setCropping(false); setZoom(1); setRotation(0); }}>Reset</button></div>}
    {error && <p role="alert" className="pg-chat-error">{error}</p>}{busy && <progress max="100" value={progress} aria-label="File upload progress" />}
    <footer><span>Private · up to 25 MB</span><button type="button" className="hq-button" onClick={onClose} disabled={busy}>Cancel</button><button type="button" className="hq-button hq-primary" disabled={busy || cropping} onClick={async () => { setBusy(true); setError(''); try { onAttached(await uploadChatFile(scope, conversationId, file, preview, setProgress)); } catch (caught) { setError((caught as Error).message); } finally { setBusy(false); } }}>{busy ? `Uploading ${Math.round(progress)}%` : 'Attach file'}</button></footer>
  </div></dialog>;
}
