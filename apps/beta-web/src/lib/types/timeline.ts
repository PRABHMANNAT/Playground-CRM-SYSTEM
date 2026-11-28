export type TimelineSource = "slack" | "github" | "manual" | "socrates";
export type TimelineTier = "milestone" | "atomic";
export type TimelineEventType = "decision" | "change" | "commit" | "message" | "note";
export type TimelineStatus = "approved" | "pending";
export type TimelineCategory = "frontend" | "backend" | "database" | "design" | "product";

export type TimelineDiff = {
  field: string;
  old: string;
  new: string;
};

export type TimelineAuthor = {
  name: string;
  initials: string;
  color: string;
};

export type TimelineEvent = {
  id: string;
  title: string;
  description: string;
  source: TimelineSource;
  sourceRef: string;
  sourceUrl?: string;
  author: TimelineAuthor;
  timestamp: string;
  tier: TimelineTier;
  type: TimelineEventType;
  status: TimelineStatus;
  evidenceKind?: "source" | "interpretation" | "approved";
  approvedBy?: string;
  approvedAt?: string;
  diff?: TimelineDiff[];
  category?: TimelineCategory;
  categories?: TimelineCategory[];
};
