import { parseDocxDocument } from "./docx.js";
import { parsePdfDocument } from "./pdf.js";
import { parseTextDocument } from "./text.js";
import { AppError } from "../../app/errors.js";
import { assertDocumentBufferSafe, assertParsedTextSafe, normalizeDocumentContentType } from "./file-safety.js";
import { assertOfficeArchiveSafe, parseOfficeFile } from './office.js';
import { MEMORY_FILE_TYPES } from '../../../shared/document-files.js';

export async function parseDocumentBuffer(contentType: string, buffer: Buffer, fallbackFileName?: string) {
  const normalized = normalizeDocumentContentType(contentType);
  const fileName = fallbackFileName?.toLowerCase() ?? "";
  if (!Object.values(MEMORY_FILE_TYPES).some((types) => types.includes(normalized))) {
    throw new AppError(422, "Unsupported document file type", "unsupported_document_file_type");
  }
  assertDocumentBufferSafe(normalized, buffer, fileName);
  // Images remain original files. Index only their name; OCR is not implied.
  if (normalized.startsWith('image/')) return parseTextDocument(`Image file: ${fallbackFileName ?? 'Uploaded image'}`);

  if (normalized === "application/pdf") {
    return parsePdfDocument(buffer);
  }

  if (
    normalized === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    assertOfficeArchiveSafe(buffer);
    return parseDocxDocument(buffer);
  }

  if (
    normalized === "text/plain" ||
    normalized === "text/markdown"
  ) {
    const text = buffer.toString("utf8");
    assertParsedTextSafe(text);
    return parseTextDocument(text);
  }

  if (Object.values(MEMORY_FILE_TYPES).some((types) => types.includes(normalized))) return parseOfficeFile(normalized, buffer);
  throw new AppError(422, "Unsupported document file type", "unsupported_document_file_type");
}
