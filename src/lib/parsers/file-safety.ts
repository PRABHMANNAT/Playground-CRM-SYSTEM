import { AppError } from "../../app/errors.js";
import { memoryExtension } from '../../../shared/document-files.js';

export const MAX_DOCUMENT_PARSE_BYTES = 50 * 1024 * 1024;
export const MAX_PARSED_TEXT_CHARS = 2_000_000;
export const MAX_PDF_PAGES = 200;
export const PARSER_TIMEOUT_MS = 30_000;

export function assertDocumentBufferSafe(contentType: string, buffer: Buffer, fileName?: string) {
  const normalized = normalizeDocumentContentType(contentType);
  if (buffer.length > MAX_DOCUMENT_PARSE_BYTES) {
    throw new AppError(413, "Document is too large for parser safety limits", "document_parse_size_limit_exceeded");
  }

  if (normalized === "application/pdf" && !looksLikePdf(buffer)) {
    throw new AppError(422, "Document content does not match PDF signature", "document_file_signature_mismatch");
  }
  const extension = memoryExtension(normalized);
  if (['docx', 'pptx', 'xlsx', 'odt', 'odp', 'ods'].includes(extension) && !looksLikeZip(buffer)) {
    throw new AppError(422, "Document content does not match DOCX signature", "document_file_signature_mismatch");
  }
  if (['txt', 'md', 'csv', 'rtf'].includes(extension) && !looksLikeUtf8Text(buffer)) {
    throw new AppError(422, "Document content is not valid text", "document_file_signature_mismatch");
  }
  if (extension === 'ppt' && !buffer.subarray(0, 8).equals(Buffer.from('d0cf11e0a1b11ae1', 'hex'))) throw new AppError(422, 'Document content does not match PPT signature', 'document_file_signature_mismatch');
  if (extension === 'rtf' && !buffer.subarray(0, 5).equals(Buffer.from('{\\rtf'))) throw new AppError(422, 'Document content does not match RTF signature', 'document_file_signature_mismatch');

  if (fileName && normalized === "application/pdf" && looksLikeFileName(fileName) && !fileName.toLowerCase().endsWith(".pdf")) {
    throw new AppError(422, "Document MIME type does not match filename extension", "document_file_type_mismatch");
  }
  return normalized;
}

function looksLikeFileName(value: string) {
  const baseName = value.split(/[\\/]/).pop() ?? "";
  return /^[^\s.][^\s]*\.[a-z0-9]{1,12}$/i.test(baseName);
}

export async function withParserTimeout<T>(work: Promise<T>, operation: string, timeoutMs = PARSER_TIMEOUT_MS): Promise<T> {
  let timeout: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<T>((_, reject) => {
        timeout = setTimeout(
          () => reject(new AppError(504, `${operation} timed out`, "document_parse_timeout")),
          timeoutMs
        );
      })
    ]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

export function assertParsedTextSafe(text: string) {
  if (text.length > MAX_PARSED_TEXT_CHARS) {
    throw new AppError(413, "Parsed document text exceeds safety limits", "document_parsed_text_limit_exceeded");
  }
}

export function normalizeDocumentContentType(value: string) {
  return (value || "application/octet-stream").split(";")[0].trim().toLowerCase();
}

export function looksLikePdf(buffer: Buffer) {
  return buffer.length >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-";
}

export function looksLikeZip(buffer: Buffer) {
  return buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b && [0x03, 0x05, 0x07].includes(buffer[2]) && [0x04, 0x06, 0x08].includes(buffer[3]);
}

export function looksLikeUtf8Text(buffer: Buffer) {
  const sample = buffer.subarray(0, Math.min(buffer.length, 8192));
  if (sample.length === 0) return true;
  if (sample.includes(0)) return false;
  const text = sample.toString("utf8");
  if (text.includes("\uFFFD")) return false;
  let controlCount = 0;
  for (const byte of sample) {
    if (byte < 0x20 && byte !== 0x09 && byte !== 0x0a && byte !== 0x0d) {
      controlCount += 1;
    }
  }
  return controlCount <= Math.max(1, sample.length * 0.02);
}
