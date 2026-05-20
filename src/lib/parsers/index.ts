import { parseDocxDocument } from "./docx.js";
import { parsePdfDocument } from "./pdf.js";
import { parseTextDocument } from "./text.js";
import { AppError } from "../../app/errors.js";

export async function parseDocumentBuffer(contentType: string, buffer: Buffer, fallbackFileName?: string) {
  const normalized = contentType.split(";")[0].trim().toLowerCase();
  const fileName = fallbackFileName?.toLowerCase() ?? "";

  if (normalized === "application/pdf") {
    return parsePdfDocument(buffer);
  }

  if (
    normalized === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return parseDocxDocument(buffer);
  }

  if (
    normalized === "text/plain" ||
    normalized === "text/markdown"
  ) {
    return parseTextDocument(buffer.toString("utf8"));
  }

  throw new AppError(422, "Unsupported document file type", "unsupported_document_file_type");
}
