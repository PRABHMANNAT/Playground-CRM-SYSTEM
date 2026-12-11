export function chatMessagePresentation(text: string) {
  const high = /(^|\s)\/high(?=\s|$)/gi;
  const priority = high.test(text);
  high.lastIndex = 0;
  return { priority, text: priority ? text.replace(high, '$1').trim() : text };
}

export function chatLinkRanges(text: string) {
  const links: Array<{ start: number; end: number; href: string }> = [];
  for (const match of text.matchAll(/\b(?:https?:\/\/|www\.)[^\s<>"']+/gi)) {
    let label = match[0].replace(/[.,!?;:]+$/, '');
    // Keep balanced parentheses in URLs, excluding surrounding prose punctuation.
    for (const [open, close] of [['(', ')'], ['[', ']'], ['{', '}']]) {
      while (label.endsWith(close) && label.split(close).length > label.split(open).length) label = label.slice(0, -1);
    }
    try {
      const url = new URL(/^www\./i.test(label) ? 'https://' + label : label);
      if (!url.hostname || url.username || url.password) continue;
      links.push({ start: match.index!, end: match.index! + label.length, href: url.href });
    } catch { /* Invalid links remain readable text. */ }
  }
  return links;
}
