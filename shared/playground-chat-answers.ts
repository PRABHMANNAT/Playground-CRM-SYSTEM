export type PlaygroundChatAnswer = {
  id: 'about' | 'competitors' | 'workflow';
  question: string;
  answer: string;
  sources?: ReadonlyArray<{ label: string; url: string }>;
};

export function socratesChatQuestion(text: string) {
  const match = /(^|[\s([{])@socrates(?=$|[\s.,!?;:)\]}])/i.exec(text);
  if (!match) return null;
  const question = (text.slice(0, match.index) + " " + text.slice(match.index + match[0].length).replace(/^[\s,:-]+/, "")).trim();
  return /[\p{L}\p{N}]/u.test(question) ? question : null;
}

// Company context supplied by the founders. These are fixed answers, not model output.
// Competitors are a curated comparison set, not a market-share ranking.
// Official product descriptions checked on 30 November 2026.
export const PLAYGROUND_CHAT_ANSWERS: readonly PlaygroundChatAnswer[] = [
  {
    id: 'about', question: 'What is Playground?',
    answer: 'Playground (tryplayground.net) is an AI-powered product research and validation platform for founders, startups and product teams. It combines AI personas with real testers. Test with AI. Validate with humans. Build with confidence.',
  },
  {
    id: 'competitors', question: 'Top 5 competitors of Playground?',
    answer: 'Five relevant alternatives: UserTesting, Maze, Lyssna, User Interviews and Outset. They overlap across usability testing, participant recruitment and AI research.',
    sources: [
      { label: 'UserTesting', url: 'https://www.usertesting.com/platform' },
      { label: 'Maze', url: 'https://maze.co/' },
      { label: 'Lyssna', url: 'https://www.lyssna.com/' },
      { label: 'User Interviews', url: 'https://www.userinterviews.com/' },
      { label: 'Outset', url: 'https://outset.ai/' },
    ],
  },
  {
    id: 'workflow', question: 'How does Playground work?',
    answer: 'Test ideas with AI-simulated personas, then validate with real people. Playground manages tester recruitment, scheduling, Playground Meet, transcripts, payments and AI-powered insights in one place.',
  },
];

const aliases: Record<PlaygroundChatAnswer['id'], readonly RegExp[]> = {
  about: [/^(?:what is|what s|what exactly is|explain|tell me about) (?:the )?playground(?: platform)?$/, /^what does playground do$/, /^playground (?:context|overview)$/, /^what is tryplayground net$/],
  competitors: [/^(?:(?:who|what) are )?(?:the )?(?:top (?:5|five) )?competitors?(?: (?:of|for|to))?(?: the)? playground$/, /^(?:who are )?playground(?: s)? (?:top (?:5|five) )?competitors?$/, /^(?:list|show|give me) (?:the )?(?:top )?(?:5|five) competitors? (?:of|for|to) playground$/],
  workflow: [/^how (?:does|do) playground work$/, /^how (?:to use|can i use) playground$/, /^(?:explain|describe|what is) (?:the )?playground (?:workflow|process)$/, /^how playground works$/],
};

/** Match complete, supported questions only; ordinary discussion and unrelated prompts stay untouched. */
export function playgroundChatAnswer(text: string): PlaygroundChatAnswer | null {
  let question = text.normalize('NFKC').trim().toLowerCase();
  question = question.replace(/^(?:(?:hey|hi)\s+)?@socrates\b[\s,:-]*/i, '');
  question = question.replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
  question = question.replace(/^please /, '').replace(/ please$/, '');
  return PLAYGROUND_CHAT_ANSWERS.find((entry) => aliases[entry.id].some((pattern) => pattern.test(question))) ?? null;
}
