import { Worker } from 'node:worker_threads';
import { AppError } from '../../app/errors.js';
import type { ParsedDocument } from './types.js';
import { memoryExtension } from '../../../shared/document-files.js';

export const PREVIEW_CSP = "default-src 'none'; script-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'";
const previewStyle = 'body{margin:0;padding:24px;background:#fff;color:#222;font:14px/1.65 system-ui,sans-serif}img{max-width:100%;height:auto}table{border-collapse:collapse;max-width:100%}td,th{border:1px solid #ddd;padding:7px 10px}a{pointer-events:none!important}.slide{margin:0 auto 24px;padding:32px;border:1px solid #ddd;border-radius:12px;max-width:960px;min-height:250px}';

/** Validate ZIP metadata before decompression; parsing itself also runs in a bounded worker. */
export function assertOfficeArchiveSafe(buffer: Buffer) {
  if (buffer.length < 22) throw new AppError(422, 'The office archive is damaged.', 'invalid_office_archive');
  let end = buffer.length - 22;
  for (; end >= Math.max(0, buffer.length - 65557); end--) if (buffer.readUInt32LE(end) === 0x06054b50) break;
  if (end < 0 || buffer.readUInt32LE(end) !== 0x06054b50) throw new AppError(422, 'The office archive is damaged.', 'invalid_office_archive');
  const count = buffer.readUInt16LE(end + 10); let offset = buffer.readUInt32LE(end + 16); let expanded = 0;
  if (count > 10000) throw new AppError(413, 'This archive has too many entries.', 'document_archive_limit');
  for (let index = 0; index < count; index++) {
    if (offset + 46 > buffer.length || buffer.readUInt32LE(offset) !== 0x02014b50) throw new AppError(422, 'The office archive is damaged.', 'invalid_office_archive');
    expanded += buffer.readUInt32LE(offset + 24);
    if (expanded > 80 * 1024 * 1024 || buffer.readUInt32LE(offset + 24) > 32 * 1024 * 1024 || buffer.readUInt16LE(offset + 8) & 1) throw new AppError(413, 'This archive is too large or encrypted.', 'document_archive_limit');
    offset += 46 + buffer.readUInt16LE(offset + 28) + buffer.readUInt16LE(offset + 30) + buffer.readUInt16LE(offset + 32);
  }
}

// Self-contained so the same function can execute inside the worker without filesystem extraction.
function legacyPowerPoint(buffer: Buffer, cfb: typeof import('cfb')) {
  const file = cfb.read(buffer, { type: 'buffer' });
  if (file.FileIndex.some((entry) => entry.name === 'EncryptedPackage' || entry.name === 'EncryptionInfo')) throw new Error('Password-protected PowerPoint files cannot be previewed.');
  const stream = file.FileIndex.find((entry) => entry.name === 'PowerPoint Document');
  if (!stream?.content) throw new Error('This is not a readable PowerPoint file.');
  const data = Buffer.from(stream.content as Uint8Array); const slides: string[][] = []; const fallback: string[] = []; let records = 0;
  function walk(start: number, end: number, depth: number, collecting: boolean) {
    if (depth > 40) throw new Error('PowerPoint nesting exceeds preview limits.');
    for (let position = start; position + 8 <= end;) {
      if (++records > 200000) throw new Error('PowerPoint record count exceeds preview limits.');
      const header = data.readUInt16LE(position); const type = data.readUInt16LE(position + 2); const length = data.readUInt32LE(position + 4); const body = position + 8; const finish = body + length;
      if (finish > end || finish > data.length) throw new Error('The PowerPoint file is damaged.');
      if (type === 4080) { if ((header >> 4) === 0) walk(body, finish, depth + 1, true); }
      else if (collecting && type === 1011) slides.push([]);
      else if (type === 4000 || type === 4008) {
        const text = (type === 4000 ? data.subarray(body, finish).toString('utf16le') : new TextDecoder('windows-1252').decode(data.subarray(body, finish))).replace(/[\x00\x0b\r]/g, '\n').trim();
        if (text) { fallback.push(text); if (collecting) { if (!slides.length) slides.push([]); slides.at(-1)!.push(text); } }
      } else if ((header & 15) === 15) walk(body, finish, depth + 1, collecting);
      position = finish;
    }
  }
  walk(0, data.length, 0, false);
  return (slides.some((slide) => slide.length) ? slides : [Array.from(new Set(fallback))]).map((slide) => slide.join('\n'));
}

