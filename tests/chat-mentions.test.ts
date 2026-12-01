import { describe, expect, it } from 'vitest';
import { chatMentionPath, chatMentionQuery, chatPersonHandle, insertChatMention, mentionedChatHandles } from '../shared/chat-mentions.js';

describe('teammate mentions', () => {
  it('recognizes standalone handles and deduplicates founder aliases', () => {
    expect([...mentionedChatHandles('(@Adhiraj) @ADI. @Veer! a@prabh.net @prabh-someone')])
      .toEqual(['adi', 'veer', 'prabh-someone']);
  });

  it('uses a stable handle for founders and keeps Socrates reserved', () => {
    expect(chatPersonHandle('adhiraj', 'changed')).toBe('adi');
    expect(chatPersonHandle(null, 'TEAM.Member')).toBe('team.member');
    expect(chatPersonHandle(null, 'Socrates')).toBeNull();
    expect(chatPersonHandle(null, 'adi')).toBeNull();
  });

  it('replaces a partially typed mention without losing surrounding text', () => {
    const text = 'Hi @adhi, please review';
    expect(chatMentionQuery(text, 6)).toEqual({ start: 3, end: 8, query: 'ad' });
    expect(insertChatMention(text, 'adi', 3, 8).text).toBe('Hi @adi, please review');
    expect(chatMentionQuery('mail@example', 12)).toBeNull();
  });

  it('links to the message in its own conversation', () => {
    expect(chatMentionPath({ id: 'abc', channel: 'group:founders' })).toBe('/team-chat?channel=group%3Afounders&message=abc');
  });
});
