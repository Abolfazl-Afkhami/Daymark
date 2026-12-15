import { describe, expect, it } from 'vitest';
import {
  calculateGoalDailyPace,
  calculateNegativeMarkingPercentage,
  calculateNextReview,
  computeNormalizedTaraz,
  computeWeightedExamPercentage,
  validateTaraz,
} from '@/domain/study/study-engine';

describe('Study Engine: SM-2, Taraz Normalization & Weighted Exams', () => {
  it('advances SM-2 intervals on recall and resets on lapse', () => {
    const s1 = calculateNextReview({ repetitionCount: 0, easeFactor: 2.5, intervalDays: 1 }, 5, '2026-03-01');
    expect(s1.repetitionCount).toBe(1);
    expect(s1.intervalDays).toBe(1);
    expect(s1.nextReviewDate).toBe('2026-03-02');

    const s2 = calculateNextReview(s1, 4, '2026-03-02');
    expect(s2.repetitionCount).toBe(2);
    expect(s2.intervalDays).toBe(3);

    const lapsed = calculateNextReview(s2, 1, '2026-03-05');
    expect(lapsed.repetitionCount).toBe(0);
    expect(lapsed.intervalDays).toBe(1);
    expect(lapsed.easeFactor).toBeGreaterThanOrEqual(1.3);
  });

  it('validates Taraz against institute ceiling and normalizes to 0-10000', () => {
    expect(validateTaraz(7500, 8283)).toBe(true);
    expect(validateTaraz(9000, 8283)).toBe(false);
    expect(validateTaraz(-10, 10000)).toBe(false);

    expect(computeNormalizedTaraz(8283, 8283)).toBe(10000);
    expect(computeNormalizedTaraz(6700, 13400)).toBe(5000);
  });

  it('computes 1/3 negative-marking percentages, weighted exam score, and goal daily pace', () => {
    // 20 correct, 3 wrong out of 30 -> (60 - 3) / 90 = 63.33%
    expect(calculateNegativeMarkingPercentage(20, 3, 30)).toBe(63.33);

    const weighted = computeWeightedExamPercentage([
      { coefficient: 3, totalQuestions: 30, correctCount: 30, wrongCount: 0 }, // 100% * 3
      { coefficient: 1, totalQuestions: 20, correctCount: 10, wrongCount: 0 }, // 50% * 1
    ]);
    expect(weighted).toBe(87.5);

    const pace = calculateGoalDailyPace({ targetValue: 100, currentValue: 40, daysRemaining: 12 });
    expect(pace).toEqual({ remainingValue: 60, requiredDailyPace: 5, isCompleted: false });
  });
});
