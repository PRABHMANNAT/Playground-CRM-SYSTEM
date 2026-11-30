import { parseOfficeFile } from './office.js';

// Stored versions and their existing citation anchors are untouched.
export function parsePdfDocument(buffer: Buffer) { return parseOfficeFile('application/pdf', buffer); }
