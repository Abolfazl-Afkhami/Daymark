import { describe, expect, it } from 'vitest';
import { parseCLICommand } from '@/domain/cli/command-parser';
import {
  computeQuantitativeFulfillmentRate,
  computeStrictCompletionRate,
  isConsistentlyMissed,
} from '@/domain/analytics/metrics';
import type { HabitLogMetricEntry } from '@/domain/analytics/metrics';
import { computeAnalyticsSnapshot } from '@/application/services/analytics-service';
import type { AnalyticsRawDataset } from '@/application/services/analytics-service';

describe('CLI Parser & Truthful Analytics Metrics', () => {
  it('parses structured CLI commands and falls back to search', () => {
    expect(parseCLICommand('f 45 #physics')).toEqual({
      type: 'FOCUS',
      durationMinutes: 45,
      tag: 'physics',
    });
    expect(parseCLICommand('r Bayes Theorem')).toEqual({
      type: 'REVIEW_ADD',
      title: 'Bayes Theorem',
    });
    expect(parseCLICommand('til Rust WAL mode #sqlite')).toEqual({
      type: 'TIL_ADD',
      title: 'Rust WAL mode',
      tag: 'sqlite',
    });
    expect(parseCLICommand('test 30 24 3 Calculus')).toEqual({
      type: 'TEST_LOG',
      total: 30,
      correct: 24,
      wrong: 3,
      topic: 'Calculus',
    });
    expect(parseCLICommand('settings')).toEqual({ type: 'SEARCH', query: 'settings' });
  });

  it('computes CR_strict, CR_quant, and consistently-missed detection cleanly', () => {
    const entries: HabitLogMetricEntry[] = [
      { habitId: 'h1', logDate: '2026-03-01', isScheduled: true, isPaused: false, status: 'COMPLETED', value: 10, targetValueSnapshot: 10 },
      { habitId: 'h1', logDate: '2026-03-02', isScheduled: true, isPaused: false, status: 'PARTIAL', value: 5, targetValueSnapshot: 10 },
      { habitId: 'h1', logDate: '2026-03-03', isScheduled: true, isPaused: false, status: 'SKIPPED', value: 0, targetValueSnapshot: 10 },
      { habitId: 'h1', logDate: '2026-03-04', isScheduled: false, isPaused: false, status: 'MISSED', value: 0, targetValueSnapshot: 10 },
      { habitId: 'h1', logDate: '2026-03-05', isScheduled: true, isPaused: false, status: 'MISSED', value: 0, targetValueSnapshot: 10 },
      { habitId: 'h1', logDate: '2026-03-06', isScheduled: true, isPaused: false, status: 'MISSED', value: 0, targetValueSnapshot: 10 },
    ];

    // Eligible: 01(COMPLETED), 02(PARTIAL), 05(MISSED), 06(MISSED) => denom=4, num=1 -> 25%
    const strict = computeStrictCompletionRate(entries, '2026-03-07');
    expect(strict).toEqual({ rate: 25, denominator: 4, numerator: 1 });

    // Quant: (1.0 + 0.5 + 0 + 0) / 4 = 37.5%
    const quant = computeQuantitativeFulfillmentRate(entries, '2026-03-07');
    expect(quant).toEqual({ rate: 37.5, denominator: 4 });

    expect(isConsistentlyMissed(entries, 2, '2026-03-07')).toBe(true);
  });

  it('computes rebuilt analytics snapshot with hour-boundary splitting, deltas, category filter, and paused habit exclusion', () => {
    const dataset: AnalyticsRawDataset = {
      today: '2026-03-14',
      preferences: {
        id: 1,
        uiLocale: 'en',
        calendarSystem: 'gregorian',
        numeralSystem: 'latn',
        timeZone: 'UTC',
        weekStartDay: 1, // Monday
        dayRolloverHour: 4,
        theme: 'dark',
        hijriOffset: 0,
        reducedMotion: 0,
        bringToFrontOnBreak: 1,
        onboardingCompleted: 1,
        showStartupQuote: 0,
        updatedAt: '2026-03-14T00:00:00Z',
      },
      categories: [
        {
          id: 'cat_academic',
          name: 'Academic',
          slug: 'academic',
          colorHex: '#2563EB',
          iconName: 'BookOpen',
          sortOrder: 1,
          isArchived: 0,
          createdAt: '2026-01-01T00:00:00Z',
          updatedAt: '2026-01-01T00:00:00Z',
        },
        {
          id: 'cat_programming',
          name: 'Programming',
          slug: 'programming',
          colorHex: '#10B981',
          iconName: 'Code',
          sortOrder: 2,
          isArchived: 0,
          createdAt: '2026-01-01T00:00:00Z',
          updatedAt: '2026-01-01T00:00:00Z',
        },
      ],
      sessions: [
        // Current 7d window (2026-03-08 .. 2026-03-14): 90m crossing 09:30 -> 11:00 UTC
        {
          id: 's1',
          categoryId: 'cat_academic',
          projectId: null,
          goalId: null,
          subjectTag: 'Physics',
          sessionType: 'STUDY',
          mode: 'timer',
          sessionDate: '2026-03-14',
          startTimeUtc: '2026-03-14T09:30:00.000Z',
          endTimeUtc: '2026-03-14T11:00:00.000Z',
          timeZone: 'UTC',
          durationMinutes: 90,
          breakSeconds: 600,
          resumeNote: null,
          questionsCompleted: 20,
          isConcurrentOverlap: 0,
          notes: null,
          createdAt: '2026-03-14T11:00:00Z',
          updatedAt: '2026-03-14T11:00:00Z',
        },
        // Previous 7d window (2026-03-01 .. 2026-03-07): 45m -> +100% delta!
        {
          id: 's0',
          categoryId: 'cat_academic',
          projectId: null,
          goalId: null,
          subjectTag: 'Math',
          sessionType: 'CODING',
          mode: 'stopwatch',
          sessionDate: '2026-03-05',
          startTimeUtc: '2026-03-05T14:00:00.000Z',
          endTimeUtc: '2026-03-05T14:45:00.000Z',
          timeZone: 'UTC',
          durationMinutes: 45,
          breakSeconds: 0,
          resumeNote: null,
          questionsCompleted: 10,
          isConcurrentOverlap: 0,
          notes: null,
          createdAt: '2026-03-05T14:45:00Z',
          updatedAt: '2026-03-05T14:45:00Z',
        },
      ],
      practices: [],
      habits: [
        {
          id: 'h_active',
          categoryId: 'cat_academic',
          name: 'Daily Reading',
          description: null,
          iconName: null,
          status: 'ACTIVE',
          habitType: 'BINARY',
          startDate: '2026-03-10',
          endDate: null,
          reminderTime: null,
          sortOrder: 0,
          createdAt: '2026-03-10T00:00:00Z',
          updatedAt: '2026-03-10T00:00:00Z',
        },
        {
          id: 'h_paused',
          categoryId: 'cat_academic',
          name: 'Paused Habit',
          description: null,
          iconName: null,
          status: 'PAUSED',
          habitType: 'BINARY',
          startDate: '2026-03-01',
          endDate: null,
          reminderTime: null,
          sortOrder: 1,
          createdAt: '2026-03-01T00:00:00Z',
          updatedAt: '2026-03-01T00:00:00Z',
        },
      ],
      versions: [
        {
          id: 'v1',
          habitId: 'h_active',
          effectiveFromDate: '2026-03-10',
          effectiveToDate: null,
          scheduleType: 'DAILY',
          weekdaysMask: null,
          weeklyTargetCount: null,
          intervalDays: null,
          targetValue: null,
          targetUnit: null,
          createdAt: '2026-03-10T00:00:00Z',
        },
        {
          id: 'v2',
          habitId: 'h_paused',
          effectiveFromDate: '2026-03-01',
          effectiveToDate: null,
          scheduleType: 'DAILY',
          weekdaysMask: null,
          weeklyTargetCount: null,
          intervalDays: null,
          targetValue: null,
          targetUnit: null,
          createdAt: '2026-03-01T00:00:00Z',
        },
      ],
      pauses: [],
      habitLogs: [
        {
          id: 'l1',
          habitId: 'h_active',
          logDate: '2026-03-10',
          status: 'COMPLETED',
          value: 1,
          targetValueSnapshot: 1,
          targetUnitSnapshot: null,
          wasScheduledSnapshot: 1,
          notes: null,
          createdAt: '2026-03-10T12:00:00Z',
          updatedAt: '2026-03-10T12:00:00Z',
        },
        {
          id: 'l2',
          habitId: 'h_active',
          logDate: '2026-03-11',
          status: 'COMPLETED',
          value: 1,
          targetValueSnapshot: 1,
          targetUnitSnapshot: null,
          wasScheduledSnapshot: 1,
          notes: null,
          createdAt: '2026-03-11T12:00:00Z',
          updatedAt: '2026-03-11T12:00:00Z',
        },
        {
          id: 'l3',
          habitId: 'h_active',
          logDate: '2026-03-12',
          status: 'COMPLETED',
          value: 1,
          targetValueSnapshot: 1,
          targetUnitSnapshot: null,
          wasScheduledSnapshot: 1,
          notes: null,
          createdAt: '2026-03-12T12:00:00Z',
          updatedAt: '2026-03-12T12:00:00Z',
        },
        {
          id: 'l4',
          habitId: 'h_active',
          logDate: '2026-03-13',
          status: 'COMPLETED',
          value: 1,
          targetValueSnapshot: 1,
          targetUnitSnapshot: null,
          wasScheduledSnapshot: 1,
          notes: null,
          createdAt: '2026-03-13T12:00:00Z',
          updatedAt: '2026-03-13T12:00:00Z',
        },
      ],
      exams: [],
      goals: [],
      reviews: [],
    };

    const snap7 = computeAnalyticsSnapshot(dataset, { range: '7d', categoryId: 'all' });
    expect(snap7.windowDays).toBe(7);
    expect(snap7.totalFocusMinutes).toBe(90);
    expect(snap7.focusDeltaPct).toBe(100); // 90m vs 45m prior 7d
    expect(snap7.totalBreakMinutes).toBe(10);
    expect(snap7.focusEfficiencyPct).toBe(90); // 90 / (90 + 10)

    // Hour-boundary splitting: 09:30-11:00 UTC => 30m at 09:00, 60m at 10:00
    expect(snap7.hourlyDist[9]?.minutes).toBe(30);
    expect(snap7.hourlyDist[10]?.minutes).toBe(60);
    expect(snap7.peakHour?.hour).toBe(10);

    // Paused habit is excluded, active habit has 4/4 past days = 100% consistency!
    expect(snap7.consistencyRate).toBe(100);
    expect(snap7.habitsCompletedCount).toBe(4);
    expect(snap7.habitsScheduledCount).toBe(4);

    // Weekday rhythm starts on Monday (weekStartDay = 1)
    expect(snap7.weekdayDist[0]?.dayOfWeek).toBe(1);

    // Category filter isolates programming (0m) cleanly
    const snapProg = computeAnalyticsSnapshot(dataset, {
      range: '7d',
      categoryId: 'cat_programming',
    });
    expect(snapProg.totalFocusMinutes).toBe(0);
    expect(snapProg.sessionsCount).toBe(0);

    // Custom date range strictly isolates the selected window (2026-03-01 .. 2026-03-07)
    const snapCustom = computeAnalyticsSnapshot(dataset, {
      range: 'custom',
      categoryId: 'all',
      customStartDate: '2026-03-01',
      customEndDate: '2026-03-07',
    });
    expect(snapCustom.startDate).toBe('2026-03-01');
    expect(snapCustom.endDate).toBe('2026-03-07');
    expect(snapCustom.windowDays).toBe(7);
    expect(snapCustom.totalFocusMinutes).toBe(45);
    expect(snapCustom.sessionsCount).toBe(1);
    expect(snapCustom.dailyTrend).toHaveLength(7);
    expect(snapCustom.dailyTrend[0]?.civilDate).toBe('2026-03-01');
    expect(snapCustom.dailyTrend[6]?.civilDate).toBe('2026-03-07');

    // Reversed custom bounds auto-normalize cleanly without crashing
    const snapReversed = computeAnalyticsSnapshot(dataset, {
      range: 'custom',
      categoryId: 'all',
      customStartDate: '2026-03-07',
      customEndDate: '2026-03-01',
    });
    expect(snapReversed.startDate).toBe('2026-03-01');
    expect(snapReversed.endDate).toBe('2026-03-07');
    expect(snapReversed.totalFocusMinutes).toBe(45);
  });
});
