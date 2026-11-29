import { apiBlob, apiJson, authHeaders } from '../../lib/api';
import { chatFileMetadata } from '../../../../../shared/chat-media';
import type { ChatAttachment } from './store';

export const chatPath = (scope: string, conversationId: string) => `/v1/projects/${encodeURIComponent(scope.split(':')[1])}/team-chat/${encodeURIComponent(conversationId)}`;
export async function uploadChatFile(scope: string, conversationId: string, file: File, preview: boolean, onProgress: (value: number) => void): Promise<ChatAttachment> {
  const metadata = chatFileMetadata(file.name, file.size, file.type);
  if (preview) {
    if (file.size > 1000000) throw new Error('The browser preview supports files up to 1 MB. The shared workspace supports 25 MB.');
    const dataUrl = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('Could not read this file.')); reader.readAsDataURL(file); });
    return { ...metadata, dataUrl };
  }
  const path = chatPath(scope, conversationId);
  const started = await apiJson<{ id: string; objectKey: string; strategy: string }>(`${path}/attachments`, { method: 'POST', body: JSON.stringify(metadata) });
  if (started.strategy === 'blob') {
    const { upload } = await import('@vercel/blob/client');
    await upload(started.objectKey, file, { access: 'private', handleUploadUrl: `${import.meta.env.VITE_API_URL ?? ''}${path}/attachments/upload`, clientPayload: JSON.stringify({ uploadId: started.id }), headers: authHeaders(), contentType: metadata.mime, onUploadProgress: ({ percentage }) => onProgress(percentage) });
    await apiJson(`${path}/attachments/${started.id}/complete`, { method: 'POST', body: '{}' });
  } else {
    const data = new FormData(); data.append('file', file, metadata.name);
    await apiJson(`${path}/attachments/${started.id}/content`, { method: 'POST', body: data });
  }
  onProgress(100); return { id: started.id, ...metadata };
}
export async function attachmentUrl(scope: string, conversationId: string, attachment: ChatAttachment) {
  if (attachment.dataUrl) return attachment.dataUrl;
  if (!attachment.id) throw new Error('This file is unavailable.');
  const path = `${chatPath(scope, conversationId)}/attachments/${attachment.id}`;
  const access = await apiJson<{ url: string | null }>(`${path}/access`);
  if (access.url) return access.url;
  return URL.createObjectURL(await apiBlob(`${path}/content`));
}
