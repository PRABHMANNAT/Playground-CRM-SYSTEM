export const DISCUSSION_KINDS = ['doubt', 'conflict', 'poll'] as const;
export type DiscussionKind = typeof DISCUSSION_KINDS[number];
export const DISCUSSION_IMAGE_MIMES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const;
export const DISCUSSION_IMAGE_LIMIT = 3 * 1024 * 1024;
export const DISCUSSION_COPY = {
  doubt: { label: 'Doubt', description: 'Ask the team a question.', rule: 'Every assigned reviewer leaves feedback and marks it resolved.' },
  conflict: { label: 'Conflict', description: 'Ask a teammate to mediate.', rule: 'An assigned neutral teammate records the resolution.' },
  poll: { label: 'Poll', description: 'Put options to a vote.', rule: 'Each teammate has one vote. The author closes the poll.' },
} satisfies Record<DiscussionKind, { label: string; description: string; rule: string }>;

export type DiscussionMember = { id: string; name: string };
export type DiscussionSummary = {
  id: string;
  kind: DiscussionKind;
  title: string;
  createdBy: string;
  otherPartyId: string | null;
  reviewerIds: string[];
  createdAt: string;
  resolvedAt: string | null;
  feedbackCount: number;
  voteCount: number;
  needsReview: boolean;
};
export type DiscussionFeedback = { userId: string; body: string; resolved: boolean; updatedAt: string };
export type DiscussionDetail = DiscussionSummary & {
  body: string;
  hasImage: boolean;
  options: string[];
  tally: number[];
  myVote: number | null;
  feedback: DiscussionFeedback[];
  resolution: string | null;
  resolvedBy: string | null;
};
export type DiscussionFeed = { items: DiscussionSummary[]; members: DiscussionMember[]; nextCursor: string | null };
export type DiscussionNotice = { id: string; title: string; kind: DiscussionKind; count: number };
