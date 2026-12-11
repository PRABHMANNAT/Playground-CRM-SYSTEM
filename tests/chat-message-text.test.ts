import { describe, expect, it } from 'vitest';
import { chatLinkRanges, chatMessagePresentation } from '../shared/chat-message-text.js';

describe('chat message presentation', () => {
  it('keeps normal messages byte-for-byte and recognizes a standalone priority command', () => {
    expect(chatMessagePresentation('  ordinary\nmessage  ')).toEqual({ priority: false, text: '  ordinary\nmessage  ' });
    expect(chatMessagePresentation('/HIGH Please review')).toEqual({ priority: true, text: 'Please review' });
    expect(chatMessagePresentation('Please /high review')).toEqual({ priority: true, text: 'Please  review' });
    expect(chatMessagePresentation('https://example.com/HIGH /HIGHER').priority).toBe(false);
  });
  it('links web addresses while preserving punctuation and balanced URL parentheses', () => {
    const text = 'See https://example.com/path?q=1&x=2, (www.example.org/docs). https://example.net/a_(b)';
    const links = chatLinkRanges(text);
    expect(links.map((link) => text.slice(link.start, link.end))).toEqual([
      'https://example.com/path?q=1&x=2', 'www.example.org/docs', 'https://example.net/a_(b)',
    ]);
    expect(links[1].href).toBe('https://www.example.org/docs');
  });
  it('leaves unsafe schemes, malformed addresses and embedded credentials as text', () => {
    expect(chatLinkRanges('javascript:alert(1) data:text/html,hi https:// https://user:secret@example.com')).toEqual([]);
    expect(chatLinkRanges('<script>alert(1)</script> https://example.com')[0].href).toBe('https://example.com/');
  });
});
