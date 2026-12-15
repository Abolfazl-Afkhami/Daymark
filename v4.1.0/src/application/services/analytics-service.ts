import { daymarkRepository } from '@/infrastructure/repositories/daymark-repository';
import {
  addCivilDays,
  diffCivilDays,
  getDayOfWeek,
  getLogicalToday,
  isValidCivilDate,
} from '@/domain/calendar/civil-date';
import {
  computeQuantitativeFulfillmentRate,
  computeStrictCompletionRate,
  isConsistentlyMissed,
} from '@/domain/analytics/metrics';
import type { HabitLogMetricEntry } from '@/domain/analytics/metrics';
import { isHabitScheduledOnDate } from '@/domain/habits/recurrence';
import { computeOccurrenceStreaks, resolveVersionForDate } from '@/domain/habits/streaks';
import type { HabitLog, PausePeriod, ScheduleVersion } from '@/domain/habits/streaks';
import { computeNetFocusedMinutes } from '@/domain/sessions/overlap';
import { calculateNegativeMarkingPercentage } from '@/domain/study/study-engine';
import type {
  AppPreferencesRow,
  CategoryRow,
  GoalRow,
  HabitLogRow,
  HabitPausePeriodRow,
  HabitRow,
  HabitScheduleVersionRow,
  MockExamRow,
  PracticeLogRow,
  StudyReviewRow,
  StudySessionRow,
} from '@/infrastructure/db/schema';

export type AnalyticsRange = '7d' | '14d' | '30d' | '90d' | 'all' | 'custom';

export interface AnalyticsFilterOptions {
  range: AnalyticsRange;
  categoryId: string; // 'all' or specific category id
  customStartDate?: string | null; // YYYY-MM-DD (used when range === 'custom')
  customEndDate?: string | null; // YYYY-MM-DD (used when range === 'custom')
}

export interface DailyTrendPoint {
  civilDate: string;
  focusMinutes: number;
  breakMinutes: number;
  rollingAvgMinutes: number;
  questionsSolved: number;
  habitCompletionRate: number;
  sessionsCount: number;
}

export interface CategoryDistributionPoint {
  id: string;
  name: string;
  color: string;
  minutes: number;
  hours: number;
  sharePct: number;
  sessionsCount: number;
  questions: number;
}

export interface HourlyDistributionPoint {
  hour: number;
  hourLabel: string;
  minutes: number;
}

export interface WeekdayDistributionPoint {
  dayOfWeek: number; // 0=Sun..6=Sat
  totalFocusMinutes: number;
  avgFocusMinutes: number;
  habitCompletionRate: number;
  sampleDays: number;
}

export interface SessionTypePoint {
  type: StudySessionRow['sessionType'];
  minutes: number;
  sessionsCount: number;
  sharePct: number;
}

export interface HabitBreakdownItem {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  status: HabitRow['status'];
  strictRate: number | null;
  quantRate: number | null;
  completedCount: number;
  scheduledCount: number;
  skippedCount: number;
  currentStreak: number;
  longestStreak: number;
  needsAttention: boolean;
}

export interface MockExamTrendPoint {
  id: string;
  title: string;
  organization: string;
  civilDate: string;
  taraz: number;
  ceilingTaraz: number;
  normalizedTaraz: number;
  percentage: number;
  deltaNormalized: number | null;
}

export interface HeatmapDayDetail {
  score: number;
  focusMinutes: number;
  habitsCompleted: number;
  questionsSolved: number;
  sessionsCount: number;
}

export interface AnalyticsRawDataset {
  today: string;
  preferences: AppPreferencesRow;
  categories: CategoryRow[];
  sessions: StudySessionRow[];
  practices: PracticeLogRow[];
  habitLogs: HabitLogRow[];
  habits: HabitRow[];
  versions: HabitScheduleVersionRow[];
  pauses: HabitPausePeriodRow[];
  exams: MockExamRow[];
  goals: GoalRow[];
  reviews: StudyReviewRow[];
}

export interface AnalyticsSnapshot {
  today: string;
  range: AnalyticsRange;
  categoryId: string;
  windowDays: number;
  startDate: string;
  endDate: string;

  // Core KPIs
  totalFocusMinutes: number;
  totalFocusHours: number;
  focusDeltaPct: number | null;
  dailyAvgFocusMinutes: number;
  avgSessionMinutes: number;
  sessionsCount: number;
  totalBreakMinutes: number;
  focusEfficiencyPct: number;

  totalQuestions: number;
  questionsDeltaPct: number | null;
  netAccuracyPct: number;
  avgSecondsPerQuestion: number;

  consistencyRate: number;
  quantFulfillmentRate: number;
  consistencyDeltaPts: number | null;
  habitsCompletedCount: number;
  habitsScheduledCount: number;

