// src/domain/study/study-engine.ts
import { addDaysToCivilDate, CivilDate } from '../calendar/civil-date';

export type ReviewQuality = 0 | 1 | 2 | 3 | 4 | 5;

export interface ReviewState {
  repetitionCount: number;
  easeFactor: number;
  intervalDays: number;
}

export interface NextReviewResult extends ReviewState {
  nextReviewDate: string;
}

/**
 * Calculates next spaced repetition review based on SM-2
 */
export function calculateNextReview(
  current: ReviewState,
  quality: ReviewQuality,
  todayCivilDate: string
): NextReviewResult {
  let { repetitionCount, easeFactor, intervalDays } = current;

  if (quality >= 3) {
    if (repetitionCount === 0) {
      intervalDays = 1;
    } else if (repetitionCount === 1) {
      intervalDays = 3;
    } else if (repetitionCount === 2) {
      intervalDays = 7;
    } else {
      intervalDays = Math.round(intervalDays * easeFactor);
    }
    repetitionCount += 1;
  } else {
    repetitionCount = 0;
    intervalDays = 1;
  }

  const delta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  easeFactor = Math.max(1.3, Number((easeFactor + delta).toFixed(2)));

  const nextReviewDate = addDaysToCivilDate(todayCivilDate as CivilDate, intervalDays);

  return {
    repetitionCount,
    easeFactor,
    intervalDays,
    nextReviewDate,
  };
}

export interface TestMetricsResult {
  rawPercentage: number;
  netPercentage: number;
  accuracyRate: number;
  secondsPerQuestion: number;
}

/**
 * Calculates negative marking test metrics
 */
export function calculateTestMetrics(params: {
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  durationMinutes: number;
}): TestMetricsResult {
  const { totalQuestions, correctCount, wrongCount, durationMinutes } = params;
  if (totalQuestions <= 0) {
    return { rawPercentage: 0, netPercentage: 0, accuracyRate: 0, secondsPerQuestion: 0 };
  }

  const answered = correctCount + wrongCount;
  const rawPercentage = Number(((correctCount / totalQuestions) * 100).toFixed(1));
  const netScore = ((correctCount * 3 - wrongCount) / (totalQuestions * 3)) * 100;
  const netPercentage = Number(Math.max(-33.3, netScore).toFixed(1));
  const accuracyRate = answered > 0 ? Number(((correctCount / answered) * 100).toFixed(1)) : 0;
  const secondsPerQuestion =
    durationMinutes > 0 ? Math.round((durationMinutes * 60) / totalQuestions) : 0;

  return {
    rawPercentage,
    netPercentage,
    accuracyRate,
    secondsPerQuestion,
  };
}

/**
 * Calculates adaptive goal daily pace
 */
export function calculateGoalDailyPace(params: {
  targetValue: number;
  currentValue: number;
  daysRemaining: number;
}): {
  remainingValue: number;
  requiredDailyPace: number;
  isCompleted: boolean;
} {
  const { targetValue, currentValue, daysRemaining } = params;
  const remainingValue = Math.max(0, targetValue - currentValue);
  const isCompleted = remainingValue === 0;

  if (isCompleted || daysRemaining <= 0) {
    return { remainingValue, requiredDailyPace: 0, isCompleted };
  }

  const requiredDailyPace = Number((remainingValue / daysRemaining).toFixed(1));
  return { remainingValue, requiredDailyPace, isCompleted };
}

/**
 * Validates taraz against an institute's ceiling: rawTaraz >= 0 && rawTaraz <= ceilingTaraz
 */
export function validateTaraz(rawTaraz: number, ceilingTaraz: number): boolean {
  if (isNaN(rawTaraz) || isNaN(ceilingTaraz)) return false;
  return rawTaraz >= 0 && rawTaraz <= ceilingTaraz;
}

/**
 * Normalizes taraz on a unified 0 - 10,000 scale: Math.round((rawTaraz / ceilingTaraz) * 10000)
 */
export function computeNormalizedTaraz(rawTaraz: number, ceilingTaraz: number): number {
  if (ceilingTaraz <= 0) return 0;
  return Math.round((rawTaraz / ceilingTaraz) * 10000);
}
