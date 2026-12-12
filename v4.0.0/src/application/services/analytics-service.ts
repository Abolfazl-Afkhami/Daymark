import { daymarkRepository } from '@/infrastructure/repositories/daymark-repository';
import { addCivilDays, getLogicalToday } from '@/domain/calendar/civil-date';
import { computeStrictCompletionRate } from '@/domain/analytics/metrics';
import type { HabitLogMetricEntry } from '@/domain/analytics/metrics';
import { isHabitScheduledOnDate } from '@/domain/habits/recurrence';
import { resolveVersionForDate } from '@/domain/habits/streaks';
import type { ScheduleVersion } from '@/domain/habits/streaks';

export interface DailyTrendPoint {
  civilDate: string;
  focusMinutes: number;
  questionsSolved: number;
  habitCompletionRate: number;
}

export interface CategoryDistributionPoint {
  id: string;
  name: string;
  color: string;
  minutes: number;
  hours: number;
  questions: number;
}

export interface MockExamTrendPoint {
  title: string;
  civilDate: string;
  taraz: number;
  normalizedTaraz: number;
  percentage: number;
}

export interface HourlyDistributionPoint {
  hour: number;
  hourLabel: string;
  minutes: number;
}

export interface AnalyticsSnapshot {
  today: string;
  totalFocusHours: number;
  sessionsCount: number;
  totalQuestions: number;
  netAccuracyPct: number;
  consistencyRate: number;
  activityData: Record<string, number>;
  dailyTrend: DailyTrendPoint[];
  categoryDist: CategoryDistributionPoint[];
  hourlyDist: HourlyDistributionPoint[];
  mockExamTrend: MockExamTrendPoint[];
}

