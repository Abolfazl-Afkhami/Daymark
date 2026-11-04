import { describe, it, expect } from 'vitest';
import {
  computeOccurrenceStreaks,
  HabitEntity,
  ScheduleVersion,
  PausePeriod,
  HabitLog,
} from '@/domain/habits/streaks';
import { resolveHabitDailyState } from '@/domain/habits/completion';

describe('Habit Streaks & State Machine Suite', () => {
  const habit: HabitEntity = { startDate: '2026-01-01', endDate: null };
  const dailyVersion: ScheduleVersion[] = [
    {
      scheduleType: 'DAILY',
      effectiveFromDate: '2026-01-01',
      effectiveToDate: null,
      weekdaysMask: null,
      intervalDays: null,
    },
  ];
  const pauses: PausePeriod[] = [];

  it('proves empty past scheduled day is MISSED and strictly resets streak to 0 (no auto-skip)', () => {
    const logs = new Map<string, HabitLog>([
      ['2026-01-01', { status: 'COMPLETED' }],
      ['2026-01-02', { status: 'COMPLETED' }],
      // 2026-01-03 has NO log in database
      ['2026-01-04', { status: 'COMPLETED' }],
    ]);

    const stateDay3 = resolveHabitDailyState({
      isScheduled: true,
      log: undefined,
      date: '2026-01-03',
      today: '2026-01-05',
    });
    expect(stateDay3).toBe('MISSED');

    const result = computeOccurrenceStreaks(habit, dailyVersion, pauses, logs, '2026-01-05');
    // Days 1 and 2 = streak 2, Day 3 missed -> reset to 0, Day 4 completed -> streak 1
    expect(result.currentStreak).toBe(1);
    expect(result.longestStreak).toBe(2);
  });

  it('proves explicit SKIPPED log preserves streak without incrementing', () => {
    const logs = new Map<string, HabitLog>([
      ['2026-01-01', { status: 'COMPLETED' }],
      ['2026-01-02', { status: 'COMPLETED' }],
      ['2026-01-03', { status: 'SKIPPED' }], // User manually clicked skip
      ['2026-01-04', { status: 'COMPLETED' }],
    ]);

    const result = computeOccurrenceStreaks(habit, dailyVersion, pauses, logs, '2026-01-05');
    // Day 1,2: streak 2. Day 3 skipped: remains 2. Day 4 completed: streak 3.
    expect(result.currentStreak).toBe(3);
    expect(result.longestStreak).toBe(3);
  });

  it('proves UNSCHEDULED day preserves streak without incrementing', () => {
    // Habit scheduled on weekdays only: Tue(Jan 6) and Thu(Jan 8)
    // 2026-01-06 is Tuesday (dow=2), 2026-01-07 is Wednesday (dow=3, unscheduled)
    const weekdaysVersion: ScheduleVersion[] = [
      {
        scheduleType: 'WEEKDAYS',
        effectiveFromDate: '2026-01-01',
        effectiveToDate: null,
        weekdaysMask: 1 << 2, // Tuesday only (bit 2)
        intervalDays: null,
      },
    ];

    const logs = new Map<string, HabitLog>([
      ['2026-01-06', { status: 'COMPLETED' }], // Tuesday
      // Wednesday Jan 7 is unscheduled
    ]);

    const stateWednesday = resolveHabitDailyState({
      isScheduled: false,
      log: undefined,
      date: '2026-01-07',
      today: '2026-01-08',
    });
    expect(stateWednesday).toBe('UNSCHEDULED');

    const result = computeOccurrenceStreaks(habit, weekdaysVersion, pauses, logs, '2026-01-08');
    // Unscheduled Wednesday must NOT break streak from Tuesday
    expect(result.currentStreak).toBe(1);
  });

  it('keeps streak intact when today is PENDING (unlogged today)', () => {
    const logs = new Map<string, HabitLog>([
      ['2026-01-01', { status: 'COMPLETED' }],
      ['2026-01-02', { status: 'COMPLETED' }],
      // 2026-01-03 is TODAY and unlogged
    ]);

    const stateToday = resolveHabitDailyState({
      isScheduled: true,
      log: undefined,
      date: '2026-01-03',
      today: '2026-01-03',
    });
    expect(stateToday).toBe('PENDING');

    const result = computeOccurrenceStreaks(habit, dailyVersion, pauses, logs, '2026-01-03');
    expect(result.currentStreak).toBe(2);
    expect(result.isCompletedToday).toBe(false);
  });
});
