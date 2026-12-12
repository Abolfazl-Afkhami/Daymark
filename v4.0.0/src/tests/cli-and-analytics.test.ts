import { describe, expect, it } from 'vitest';
import { parseCLICommand } from '@/domain/cli/command-parser';
import {
  computeQuantitativeFulfillmentRate,
  computeStrictCompletionRate,
  isConsistentlyMissed,
} from '@/domain/analytics/metrics';
import type { HabitLogMetricEntry } from '@/domain/analytics/metrics';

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
});
