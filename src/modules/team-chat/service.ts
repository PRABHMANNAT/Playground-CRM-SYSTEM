import { Prisma, type PrismaClient, type TeamMessage } from '@prisma/client';
import { AppError } from '../../app/errors.js';
import type { ProjectService } from '../projects/service.js';
import type { AppEnv } from '../../config/env.js';
import { JobNames, type JobDispatcher } from '../../lib/jobs/types.js';
import { playgroundChatAnswer, socratesChatQuestion } from '../../../shared/playground-chat-answers.js';
import { generationProviderName } from '../../lib/ai/providers.js';
import type { SocratesService } from '../socrates/service.js';
import { stickerAttachment } from '../../../shared/chat-stickers.js';
import type { DesktopAlertsService } from '../desktop-alerts/service.js';
import { chatPersonHandle, mentionedChatHandles } from '../../../shared/chat-mentions.js';

const CHANNELS = [{ key: 'general', name: 'Leads', description: 'Leads and outreach' }, { key: 'product', name: 'Product', description: 'Product updates' }, { key: 'engineering', name: 'Events', description: 'Meetings and upcoming events' }];
type AttachmentInput = { stickerId: string } | { id: string } | { name: string; size: number; dataUrl: string };
function messageDto(message: TeamMessage, sender: string) {
  const reply = message.deliveryStatus === 'sent' ? playgroundChatAnswer(message.text) : null;
  return { id: message.id, sender, text: message.text, pinned: message.pinned, reactions: message.reactions, createdAt: message.createdAt.toISOString(), ...(reply ? { socratesReply: reply } : {}), ...(message.socratesAnswer ? { socratesAnswer: message.socratesAnswer } : {}), ...(message.socratesStatus === 'failed' ? { socratesFailed: true } : {}), ...(message.scheduledFor ? { scheduledFor: message.scheduledFor.toISOString() } : {}), ...(message.attachment ? { attachment: message.attachment } : {}) };
}
export class TeamChatService {
  constructor(private readonly prisma: PrismaClient, private readonly projects: ProjectService, private readonly options?: { jobs: JobDispatcher; env: AppEnv; socrates?: Pick<SocratesService, 'answerTeamChatQuestion'>; alerts?: Pick<DesktopAlertsService, 'recordChat'> }) {}
  private async members(projectId: string) {
    return this.prisma.projectMember.findMany({ where: { projectId, isActive: true, projectRole: { not: 'client' }, user: { isActive: true, workspaceRoleDefault: { not: 'client' } } }, include: { user: { select: { id: true, founderKey: true, username: true, displayName: true } } }, take: 100 });
  }
  private async ensure(projectId: string, actor: string) {
    const members = await this.members(projectId);
    const existing = new Set((await this.prisma.teamThread.findMany({ where: { projectId }, select: { key: true } })).map((thread) => thread.key));
    const add = async (data: { key: string; kind: string; name: string; description: string; memberIds: string[] }) => {
      if (!existing.has(data.key)) await this.prisma.teamThread.upsert({ where: { projectId_key: { projectId, key: data.key } }, update: {}, create: { projectId, ...data } });
    };
    for (const channel of CHANNELS) await add({ ...channel, kind: 'channel', memberIds: members.map((member) => member.userId) });
    const me = members.find((member) => member.userId === actor);
    if (me) for (const other of members.filter((member) => member.userId !== actor)) {
      const pair = [me.user, other.user];
      await add({ key: `dm:${pair.map((person) => person.founderKey ?? person.id).sort().join(':')}`, kind: 'direct', name: pair.map((person) => person.displayName).join(' & '), description: '', memberIds: pair.map((person) => person.id) });
    }
    const founders = members.filter((member) => ['adhiraj', 'veer', 'prabh'].includes(member.user.founderKey ?? ''));
    if (founders.length === 3) await add({ key: 'group:founders', kind: 'group', name: 'Both', description: 'All three founders', memberIds: founders.map((member) => member.userId) });
    return members;
  }
  async list(projectId: string, actor: string) {
    await this.projects.ensureProjectMemberCanUseSocrates(projectId, actor);
    const members = await this.ensure(projectId, actor);
    const keyFor = (id: string) => members.find((member) => member.userId === id)?.user.founderKey ?? id;
    const threads = await this.prisma.teamThread.findMany({ where: { projectId, OR: [{ kind: 'channel' }, { memberIds: { has: actor } }] }, orderBy: { createdAt: 'asc' }, include: { messages: { where: { deliveryStatus: 'sent' }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 200, include: { sender: { select: { id: true, founderKey: true } } } } } });
    const ids = threads.map((thread) => thread.id);
    const [pending, pinned] = await Promise.all([
      this.prisma.teamMessage.findMany({ where: { threadId: { in: ids }, senderUserId: actor, deliveryStatus: 'pending' }, orderBy: { scheduledFor: 'asc' }, take: 100 }),
      this.prisma.teamMessage.findMany({ where: { threadId: { in: ids }, deliveryStatus: 'sent', pinned: true }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] }),
    ]);
    const counts = ids.length ? await this.prisma.$queryRaw<Array<{ thread_id: string; count: number }>>(Prisma.sql`
      SELECT m.thread_id, COUNT(*)::int AS count FROM team_messages m
      LEFT JOIN team_thread_reads r ON r.thread_id=m.thread_id AND r.user_id=${actor}::uuid
      WHERE m.thread_id IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`))}) AND m.delivery_status='sent' AND m.sender_user_id<>${actor}::uuid
      AND (r.user_id IS NULL OR (m.created_at,m.id)>(r.read_at,COALESCE(r.message_id,'00000000-0000-0000-0000-000000000000'::uuid))) GROUP BY m.thread_id`) : [];
    const notices = ids.length ? await this.prisma.$queryRaw<Array<{ id: string; channel: string; senderId: string; text: string }>>(Prisma.sql`
      SELECT m.id, t.key AS channel, m.sender_user_id AS "senderId", left(m.text, 180) AS text
      FROM team_messages m JOIN team_threads t ON t.id=m.thread_id
      LEFT JOIN team_thread_reads r ON r.thread_id=m.thread_id AND r.user_id=${actor}::uuid
      WHERE t.project_id=${projectId}::uuid AND (t.kind='channel' OR ${actor}::uuid=ANY(t.member_ids))
        AND m.delivery_status='sent' AND m.mentioned_user_ids @> ARRAY[${actor}::uuid]
        AND (r.user_id IS NULL OR (m.created_at,m.id)>(r.read_at,COALESCE(r.message_id,'00000000-0000-0000-0000-000000000000'::uuid)))
      ORDER BY m.created_at DESC, m.id DESC LIMIT 30`) : [];
    const people = members.flatMap(({ user }) => {
      const handle = chatPersonHandle(user.founderKey, user.username);
      return handle ? [{ key: keyFor(user.id), handle, name: user.displayName }] : [];
    });
    const dto = (message: TeamMessage) => messageDto(message, keyFor(message.senderUserId));
    return { people, mentions: notices.map(({ senderId, ...mention }) => ({
      ...mention, sender: members.find((member) => member.userId === senderId)?.user.displayName ?? 'Teammate',
    })), conversations: threads.map((thread) => {
      const recentIds = new Set(thread.messages.map((message) => message.id));
      return { id: thread.key, kind: thread.kind, name: thread.name, description: thread.description,
        members: thread.kind === 'channel' ? members.map((member) => keyFor(member.userId)) : thread.memberIds.map(keyFor),
        unreadCount: counts.find((row) => row.thread_id === thread.id)?.count ?? 0,
        messages: thread.messages.reverse().map(dto),
        olderPinnedMessages: pinned.filter((message) => message.threadId === thread.id && !recentIds.has(message.id)).map(dto),
        scheduledMessages: pending.filter((message) => message.threadId === thread.id).map(dto),
      };
    }) };
  }
  async thread(projectId: string, actor: string, key: string) {
    await this.projects.ensureProjectMemberCanUseSocrates(projectId, actor);
    const thread = await this.prisma.teamThread.findUnique({ where: { projectId_key: { projectId, key } } });
    if (!thread || thread.kind !== 'channel' && !thread.memberIds.includes(actor)) throw new AppError(404, 'Conversation not found', 'conversation_not_found');
    return thread;
  }
  async createChannel(projectId: string, actor: string, name: string, description: string) {
    await this.projects.ensureProjectMemberCanUseSocrates(projectId, actor);
    const normalized = name.trim().toLowerCase().replace(/\s+/g, '-');
    if (!/^[a-z0-9][a-z0-9-]{1,31}$/.test(normalized)) throw new AppError(422, 'Use 2–32 letters, numbers, or hyphens', 'invalid_channel_name');
    const members = await this.members(projectId);
    try { const channel = await this.prisma.teamThread.create({ data: { projectId, key: normalized, name: normalized, kind: 'channel', description: description.trim(), memberIds: members.map((member) => member.userId) } }); return { id: channel.key }; }
    catch (error) { if ((error as { code?: string }).code === 'P2002') throw new AppError(409, 'A channel with this name already exists', 'channel_exists'); throw error; }
  }
  async getMessage(projectId: string, actor: string, key: string, messageId: string) {
    const thread = await this.thread(projectId, actor, key);
    const message = await this.prisma.teamMessage.findFirst({
      where: { id: messageId, threadId: thread.id, deliveryStatus: 'sent' },
      include: { sender: { select: { founderKey: true } } },
    });
    if (!message) throw new AppError(404, 'Message not found', 'message_not_found');
    return messageDto(message, message.sender.founderKey ?? message.senderUserId);
  }
  async send(projectId: string, actor: string, key: string, text: string, attachment?: AttachmentInput, scheduledFor?: string) {
    const thread = await this.thread(projectId, actor, key);
    if (!text.trim() && !attachment) throw new AppError(422, 'Write a message or attach a file', 'empty_message');
    let savedAttachment: Prisma.InputJsonValue | undefined;
    if (attachment && 'stickerId' in attachment) {
      try { savedAttachment = stickerAttachment(attachment.stickerId); }
      catch { throw new AppError(422, 'Choose a sticker from the library', 'invalid_sticker'); }
    } else if (attachment && 'id' in attachment) {
      const upload = await this.prisma.teamChatUpload.findFirst({ where: { id: attachment.id, threadId: thread.id, userId: actor, status: 'ready' } });
      if (!upload) throw new AppError(422, 'The attachment is not ready for this conversation', 'invalid_attachment');
      savedAttachment = { id: upload.id, name: upload.name, mime: upload.mime, size: upload.size };
    } else if (attachment) {
      const match = /^data:[a-zA-Z0-9.+/-]*;base64,([a-zA-Z0-9+/=]+)$/.exec(attachment.dataUrl);
      if (!match || Buffer.from(match[1], 'base64').length > 1000000) throw new AppError(422, 'Choose an attachment smaller than 1 MB', 'invalid_attachment');
      savedAttachment = attachment;
    }
    const due = scheduledFor ? new Date(scheduledFor) : null;
    if (due && (!Number.isFinite(due.getTime()) || due.getTime() < Date.now() + 10000 || due.getTime() > Date.now() + 365 * 86400000)) throw new AppError(422, 'Choose a future time within the next year', 'invalid_schedule');
    const handles = mentionedChatHandles(text);
    handles.delete('socrates');
    const mentionedUserIds = handles.size ? (await this.members(projectId))
      .filter(({ user }) => user.id !== actor && (thread.kind === 'channel' || thread.memberIds.includes(user.id)) && handles.has(chatPersonHandle(user.founderKey, user.username) ?? ''))
      .map(({ userId }) => userId) : [];
    const create = async (db: Prisma.TransactionClient) => {
      const message = await db.teamMessage.create({ data: { threadId: thread.id, senderUserId: actor, text: text.trim(), mentionedUserIds, createdAt: new Date(), deliveryStatus: due ? 'pending' : 'sent', scheduledFor: due, ...(savedAttachment ? { attachment: savedAttachment } : {}) } });
      if (!due) await this.options?.alerts?.recordChat(db, thread, actor);
      return message;
    };
    const message = !due && this.options?.alerts ? await this.prisma.$transaction(create) : await create(this.prisma);
    if (due && this.options?.env.QUEUE_MODE === 'bullmq') {
      // PostgreSQL has accepted the schedule. The recovery loop delivers it if the
      // bounded enqueue fails, and the dispatcher records the failure.
      await this.options.jobs.enqueue(JobNames.deliverTeamMessage, { messageId: message.id }, `chat-delivery-${message.id}`, { delayMs: due.getTime() - Date.now() }).catch(() => undefined);
    }
    if (!due) await this.answerMention(projectId, actor, message.id, message.text);
    return { id: message.id, scheduledFor: due?.toISOString() ?? null };
  }
  private async answerMention(projectId: string, actor: string, messageId: string, text: string) {
    const question = socratesChatQuestion(text);
    if (!question || playgroundChatAnswer(text) || !this.options?.socrates || !generationProviderName(this.options.env)) return;
    let answer: string | null = null;
    try {
      answer = await this.options.socrates.answerTeamChatQuestion(projectId, actor, question);
    } catch {
      // A provider failure must never undo a posted message.
    }
    await this.prisma.teamMessage.updateMany({
      where: { id: messageId, deliveryStatus: 'sent' },
      data: { socratesAnswer: answer, socratesStatus: answer ? 'answered' : 'failed', version: { increment: 1 } },
    });
  }
  async markRead(projectId: string, actor: string, key: string, messageId: string) {
    const thread = await this.thread(projectId, actor, key);
    const message = await this.prisma.teamMessage.findFirst({ where: { id: messageId, threadId: thread.id, deliveryStatus: 'sent' }, select: { id: true } });
    if (!message) throw new AppError(404, 'Message not found', 'message_not_found');
    await this.prisma.$executeRaw(Prisma.sql`INSERT INTO team_thread_reads (thread_id,user_id,read_at,message_id)
      SELECT thread_id,${actor}::uuid,created_at,id FROM team_messages WHERE id=${message.id}::uuid
      ON CONFLICT (thread_id,user_id) DO UPDATE SET read_at=EXCLUDED.read_at,message_id=EXCLUDED.message_id
      WHERE (team_thread_reads.read_at,COALESCE(team_thread_reads.message_id,'00000000-0000-0000-0000-000000000000'::uuid))<(EXCLUDED.read_at,EXCLUDED.message_id)`);
    return { ok: true };
  }
  async cancelScheduled(projectId: string, actor: string, key: string, messageId: string) {
    const thread = await this.thread(projectId, actor, key);
    const changed = await this.prisma.teamMessage.updateMany({ where: { id: messageId, threadId: thread.id, senderUserId: actor, deliveryStatus: 'pending' }, data: { deliveryStatus: 'cancelled' } });
    if (!changed.count) throw new AppError(409, 'This scheduled message has already been sent or cancelled', 'schedule_changed');
    return { ok: true };
  }
  async deliverScheduled(messageId: string) {
    const message = await this.prisma.teamMessage.findFirst({ where: { id: messageId, deliveryStatus: 'pending', scheduledFor: { lte: new Date() } }, include: { thread: true, sender: { select: { isActive: true, workspaceRoleDefault: true } } } });
    if (!message) return;
    const member = await this.prisma.projectMember.findFirst({ where: { projectId: message.thread.projectId, userId: message.senderUserId, isActive: true } });
    const allowed = member && message.sender.isActive && message.sender.workspaceRoleDefault !== 'client' && (message.thread.kind === 'channel' || message.thread.memberIds.includes(message.senderUserId));
    const deliver = async (db: Prisma.TransactionClient) => {
      const delivered = await db.teamMessage.updateMany({ where: { id: message.id, deliveryStatus: 'pending', scheduledFor: { lte: new Date() } }, data: { deliveryStatus: allowed ? 'sent' : 'cancelled', ...(allowed ? { createdAt: new Date(), version: { increment: 1 } } : {}) } });
      if (allowed && delivered.count) await this.options?.alerts?.recordChat(db, message.thread, message.senderUserId);
      return delivered;
    };
    const delivered = allowed && this.options?.alerts ? await this.prisma.$transaction(deliver) : await deliver(this.prisma);
    if (allowed && delivered.count) await this.answerMention(message.thread.projectId, message.senderUserId, message.id, message.text);
  }
  async recoverDueScheduled() {
    const due = await this.prisma.teamMessage.findMany({ where: { deliveryStatus: 'pending', scheduledFor: { lte: new Date() } }, select: { id: true }, take: 50 });
    for (const message of due) await this.deliverScheduled(message.id);
  }
  async setMessagePin(projectId: string, actor: string, key: string, messageId: string, pinned: boolean) {
    const thread = await this.thread(projectId, actor, key);
    const where = { id: messageId, threadId: thread.id, deliveryStatus: 'sent' };
    const changed = await this.prisma.teamMessage.updateMany({
      where: { ...where, pinned: !pinned },
      data: { pinned, version: { increment: 1 } },
    });
    if (!changed.count && !await this.prisma.teamMessage.findFirst({ where, select: { id: true } })) {
      throw new AppError(404, 'Message not found', 'message_not_found');
    }
    return { pinned };
  }
  async mutateMessage(projectId: string, actor: string, key: string, messageId: string, emoji?: string) {
    const thread = await this.thread(projectId, actor, key);
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: actor }, select: { founderKey: true } });
    for (let attempt = 0; attempt < 4; attempt++) {
      const message = await this.prisma.teamMessage.findFirst({ where: { id: messageId, threadId: thread.id, deliveryStatus: 'sent' } });
      if (!message) throw new AppError(404, 'Message not found', 'message_not_found');
      const reactions = message.reactions as Record<string, string[]>; const actorKey = user.founderKey ?? actor; const people = emoji ? reactions[emoji] ?? [] : [];
      const data = emoji ? { reactions: { ...reactions, [emoji]: people.includes(actorKey) ? people.filter((id) => id !== actorKey) : [...people, actorKey] } as Prisma.InputJsonValue } : { pinned: !message.pinned };
      if ((await this.prisma.teamMessage.updateMany({ where: { id: message.id, threadId: thread.id, version: message.version }, data: { ...data, version: { increment: 1 } } })).count === 1) return { ok: true };
    }
    throw new AppError(409, 'This message changed. Please try again', 'message_conflict');
  }
}
