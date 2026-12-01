export const MAX_MEMORY_FILE_BYTES = 25 * 1024 * 1024;
export const MEMORY_FILE_TYPES: Record<string, string[]> = {
  png: ['image/png'], jpg: ['image/jpeg'], jpeg: ['image/jpeg'], webp: ['image/webp'], gif: ['image/gif'],
  avif: ['image/avif'], bmp: ['image/bmp', 'image/x-ms-bmp'],
  pdf: ['application/pdf'], docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  ppt: ['application/vnd.ms-powerpoint'], pptx: ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  odt: ['application/vnd.oasis.opendocument.text'], odp: ['application/vnd.oasis.opendocument.presentation'], ods: ['application/vnd.oasis.opendocument.spreadsheet'],
  rtf: ['application/rtf', 'text/rtf'], csv: ['text/csv', 'application/csv', 'text/plain'],
  txt: ['text/plain'], md: ['text/markdown', 'text/plain'], markdown: ['text/markdown', 'text/plain'],
};
export const MEMORY_FILE_ACCEPT = Object.keys(MEMORY_FILE_TYPES).map((extension) => `.${extension}`).join(',');
export function memoryFileMetadata(name: string, size: number, mime = '') {
  const fileName = name.split(/[\\/]/).pop()!.replace(/[\x00-\x1f\x7f]/g, '').trim().slice(0, 200);
  const extension = fileName.split('.').pop()?.toLowerCase() ?? '';
  const allowed = MEMORY_FILE_TYPES[extension];
  if (!allowed) throw new Error('Choose an image, PDF, DOCX, PowerPoint, XLSX, OpenDocument, RTF, CSV, Markdown or text.');
  if (!Number.isInteger(size) || size < 1 || size > MAX_MEMORY_FILE_BYTES) throw new Error('Choose a file between 1 byte and 25 MB.');
  const normalized = mime.split(';')[0].trim().toLowerCase();
  if (normalized && normalized !== 'application/octet-stream' && !allowed.includes(normalized)) throw new Error('The file type does not match its extension.');
  return { fileName, size, mime: allowed[0], extension };
}
export const memoryExtension = (mime: string) => Object.entries(MEMORY_FILE_TYPES).find(([, types]) => types[0] === mime)?.[0] ?? Object.entries(MEMORY_FILE_TYPES).find(([, types]) => types.includes(mime))?.[0] ?? 'txt';
