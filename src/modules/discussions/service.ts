import type { Prisma, PrismaClient } from '@prisma/client';
import { AppError } from '../../app/errors.js';
import type { ProjectService } from '../projects/service.js';
import type { DiscussionKind } from '../../../shared/discussions.js';

const summary = {
  id: true, kind: true, title: true, createdBy: true, otherPartyId: true,
  reviewerIds: true, createdAt: true, resolvedAt: true,
  _count: { select: { feedback: true, votes: true } },
} satisfies Prisma.WorkspaceDiscussionSelect;

type SummaryRow = Prisma.WorkspaceDiscussionGetPayload<{ select: typeof summary }>;
type CreateDiscussion = { kind: DiscussionKind; title: string; body: string; otherPartyId?: string; options?: string[] };

function toSummary({ _count, ...row }: SummaryRow, actor: string, hasResponded: boolean) {
  return {
    ...row,
    kind: row.kind as DiscussionKind,
    feedbackCount: _count.feedback,
    voteCount: _count.votes,
    needsReview: !row.resolvedAt && row.reviewerIds.includes(actor) && !hasResponded,
  };
}

export class DiscussionsService {
  constructor(private readonly db: PrismaClient, private readonly projects: ProjectService) {}

  access(projectId: string, actor: string) {
    return this.projects.ensureProjectMemberCanUseSocrates(projectId, actor);
  }

  private async activeMembers(projectId: string) {
    return this.db.projectMember.findMany({
      where: { projectId, isActive: true, projectRole: { in: ['manager', 'dev'] }, user: { isActive: true } },
      select: { user: { select: { id: true, displayName: true } } },
      orderBy: { user: { displayName: 'asc' } },
    });
  }

