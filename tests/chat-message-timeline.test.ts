import { describe, expect, it } from 'vitest';
import { buildChatTimeline } from '../apps/beta-web/src/features/team-chat/messageTimeline.js';
import type { TeamMessage } from '../apps/beta-web/src/features/team-chat/store.js';

function message(sender: string, date: Date, text = 'A message'): TeamMessage {
  const createdAt = date.toISOString();
  return { id: `${sender}:${createdAt}`, sender, createdAt, text, reactions: {}, pinned: false };
}

describe('the Team chat message timeline', () => {
  it('joins nearby messages from the same sender and separates a new sender or a longer pause', () => {
    const items = buildChatTimeline([
      message('prabh', new Date(2026, 11, 1, 18, 0)),
      message('prabh', new Date(2026, 11, 1, 18, 5)),
      message('prabh', new Date(2026, 11, 1, 18, 11)),
      message('veer', new Date(2026, 11, 1, 18, 12)),
    ], '');
    expect(items.map(({ joinsPrevious, joinsNext }) => [joinsPrevious, joinsNext]))
      .toEqual([[false, true], [true, false], [false, false], [false, false]]);
  });

  it('starts a new group at midnight and after a Socrates response', () => {
    const items = buildChatTimeline([
      message('prabh', new Date(2026, 11, 1, 23, 59)),
      message('prabh', new Date(2026, 11, 2, 0, 0), '@Socrates What is Playground?'),
      message('prabh', new Date(2026, 11, 2, 0, 1)),
    ], '');
    expect(items.map(({ startsDay, showSocrates, joinsNext }) => [startsDay, showSocrates, joinsNext]))
      .toEqual([[true, false, false], [true, true, false], [false, false, false]]);
  });

  it('keeps search results independent when a message between them is filtered out', () => {
    const items = buildChatTimeline([
      message('prabh', new Date(2026, 11, 1, 18, 0), 'Roadmap draft'),
      message('veer', new Date(2026, 11, 1, 18, 1)),
      message('prabh', new Date(2026, 11, 1, 18, 2), 'Roadmap review'),
    ], 'roadmap');
    expect(items.map(({ message: entry }) => entry.text)).toEqual(['Roadmap draft', 'Roadmap review']);
    expect(items.every(({ joinsPrevious, joinsNext }) => !joinsPrevious && !joinsNext)).toBe(true);
  });
});
