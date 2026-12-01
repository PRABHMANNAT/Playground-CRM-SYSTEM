import { playgroundChatAnswer } from '../../../../../shared/playground-chat-answers.js';
import { socratesMentionRanges } from './socratesMention.js';
import type { TeamMessage } from './store.js';

const GROUP_WINDOW_MS = 5 * 60 * 1000;

export function buildChatTimeline(messages: readonly TeamMessage[], search: string) {
  const query = search.toLowerCase();
  const visible = messages.flatMap((message, index) => {
    if (query && !`${message.text} ${message.sender}`.toLowerCase().includes(query)) return [];
    const sentAt = new Date(message.createdAt);
    const reply = message.socratesReply ?? playgroundChatAnswer(message.text);
    return [{ message, index, sentAt, day: sentAt.toDateString(), reply, showSocrates: Boolean(reply || socratesMentionRanges(message.text).length) }];
  });

  function joins(previous: typeof visible[number] | undefined, next: typeof visible[number] | undefined) {
    if (!previous || !next || previous.showSocrates || next.index !== previous.index + 1 || previous.day !== next.day || previous.message.sender !== next.message.sender) return false;
    const gap = next.sentAt.getTime() - previous.sentAt.getTime();
    return gap >= 0 && gap <= GROUP_WINDOW_MS;
  }

  return visible.map((item, index) => ({
    message: item.message,
    reply: item.reply,
    showSocrates: item.showSocrates,
    startsDay: visible[index - 1]?.day !== item.day,
    joinsPrevious: joins(visible[index - 1], item),
    joinsNext: joins(item, visible[index + 1]),
  }));
}
