export const SOCRATES_MENTION = '@Socrates';

/** Only standalone mentions count; email addresses and longer handles stay ordinary text. */
export function socratesMentionRanges(text: string) {
  const pattern = /(^|[\s([{])(@socrates)(?=$|[\s.,!?;:)\]}])/gi;
  return Array.from(text.matchAll(pattern), (match) => ({ start: match.index! + match[1].length, end: match.index! + match[0].length }));
}

export function socratesMentionQuery(text: string, caret: number) {
  const match = text.slice(0, caret).match(/(^|[\s([{])@([a-z]*)$/i);
  const suffix = text.slice(caret).match(/^[a-z]*/i)?.[0] ?? '';
  if (!match || !'socrates'.startsWith((match[2] + suffix).toLowerCase())) return null;
  return { start: caret - match[2].length - 1, end: caret + suffix.length };
}

export function insertSocratesMention(text: string, start: number, end = start) {
  const prefix = text.slice(0, start);
  const suffix = text.slice(end);
  const inserted = `${prefix && !/[\s([{]$/.test(prefix) ? ' ' : ''}${SOCRATES_MENTION}${/^\s/.test(suffix) ? '' : ' '}`;
  return { text: prefix + inserted + suffix, caret: prefix.length + inserted.length };
}
