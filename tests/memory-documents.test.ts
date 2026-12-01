import { describe, expect, it } from 'vitest';
import * as CFB from 'cfb';
import { createRequire } from 'node:module';
import { MEMORY_FILE_TYPES, MAX_MEMORY_FILE_BYTES, memoryExtension, memoryFileMetadata } from '../shared/document-files.js';
import { assertOfficeArchiveSafe, parseOfficeFile } from '../src/lib/parsers/office.js';
import { assertDocumentBufferSafe } from '../src/lib/parsers/file-safety.js';
const PDFDocument = createRequire(import.meta.url)('pdfkit');

function archive(files: Record<string, string>) {
  const container = CFB.utils.cfb_new();
  for (const [name, value] of Object.entries(files)) CFB.utils.cfb_add(container, name, Buffer.from(value));
  return Buffer.from(CFB.write(container, { type: 'buffer', fileType: 'zip' }));
}
export function presentationFixture() {
  return archive({ '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>',
    'ppt/presentation.xml': '<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:sldSz cx="9144000" cy="5143500"/></p:presentation>',
    'ppt/slides/slide1.xml': '<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><p:cSld><p:spTree><p:sp><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>Memory preview check</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>' });
}
export function spreadsheetFixture() {
  return archive({ 'xl/workbook.xml': '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Budget" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/worksheets/sheet1.xml': '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Memory preview check</t></is></c><c r="B1"><v>42</v></c></row></sheetData></worksheet>' });
}
describe('Memory documents', () => {
  it('validates supported formats, canonical text MIME, size and mismatches', () => {
    for (const [ext, types] of Object.entries(MEMORY_FILE_TYPES)) expect(memoryFileMetadata(`source.${ext}`, 100, types[0]).mime).toBe(types[0]);
    expect(memoryExtension('text/plain')).toBe('txt');
    expect(memoryFileMetadata('slides.pptx', 100, '')).toMatchObject({ extension: 'pptx' });
    for (const [name, size, mime] of [['app.exe', 2, ''], ['doc.docx', 2, 'text/html'], ['big.pptx', MAX_MEMORY_FILE_BYTES + 1, ''], ['empty.txt', 0, '']] as const) expect(() => memoryFileMetadata(name, size, mime)).toThrow();
  });
  it('checks BMP and AVIF file signatures before enabling an image preview', () => {
    const bmp = Buffer.alloc(26);
    bmp.write('BM');
    const avif = Buffer.from('00000018667479706176696600000000617669666d696631', 'hex');
    expect(assertDocumentBufferSafe('image/bmp', bmp)).toBe('image/bmp');
    expect(assertDocumentBufferSafe('image/avif', avif)).toBe('image/avif');
    expect(() => assertDocumentBufferSafe('image/avif', bmp)).toThrow(/file type/);
    expect(() => assertDocumentBufferSafe('image/bmp', avif)).toThrow(/file type/);
  });
  it('parses valid PDFs and enforces the PDF page limit', async () => {
    async function pdf(pages: number) {
      const document = new PDFDocument({ compress: false }); const chunks: Buffer[] = [];
      const output = new Promise<Buffer>((resolve) => { document.on('data', (chunk: Buffer) => chunks.push(chunk)); document.on('end', () => resolve(Buffer.concat(chunks))); });
      for (let page = 0; page < pages; page++) { if (page) document.addPage(); document.text(`Memory preview check ${page + 1}`); }
      document.end(); return output;
    }
    const result = await parseOfficeFile('application/pdf', await pdf(2));
    expect(result.sections).toHaveLength(2); expect(result.sections[1].pageNumber).toBe(2); expect(result.text).toContain('Memory preview check 2');
    await expect(parseOfficeFile('application/pdf', await pdf(201))).rejects.toThrow(/200-page/);
  }, 20000);
  it('rejects forged binary signatures and archive expansion bombs', () => {
    for (const ext of ['ppt', 'pptx', 'xlsx', 'rtf']) expect(() => assertDocumentBufferSafe(MEMORY_FILE_TYPES[ext][0], Buffer.from('not this format'))).toThrow();
    const zip = archive({ 'content.xml': 'safe' });
    const position = zip.indexOf(Buffer.from('504b0102', 'hex'));
    zip.writeUInt32LE(100 * 1024 * 1024, position + 24);
    expect(() => assertOfficeArchiveSafe(zip)).toThrow(/large/);
    expect(() => assertOfficeArchiveSafe(Buffer.from('PKxx'))).toThrow(/damaged/);
  });
  it('previews PPTX slide content and XLSX cells without scripts', async () => {
    for (const [ext, buffer] of [['pptx', presentationFixture()], ['xlsx', spreadsheetFixture()]] as const) {
      const result = await parseOfficeFile(MEMORY_FILE_TYPES[ext][0], buffer, true);
      expect(result.text).toContain('Memory preview check');
      expect(result.sections.some((section) => section.text.includes('Memory preview check'))).toBe(true);
      expect(result.html).toContain('Memory preview check');
      expect(result.html).toContain("script-src 'none'");
      expect(result.html).not.toMatch(/<script\b/i);
    }
  }, 20000);
  it('previews legacy PPT as readable slides', async () => {
    const text = Buffer.from('Legacy slide preview', 'utf16le');
    const record = Buffer.alloc(8); record.writeUInt16LE(4000, 2); record.writeUInt32LE(text.length, 4);
    const container = CFB.utils.cfb_new(); CFB.utils.cfb_add(container, 'PowerPoint Document', Buffer.concat([record, text]));
    const result = await parseOfficeFile(MEMORY_FILE_TYPES.ppt[0], Buffer.from(CFB.write(container, { type: 'buffer' })), true);
    expect(result.sections[0].text).toContain('Legacy slide preview'); expect(result.html).toContain('Slide 1');
  });
  it('previews CSV, RTF, Markdown and plain text safely', async () => {
    for (const [ext, text] of [['csv', 'Name,Count\nMemory preview check,42'], ['rtf', '{\\rtf1 Memory preview check}'], ['md', '# Memory preview check'], ['txt', 'Memory preview check <script>alert(1)</script>']]) {
      const result = await parseOfficeFile(MEMORY_FILE_TYPES[ext][0], Buffer.from(text), true);
      expect(result.text).toContain('Memory preview check'); expect(result.html).toContain('Memory preview check');
      expect(result.html).not.toMatch(/<script\b/i);
    }
  }, 20000);
  it('previews OpenDocument text, presentations and spreadsheets', async () => {
    for (const ext of ['odt', 'odp', 'ods']) {
      const content = ext === 'odp' ? '<office:presentation><draw:page draw:name="Slide 1"><draw:frame><draw:text-box><text:p>Memory preview check</text:p></draw:text-box></draw:frame></draw:page></office:presentation>' : ext === 'ods' ? '<office:spreadsheet><table:table table:name="Budget"><table:table-row><table:table-cell office:value-type="string"><text:p>Memory preview check</text:p></table:table-cell></table:table-row></table:table></office:spreadsheet>' : '<office:text><text:p>Memory preview check</text:p></office:text>';
      const buffer = archive({ mimetype: MEMORY_FILE_TYPES[ext][0], 'content.xml': `<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0"><office:body>${content}</office:body></office:document-content>` });
      const result = await parseOfficeFile(MEMORY_FILE_TYPES[ext][0], buffer, true);
      expect(result.text).toContain('Memory preview check'); expect(result.html).toContain('Memory preview check');
    }
  }, 20000);
});