export const analyticsService = {
  async loadAnalytics(): Promise<AnalyticsSnapshot> {
    const prefs = await daymarkRepository.getPreferences();
    const today = getLogicalToday(new Date(), prefs.timeZone, prefs.dayRolloverHour);

    const [allSessions, allPractices, allHabitLogs, allHabits, allVersions, allPauses, allCats, allExams] =
      await Promise.all([
        daymarkRepository.listStudySessions(),
        daymarkRepository.listPracticeLogs(),
        daymarkRepository.listHabitLogs(),
        daymarkRepository.listHabits(),
        daymarkRepository.listHabitScheduleVersions(),
        daymarkRepository.listHabitPausePeriods(),
        daymarkRepository.listCategories(),
        daymarkRepository.listMockExams(),
      ]);

    const totalMinutes = allSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    const totalFocusHours = Math.round((totalMinutes / 60) * 10) / 10;
    const sessionQuestions = allSessions.reduce((acc, s) => acc + (s.questionsCompleted ?? 0), 0);
    const practiceQuestions = allPractices.reduce((acc, p) => acc + p.totalQuestions, 0);
    const practiceCorrect = allPractices.reduce((acc, p) => acc + p.correctCount, 0);
    const practiceWrong = allPractices.reduce((acc, p) => acc + p.wrongCount, 0);

    // Avoid double-counting practice questions that also created a PRACTICE_QUESTIONS session
    const standaloneSessionQuestions = allSessions
      .filter((s) => s.sessionType !== 'PRACTICE_QUESTIONS')
      .reduce((acc, s) => acc + (s.questionsCompleted ?? 0), 0);
    const totalQuestions = Math.max(sessionQuestions, standaloneSessionQuestions + practiceQuestions);

    const netAccuracyPct =
      practiceQuestions > 0
        ? Math.round((((practiceCorrect * 3 - practiceWrong) / (practiceQuestions * 3)) * 100) * 10) / 10
        : 0;

    // Heatmap map (habits completed + sessions count per civil date)
    const activityData: Record<string, number> = {};
    for (const hl of allHabitLogs) {
      if (hl.status === 'COMPLETED') {
        activityData[hl.logDate] = (activityData[hl.logDate] ?? 0) + 1;
      }
    }
    for (const s of allSessions) {
      activityData[s.sessionDate] = (activityData[s.sessionDate] ?? 0) + 1;
    }

    // Prepare schedule versions & logs lookup for truthful 14-day CR_strict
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
    const pausesByHabit = new Map<string, Array<{ pausedFromDate: string; pausedToDate: string | null }>>();
    for (const p of allPauses) {
      const list = pausesByHabit.get(p.habitId) ?? [];
      list.push({ pausedFromDate: p.pausedFromDate, pausedToDate: p.pausedToDate });
      pausesByHabit.set(p.habitId, list);
    }
    const logByKey = new Map(allHabitLogs.map((l) => [`${l.habitId}::${l.logDate}`, l]));
    const activeHabits = allHabits.filter((h) => h.status !== 'ARCHIVED');

    const all14DayEntries: HabitLogMetricEntry[] = [];
    const dailyTrend: DailyTrendPoint[] = [];

    for (let i = 13; i >= 0; i--) {
      const d = addCivilDays(today, -i);
      const daySessions = allSessions.filter((s) => s.sessionDate === d);
      const dayPractices = allPractices.filter((p) => p.civilDate === d);

      const focusMinutes = daySessions.reduce((acc, s) => acc + s.durationMinutes, 0);
      const dayStandaloneQ = daySessions
        .filter((s) => s.sessionType !== 'PRACTICE_QUESTIONS')
        .reduce((acc, s) => acc + (s.questionsCompleted ?? 0), 0);
      const dayPracticeQ = dayPractices.reduce((acc, p) => acc + p.totalQuestions, 0);
      const questionsSolved = Math.max(
        daySessions.reduce((acc, s) => acc + (s.questionsCompleted ?? 0), 0),
        dayStandaloneQ + dayPracticeQ
      );

      const dayEntries: HabitLogMetricEntry[] = [];
      for (const h of activeHabits) {
        if (h.startDate > d) continue;
        const ver = resolveVersionForDate(versionsByHabit.get(h.id) ?? [], d);
        const pauses = pausesByHabit.get(h.id) ?? [];
        const isScheduled = ver
          ? isHabitScheduledOnDate({ startDate: h.startDate, endDate: h.endDate }, ver, pauses, d)
          : false;
        const log = logByKey.get(`${h.id}::${d}`);
        const entry: HabitLogMetricEntry = {
          habitId: h.id,
          logDate: d,
          isScheduled,
          isPaused: false,
          status: log ? log.status : 'MISSED',
          value: log?.value ?? 0,
          targetValueSnapshot: log?.targetValueSnapshot ?? null,
        };
        dayEntries.push(entry);
        all14DayEntries.push(entry);
      }

      const dayRate = computeStrictCompletionRate(dayEntries, today).rate ?? 0;

      dailyTrend.push({
        civilDate: d,
        focusMinutes,
        questionsSolved,
        habitCompletionRate: Math.round(dayRate),
      });
    }

    const consistencyRate = Math.round(computeStrictCompletionRate(all14DayEntries, today).rate ?? 0);

    // Category distribution
    const categoryDist: CategoryDistributionPoint[] = allCats.map((cat) => {
      const catSessions = allSessions.filter((s) => s.categoryId === cat.id);
      const catPractices = allPractices.filter((p) => p.areaId === cat.id);
      const minutes = catSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
      const questions = Math.max(
        catSessions.reduce((acc, s) => acc + (s.questionsCompleted ?? 0), 0),
        catPractices.reduce((acc, p) => acc + p.totalQuestions, 0)
      );
      return {
        id: cat.id,
        name: cat.name,
        color: cat.colorHex,
        minutes,
        hours: Math.round((minutes / 60) * 10) / 10,
        questions,
      };
    });

    // 24-hour Golden Hours distribution
    const hoursMap: number[] = Array.from({ length: 24 }, () => 0);
    for (const s of allSessions) {
      const dt = new Date(s.startTimeUtc);
      const h = dt.getHours();
      if (!Number.isNaN(h) && h >= 0 && h < 24) {
        hoursMap[h] = (hoursMap[h] ?? 0) + s.durationMinutes;
      }
    }
    const hourlyDist: HourlyDistributionPoint[] = hoursMap.map((minutes, hour) => ({
      hour,
      hourLabel: `${String(hour).padStart(2, '0')}:00`,
      minutes,
    }));

    // Mock exam trend sorted chronologically
    const sortedExams = [...allExams].sort((a, b) => a.examDate.localeCompare(b.examDate));
    const mockExamTrend: MockExamTrendPoint[] = sortedExams.map((e) => ({
      title: e.title,
      civilDate: e.examDate,
      taraz: e.totalTaraz ?? 0,
      normalizedTaraz: Math.round(e.normalizedTaraz ?? 0),
      percentage: e.overallPercentage,
    }));

    return {
      today,
      totalFocusHours,
      sessionsCount: allSessions.length,
      totalQuestions,
      netAccuracyPct,
      consistencyRate,
      activityData,
      dailyTrend,
      categoryDist,
      hourlyDist,
      mockExamTrend,
    };
  },
};