  activeDaysCount: number;
  currentStreakDays: number;
  longestStreakDays: number;

  // Vault & Goals health
  vaultTotalReviews: number;
  vaultDueReviews: number;
  vaultMasteredReviews: number;
  vaultAvgEase: number;
  goalsActiveCount: number;
  goalsCompletedCount: number;

  // Peak insights
  peakHour: HourlyDistributionPoint | null;
  bestWeekday: WeekdayDistributionPoint | null;
  bestDay: { civilDate: string; focusMinutes: number; score: number } | null;

  // Rich series & breakdowns
  activityData: Record<string, number>;
  heatmapDetails: Record<string, HeatmapDayDetail>;
  dailyTrend: DailyTrendPoint[];
  categoryDist: CategoryDistributionPoint[];
  hourlyDist: HourlyDistributionPoint[];
  weekdayDist: WeekdayDistributionPoint[];
  sessionTypeDist: SessionTypePoint[];
  habitBreakdown: HabitBreakdownItem[];
  mockExamTrend: MockExamTrendPoint[];
}

function getHourInTimeZone(date: Date, timeZone: string): number {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: 'numeric',
      hourCycle: 'h23',
    }).formatToParts(date);
    const val = Number(parts.find((p) => p.type === 'hour')?.value);
    if (Number.isFinite(val) && val >= 0 && val < 24) return val;
  } catch {
    // fall back to local hour if invalid timezone
  }
  const local = date.getHours();
  return Number.isFinite(local) && local >= 0 && local < 24 ? local : 0;
}

function isDateInPausePeriods(date: string, pauses: readonly PausePeriod[]): boolean {
  return pauses.some(
    (p) => date >= p.pausedFromDate && (p.pausedToDate === null || date <= p.pausedToDate)
  );
}

function computeDeltaPct(current: number, previous: number): number | null {
  if (previous <= 0) {
    return current > 0 ? 100 : null;
  }
  return Math.round(((current - previous) / previous) * 100);
}

function computeQuestionsForBucket(
  sessions: readonly StudySessionRow[],
  practices: readonly PracticeLogRow[]
): number {
  const allSessionQ = sessions.reduce((acc, s) => acc + (s.questionsCompleted ?? 0), 0);
  const standaloneSessionQ = sessions
    .filter((s) => s.sessionType !== 'PRACTICE_QUESTIONS')
    .reduce((acc, s) => acc + (s.questionsCompleted ?? 0), 0);
  const practiceQ = practices.reduce((acc, p) => acc + p.totalQuestions, 0);
  return Math.max(allSessionQ, standaloneSessionQ + practiceQ);
}

function computeDailyNetMinutes(sessions: readonly StudySessionRow[]): number {
  if (sessions.length === 0) return 0;
  const intervals = sessions
    .map((s) => ({ start: s.startTimeUtc, end: s.endTimeUtc }))
    .filter((i) => {
      const a = new Date(i.start).getTime();
      const b = new Date(i.end).getTime();
      return Number.isFinite(a) && Number.isFinite(b) && b > a;
    });
  if (intervals.length === 0) {
    return sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  }
  const merged = computeNetFocusedMinutes(intervals);
  const raw = sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  // Guard against degenerate timestamps while still honoring overlap deduplication
  return merged > 0 ? Math.min(raw, merged) : raw;
}

/**
 * Pure deterministic Analytics engine.
 * Supports dynamic timeframes (7d, 14d, 30d, 90d, all) and category filtering
 * with zero redundant database queries.
 */
