import { describe, expect, it } from 'vitest';
import { insertSocratesMention, socratesMentionQuery, socratesMentionRanges } from '../apps/beta-web/src/features/team-chat/socratesMention.js';
import { socratesChatQuestion } from '../shared/playground-chat-answers.js';

describe('Socrates chat mentions', () => {
  it('only sends messages containing a complete mention and a question or request', () => {
    expect(socratesChatQuestion('@Socrates, suggest three goals')).toBe('suggest three goals');
    for (const value of ['@Socrates', '@Socrates!', 'adi@socrates.com', '@socrates-other explain this', 'suggest three goals']) expect(socratesChatQuestion(value)).toBeNull();
  });
  it('offers the agent at a standalone @ and filters typed prefixes without matching emails', () => {
    expect(socratesMentionQuery('@', 1)).toEqual({ start: 0, end: 1 });
    expect(socratesMentionQuery('Ask @SOc', 8)).toEqual({ start: 4, end: 8 });
    expect(socratesMentionQuery('adi@soc', 7)).toBeNull();
    expect(socratesMentionQuery('@someone', 8)).toBeNull();
  });
  it('replaces a partial handle at the cursor without losing the following question', () => {
    const text = 'Ask @Soc about the roadmap';
    const range = socratesMentionQuery(text, 8)!;
    expect(insertSocratesMention(text, range.start, range.end)).toEqual({ text: 'Ask @Socrates about the roadmap', caret: 13 });
  });
  it('completes a mention when editing the middle of its handle', () => {
    const text = '@Socrates explain this';
    const range = socratesMentionQuery(text, 4)!;
    expect(range).toEqual({ start: 0, end: 9 });
    expect(insertSocratesMention(text, range.start, range.end).text).toBe(text);
  });
  it('inserts a mention at a selection and separates it from surrounding words', () => {
    expect(insertSocratesMention('Hello team', 6, 10)).toEqual({ text: 'Hello @Socrates ', caret: 16 });
    expect(insertSocratesMention('Hello', 5).text).toBe('Hello @Socrates ');
  });
  it('recognizes case-insensitive mentions across lines and punctuation', () => {
    const text = '(@SOCRATES), please help.\n@socrates!';
    expect(socratesMentionRanges(text).map((range) => text.slice(range.start, range.end))).toEqual(['@SOCRATES', '@socrates']);
  });
  it('leaves emails, partial handles and unrelated accounts as plain text', () => {
    expect(socratesMentionRanges('adi@socrates.com @soc @socrates2 @socrates-other')).toEqual([]);
  });
});
