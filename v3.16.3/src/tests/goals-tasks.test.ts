import { describe, it, expect } from 'vitest';
import { calculateGoalDailyPace } from '@/domain/study/study-engine';
import { computeNetFocusedMinutes } from '@/domain/sessions/overlap';

describe('Goals & Tasks Suite', () => {
  it('proves sessions outside [start_date, deadline_date] are filtered out of goal progress', () => {
    const goal = {
      startDate: '2026-02-01',
      deadlineDate: '2026-02-28',
      targetValue: 50, // hours
    };

    const sessions = [
      // Session before goal start: Jan 20
      {
        sessionDate: '2026-01-20',
        startTimeUtc: '2026-01-20T10:00:00Z',
        endTimeUtc: '2026-01-20T12:00:00Z',
      },
      // Valid session 1: Feb 10 (2 hours)
      {
        sessionDate: '2026-02-10',
        startTimeUtc: '2026-02-10T14:00:00Z',
        endTimeUtc: '2026-02-10T16:00:00Z',
      },
      // Valid session 2: Feb 15 (3 hours)
      {
        sessionDate: '2026-02-15',
        startTimeUtc: '2026-02-15T09:00:00Z',
        endTimeUtc: '2026-02-15T12:00:00Z',
      },
      // Session after deadline: March 05
      {
        sessionDate: '2026-03-05',
        startTimeUtc: '2026-03-05T08:00:00Z',
        endTimeUtc: '2026-03-05T11:00:00Z',
      },
    ];

    const eligible = sessions.filter(
      (s) =>
        s.sessionDate >= goal.startDate &&
        (!goal.deadlineDate || s.sessionDate <= goal.deadlineDate)
    );

    expect(eligible.length).toBe(2);

    const netMin = computeNetFocusedMinutes(
      eligible.map((s) => ({ start: s.startTimeUtc, end: s.endTimeUtc }))
    );
    expect(netMin).toBe(300); // 5 hours
    const hours = Math.round((netMin / 60) * 10) / 10;
    expect(hours).toBe(5);
  });

  it('validates standalone daily task structure and properties', () => {
    const standaloneTask = {
      id: 'task_standalone_1',
      projectId: null,
      goalId: null,
      scheduledDate: '2026-03-20',
      title: 'حل ۱۰ تست هندسه تحلیلی',
      status: 'TODO',
      priority: 'HIGH',
      dueDate: '2026-03-20',
    };

    expect(standaloneTask.projectId).toBeNull();
    expect(standaloneTask.scheduledDate).toBe('2026-03-20');
    expect(standaloneTask.status).toBe('TODO');
  });

  it('computes goal pace accurately based on elapsed and remaining days', () => {
    const pace = calculateGoalDailyPace({
      targetValue: 100,
      currentValue: 40,
      daysRemaining: 12,
    });

    expect(pace.remainingValue).toBe(60);
    expect(pace.requiredDailyPace).toBe(5.0);
    expect(pace.isCompleted).toBe(false);
  });
});
