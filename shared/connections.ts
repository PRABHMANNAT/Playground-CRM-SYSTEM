export const CONNECTION_OWNERS = ['prabh', 'adhiraj', 'veer'] as const;
export type ConnectionOwner = typeof CONNECTION_OWNERS[number];
export type ConnectionFields = {
  firstName: string; lastName: string; email: string; linkedinUrl: string;
  company: string; position: string; phone: string; location: string; notes: string;
  relationship: string; isImportant: boolean;
};
export type CompanyConnection = ConnectionFields & {
  id: string; ownerKey: ConnectionOwner; source: 'linkedin' | 'manual';
  connectedOn: string | null; version: number; createdAt: string; updatedAt: string;
};
export type ConnectionsPage = {
  items: CompanyConnection[]; total: number; page: number; pageSize: number;
  counts: { all: number; important: number; prabh: number; adhiraj: number; veer: number };
};
export const emptyConnectionFields = (): ConnectionFields => ({ firstName: '', lastName: '', email: '', linkedinUrl: '', company: '', position: '', phone: '', location: '', notes: '', relationship: '', isImportant: true });

export function normalizeLinkedinUrl(value: string) {
  if (!value.trim()) return '';
  const url = new URL(value.trim());
  if (!['http:', 'https:'].includes(url.protocol) || !['linkedin.com', 'www.linkedin.com', 'm.linkedin.com'].includes(url.hostname.toLowerCase()) || !/^\/(in|pub)\/[^/]+/i.test(url.pathname) || url.username || url.password || url.port) throw new Error('Use a LinkedIn profile URL.');
  return `https://www.linkedin.com${url.pathname.replace(/\/+$/, '')}`;
}

/** LinkedIn exports may begin with explanatory rows before the actual CSV header. */
export function parseLinkedinCsv(csv: string) {
  if (new TextEncoder().encode(csv).length > 5 * 1024 * 1024) throw new Error('Choose a CSV smaller than 5 MB.');
  const rows: string[][] = []; let row: string[] = []; let value = ''; let quoted = false; let afterQuote = false;
  const field = () => { row.push(value); value = ''; afterQuote = false; if (row.length > 64) throw new Error('The CSV has too many columns.'); };
  const line = () => { field(); rows.push(row); row = []; if (rows.length > 20040) throw new Error('Import up to 20,000 connections at a time.'); };
  const input = csv.replace(/^\uFEFF/, '');
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) { if (char === '"') { if (input[i + 1] === '"') { value += '"'; i++; } else { quoted = false; afterQuote = true; } } else value += char; }
    else if (char === '"' && value === '' && !afterQuote) quoted = true;
    else if (char === ',') field();
    else if (char === '\n' || char === '\r') { if (char === '\r' && input[i + 1] === '\n') i++; line(); }
    else if (afterQuote && /\s/.test(char)) continue;
    else { if (afterQuote || char === '"') throw new Error('The CSV has an invalid quoted field.'); value += char; }
    if (value.length > 12000) throw new Error('A CSV field is too long.');
  }
  if (quoted) throw new Error('The CSV contains an unfinished quoted field.');
  if (row.length || value || afterQuote) line();
  const normalized = (cell: string) => cell.trim().toLowerCase().replace(/[^a-z]/g, '');
  const headerIndex = rows.findIndex((cells, index) => index < 30 && cells.some((cell) => normalized(cell) === 'firstname') && cells.some((cell) => normalized(cell) === 'lastname'));
  if (headerIndex < 0) throw new Error('Choose the Connections.csv file from your LinkedIn export.');
  const header = rows[headerIndex].map(normalized);
  const records: Array<Pick<ConnectionFields, 'firstName' | 'lastName' | 'email' | 'company' | 'position' | 'linkedinUrl'> & { connectedOn: string | null }> = [];
  let skipped = 0;
  for (const cells of rows.slice(headerIndex + 1)) {
    if (!cells.some((cell) => cell.trim())) continue;
    const get = (name: string, max = 300) => (cells[header.indexOf(name)] ?? '').replace(/[\x00-\x1f\x7f]/g, ' ').trim().slice(0, max);
    const firstName = get('firstname', 120); const lastName = get('lastname', 120);
    if (!firstName && !lastName) { skipped++; continue; }
    let linkedinUrl = ''; try { linkedinUrl = normalizeLinkedinUrl(get('url', 1000)); } catch { skipped++; continue; }
    const email = get('emailaddress', 254);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { skipped++; continue; }
    records.push({ firstName, lastName, linkedinUrl, email, company: get('company'), position: get('position'), connectedOn: linkedinDate(get('connectedon')) });
  }
  if (!records.length) throw new Error('No readable connections were found in this CSV.');
  if (records.length > 20000) throw new Error('Import up to 20,000 connections at a time.');
  return { records, skipped };
}
function linkedinDate(value: string): string | null {
  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const match = /^(\d{1,2}) ([a-z]{3}) (\d{4})$/i.exec(value);
  let iso = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
  if (match && months.includes(match[2].toLowerCase())) iso = `${match[3]}-${String(months.indexOf(match[2].toLowerCase()) + 1).padStart(2, '0')}-${match[1].padStart(2, '0')}`;
  return iso && Number.isFinite(new Date(iso).getTime()) && new Date(iso).toISOString().slice(0, 10) === iso ? iso : null;
}