export function computeAnalyticsSnapshot(
  dataset: AnalyticsRawDataset,
  options: Partial<AnalyticsFilterOptions> = {}
): AnalyticsSnapshot {
  const range: AnalyticsRange = options.range ?? '14d';
  const categoryId = options.categoryId ?? 'all';
  const {
    today,
    preferences,
    categories,
    sessions: rawSessions,
    practices: rawPractices,
    habitLogs: rawHabitLogs,
    habits: rawHabits,
    versions: allVersions,
    pauses: allPauses,
    exams: allExams,
    goals: allGoals,
    reviews: allReviews,
  } = dataset;

  const isCatFiltered = categoryId !== 'all';

  // Filter core datasets by selected category
  const catFilteredSessions = isCatFiltered
    ? rawSessions.filter((s) => s.categoryId === categoryId)
    : rawSessions;
  const catFilteredPractices = isCatFiltered
    ? rawPractices.filter((p) => p.areaId === categoryId)
    : rawPractices;
  const catFilteredHabits = isCatFiltered
    ? rawHabits.filter((h) => h.categoryId === categoryId)
    : rawHabits;
  const allowedHabitIds = new Set(catFilteredHabits.map((h) => h.id));
  const catFilteredHabitLogs = isCatFiltered
    ? rawHabitLogs.filter((l) => allowedHabitIds.has(l.habitId))
    : rawHabitLogs;

  // Resolve active time window
  const rangeDaysMap: Record<Exclude<AnalyticsRange, 'all' | 'custom'>, number> = {
    '7d': 7,
    '14d': 14,
    '30d': 30,
    '90d': 90,
  };

  let windowDays: number;
  let startDate: string;
  let endDate: string = today;

  if (range === 'custom') {
    const rawStart =
      options.customStartDate && isValidCivilDate(options.customStartDate)
        ? options.customStartDate
        : addCivilDays(today, -13);
    const rawEnd =
      options.customEndDate && isValidCivilDate(options.customEndDate)
        ? options.customEndDate
        : today;
    const clampedEnd = rawEnd > today ? today : rawEnd;
    const orderedStart = rawStart <= clampedEnd ? rawStart : clampedEnd;
    const orderedEnd = rawStart <= clampedEnd ? clampedEnd : rawStart > today ? today : rawStart;
    const rawSpan = Math.max(1, diffCivilDays(orderedEnd, orderedStart) + 1);
    windowDays = Math.min(730, rawSpan);
    endDate = orderedEnd;
    startDate = addCivilDays(endDate, -(windowDays - 1));
  } else if (range === 'all') {
    const earliestDates: string[] = [addCivilDays(today, -29)];
    for (const s of catFilteredSessions) earliestDates.push(s.sessionDate);
    for (const l of catFilteredHabitLogs) earliestDates.push(l.logDate);
    for (const p of catFilteredPractices) earliestDates.push(p.civilDate);
    earliestDates.sort();
    const earliest = earliestDates[0] ?? addCivilDays(today, -29);
    const span = Math.max(14, Math.min(365, diffCivilDays(today, earliest) + 1));
    windowDays = span;
    endDate = today;
    startDate = addCivilDays(endDate, -(windowDays - 1));
  } else {
    windowDays = rangeDaysMap[range];
    endDate = today;
    startDate = addCivilDays(endDate, -(windowDays - 1));
  }

  const hasComparison = range !== 'all';
  const prevEndDate = addCivilDays(startDate, -1);
  const prevStartDate = addCivilDays(prevEndDate, -(windowDays - 1));

  // Windowed collections
  const windowSessions = catFilteredSessions.filter(
    (s) => s.sessionDate >= startDate && s.sessionDate <= endDate
  );
  const prevSessions = hasComparison
    ? catFilteredSessions.filter(
        (s) => s.sessionDate >= prevStartDate && s.sessionDate <= prevEndDate
      )
    : [];

  const windowPractices = catFilteredPractices.filter(
    (p) => p.civilDate >= startDate && p.civilDate <= endDate
  );
  const prevPractices = hasComparison
    ? catFilteredPractices.filter(
        (p) => p.civilDate >= prevStartDate && p.civilDate <= prevEndDate
      )
    : [];

  // Build lookups for habits, schedule versions, pauses, and logs
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const versionsByHabit = new Map<string, ScheduleVersion[]>();
  for (const v of allVersions) {
    const list = versionsByHabit.get(v.habitId) ?? [];
    list.push({
      scheduleType: v.scheduleType,
      effectiveFromDate: v.effectiveFromDate,
      effectiveToDate: v.effectiveToDate,
      weekdaysMask: v.weekdaysMask,
      intervalDays: v.intervalDays,
    });
    versionsByHabit.set(v.habitId, list);
  }
  const pausesByHabit = new Map<string, PausePeriod[]>();
  for (const p of allPauses) {
    const list = pausesByHabit.get(p.habitId) ?? [];
    list.push({ pausedFromDate: p.pausedFromDate, pausedToDate: p.pausedToDate });
    pausesByHabit.set(p.habitId, list);
  }
  const logByKey = new Map(catFilteredHabitLogs.map((l) => [`${l.habitId}::${l.logDate}`, l]));
  const logsByHabit = new Map<string, Map<string, HabitLog>>();
  for (const l of catFilteredHabitLogs) {
    let m = logsByHabit.get(l.habitId);
    if (!m) {
      m = new Map();
      logsByHabit.set(l.habitId, m);
    }
    m.set(l.logDate, { status: l.status, value: l.value });
  }

  // Group sessions & practices by civilDate for O(1) day lookups
  const sessionsByDate = new Map<string, StudySessionRow[]>();
  for (const s of catFilteredSessions) {
    const list = sessionsByDate.get(s.sessionDate) ?? [];
    list.push(s);
    sessionsByDate.set(s.sessionDate, list);
  }
  const practicesByDate = new Map<string, PracticeLogRow[]>();
  for (const p of catFilteredPractices) {
    const list = practicesByDate.get(p.civilDate) ?? [];
    list.push(p);
    practicesByDate.set(p.civilDate, list);
  }

  // ---- 1. Full 26-week+ Activity Heatmap Details & Global Continuity Streaks ----
  const heatmapDetails: Record<string, HeatmapDayDetail> = {};
  const activityData: Record<string, number> = {};

  const ensureHeat = (date: string): HeatmapDayDetail => {
    let d = heatmapDetails[date];
    if (!d) {
      d = { score: 0, focusMinutes: 0, habitsCompleted: 0, questionsSolved: 0, sessionsCount: 0 };
      heatmapDetails[date] = d;
    }
    return d;
  };

  for (const hl of catFilteredHabitLogs) {
    if (hl.status === 'COMPLETED') {
      const entry = ensureHeat(hl.logDate);
      entry.habitsCompleted += 1;
      entry.score += 1;
    } else if (hl.status === 'PARTIAL') {
      const entry = ensureHeat(hl.logDate);
      entry.score += 0.5;
    }
  }
  for (const [date, daySessions] of sessionsByDate.entries()) {
    const entry = ensureHeat(date);
    const netMins = computeDailyNetMinutes(daySessions);
    entry.focusMinutes += netMins;
    entry.sessionsCount += daySessions.length;
    entry.score += Math.max(1, Math.round(netMins / 30));
  }
  for (const [date, dayPractices] of practicesByDate.entries()) {
    const entry = ensureHeat(date);
    const daySessions = sessionsByDate.get(date) ?? [];
    entry.questionsSolved = computeQuestionsForBucket(daySessions, dayPractices);
    if (daySessions.length === 0 && dayPractices.length > 0) {
      entry.score += 1;
    }
  }
  // Also ensure session-only question counts are captured
  for (const [date, daySessions] of sessionsByDate.entries()) {
    const entry = ensureHeat(date);
    if (entry.questionsSolved === 0) {
      entry.questionsSolved = computeQuestionsForBucket(daySessions, practicesByDate.get(date) ?? []);
    }
  }

  for (const [date, detail] of Object.entries(heatmapDetails)) {
    const rounded = Math.ceil(detail.score);
    detail.score = rounded;
    if (rounded > 0) {
      activityData[date] = rounded;
    }
  }

  // Compute global current & longest continuity streaks across all active dates (up to 365 days)
  const activeDateSet = new Set<string>(
    Object.entries(activityData)
      .filter(([, score]) => score > 0)
      .map(([d]) => d)
  );
  // Also include SKIPPED habit dates as streak-preserving days (never break streak on leave)
  const skippedDateSet = new Set<string>(
    catFilteredHabitLogs.filter((l) => l.status === 'SKIPPED').map((l) => l.logDate)
  );

  let currentStreakDays = 0;
  const startOffset = activeDateSet.has(today) ? 0 : 1;
  for (let i = startOffset; i < 365; i++) {
    const d = addCivilDays(today, -i);
    if (activeDateSet.has(d)) {
      currentStreakDays++;
    } else if (skippedDateSet.has(d)) {
      // Leave/skip preserves streak without inflating count
      continue;
    } else {
      break;
    }
  }

  let longestStreakDays = currentStreakDays;
  let run = 0;
  for (let i = 364; i >= 0; i--) {
    const d = addCivilDays(today, -i);
    if (activeDateSet.has(d)) {
      run++;
      if (run > longestStreakDays) longestStreakDays = run;
    } else if (!skippedDateSet.has(d)) {
      run = 0;
    }
  }

  // ---- 2. Daily Trend, Window Habits CR_strict/CR_quant & Weekday Rhythm ----
  const eligibleHabits = catFilteredHabits.filter((h) => h.status !== 'ARCHIVED');

  const evaluateHabitDayEntries = (date: string): HabitLogMetricEntry[] => {
    const entries: HabitLogMetricEntry[] = [];
    for (const h of eligibleHabits) {
      if (h.startDate > date) continue;
      if (h.endDate && date > h.endDate) continue;
      const ver = resolveVersionForDate(versionsByHabit.get(h.id) ?? [], date);
      const pauses = pausesByHabit.get(h.id) ?? [];
      const inPausePeriod = isDateInPausePeriods(date, pauses);
      // Respect PAUSED status even for legacy paused habits created before pause_periods tracking
      const isPaused = inPausePeriod || (h.status === 'PAUSED' && pauses.length === 0);
      const isScheduled =
        !isPaused && ver
          ? isHabitScheduledOnDate({ startDate: h.startDate, endDate: h.endDate }, ver, pauses, date)
          : false;
      const log = logByKey.get(`${h.id}::${date}`);
      entries.push({
        habitId: h.id,
        logDate: date,
        isScheduled,
        isPaused,
        status: log ? log.status : 'MISSED',
        value: log?.value ?? 0,
        targetValueSnapshot: log?.targetValueSnapshot ?? null,
      });
    }
    return entries;
  };

  const windowHabitEntries: HabitLogMetricEntry[] = [];
  const rawDaily: Array<{
    civilDate: string;
    focusMinutes: number;
    breakMinutes: number;
    questionsSolved: number;
    habitCompletionRate: number;
    sessionsCount: number;
  }> = [];

  const weekdayBuckets = Array.from({ length: 7 }, (_, dayOfWeek) => ({
    dayOfWeek,
    totalFocusMinutes: 0,
    sampleDays: 0,
    habitEntries: [] as HabitLogMetricEntry[],
  }));

  let activeDaysCount = 0;
  let totalFocusMinutes = 0;
  let bestDay: { civilDate: string; focusMinutes: number; score: number } | null = null;

  for (let i = 0; i < windowDays; i++) {
    const d = addCivilDays(startDate, i);
    const daySessions = sessionsByDate.get(d) ?? [];
    const dayPractices = practicesByDate.get(d) ?? [];
    const focusMinutes = computeDailyNetMinutes(daySessions);
    const breakMinutes = Math.round(
      daySessions.reduce((acc, s) => acc + (s.breakSeconds ?? 0), 0) / 60
    );
    const questionsSolved = computeQuestionsForBucket(daySessions, dayPractices);
    const dayEntries = evaluateHabitDayEntries(d);

    for (const e of dayEntries) {
      windowHabitEntries.push(e);
    }

    const dayRate = computeStrictCompletionRate(dayEntries, today).rate ?? 0;

    rawDaily.push({
      civilDate: d,
      focusMinutes,
      breakMinutes,
      questionsSolved,
      habitCompletionRate: Math.round(dayRate),
      sessionsCount: daySessions.length,
    });

    totalFocusMinutes += focusMinutes;

    const heat = heatmapDetails[d];
    const dayScore = heat?.score ?? 0;
    if (dayScore > 0 || focusMinutes > 0) {
      activeDaysCount++;
    }
    if (
      (focusMinutes > 0 || dayScore > 0) &&
      (!bestDay ||
        focusMinutes > bestDay.focusMinutes ||
        (focusMinutes === bestDay.focusMinutes && dayScore > bestDay.score))
    ) {
      bestDay = { civilDate: d, focusMinutes, score: dayScore };
    }

    const dow = getDayOfWeek(d);
    const bucket = weekdayBuckets[dow]!;
    bucket.totalFocusMinutes += focusMinutes;
    bucket.sampleDays += 1;
    bucket.habitEntries.push(...dayEntries);
  }

  // Attach 7-day rolling focus average
  const dailyTrend: DailyTrendPoint[] = rawDaily.map((pt, idx) => {
    const sliceStart = Math.max(0, idx - 6);
    const slice = rawDaily.slice(sliceStart, idx + 1);
    const avg = Math.round(
      slice.reduce((sum, item) => sum + item.focusMinutes, 0) / Math.max(1, slice.length)
    );
    return {
      ...pt,
      rollingAvgMinutes: avg,
    };
  });

  // Previous period comparison calculations
  let prevFocusMinutes = 0;
  const prevHabitEntries: HabitLogMetricEntry[] = [];
  if (hasComparison) {
    for (let i = 0; i < windowDays; i++) {
      const d = addCivilDays(prevStartDate, i);
      const daySessions = sessionsByDate.get(d) ?? [];
      prevFocusMinutes += computeDailyNetMinutes(daySessions);
      prevHabitEntries.push(...evaluateHabitDayEntries(d));
    }
  }

  const strictSummary = computeStrictCompletionRate(windowHabitEntries, today);
  const quantSummary = computeQuantitativeFulfillmentRate(windowHabitEntries, today);
  const consistencyRate = Math.round(strictSummary.rate ?? 0);
  const quantFulfillmentRate = Math.round(quantSummary.rate ?? 0);

  let consistencyDeltaPts: number | null = null;
  if (hasComparison) {
    const prevStrict = computeStrictCompletionRate(prevHabitEntries, today);
    if (prevStrict.rate !== null && strictSummary.rate !== null) {
      consistencyDeltaPts = Math.round(strictSummary.rate - prevStrict.rate);
    }
  }

  const totalFocusHours = Math.round((totalFocusMinutes / 60) * 10) / 10;
  const focusDeltaPct = hasComparison ? computeDeltaPct(totalFocusMinutes, prevFocusMinutes) : null;
  const dailyAvgFocusMinutes = Math.round(totalFocusMinutes / Math.max(1, windowDays));
  const sessionsCount = windowSessions.length;
  const avgSessionMinutes =
    sessionsCount > 0
      ? Math.round(
          windowSessions.reduce((acc, s) => acc + s.durationMinutes, 0) / sessionsCount
        )
      : 0;
  const totalBreakSeconds = windowSessions.reduce((acc, s) => acc + (s.breakSeconds ?? 0), 0);
  const totalBreakMinutes = Math.round(totalBreakSeconds / 60);
  const focusEfficiencyPct =
    totalFocusMinutes + totalBreakMinutes > 0
      ? Math.round((totalFocusMinutes / (totalFocusMinutes + totalBreakMinutes)) * 100)
      : 100;

  // Questions & Practice Accuracy
  const totalQuestions = computeQuestionsForBucket(windowSessions, windowPractices);
  const prevQuestions = hasComparison
    ? computeQuestionsForBucket(prevSessions, prevPractices)
    : 0;
  const questionsDeltaPct = hasComparison
    ? computeDeltaPct(totalQuestions, prevQuestions)
    : null;

  const practiceTotalQ = windowPractices.reduce((acc, p) => acc + p.totalQuestions, 0);
  const practiceCorrect = windowPractices.reduce((acc, p) => acc + p.correctCount, 0);
  const practiceWrong = windowPractices.reduce((acc, p) => acc + p.wrongCount, 0);
  const practiceDurationMins = windowPractices.reduce((acc, p) => acc + p.durationMinutes, 0);

  const netAccuracyPct =
    practiceTotalQ > 0
      ? Math.round(calculateNegativeMarkingPercentage(practiceCorrect, practiceWrong, practiceTotalQ) * 10) /
        10
      : 0;
  const avgSecondsPerQuestion =
    practiceTotalQ > 0 && practiceDurationMins > 0
      ? Math.round((practiceDurationMins * 60) / practiceTotalQ)
      : 0;

  // ---- 3. Category Distribution (across selected window, all categories for comparison) ----
  const allWindowSessions = rawSessions.filter(
    (s) => s.sessionDate >= startDate && s.sessionDate <= endDate
  );
  const allWindowPractices = rawPractices.filter(
    (p) => p.civilDate >= startDate && p.civilDate <= endDate
  );
  const totalAllCatMinutes = allWindowSessions.reduce((acc, s) => acc + s.durationMinutes, 0);

  const categoryDist: CategoryDistributionPoint[] = categories
    .map((cat) => {
      const catSessions = allWindowSessions.filter((s) => s.categoryId === cat.id);
      const catPractices = allWindowPractices.filter((p) => p.areaId === cat.id);
      const minutes = catSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
      const questions = computeQuestionsForBucket(catSessions, catPractices);
      return {
        id: cat.id,
        name: cat.name,
        color: cat.colorHex,
        minutes,
        hours: Math.round((minutes / 60) * 10) / 10,
        sharePct:
          totalAllCatMinutes > 0 ? Math.round((minutes / totalAllCatMinutes) * 100) : 0,
        sessionsCount: catSessions.length,
        questions,
      };
    })
    .sort((a, b) => b.minutes - a.minutes || b.questions - a.questions);

  // ---- 4. Timezone-Accurate, Hour-Boundary-Splitting 24h Golden Hours ----
  const hoursMap: number[] = Array.from({ length: 24 }, () => 0);
  const tz = preferences.timeZone || 'Asia/Tehran';

  for (const s of windowSessions) {
    const startMs = new Date(s.startTimeUtc).getTime();
    const endMs = new Date(s.endTimeUtc).getTime();
    if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs) {
      // Split session minutes accurately across hour boundaries in user's configured timezone
      const clampedDurationMs = Math.min(s.durationMinutes * 60_000, endMs - startMs);
      let cursor = startMs;
      const limit = startMs + clampedDurationMs;
      while (cursor < limit) {
        const dt = new Date(cursor);
        const h = getHourInTimeZone(dt, tz);
        const nextHourBoundary = Math.floor(cursor / 3_600_000 + 1) * 3_600_000;
        const stepEnd = Math.min(limit, nextHourBoundary);
        const mins = (stepEnd - cursor) / 60_000;
        hoursMap[h] = (hoursMap[h] ?? 0) + mins;
        cursor = stepEnd;
      }
    } else if (Number.isFinite(startMs)) {
      const h = getHourInTimeZone(new Date(startMs), tz);
      hoursMap[h] = (hoursMap[h] ?? 0) + s.durationMinutes;
    }
  }

  const hourlyDist: HourlyDistributionPoint[] = hoursMap.map((mins, hour) => ({
    hour,
    hourLabel: `${String(hour).padStart(2, '0')}:00`,
    minutes: Math.round(mins),
  }));

  const peakHour = hourlyDist.reduce<HourlyDistributionPoint | null>(
    (best, cur) => (cur.minutes > 0 && (!best || cur.minutes > best.minutes) ? cur : best),
    null
  );

  // ---- 5. Weekday Productivity Rhythm ordered by preferences.weekStartDay ----
  const weekStart = Math.max(0, Math.min(6, preferences.weekStartDay ?? 6));
  const weekdayDist: WeekdayDistributionPoint[] = [];
  for (let offset = 0; offset < 7; offset++) {
    const dow = (weekStart + offset) % 7;
    const b = weekdayBuckets[dow]!;
    const rate = computeStrictCompletionRate(b.habitEntries, today).rate ?? 0;
    weekdayDist.push({
      dayOfWeek: dow,
      totalFocusMinutes: b.totalFocusMinutes,
      avgFocusMinutes: b.sampleDays > 0 ? Math.round(b.totalFocusMinutes / b.sampleDays) : 0,
      habitCompletionRate: Math.round(rate),
      sampleDays: b.sampleDays,
    });
  }

  const bestWeekday = weekdayDist.reduce<WeekdayDistributionPoint | null>(
    (best, cur) =>
      cur.avgFocusMinutes > 0 && (!best || cur.avgFocusMinutes > best.avgFocusMinutes) ? cur : best,
    null
  );

  // ---- 6. Session Type Distribution ----
  const typeAgg = new Map<StudySessionRow['sessionType'], { minutes: number; count: number }>();
  for (const s of windowSessions) {
    const cur = typeAgg.get(s.sessionType) ?? { minutes: 0, count: 0 };
    cur.minutes += s.durationMinutes;
    cur.count += 1;
    typeAgg.set(s.sessionType, cur);
  }
  const totalTypedMins = Array.from(typeAgg.values()).reduce((sum, x) => sum + x.minutes, 0);
  const sessionTypeDist: SessionTypePoint[] = Array.from(typeAgg.entries())
    .map(([type, stat]) => ({
      type,
      minutes: stat.minutes,
      sessionsCount: stat.count,
      sharePct: totalTypedMins > 0 ? Math.round((stat.minutes / totalTypedMins) * 100) : 0,
    }))
    .sort((a, b) => b.minutes - a.minutes);

  // ---- 7. Per-Habit Consistency Leaderboard ----
  const entriesByHabit = new Map<string, HabitLogMetricEntry[]>();
  for (const e of windowHabitEntries) {
    const list = entriesByHabit.get(e.habitId) ?? [];
    list.push(e);
    entriesByHabit.set(e.habitId, list);
  }

  const habitBreakdown: HabitBreakdownItem[] = eligibleHabits
    .map((h) => {
      const entries = entriesByHabit.get(h.id) ?? [];
      const strict = computeStrictCompletionRate(entries, today);
      const quant = computeQuantitativeFulfillmentRate(entries, today);
      const skippedCount = entries.filter((e) => e.status === 'SKIPPED').length;

      const versions = versionsByHabit.get(h.id) ?? [];
      const pauses = pausesByHabit.get(h.id) ?? [];
      const logsMap = logsByHabit.get(h.id) ?? new Map<string, HabitLog>();
      const streak = computeOccurrenceStreaks(
        { startDate: h.startDate, endDate: h.endDate },
        versions,
        pauses,
        logsMap,
        today
      );

      // Trailing consecutive misses count for truthful attention alert
      let consecutiveMisses = 0;
      for (let i = entries.length - 1; i >= 0; i--) {
        const entry = entries[i]!;
        if (entry.logDate === today && entry.status === 'MISSED') continue;
        if (!entry.isScheduled || entry.isPaused || entry.status === 'SKIPPED') continue;
        if (entry.status === 'MISSED') {
          consecutiveMisses++;
        } else {
          break;
        }
      }

      const cat = catMap.get(h.categoryId);
      return {
        id: h.id,
        name: h.name,
        categoryId: h.categoryId,
        categoryName: cat?.name ?? h.categoryId,
        categoryColor: cat?.colorHex ?? '#3B82F6',
        status: h.status,
        strictRate: strict.rate !== null ? Math.round(strict.rate) : null,
        quantRate: quant.rate !== null ? Math.round(quant.rate) : null,
        completedCount: strict.numerator,
        scheduledCount: strict.denominator,
        skippedCount,
        currentStreak: streak.currentStreak,
        longestStreak: streak.longestStreak,
        needsAttention: isConsistentlyMissed(entries, consecutiveMisses, today),
      };
    })
    .sort((a, b) => (b.strictRate ?? -1) - (a.strictRate ?? -1) || b.currentStreak - a.currentStreak);

  // ---- 8. Mock Exam Trajectory (chronological with delta) ----
  const sortedExams = [...allExams]
    .filter((e) => (range === 'all' ? true : e.examDate >= startDate && e.examDate <= endDate))
    .sort((a, b) => a.examDate.localeCompare(b.examDate));

  // If filtered window has no exams but all-time does, fall back to showing all exams chronologically
  const effectiveExams =
    sortedExams.length > 0
      ? sortedExams
      : [...allExams].sort((a, b) => a.examDate.localeCompare(b.examDate));

  const mockExamTrend: MockExamTrendPoint[] = effectiveExams.map((e, idx) => {
    const norm = Math.round(e.normalizedTaraz ?? 0);
    const prev = idx > 0 ? Math.round(effectiveExams[idx - 1]!.normalizedTaraz ?? 0) : null;
    return {
      id: e.id,
      title: e.title,
      organization: e.organization ?? '',
      civilDate: e.examDate,
      taraz: e.totalTaraz ?? 0,
      ceilingTaraz: e.ceilingTaraz ?? 10000,
      normalizedTaraz: norm,
      percentage: Math.round(e.overallPercentage * 10) / 10,
      deltaNormalized: prev !== null && norm > 0 && prev > 0 ? norm - prev : null,
    };
  });

  // ---- 9. Vault SM-2 & Goals Health ----
  const filteredReviews = isCatFiltered
    ? allReviews.filter((r) => r.areaId === categoryId)
    : allReviews;
  const vaultTotalReviews = filteredReviews.length;
  const vaultDueReviews = filteredReviews.filter((r) => r.nextReviewDate <= today).length;
  const vaultMasteredReviews = filteredReviews.filter((r) => r.intervalDays >= 21).length;
  const vaultAvgEase =
    vaultTotalReviews > 0
      ? Math.round(
          (filteredReviews.reduce((acc, r) => acc + r.easeFactor, 0) / vaultTotalReviews) * 100
        ) / 100
      : 2.5;

  const filteredGoals = isCatFiltered
    ? allGoals.filter((g) => g.categoryId === categoryId)
    : allGoals;
  const goalsActiveCount = filteredGoals.filter((g) => g.status === 'ACTIVE').length;
  const goalsCompletedCount = filteredGoals.filter((g) => g.status === 'COMPLETED').length;

  return {
    today,
    range,
    categoryId,
    windowDays,
    startDate,
    endDate,
    totalFocusMinutes,
    totalFocusHours,
    focusDeltaPct,
    dailyAvgFocusMinutes,
    avgSessionMinutes,
    sessionsCount,
    totalBreakMinutes,
    focusEfficiencyPct,
    totalQuestions,
    questionsDeltaPct,
    netAccuracyPct,
    avgSecondsPerQuestion,
    consistencyRate,
    quantFulfillmentRate,
    consistencyDeltaPts,
    habitsCompletedCount: strictSummary.numerator,
    habitsScheduledCount: strictSummary.denominator,
    activeDaysCount,
    currentStreakDays,
    longestStreakDays,
    vaultTotalReviews,
    vaultDueReviews,
    vaultMasteredReviews,
    vaultAvgEase,
    goalsActiveCount,
    goalsCompletedCount,
    peakHour,
    bestWeekday,
    bestDay,
    activityData,
    heatmapDetails,
    dailyTrend,
    categoryDist,
    hourlyDist,
    weekdayDist,
    sessionTypeDist,
    habitBreakdown,
    mockExamTrend,
  };
}