type OfficeResult = ParsedDocument & { html?: string };
let activeWorkers = 0;
export async function parseOfficeFile(mime: string, buffer: Buffer, preview = false): Promise<OfficeResult> {
  const extension = memoryExtension(mime);
  if (activeWorkers >= 2) throw new AppError(429, 'Document previews are busy. Please try again shortly.', 'document_preview_busy');
  if (['docx','pptx','xlsx','odt','odp','ods'].includes(extension)) assertOfficeArchiveSafe(buffer);
  const script = String.raw`
    const {parentPort,workerData}=require('node:worker_threads');
    const __name=(fn)=>fn;
    const legacyPowerPoint=${legacyPowerPoint.toString()};
    const escape=(text)=>text.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    (async()=>{
      const buffer=Buffer.from(workerData.buffer); let text, html, sections;
      if(workerData.extension==='ppt'){
        const slides=legacyPowerPoint(buffer,require('cfb'));
        sections=slides.map((text,index)=>({title:'Slide '+(index+1),headingPath:['Slide '+(index+1)],pageNumber:index+1,text}));text=slides.join('\n\n');
        if(workerData.preview)html='<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="'+workerData.csp+'"><style>'+workerData.style+'</style></head><body>'+sections.map(s=>'<section class="slide"><h2>'+s.title+'</h2><p style="white-space:pre-wrap">'+escape(s.text)+'</p></section>').join('')+'</body></html>';
      }else if(workerData.extension==='txt'){
        text=buffer.toString('utf8');sections=[{title:'Document',headingPath:[],pageNumber:null,text}];
        if(workerData.preview)html='<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="'+workerData.csp+'"><style>'+workerData.style+'</style></head><body><pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+escape(text)+'</pre></body></html>';
      }else{
        const {OfficeParser}=require('officeparser');
        const ast=await OfficeParser.parseOffice(buffer,{fileType:workerData.extension,allowRemoteAssets:false,ocr:false,extractAttachments:workerData.preview,ignoreSlideMasters:true,pdfParserConfig:{pageRange:'1-201'}});
        if(workerData.extension==='pdf'&&ast.metadata?.pages>200)throw new Error('PDF exceeds the 200-page safety limit.');
        text=String((await ast.to('text',{includeImages:false})).value);
        const units=ast.content.filter(n=>['slide','sheet','page'].includes(n.type));
        const collect=n=>n.text||n.children?.map(collect).join('\n')||'';
        const label=node=>node.type==='sheet'?'Sheet ':node.type==='page'?'Page ':'Slide ';
        sections=units.length?units.map((node,index)=>({title:label(node)+(index+1),headingPath:[node.metadata?.name||(label(node)+(index+1))],pageNumber:index+1,text:collect(node)})):[{title:'Document',headingPath:[],pageNumber:null,text}];
        if(workerData.preview)html=String((await ast.to('html',{htmlConfig:{standalone:{scripts:false},chartJsSrc:'',sheetLayout:'tables',customCss:workerData.style,injections:{headStart:'<meta http-equiv="Content-Security-Policy" content="'+workerData.csp+'">'}}})).value);
      }
      if(text.length>2000000 || sections.length>2000 || (html&&html.length>16000000))throw new Error('This document exceeds preview limits.');
      parentPort.postMessage({text,sections,...(html?{html}:{})});
    })().catch(error=>parentPort.postMessage({error:error.message}));`;
  return new Promise((resolve, reject) => {
    const worker = new Worker(script, { eval: true, execArgv: [], workerData: { buffer, extension, preview, csp: PREVIEW_CSP, style: previewStyle }, resourceLimits: { maxOldGenerationSizeMb: 256 } });
    activeWorkers++; let finished = false;
    const finish = () => { if (finished) return; finished = true; activeWorkers--; clearTimeout(timer); void worker.terminate(); };
    const timer = setTimeout(() => { finish(); reject(new AppError(504, 'Document preview timed out.', 'document_parse_timeout')); }, 30000);
    worker.once('message', (result: OfficeResult & { error?: string }) => { finish(); if (result.error) reject(new AppError(422, result.error, 'document_preview_failed')); else resolve(result); });
    worker.once('error', (error) => { finish(); reject(new AppError(422, error.message, 'document_preview_failed')); });
    worker.once('exit', () => { if (!finished) { finish(); reject(new AppError(422, 'Document preview could not finish.', 'document_preview_failed')); } });
  });
}
