// src/domain/habits/streaks.ts
import { CivilDate, addCivilDays } from '../calendar/civil-date';
import { isHabitScheduledOnDate } from './recurrence';
import { resolveHabitDailyState } from './completion';

export interface HabitEntity {
  startDate: CivilDate | string;
  endDate: CivilDate | string | null;
}

export interface ScheduleVersion {
  scheduleType: 'DAILY' | 'WEEKDAYS' | 'WEEKLY_TARGET' | 'INTERVAL';
  effectiveFromDate: CivilDate | string;
  effectiveToDate: CivilDate | string | null;
  weekdaysMask: number | null;
  intervalDays: number | null;
}

export interface PausePeriod {
  pausedFromDate: CivilDate | string;
  pausedToDate: CivilDate | string | null;
}

export interface HabitLog {
  status: 'COMPLETED' | 'PARTIAL' | 'SKIPPED' | 'MISSED';
  value?: number;
}

export interface StreakResult {
  unit: 'DAYS' | 'WEEKS';
  currentStreak: number;
  longestStreak: number;
  isCompletedToday: boolean;
}

export function resolveVersionForDate(
  versions: ScheduleVersion[],
  date: CivilDate | string
): ScheduleVersion | undefined {
  return versions.find(
    (v) =>
      date >= v.effectiveFromDate &&
      (v.effectiveToDate === null || date <= v.effectiveToDate)
  );
}

export function computeOccurrenceStreaks(
  habit: HabitEntity,
  versions: ScheduleVersion[],
  pauses: PausePeriod[],
  logsByDate: Map<CivilDate | string, HabitLog>,
  today: CivilDate | string
): StreakResult {
  const upperBound =
    habit.endDate && habit.endDate < today ? habit.endDate : today;
  if (habit.startDate > upperBound) {
    return { unit: 'DAYS', currentStreak: 0, longestStreak: 0, isCompletedToday: false };
  }

  let runningStreak = 0;
  let longestStreak = 0;
  let cursor = habit.startDate;

  while (cursor <= upperBound) {
    const version = resolveVersionForDate(versions, cursor);
    const scheduled = version
      ? isHabitScheduledOnDate(habit, version, pauses, cursor)
      : false;
    const log = logsByDate.get(cursor);

    const dailyState = resolveHabitDailyState({
      isScheduled: scheduled,
      log,
      date: cursor,
      today,
    });

    switch (dailyState) {
      case 'COMPLETED':
        runningStreak += 1;
        if (runningStreak > longestStreak) {
          longestStreak = runningStreak;
        }
        break;
      case 'SKIPPED':
      case 'UNSCHEDULED':
        // Neutral: preserves running streak without incrementing
        break;
      case 'PENDING':
        // Today is not over yet: preserves running streak
        break;
      case 'MISSED':
      case 'PARTIAL':
        // Past scheduled failure: strictly resets streak
        runningStreak = 0;
        break;
    }

    cursor = addCivilDays(cursor, 1);
  }

  const todayLog = logsByDate.get(today);
  return {
    unit: 'DAYS',
    currentStreak: runningStreak,
    longestStreak,
    isCompletedToday: todayLog?.status === 'COMPLETED',
  };
}
