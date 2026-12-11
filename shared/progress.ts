export const PROGRESS_STATUSES = ['on_track', 'at_risk', 'blocked', 'done'] as const;
export type ProgressStatus = typeof PROGRESS_STATUSES[number];
export const PROGRESS_LABELS: Record<ProgressStatus, string> = {
  on_track: 'On track', at_risk: 'At risk', blocked: 'Blocked', done: 'Completed',
};
export type ProgressEntry = {
  id: string; userId: string; name: string; founderKey: string | null;
  status: ProgressStatus; completed: string; nextSteps: string; blockers: string; createdAt: string;
};
export type ProgressMember = {
  userId: string; name: string; founderKey: string | null;
  totalTasks: number; doneTasks: number; blockedTasks: number; latest: ProgressEntry | null;
};
export type ProgressPage = { items: ProgressEntry[]; members: ProgressMember[]; nextCursor: string | null };
export type ProgressInput = { requestId: string; status: ProgressStatus; completed: string; nextSteps: string; blockers: string };
