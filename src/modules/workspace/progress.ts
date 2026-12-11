import type { FastifyInstance } from 'fastify';
import { Prisma, type ProgressUpdate } from '@prisma/client';
import { z } from 'zod';
import { internalAuthGuard } from '../../app/auth.js';
import { PROGRESS_STATUSES, type ProgressEntry, type ProgressMember, type ProgressStatus } from '../../../shared/progress.js';

const params = z.object({ projectId: z.string().uuid() });
export const progressInput = z.object({
  requestId: z.string().uuid(), status: z.enum(PROGRESS_STATUSES),
  completed: z.string().trim().min(1).max(4000),
  nextSteps: z.string().trim().max(4000).default(''),
  blockers: z.string().trim().max(2000).default(''),
}).strict();
const query = z.object({ userId: z.string().uuid().optional(), cursor: z.string().uuid().optional() }).strict();
const author = { id: true, displayName: true, founderKey: true } as const;
function entry(row: ProgressUpdate & { user: { displayName: string; founderKey: string | null } }): ProgressEntry {
  return { id: row.id, userId: row.userId, name: row.user.displayName, founderKey: row.user.founderKey,
    status: row.status as ProgressStatus, completed: row.completed, nextSteps: row.nextSteps, blockers: row.blockers,
    createdAt: row.createdAt.toISOString() };
}
export async function registerProgressRoutes(app: FastifyInstance) {
  const { prisma, services: { projectService } } = app.appContext;
  const path = '/projects/:projectId/workspace/progress';
  app.get(path, internalAuthGuard(async (request, reply) => {
    const { projectId } = params.parse(request.params);
    const { userId, cursor } = query.parse(request.query);
    await projectService.ensureProjectMemberCanUseSocrates(projectId, request.authUser!.userId);
    const [rows, summaries] = await Promise.all([
      prisma.progressUpdate.findMany({
        where: { projectId, ...(userId ? { userId } : {}) },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 51,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        include: { user: { select: author } },
      }),
      prisma.$queryRaw<Array<{
        userId: string; name: string; founderKey: string | null;
        totalTasks: number; doneTasks: number; blockedTasks: number;
        id: string | null; status: ProgressStatus | null; completed: string | null;
        nextSteps: string | null; blockers: string | null; createdAt: Date | null;
      }>>(Prisma.sql`
        SELECT u.id AS "userId", u.display_name AS name, u.founder_key AS "founderKey",
          COALESCE(t.total, 0)::int AS "totalTasks", COALESCE(t.done, 0)::int AS "doneTasks",
          COALESCE(t.blocked, 0)::int AS "blockedTasks",
          latest.id, latest.status, latest.completed, latest.next_steps AS "nextSteps",
          latest.blockers, latest.created_at AS "createdAt"
        FROM project_members m JOIN users u ON u.id = m.user_id
        LEFT JOIN (
          SELECT owner_key, COUNT(*) AS total,
            COUNT(*) FILTER (WHERE status = 'done') AS done,
            COUNT(*) FILTER (WHERE status = 'blocked') AS blocked
          FROM project_responsibilities WHERE project_id = ${projectId}::uuid AND deleted_at IS NULL GROUP BY owner_key
        ) t ON t.owner_key = u.founder_key
        LEFT JOIN LATERAL (
          SELECT id, status, completed, next_steps, blockers, created_at FROM progress_updates
          WHERE project_id = ${projectId}::uuid AND user_id = u.id ORDER BY created_at DESC, id DESC LIMIT 1
        ) latest ON true
        WHERE m.project_id = ${projectId}::uuid AND m.is_active AND u.is_active
          AND m.project_role <> 'client' AND u.workspace_role_default <> 'client'
        ORDER BY u.display_name, u.id
      `),
    ]);
    const members: ProgressMember[] = summaries.map((row) => ({
      userId: row.userId, name: row.name, founderKey: row.founderKey,
      totalTasks: row.totalTasks, doneTasks: row.doneTasks, blockedTasks: row.blockedTasks,
      latest: row.id ? { id: row.id, userId: row.userId, name: row.name, founderKey: row.founderKey,
        status: row.status!, completed: row.completed!, nextSteps: row.nextSteps!, blockers: row.blockers!,
        createdAt: row.createdAt!.toISOString() } : null,
    }));
    const items = rows.slice(0, 50).map(entry);
    return reply.header('cache-control', 'private, no-store').send({
      data: { items, members, nextCursor: rows.length > 50 ? items.at(-1)!.id : null }, meta: null, error: null,
    });
  }));
  app.post(path, internalAuthGuard(async (request, reply) => {
    const { projectId } = params.parse(request.params);
    const values = progressInput.parse(request.body);
    const userId = request.authUser!.userId;
    await projectService.ensureProjectMemberCanUseSocrates(projectId, userId);
    // A retry of the same submission returns its original update.
    const saved = await prisma.progressUpdate.upsert({
      where: { projectId_userId_requestId: { projectId, userId, requestId: values.requestId } },
      update: {}, create: { projectId, userId, ...values }, include: { user: { select: author } },
    }).catch(async (error: unknown) => {
      // Concurrent retries can race when Prisma includes the author relation.
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') throw error;
      return prisma.progressUpdate.findUniqueOrThrow({
        where: { projectId_userId_requestId: { projectId, userId, requestId: values.requestId } },
        include: { user: { select: author } },
      });
    });
    return reply.header('cache-control', 'private, no-store').send({ data: entry(saved), meta: null, error: null });
  }));
}
