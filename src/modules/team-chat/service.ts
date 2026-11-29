import type { Prisma, PrismaClient } from "@prisma/client";
import { AppError } from "../../app/errors.js";
import type { ProjectService } from "../projects/service.js";

export class TeamChatService {
  constructor(private readonly prisma: PrismaClient, private readonly projects: ProjectService) {}
  private async members(projectId: string) {
    return this.prisma.projectMember.findMany({ where: { projectId, isActive: true, user: { isActive: true, workspaceRoleDefault: { not: "client" } } }, include: { user: { select: { id: true, founderKey: true, displayName: true } } }, take: 100 });
  }
  private async ensure(projectId: string) {
    const members = await this.members(projectId);
    const ids = members.map((member) => member.userId);
    for (const name of ["general", "product", "engineering"]) await this.prisma.teamThread.upsert({ where: { projectId_key: { projectId, key: name } }, update: {}, create: { projectId, key: name, name, kind: "channel", description: `The team's ${name} conversation.`, memberIds: ids } });
    for (let i = 0; i < members.length; i++) for (let j = i + 1; j < members.length; j++) {
      const pair = [members[i].user, members[j].user];
      const key = `dm:${pair.map((person) => person.founderKey ?? person.id).sort().join(":")}`;
      await this.prisma.teamThread.upsert({ where: { projectId_key: { projectId, key } }, update: {}, create: { projectId, key, kind: "direct", name: pair.map((person) => person.displayName).join(" & "), memberIds: pair.map((person) => person.id), description: "A direct conversation between teammates." } });
    }
    return members;
  }
  async list(projectId: string, actor: string) {
    await this.projects.ensureProjectMemberCanUseSocrates(projectId, actor);
    const members = await this.ensure(projectId);
    const keyFor = (id: string) => members.find((member) => member.userId === id)?.user.founderKey ?? id;
    const threads = await this.prisma.teamThread.findMany({ where: { projectId, OR: [{ kind: "channel" }, { memberIds: { has: actor } }] }, orderBy: { createdAt: "asc" }, include: { messages: { orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 200, include: { sender: { select: { id: true, founderKey: true } } } } } });
    return { conversations: threads.map((thread) => ({ id: thread.key, kind: thread.kind, name: thread.name, description: thread.description,
      members: thread.kind === "channel" ? members.map((member) => keyFor(member.userId)) : thread.memberIds.map(keyFor),
      messages: thread.messages.reverse().map((message) => ({ id: message.id, sender: message.sender.founderKey ?? message.senderUserId, text: message.text, pinned: message.pinned, reactions: message.reactions, createdAt: message.createdAt.toISOString(), ...(message.attachment ? { attachment: message.attachment } : {}) })),
    })) };
  }
  private async thread(projectId: string, actor: string, key: string) {
    await this.projects.ensureProjectMemberCanUseSocrates(projectId, actor);
    const thread = await this.prisma.teamThread.findUnique({ where: { projectId_key: { projectId, key } } });
    if (!thread || thread.kind === "direct" && !thread.memberIds.includes(actor)) throw new AppError(404, "Conversation not found", "conversation_not_found");
    return thread;
  }
  async createChannel(projectId: string, actor: string, name: string, description: string) {
    await this.projects.ensureProjectMemberCanUseSocrates(projectId, actor);
    const normalized = name.trim().toLowerCase().replace(/\s+/g, "-");
    if (!/^[a-z0-9][a-z0-9-]{1,31}$/.test(normalized)) throw new AppError(422, "Use 2–32 letters, numbers, or hyphens", "invalid_channel_name");
    const members = await this.members(projectId);
    try {
      // Channel names are also unique keys, so simultaneous duplicate creation is rejected.
      const channel = await this.prisma.teamThread.create({ data: { projectId, key: normalized, name: normalized, kind: "channel", description: description.trim(), memberIds: members.map((member) => member.userId) } });
      return { id: channel.key };
    } catch (error) {
      if ((error as { code?: string }).code === "P2002") throw new AppError(409, "A channel with this name already exists", "channel_exists");
      throw error;
    }
  }
  async send(projectId: string, actor: string, key: string, text: string, attachment?: { name: string; size: number; dataUrl: string }) {
    const thread = await this.thread(projectId, actor, key);
    if (!text.trim() && !attachment) throw new AppError(422, "Write a message or attach a file", "empty_message");
    if (attachment) {
      const match = /^data:[a-zA-Z0-9.+/-]*;base64,([a-zA-Z0-9+/=]+)$/.exec(attachment.dataUrl);
      if (!match || Buffer.from(match[1], "base64").length > 1000000) throw new AppError(422, "Choose an attachment smaller than 1 MB", "invalid_attachment");
    }
    const message = await this.prisma.teamMessage.create({ data: { threadId: thread.id, senderUserId: actor, text: text.trim(), ...(attachment ? { attachment } : {}) } });
    return { id: message.id };
  }
  async mutateMessage(projectId: string, actor: string, key: string, messageId: string, emoji?: string) {
    const thread = await this.thread(projectId, actor, key);
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: actor }, select: { founderKey: true } });
    for (let attempt = 0; attempt < 4; attempt++) {
      const message = await this.prisma.teamMessage.findFirst({ where: { id: messageId, threadId: thread.id } });
      if (!message) throw new AppError(404, "Message not found", "message_not_found");
      const reactions = message.reactions as Record<string, string[]>;
      const actorKey = user.founderKey ?? actor;
      const people = emoji ? reactions[emoji] ?? [] : [];
      const data = emoji ? { reactions: { ...reactions, [emoji]: people.includes(actorKey) ? people.filter((id) => id !== actorKey) : [...people, actorKey] } as Prisma.InputJsonValue } : { pinned: !message.pinned };
      const updated = await this.prisma.teamMessage.updateMany({ where: { id: message.id, threadId: thread.id, version: message.version }, data: { ...data, version: { increment: 1 } } });
      if (updated.count === 1) return { ok: true };
    }
    throw new AppError(409, "This message changed. Please try again", "message_conflict");
  }
}
