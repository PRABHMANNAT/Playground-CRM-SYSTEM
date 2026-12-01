export type ChatMentionPerson = { key: string; handle: string; name: string };
export type ChatMentionNotice = { id: string; channel: string; sender: string; text: string };

export function chatMentionPath(mention: Pick<ChatMentionNotice, 'id' | 'channel'>) {
  return `/team-chat?${new URLSearchParams({ channel: mention.channel, message: mention.id })}`;
}

const founderHandles = new Map([['adhiraj', 'adi'], ['veer', 'veer'], ['prabh', 'prabh']]);
const reservedHandles = new Set(['socrates', 'adhiraj', ...founderHandles.values()]);

export function chatPersonHandle(founder: string | null, username?: string | null) {
  const founderHandle = founder ? founderHandles.get(founder) : undefined;
  if (founderHandle) return founderHandle;
  const handle = username?.toLowerCase() ?? '';
  return /^[a-z0-9][a-z0-9_.-]{0,62}[a-z0-9]$/.test(handle) && !reservedHandles.has(handle) ? handle : null;
}

export function chatMentionRanges(text: string) {
  return Array.from(text.matchAll(/(^|[\s([{])@([a-z0-9](?:[a-z0-9_.-]*[a-z0-9])?)(?=$|[\s,!?;:)}\]]|\.(?=$|[\s,!?;:)}\]]))/gi), (match) => ({
    start: match.index! + match[1].length,
    end: match.index! + match[0].length,
    handle: match[2].toLowerCase(),
  }));
}

export function mentionedChatHandles(text: string) {
  return new Set(chatMentionRanges(text).map(({ handle }) => handle === 'adhiraj' ? 'adi' : handle));
}

export function chatMentionQuery(text: string, caret: number) {
  const match = text.slice(0, caret).match(/(^|[\s([{])@([a-z0-9_.-]*)$/i);
  if (!match) return null;
  const suffix = text.slice(caret).match(/^[a-z0-9_.-]*/i)?.[0] ?? '';
  return { start: caret - match[2].length - 1, end: caret + suffix.length, query: match[2].toLowerCase() };
}

export function insertChatMention(text: string, handle: string, start: number, end = start) {
  const prefix = text.slice(0, start);
  const suffix = text.slice(end);
  const inserted = `${prefix && !/[\s([{]$/.test(prefix) ? ' ' : ''}@${handle}${/^[\s.,!?;:)\]}]/.test(suffix) ? '' : ' '}`;
  return { text: prefix + inserted + suffix, caret: prefix.length + inserted.length };
}
