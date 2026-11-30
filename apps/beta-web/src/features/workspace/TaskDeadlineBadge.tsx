import { AlertCircle, Clock3 } from 'lucide-react';
import type { TaskDeadlineUrgency } from '../../../../../shared/task-deadline';

export function TaskDeadlineBadge({ urgency }: { urgency: TaskDeadlineUrgency }) {
  if (!urgency) return null;
  const overdue = urgency === 'overdue';
  const Icon = overdue ? AlertCircle : Clock3;
  return <span className="pg-task-deadline-badge" data-urgency={urgency} title={overdue ? 'This task has passed its deadline.' : 'This task is due in less than 24 hours.'}><Icon size={12} aria-hidden="true" />{overdue ? 'Overdue' : 'Due soon'}</span>;
}