  async list(projectId: string, actor: string, filters: { kind?: DiscussionKind; status?: 'open' | 'closed'; cursor?: string }) {
    await this.access(projectId, actor);
    const { kind, status, cursor } = filters;
    const anchor = cursor ? await this.db.workspaceDiscussion.findFirst({ where: { projectId, id: cursor }, select: { id: true, createdAt: true } }) : null;
    if (cursor && !anchor) throw new AppError(404, 'Discussion page not found.', 'discussion_not_found');
    const [rows, members] = await Promise.all([
      this.db.workspaceDiscussion.findMany({
        where: {
          projectId, kind,
          resolvedAt: status === 'open' ? null : status === 'closed' ? { not: null } : undefined,
          OR: anchor ? [{ createdAt: { lt: anchor.createdAt } }, { createdAt: anchor.createdAt, id: { lt: anchor.id } }] : undefined,
        },
        select: { ...summary, feedback: { where: { userId: actor }, select: { resolved: true } } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 31,
      }),
      this.activeMembers(projectId),
    ]);
    const page = rows.slice(0, 30);
    return {
      items: page.map(({ feedback, ...row }) => toSummary(row, actor, feedback.some((entry) => entry.resolved))),
      members: members.map(({ user }) => ({ id: user.id, name: user.displayName })),
      nextCursor: rows.length > page.length ? page.at(-1)!.id : null,
    };
  }

  async create(projectId: string, actor: string, input: CreateDiscussion, image?: { mime: string; content: Buffer }) {
    await this.access(projectId, actor);
    const others = (await this.activeMembers(projectId)).map(({ user }) => user.id).filter((id) => id !== actor);
    const otherPartyId = input.kind === 'conflict' ? input.otherPartyId : undefined;
    if (input.kind === 'conflict' && (!otherPartyId || !others.includes(otherPartyId))) {
      throw new AppError(422, 'Choose another active teammate for the conflict.', 'invalid_discussion_party');
    }
    const reviewerIds = input.kind === 'poll' ? [] : others.filter((id) => id !== otherPartyId);
    if (input.kind !== 'poll' && reviewerIds.length === 0) {
      throw new AppError(422, input.kind === 'conflict' ? 'A neutral teammate is required.' : 'Add another teammate before posting a doubt.', 'discussion_needs_reviewer');
    }
    return this.db.workspaceDiscussion.create({
      data: {
        projectId, createdBy: actor, kind: input.kind, title: input.title, body: input.body,
        otherPartyId, reviewerIds, options: input.options ?? [], imageMime: image?.mime,
        image: image && { create: { content: image.content } },
      },
      select: { id: true },
    });
  }

  async detail(projectId: string, actor: string, id: string) {
    await this.access(projectId, actor);
    const row = await this.db.workspaceDiscussion.findFirst({
      where: { id, projectId },
      select: {
        ...summary, body: true, imageMime: true, options: true, resolution: true, resolvedBy: true,
        feedback: { select: { userId: true, body: true, resolved: true, updatedAt: true }, orderBy: { updatedAt: 'asc' } },
        votes: { select: { userId: true, optionIndex: true } },
      },
    });
    if (!row) throw new AppError(404, 'Discussion not found.', 'discussion_not_found');
    const { feedback, votes, imageMime, options, resolution, resolvedBy, body, ...metadata } = row;
    const tally = options.map(() => 0);
    for (const vote of votes) tally[vote.optionIndex] += 1;
    return {
      ...toSummary(metadata, actor, feedback.some((entry) => entry.userId === actor && entry.resolved)),
      body, hasImage: Boolean(imageMime), options, tally, resolution, resolvedBy, feedback,
      myVote: votes.find((vote) => vote.userId === actor)?.optionIndex ?? null,
    };
  }

  async image(projectId: string, actor: string, id: string) {
    await this.access(projectId, actor);
    const row = await this.db.workspaceDiscussion.findFirst({ where: { id, projectId }, select: { imageMime: true, image: true } });
    if (!row?.imageMime || !row.image) throw new AppError(404, 'Image not found.', 'discussion_image_not_found');
    return { mime: row.imageMime, content: Buffer.from(row.image.content) };
  }

  private async change<T>(projectId: string, actor: string, id: string, action: (tx: Prisma.TransactionClient, row: Prisma.WorkspaceDiscussionGetPayload<object>) => Promise<T>) {
    await this.access(projectId, actor);
    return this.db.$transaction(async (tx) => {
      // Serialize votes, feedback and closure for this discussion only.
      await tx.$queryRaw`SELECT id FROM workspace_discussions WHERE id = ${id}::uuid AND project_id = ${projectId}::uuid FOR UPDATE`;
      const row = await tx.workspaceDiscussion.findFirst({ where: { id, projectId } });
      if (!row) throw new AppError(404, 'Discussion not found.', 'discussion_not_found');
      if (row.resolvedAt) throw new AppError(409, 'This discussion is already closed.', 'discussion_closed');
      return action(tx, row);
    });
  }

  async feedback(projectId: string, actor: string, id: string, body: string, resolved: boolean) {
    return this.change(projectId, actor, id, async (tx, row) => {
      const reviewer = row.reviewerIds.includes(actor);
      const participant = row.kind === 'conflict' && row.otherPartyId === actor;
      if ((!reviewer && !participant) || (resolved && !reviewer)) {
        throw new AppError(403, 'Only an assigned reviewer can mark this resolved.', 'discussion_reviewer_required');
      }
      const key = { discussionId: id, userId: actor };
      await tx.workspaceDiscussionFeedback.upsert({
        where: { discussionId_userId: key }, create: { ...key, body, resolved }, update: { body, resolved, seenAt: null },
      });
      if (!resolved) return { closed: false };
      if (row.kind === 'doubt') {
        const approvals = await tx.workspaceDiscussionFeedback.count({ where: { discussionId: id, userId: { in: row.reviewerIds }, resolved: true } });
        if (approvals < row.reviewerIds.length) return { closed: false };
      }
      await tx.workspaceDiscussion.update({ where: { id }, data: { resolvedAt: new Date(), resolvedBy: actor, resolution: row.kind === 'conflict' ? body : null } });
      return { closed: true };
    });
  }

  async vote(projectId: string, actor: string, id: string, optionIndex: number) {
    return this.change(projectId, actor, id, async (tx, row) => {
      if (row.kind !== 'poll' || optionIndex < 0 || optionIndex >= row.options.length) throw new AppError(422, 'Choose an option from this poll.', 'invalid_discussion_vote');
      const key = { discussionId: id, userId: actor };
      await tx.workspaceDiscussionVote.upsert({ where: { discussionId_userId: key }, create: { ...key, optionIndex }, update: { optionIndex } });
      return { ok: true };
    });
  }

  async closePoll(projectId: string, actor: string, id: string) {
    return this.change(projectId, actor, id, async (tx, row) => {
      if (row.kind !== 'poll' || row.createdBy !== actor) throw new AppError(403, 'Only the poll author can close it.', 'discussion_author_required');
      await tx.workspaceDiscussion.update({ where: { id }, data: { resolvedAt: new Date(), resolvedBy: actor } });
      return { ok: true };
    });
  }

  async notices(projectId: string, actor: string) {
    await this.access(projectId, actor);
    const rows = await this.db.workspaceDiscussion.findMany({
      where: { projectId, createdBy: actor, feedback: { some: { seenAt: null } } },
      orderBy: { createdAt: 'desc' }, take: 20,
      select: { id: true, title: true, kind: true, _count: { select: { feedback: { where: { seenAt: null } } } } },
    });
    return rows.map(({ _count, ...row }) => ({ ...row, count: _count.feedback }));
  }

  async markSeen(projectId: string, actor: string, id: string, through: Date) {
    await this.access(projectId, actor);
    await this.db.workspaceDiscussionFeedback.updateMany({
      where: { discussionId: id, discussion: { projectId, createdBy: actor }, seenAt: null, updatedAt: { lte: through } },
      data: { seenAt: new Date() },
    });
    return { ok: true };
  }
}
