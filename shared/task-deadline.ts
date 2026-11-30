import { addDays, zonedIso } from './calendar.js';

export type TaskDeadlineUrgency = 'due-soon' | 'overdue' | null;

/** Task deadlines are date-only: a task is due at the end of its calendar day. */
export function taskDeadlineUrgency(task: { deadline?: string; status: string }, timezone: string, now = Date.now()): TaskDeadlineUrgency {
  if (!task.deadline || task.status === 'Done' || !/^\d{4}-\d{2}-\d{2}$/.test(task.deadline) || !Number.isFinite(now)) return null;
  const date = new Date(`${task.deadline}T12:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== task.deadline) return null;
  try {
    const remaining = Date.parse(zonedIso(addDays(task.deadline, 1), '00:00', timezone)) - now;
    if (remaining <= 0) return 'overdue';
    return remaining < 24 * 60 * 60 * 1000 ? 'due-soon' : null;
  } catch { return null; }
}