export const analyticsService = {
  async loadRawDataset(): Promise<AnalyticsRawDataset> {
    const prefs = await daymarkRepository.getPreferences();
    const today = getLogicalToday(new Date(), prefs.timeZone, prefs.dayRolloverHour);

    const [
      sessions,
      practices,
      habitLogs,
      habits,
      versions,
      pauses,
      categories,
      exams,
      goals,
      reviews,
    ] = await Promise.all([
      daymarkRepository.listStudySessions(),
      daymarkRepository.listPracticeLogs(),
      daymarkRepository.listHabitLogs(),
      daymarkRepository.listHabits(),
      daymarkRepository.listHabitScheduleVersions(),
      daymarkRepository.listHabitPausePeriods(),
      daymarkRepository.listCategories(),
      daymarkRepository.listMockExams(),
      daymarkRepository.listGoals(),
      daymarkRepository.listStudyReviews(),
    ]);

    return {
      today,
      preferences: prefs,
      categories,
      sessions,
      practices,
      habitLogs,
      habits,
      versions,
      pauses,
      exams,
      goals,
      reviews,
    };
  },

  async loadAnalytics(options?: Partial<AnalyticsFilterOptions>): Promise<AnalyticsSnapshot> {
    const raw = await this.loadRawDataset();
    return computeAnalyticsSnapshot(raw, options);
  },
};
