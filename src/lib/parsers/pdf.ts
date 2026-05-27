import pdf from "pdf-parse";
import { parseTextDocument } from "./text.js";
import { assertParsedTextSafe, MAX_PDF_PAGES, withParserTimeout } from "./file-safety.js";
import { AppError } from "../../app/errors.js";

export async function parsePdfDocument(buffer: Buffer) {
  const result = await withParserTimeout<{ numpages?: number; text: string }>(
    pdf(buffer, { max: MAX_PDF_PAGES } as any) as Promise<{ numpages?: number; text: string }>,
    "PDF parsing"
  );
  if (typeof result.numpages === "number" && result.numpages > MAX_PDF_PAGES) {
    throw new AppError(413, "PDF exceeds page safety limits", "document_pdf_page_limit_exceeded");
  }
  assertParsedTextSafe(result.text);
  return parseTextDocument(result.text);
}
