import { describe, expect, it, vi } from 'vitest';
import { emptyConnectionFields, normalizeLinkedinUrl, parseLinkedinCsv } from '../shared/connections.js';
import { connectionSourceKey, ConnectionsService } from '../src/modules/connections/service.js';

const header = 'First Name,Last Name,URL,Email Address,Company,Position,Connected On';
const example = 'Jane,Doe,https://www.linkedin.com/in/jane-doe/,jane@example.com,Acme,Founder,18 Oct 2026';
describe('LinkedIn connections', () => {
  it('reads the LinkedIn preamble, BOM, quoted commas, escaped quotes and multiline fields', () => {
    const csv = `\uFEFFNotes:\r\nYour connections export.\r\n\r\n${header}\r\nJane,Doe,https://www.linkedin.com/in/jane-doe/,,"Acme, Inc.","Founder ""and""\nCEO",18 Oct 2026\r\n`;
    const result = parseLinkedinCsv(csv);
    expect(result.records).toEqual([{ firstName: 'Jane', lastName: 'Doe', linkedinUrl: 'https://www.linkedin.com/in/jane-doe', email: '', company: 'Acme, Inc.', position: 'Founder "and" CEO', connectedOn: '2026-10-18' }]);
  });
  it('skips nameless export records without inventing identities', () => {
    const result = parseLinkedinCsv(`${header}\n${example}\n,,https://www.linkedin.com/in/deleted-member,,,,18 Oct 2026\n`);
    expect(result.records).toHaveLength(1); expect(result.skipped).toBe(1);
  });
  it('rejects invalid CSV, unsafe links, unreasonable files and invalid calendar dates', () => {
    expect(() => parseLinkedinCsv('not a LinkedIn export')).toThrow(/Connections.csv/);
    expect(() => parseLinkedinCsv(`${header}\n"unfinished`)).toThrow(/unfinished/);
    expect(() => parseLinkedinCsv('a'.repeat(5 * 1024 * 1024 + 1))).toThrow(/5 MB/);
    for (const value of ['javascript:alert(1)', 'https://linkedin.com.evil.example/in/name', 'https://user:password@linkedin.com/in/name', 'https://linkedin.com/company/acme']) expect(() => normalizeLinkedinUrl(value)).toThrow();
    expect(parseLinkedinCsv(`${header}\n${example.replace('18 Oct 2026', '31 Feb 2026')}`).records[0].connectedOn).toBeNull();
    expect(normalizeLinkedinUrl('http://linkedin.com/in/jane-doe/?tracking=1')).toBe('https://www.linkedin.com/in/jane-doe');
  });
  it('deduplicates on profile identity rather than changing jobs', () => {
    const fields = { ...emptyConnectionFields(), firstName: 'Jane', lastName: 'Doe', company: 'Acme', linkedinUrl: normalizeLinkedinUrl('https://linkedin.com/in/jane-doe/') };
    const updated = { ...fields, company: 'Next company', position: 'CEO' };
    expect(connectionSourceKey(fields)).toBe(connectionSourceKey(updated));
  });
  it('imports only into the signed-in founder’s network, deduplicates rows and preserves manual context', async () => {
    const raw = vi.fn().mockResolvedValue([{ inserted: true }]);
    const access = vi.fn().mockResolvedValue({ projectRole: 'dev' });
    const db = { user: { findUniqueOrThrow: vi.fn().mockResolvedValue({ founderKey: 'prabh' }) }, $queryRaw: raw };
    const service = new ConnectionsService(db as any, { ensureProjectAccess: access } as any);
    const result = await service.import('project-1', 'user-prabh', `${header}\n${example}\n${example}`);
    expect(result).toEqual({ ownerKey: 'prabh', created: 1, updated: 0, skipped: 1, total: 1 });
    expect(access).toHaveBeenCalledWith('project-1', 'user-prabh');
    const sql = raw.mock.calls[0][0];
    expect(sql.values).toContain('prabh');
    expect(sql.sql).toContain('ON CONFLICT');
    const updates = sql.sql.split('DO UPDATE SET')[1];
    expect(updates).not.toMatch(/is_important\s*=|notes\s*=/);
  });
  it('blocks unauthorized projects and client access before reading any connections', async () => {
    const findMany = vi.fn();
    const denied = new ConnectionsService({ companyConnection: { findMany } } as any, { ensureProjectAccess: vi.fn().mockRejectedValue(new Error('No membership')) } as any);
    await expect(denied.list('other-project', 'user', { page: 1, pageSize: 50 })).rejects.toThrow('No membership');
    const client = new ConnectionsService({ companyConnection: { findMany } } as any, { ensureProjectAccess: vi.fn().mockResolvedValue({ projectRole: 'client' }) } as any);
    await expect(client.list('project', 'client', { page: 1, pageSize: 50 })).rejects.toMatchObject({ statusCode: 403 });
    expect(findMany).not.toHaveBeenCalled();
  });
  it('detects stale edits instead of overwriting a teammate’s changes', async () => {
    const current = { ...emptyConnectionFields(), id: 'contact', projectId: 'project', source: 'linkedin', firstName: 'Jane', version: 2 };
    const updateMany = vi.fn().mockResolvedValue({ count: 0 });
    const db = { companyConnection: { findFirst: vi.fn().mockResolvedValue(current), updateMany } };
    const service = new ConnectionsService(db as any, { ensureProjectAccess: vi.fn().mockResolvedValue({ projectRole: 'dev' }) } as any);
    await expect(service.update('project', 'user', 'contact', 1, { notes: 'My notes' })).rejects.toMatchObject({ statusCode: 409 });
    expect(updateMany.mock.calls[0][0].where).toEqual({ id: 'contact', projectId: 'project', version: 1 });
  });
});
