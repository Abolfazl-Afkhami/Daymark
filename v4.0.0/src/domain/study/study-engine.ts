import { addDaysToCivilDate } from '../calendar/civil-date';
import type { CivilDate } from '../calendar/civil-date';

export type ReviewQuality = 0 | 1 | 2 | 3 | 4 | 5;

export interface ReviewState {
  repetitionCount: number;
  easeFactor: number;
  intervalDays: number;
}

export interface NextReviewResult extends ReviewState {
  nextReviewDate: CivilDate;
}

/** SuperMemo-2 (SM-2) spaced repetition scheduler */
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

  const nextReviewDate = addDaysToCivilDate(todayCivilDate, intervalDays);
  return { repetitionCount, easeFactor, intervalDays, nextReviewDate };
}

export interface TestMetricsResult {
  rawPercentage: number;
  netPercentage: number;
  accuracyRate: number;
  secondsPerQuestion: number;
}

/** Standard 1/3 negative-marking test metrics */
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

  return { rawPercentage, netPercentage, accuracyRate, secondsPerQuestion };
}

export function calculateNegativeMarkingPercentage(
  correct: number,
  wrong: number,
  total: number
): number {
  if (total <= 0) return 0;
  const raw = ((correct * 3 - wrong) / (total * 3)) * 100;
  return Math.round(Math.max(-33.33, raw) * 100) / 100;
}

export function computeWeightedExamPercentage(
  subjects: ReadonlyArray<{
    coefficient: number;
    totalQuestions: number;
    correctCount: number;
    wrongCount: number;
  }>
): number {
  if (subjects.length === 0) return 0;
  let weightedSum = 0;
  let totalCoeff = 0;
  for (const s of subjects) {
    const coeff = Math.max(1, s.coefficient || 1);
    weightedSum += calculateNegativeMarkingPercentage(s.correctCount, s.wrongCount, s.totalQuestions) * coeff;
    totalCoeff += coeff;
  }
  return totalCoeff > 0 ? Math.round((weightedSum / totalCoeff) * 100) / 100 : 0;
}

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

export function validateTaraz(rawTaraz: number, ceilingTaraz: number): boolean {
  if (Number.isNaN(rawTaraz) || Number.isNaN(ceilingTaraz)) return false;
  return rawTaraz >= 0 && rawTaraz <= ceilingTaraz;
}

export function computeNormalizedTaraz(rawTaraz: number, ceilingTaraz: number): number {
  if (ceilingTaraz <= 0) return 0;
  return Math.round((rawTaraz / ceilingTaraz) * 10_000);
}
