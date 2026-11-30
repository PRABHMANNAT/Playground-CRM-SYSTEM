export const MAX_CHAT_UPLOAD_BYTES = 25 * 1024 * 1024;
const TYPES: Record<string, string[]> = {
  jpg: ['image/jpeg'], jpeg: ['image/jpeg'], png: ['image/png'], webp: ['image/webp'], gif: ['image/gif'],
  mp4: ['video/mp4', 'audio/mp4'], webm: ['video/webm', 'audio/webm'], mov: ['video/quicktime'],
  mp3: ['audio/mpeg'], m4a: ['audio/mp4', 'audio/x-m4a'], wav: ['audio/wav', 'audio/x-wav'], ogg: ['audio/ogg', 'video/ogg'],
  pdf: ['application/pdf'], docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'], pptx: ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  txt: ['text/plain'], md: ['text/markdown', 'text/plain'], csv: ['text/csv', 'text/plain'],
};
export const CHAT_ACCEPT = Object.keys(TYPES).map((extension) => `.${extension}`).join(',');
export function chatFileMetadata(name: string, size: number, mime = '') {
  const safeName = name.split(/[\\/]/).pop()!.replace(/[\x00-\x1f\x7f]/g, '').trim().slice(0, 180);
  const allowed = TYPES[safeName.split('.').pop()?.toLowerCase() ?? ''];
  if (!allowed) throw new Error('Choose an image, audio, video, PDF, DOCX, spreadsheet, presentation, or text file.');
  if (!Number.isInteger(size) || size <= 0 || size > MAX_CHAT_UPLOAD_BYTES) throw new Error('Choose a file between 1 byte and 25 MB.');
  if (mime && mime !== 'application/octet-stream' && !allowed.includes(mime)) throw new Error('The file type does not match its extension.');
  return { name: safeName, size, mime: allowed.includes(mime) ? mime : allowed[0] };
}
export const chatMediaKind = (mime = '') => mime.startsWith('image/') ? 'image' : mime.startsWith('audio/') ? 'audio' : mime.startsWith('video/') ? 'video' : mime === 'application/pdf' ? 'pdf' : 'document';
export function attachmentSummary(attachment?: { name: string; mime?: string; stickerId?: string }) { return attachment?.stickerId ? `Sticker: ${attachment.name}` : attachment ? `${chatMediaKind(attachment.mime) === 'document' ? 'File' : chatMediaKind(attachment.mime)[0].toUpperCase() + chatMediaKind(attachment.mime).slice(1)}: ${attachment.name}` : ''; }
