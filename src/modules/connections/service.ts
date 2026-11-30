import { createHash, randomUUID } from 'node:crypto';
import { Prisma, type PrismaClient, type CompanyConnection } from '@prisma/client';
import { AppError } from '../../app/errors.js';
import type { ProjectService } from '../projects/service.js';
import { CONNECTION_OWNERS, parseLinkedinCsv, type ConnectionFields, type ConnectionOwner } from '../../../shared/connections.js';

export function connectionSourceKey(input: Pick<ConnectionFields, 'linkedinUrl' | 'email' | 'firstName' | 'lastName' | 'company'>) {
  const value = input.linkedinUrl ? `linkedin:${input.linkedinUrl.toLowerCase()}` : input.email ? `email:${input.email.toLowerCase()}` : `name:${input.firstName.trim().toLowerCase()}|${input.lastName.trim().toLowerCase()}|${input.company.trim().toLowerCase()}`;
  return createHash('sha256').update(value).digest('hex');
}
const dto = (row: CompanyConnection) => ({ ...row, connectedOn: row.connectedOn?.toISOString().slice(0, 10) ?? null, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(), createdBy: undefined, updatedBy: undefined, sourceKey: undefined, projectId: undefined });

export class ConnectionsService {
  constructor(private db: PrismaClient, private projects: ProjectService) {}
  async access(projectId: string, actor: string) {
    const member = await this.projects.ensureProjectAccess(projectId, actor);
    if (member.projectRole === 'client') throw new AppError(403, 'Connections are for workspace members.', 'forbidden');
  }
  async founder(actor: string): Promise<ConnectionOwner> {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: actor }, select: { founderKey: true } });
    if (!(CONNECTION_OWNERS as readonly string[]).includes(user.founderKey ?? '')) throw new AppError(403, 'Use your founder account to import connections.', 'founder_required');
    return user.founderKey as ConnectionOwner;
  }
  async list(projectId: string, actor: string, query: { owner?: ConnectionOwner; important?: boolean; q?: string; page: number; pageSize: number }) {
    await this.access(projectId, actor);
    const where: Prisma.CompanyConnectionWhereInput = { projectId, ...(query.owner ? { ownerKey: query.owner } : {}), ...(query.important ? { isImportant: true } : {}), ...(query.q ? { OR: ['firstName', 'lastName', 'email', 'company', 'position', 'location', 'relationship', 'notes'].map((field) => ({ [field]: { contains: query.q, mode: 'insensitive' } })) } : {}) };
    // A full-name search should match across the first/last name boundary too.
    if (query.q?.includes(' ')) (where.OR as Prisma.CompanyConnectionWhereInput[]).push({ AND: query.q.split(/\s+/).map((part) => ({ OR: [{ firstName: { contains: part, mode: 'insensitive' } }, { lastName: { contains: part, mode: 'insensitive' } }] })) });
    const [items, total, owners, important] = await this.db.$transaction([
      this.db.companyConnection.findMany({ where, orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }, { id: 'asc' }], skip: (query.page - 1) * query.pageSize, take: query.pageSize }),
      this.db.companyConnection.count({ where }),
      this.db.$queryRaw<Array<{ ownerKey: ConnectionOwner; count: number }>>(Prisma.sql`SELECT owner_key AS "ownerKey", COUNT(*)::int AS count FROM company_connections WHERE project_id=${projectId}::uuid GROUP BY owner_key`),
      this.db.companyConnection.count({ where: { projectId, isImportant: true } }),
    ]);
    const counts = { all: owners.reduce((sum, row) => sum + row.count, 0), important, prabh: 0, adhiraj: 0, veer: 0 };
    for (const row of owners) if ((CONNECTION_OWNERS as readonly string[]).includes(row.ownerKey)) counts[row.ownerKey] = row.count;
    return { items: items.map(dto), total, page: query.page, pageSize: query.pageSize, counts };
  }
  async create(projectId: string, actor: string, input: ConnectionFields & { ownerKey?: ConnectionOwner }) {
    await this.access(projectId, actor);
    const ownerKey = input.ownerKey ?? await this.founder(actor);
    try { return dto(await this.db.companyConnection.create({ data: { ...input, ownerKey, projectId, sourceKey: connectionSourceKey(input), createdBy: actor, updatedBy: actor } })); }
    catch (error) { if ((error as { code?: string }).code === 'P2002') throw new AppError(409, 'This person already exists in that network. Open their contact to edit it.', 'connection_exists'); throw error; }
  }
  async update(projectId: string, actor: string, id: string, version: number, fields: Partial<ConnectionFields>) {
    await this.access(projectId, actor);
    const current = await this.db.companyConnection.findFirst({ where: { id, projectId } });
    if (!current) throw new AppError(404, 'Connection not found.', 'connection_not_found');
    const merged = { ...current, ...fields };
    if (!merged.firstName.trim() && !merged.lastName.trim()) throw new AppError(422, 'Add a first or last name.', 'invalid_connection');
    try {
      // Imported identity stays stable so later CSV imports preserve notes and important flags.
      const changed = await this.db.companyConnection.updateMany({ where: { id, projectId, version }, data: { ...fields, ...(current.source === 'manual' ? { sourceKey: connectionSourceKey(merged) } : {}), updatedBy: actor, version: { increment: 1 } } });
      if (!changed.count) throw new AppError(409, 'This contact changed. Reload it and try again.', 'connection_conflict');
      return dto(await this.db.companyConnection.findUniqueOrThrow({ where: { id } }));
    } catch (error) { if ((error as { code?: string }).code === 'P2002') throw new AppError(409, 'A contact with these details already exists in this network.', 'connection_exists'); throw error; }
  }
  async import(projectId: string, actor: string, csv: string) {
    await this.access(projectId, actor);
    const ownerKey = await this.founder(actor);
    let parsed;
    try { parsed = parseLinkedinCsv(csv); } catch (error) { throw new AppError(422, (error as Error).message, 'invalid_connections_csv'); }
    const records = new Map(parsed.records.map((row) => [connectionSourceKey({ ...row }), row]));
    const rows = Array.from(records, ([sourceKey, row]) => ({ id: randomUUID(), source_key: sourceKey, first_name: row.firstName, last_name: row.lastName, email: row.email, linkedin_url: row.linkedinUrl, company: row.company, position: row.position, connected_on: row.connectedOn }));
    // One atomic bulk upsert avoids thousands of database round trips. Reimports retain manual context.
    const result = await this.db.$queryRaw<Array<{ inserted: boolean }>>(Prisma.sql`
      INSERT INTO company_connections (id,project_id,owner_key,source_key,source,first_name,last_name,email,linkedin_url,company,position,connected_on,created_by,updated_by)
      SELECT r.id::uuid,${projectId}::uuid,${ownerKey},r.source_key,'linkedin',r.first_name,r.last_name,r.email,r.linkedin_url,r.company,r.position,r.connected_on::date,${actor}::uuid,${actor}::uuid
      FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) AS r(id text,source_key text,first_name text,last_name text,email text,linkedin_url text,company text,position text,connected_on text)
      ON CONFLICT (project_id,owner_key,source_key) DO UPDATE SET
        first_name=EXCLUDED.first_name,last_name=EXCLUDED.last_name,
        email=COALESCE(NULLIF(EXCLUDED.email,''),company_connections.email),
        linkedin_url=COALESCE(NULLIF(EXCLUDED.linkedin_url,''),company_connections.linkedin_url),
        company=EXCLUDED.company,position=EXCLUDED.position,
        connected_on=COALESCE(EXCLUDED.connected_on,company_connections.connected_on),
        updated_by=EXCLUDED.updated_by,updated_at=now(),version=company_connections.version+1
      RETURNING (xmax=0) AS inserted`);
    return { ownerKey, created: result.filter((row) => row.inserted).length, updated: result.filter((row) => !row.inserted).length, skipped: parsed.skipped + parsed.records.length - records.size, total: records.size };
  }
}
