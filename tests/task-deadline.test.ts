import { describe, expect, it } from 'vitest';
import { taskDeadlineUrgency } from '../shared/task-deadline.js';

const task = { deadline: '2026-11-30', status: 'To do' };
const at = (time: string) => Date.parse(time);

describe('task deadline highlighting', () => {
  it('highlights an unfinished task within the last 24 hours of its due day', () => {
    expect(taskDeadlineUrgency(task, 'Asia/Kolkata', at('2026-11-30T03:30:00Z'))).toBe('due-soon');
    expect(taskDeadlineUrgency({ ...task, status: 'Blocked' }, 'Asia/Kolkata', at('2026-11-30T18:29:59Z'))).toBe('due-soon');
  });
  it('does not highlight a deadline exactly 24 hours or more away', () => {
    expect(taskDeadlineUrgency(task, 'Asia/Kolkata', at('2026-11-29T18:30:00Z'))).toBeNull();
    expect(taskDeadlineUrgency(task, 'Asia/Kolkata', at('2026-11-29T18:29:59Z'))).toBeNull();
  });
  it('marks the task overdue at the following local midnight', () => {
    expect(taskDeadlineUrgency(task, 'Asia/Kolkata', at('2026-11-30T18:30:00Z'))).toBe('overdue');
  });
  it('uses the calendar timezone instead of UTC or the computer timezone', () => {
    const now = at('2026-11-30T15:00:00Z');
    expect(taskDeadlineUrgency(task, 'Australia/Sydney', now)).toBe('overdue');
    expect(taskDeadlineUrgency(task, 'Asia/Kolkata', now)).toBe('due-soon');
  });
  it('uses elapsed hours through a daylight-saving transition', () => {
    const spring = { ...task, deadline: '2026-10-04' };
    expect(taskDeadlineUrgency(spring, 'Australia/Sydney', at('2026-10-03T13:30:00Z'))).toBe('due-soon');
    const autumn = { ...task, deadline: '2026-04-05' };
    expect(taskDeadlineUrgency(autumn, 'Australia/Sydney', at('2026-04-04T13:30:00Z'))).toBeNull();
    expect(taskDeadlineUrgency(autumn, 'Australia/Sydney', at('2026-04-04T14:30:00Z'))).toBe('due-soon');
  });
  it('leaves completed, undated and invalid tasks unhighlighted', () => {
    const now = at('2026-11-30T03:30:00Z');
    for (const values of [{ ...task, status: 'Done' }, { ...task, deadline: '' }, { ...task, deadline: 'bad' }, { ...task, deadline: '2026-02-30' }]) expect(taskDeadlineUrgency(values, 'Asia/Kolkata', now)).toBeNull();
    expect(taskDeadlineUrgency(task, 'invalid', now)).toBeNull();
  });
});
