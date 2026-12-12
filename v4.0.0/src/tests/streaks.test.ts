import { describe, expect, it } from 'vitest';
import { evaluateHabitCompletion } from '@/domain/habits/completion';
import { isHabitScheduledOnDate } from '@/domain/habits/recurrence';
import { computeOccurrenceStreaks } from '@/domain/habits/streaks';
import type { HabitLog, ScheduleVersion } from '@/domain/habits/streaks';

describe('Habit Recurrence, Completion & Streaks', () => {
  const dailyVersion: ScheduleVersion = {
    scheduleType: 'DAILY',
    effectiveFromDate: '2026-03-01',
    effectiveToDate: null,
    weekdaysMask: null,
    intervalDays: null,
  };

  it('preserves streaks across SKIPPED and PENDING today, resets on MISSED', () => {
    const logs = new Map<string, HabitLog>([
      ['2026-03-01', { status: 'COMPLETED', value: 1 }],
      ['2026-03-02', { status: 'COMPLETED', value: 1 }],
      ['2026-03-03', { status: 'SKIPPED', value: 0 }],
      ['2026-03-04', { status: 'COMPLETED', value: 1 }],
    ]);

    const res = computeOccurrenceStreaks(
      { startDate: '2026-03-01', endDate: null },
      [dailyVersion],
      [],
      logs,
      '2026-03-05' // today is PENDING (not yet logged)
    );
    expect(res.currentStreak).toBe(3);
    expect(res.longestStreak).toBe(3);
    expect(res.isCompletedToday).toBe(false);

    // If 2026-03-05 is MISSED and today moves to 2026-03-06, streak resets to 0
    const resMissed = computeOccurrenceStreaks(
      { startDate: '2026-03-01', endDate: null },
      [dailyVersion],
      [],
      logs,
      '2026-03-06'
    );
    expect(resMissed.currentStreak).toBe(0);
    expect(resMissed.longestStreak).toBe(3);
  });

  it('supports WEEKDAYS bitmask and INTERVAL recurrence cleanly', () => {
    // 2026-03-01 is Sunday (dow=0) -> bitmask (1 << 0) = 1
    const sundayOnly: ScheduleVersion = {
      scheduleType: 'WEEKDAYS',
      effectiveFromDate: '2026-03-01',
      effectiveToDate: null,
      weekdaysMask: 1 << 0,
      intervalDays: null,
    };
    expect(
      isHabitScheduledOnDate({ startDate: '2026-03-01', endDate: null }, sundayOnly, [], '2026-03-01')
    ).toBe(true);
    expect(
      isHabitScheduledOnDate({ startDate: '2026-03-01', endDate: null }, sundayOnly, [], '2026-03-02')
    ).toBe(false);

    const every3Days: ScheduleVersion = {
      scheduleType: 'INTERVAL',
      effectiveFromDate: '2026-03-01',
      effectiveToDate: null,
      weekdaysMask: null,
      intervalDays: 3,
    };
    expect(
      isHabitScheduledOnDate({ startDate: '2026-03-01', endDate: null }, every3Days, [], '2026-03-01')
    ).toBe(true);
    expect(
      isHabitScheduledOnDate({ startDate: '2026-03-01', endDate: null }, every3Days, [], '2026-03-02')
    ).toBe(false);
    expect(
      isHabitScheduledOnDate({ startDate: '2026-03-01', endDate: null }, every3Days, [], '2026-03-04')
    ).toBe(true);
  });

  it('evaluates binary and quantitative completions accurately', () => {
    expect(evaluateHabitCompletion('BINARY', 1, null).status).toBe('COMPLETED');
    expect(evaluateHabitCompletion('BINARY', 0, null).status).toBe('MISSED');
    expect(evaluateHabitCompletion('QUANTITATIVE', 15, 30).status).toBe('PARTIAL');
    expect(evaluateHabitCompletion('QUANTITATIVE', 30, 30).status).toBe('COMPLETED');
    expect(evaluateHabitCompletion('QUANTITATIVE', 0, 30).status).toBe('MISSED');
  });
});
