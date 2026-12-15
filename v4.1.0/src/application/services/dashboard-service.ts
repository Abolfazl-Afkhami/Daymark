import { daymarkRepository } from '@/infrastructure/repositories/daymark-repository';
import { computeEnrichedHabits } from './habit-service';
import type { EnrichedHabit } from './habit-service';
import { computeEnrichedGoals } from './goal-service';
import type { EnrichedGoal } from './goal-service';
import { addCivilDays, getLogicalToday } from '@/domain/calendar/civil-date';
import { isHabitScheduledOnDate } from '@/domain/habits/recurrence';
import { resolveVersionForDate } from '@/domain/habits/streaks';
import type { ScheduleVersion } from '@/domain/habits/streaks';
import { computeNetFocusedMinutes } from '@/domain/sessions/overlap';
import type { CategoryRow, StudySessionRow, TaskRow } from '@/infrastructure/db/schema';

export interface UnloggedHabitItem {
  id: string;
  name: string;
  categoryName: string;
  categoryColor: string;
  habitType: 'BINARY' | 'QUANTITATIVE';
  targetValue: number | null;
  targetUnit: string | null;
}

export interface DayGapRecord {
  date: string;
  dayOffset: number;
  unloggedHabits: UnloggedHabitItem[];
  focusMinutes: number;
  hasGap: boolean;
}

export interface TodayTaskItem {
  id: string;
  projectId: string | null;
  projectTitle: string | null;
  title: string;
  status: TaskRow['status'];
  priority: TaskRow['priority'];
  dueDate: string | null;
  scheduledDate: string | null;
  isOverdue: boolean;
}

export interface TodaySessionItem {
  id: string;
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  sessionType: StudySessionRow['sessionType'];
  durationMinutes: number;
  breakSeconds: number;
  questionsCompleted: number;
  notes: string | null;
  startTimeUtc: string;
}

export interface TodayCategoryFocusItem {
  id: string;
  name: string;
  color: string;
  minutes: number;
  sharePct: number;
}

export interface WeeklyPulsePoint {
  civilDate: string;
  focusMinutes: number;
  habitsCompleted: number;
  habitsTotal: number;
  isToday: boolean;
}

export interface DueReviewPreviewItem {
  id: string;
  title: string;
  areaId: string | null;
  categoryName: string | null;
  categoryColor: string;
  intervalDays: number;
  nextReviewDate: string;
}

export interface TodayDashboardData {
  today: string;
  habitsCompleted: number;
  habitsTotal: number;
  todayFocusMinutes: number;
  sevenDayAvgFocusMinutes: number;
  todayQuestions: number;
  currentStreakDays: number;
  dueReviewsCount: number;
  dailyMomentumScore: number;
  todayTasksCompleted: number;
  todayTasksTotal: number;
  overdueTasksCount: number;
  activeHabits: EnrichedHabit[];
  todayTasks: TodayTaskItem[];
  todaySessions: TodaySessionItem[];
  todayCategoryFocus: TodayCategoryFocusItem[];
  weeklyPulse: WeeklyPulsePoint[];
  activeGoals: EnrichedGoal[];
  dueReviewsPreview: DueReviewPreviewItem[];
  gaps: DayGapRecord[];
  categories: CategoryRow[];
}

const PRIORITY_RANK: Record<TaskRow['priority'], number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

export const dashboardService = {
  /**
   * Loads the entire Today Dashboard in one batched parallel round-trip.
   */
  async loadTodayDashboard(): Promise<TodayDashboardData> {
    const prefs = await daymarkRepository.getPreferences();
    const today = getLogicalToday(new Date(), prefs.timeZone, prefs.dayRolloverHour);
    const windowStart60d = addCivilDays(today, -60);

    const [
      allCategories,
      allHabits,
      allVersions,
      allPauses,
      allLogs,
      allSessions,
      allProjects,
      allTasks,
      allReviews,
      allPractices,
      allGoals,
    ] = await Promise.all([
      daymarkRepository.listCategories(),
      daymarkRepository.listHabits(),
      daymarkRepository.listHabitScheduleVersions(),
      daymarkRepository.listHabitPausePeriods(),
      daymarkRepository.listHabitLogs(),
      daymarkRepository.listStudySessions(),
      daymarkRepository.listProjects(),
      daymarkRepository.listTasks(),
      daymarkRepository.listStudyReviews(),
      daymarkRepository.listPracticeLogs(),
      daymarkRepository.listGoals(),
    ]);

    const recentSessions = allSessions.filter((s) => s.sessionDate >= windowStart60d);
    const catMap = new Map(allCategories.map((c) => [c.id, c]));

    const enrichedAll = computeEnrichedHabits(
      allHabits,
      allCategories,
      allVersions,
      allPauses,
      allLogs,
      today
    );
    const activeHabits = enrichedAll.filter((h) => h.status === 'ACTIVE');
    const scheduledTodayHabits = activeHabits.filter((h) => h.isScheduledToday);

    const habitsCompleted = scheduledTodayHabits.filter((h) => h.todayStatus === 'COMPLETED').length;
    const habitsTotal = scheduledTodayHabits.length;

    // Today focus & questions (overlap-safe net focused minutes + practice logs without double-counting)
    const rawTodaySessions = recentSessions.filter((s) => s.sessionDate === today);
    const mergedTodayMins = computeNetFocusedMinutes(
      rawTodaySessions.map((s) => ({ start: s.startTimeUtc, end: s.endTimeUtc }))
    );
    const rawTodayMins = rawTodaySessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    const todayFocusMinutes = mergedTodayMins > 0 ? Math.min(rawTodayMins, mergedTodayMins) : rawTodayMins;

    const todaySessions: TodaySessionItem[] = [...rawTodaySessions]
      .sort((a, b) => b.startTimeUtc.localeCompare(a.startTimeUtc))
      .map((s) => {
        const cat = catMap.get(s.categoryId);
        return {
          id: s.id,
          categoryId: s.categoryId,
          categoryName: cat?.name ?? s.categoryId,
          categoryColor: cat?.colorHex ?? '#3B82F6',
          sessionType: s.sessionType,
          durationMinutes: s.durationMinutes,
          breakSeconds: s.breakSeconds ?? 0,
          questionsCompleted: s.questionsCompleted ?? 0,
          notes: s.notes,
          startTimeUtc: s.startTimeUtc,
        };
      });

    // Today's focus breakdown by category
    const catMinutes = new Map<string, number>();
    for (const s of rawTodaySessions) {
      catMinutes.set(s.categoryId, (catMinutes.get(s.categoryId) ?? 0) + s.durationMinutes);
    }
    const todayCategoryFocus: TodayCategoryFocusItem[] = Array.from(catMinutes.entries())
      .map(([catId, minutes]) => {
        const cat = catMap.get(catId);
        return {
          id: catId,
          name: cat?.name ?? catId,
          color: cat?.colorHex ?? '#3B82F6',
          minutes,
          sharePct: rawTodayMins > 0 ? Math.round((minutes / rawTodayMins) * 100) : 0,
        };
      })
      .sort((a, b) => b.minutes - a.minutes);

    const todaySessionQuestions = rawTodaySessions.reduce(
      (acc, s) => acc + (s.questionsCompleted ?? 0),
      0
    );
    const todayStandaloneSessionQuestions = rawTodaySessions
      .filter((s) => s.sessionType !== 'PRACTICE_QUESTIONS')
      .reduce((acc, s) => acc + (s.questionsCompleted ?? 0), 0);
    const todayPracticeQuestions = allPractices
      .filter((p) => p.civilDate === today)
      .reduce((acc, p) => acc + p.totalQuestions, 0);
    const todayQuestions = Math.max(
      todaySessionQuestions,
      todayStandaloneSessionQuestions + todayPracticeQuestions
    );

    // Past 7-day focus average (yesterday .. 7 days ago)
    const past7Set = new Set<string>();
    for (let i = 1; i <= 7; i++) past7Set.add(addCivilDays(today, -i));
    const past7Sessions = recentSessions.filter((s) => past7Set.has(s.sessionDate));
    const past7Minutes = past7Sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    const sevenDayAvgFocusMinutes = Math.round(past7Minutes / 7);

    // 60-day global continuity streak computed in O(N) memory
    const activeDates = new Set<string>();
    for (const l of allLogs) {
      if (l.logDate >= windowStart60d && (l.status === 'COMPLETED' || l.status === 'SKIPPED')) {
        activeDates.add(l.logDate);
      }
    }
    for (const s of recentSessions) {
      activeDates.add(s.sessionDate);
    }

    let currentStreakDays = 0;
    if (activeDates.has(today)) {
      currentStreakDays = 1;
    }
    for (let i = 1; i <= 60; i++) {
      const pastDate = addCivilDays(today, -i);
      if (activeDates.has(pastDate)) {
        currentStreakDays++;
      } else {
        break;
      }
    }

    // Lookups for schedule versions, pauses, and logs
    const logsLookup = new Map(allLogs.map((l) => [`${l.habitId}::${l.logDate}`, l]));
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

    const activeRawHabits = allHabits.filter((h) => h.status === 'ACTIVE');

    // 7-day weekly pulse (today-6 .. today)
    const weeklyPulse: WeeklyPulsePoint[] = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = addCivilDays(today, -offset);
      const daySessions = recentSessions.filter((s) => s.sessionDate === d);
      const focusMins = daySessions.reduce((acc, s) => acc + s.durationMinutes, 0);

      let scheduled = 0;
      let done = 0;
      for (const h of activeRawHabits) {
        if (h.startDate > d) continue;
        const ver = resolveVersionForDate(versionsByHabit.get(h.id) ?? [], d);
        if (!ver) continue;
        const pauses = pausesByHabit.get(h.id) ?? [];
        if (isHabitScheduledOnDate({ startDate: h.startDate, endDate: h.endDate }, ver, pauses, d)) {
          scheduled++;
          const log = logsLookup.get(`${h.id}::${d}`);
          if (log && (log.status === 'COMPLETED' || log.status === 'SKIPPED')) {
            done++;
          }
        }
      }

      weeklyPulse.push({
        civilDate: d,
        focusMinutes: focusMins,
        habitsCompleted: done,
        habitsTotal: scheduled,
        isToday: d === today,
      });
    }

    // Past 7-day retroactive gaps (in-memory)
    const gaps: DayGapRecord[] = [];
    for (let offset = 1; offset <= 7; offset++) {
      const pastDate = addCivilDays(today, -offset);
      const unloggedHabits: UnloggedHabitItem[] = [];

      for (const h of activeRawHabits) {
        if (h.startDate > pastDate) continue;
        const versions = versionsByHabit.get(h.id) ?? [];
        const ver = resolveVersionForDate(versions, pastDate);
        if (!ver) continue;
        const pauses = pausesByHabit.get(h.id) ?? [];
        if (!isHabitScheduledOnDate({ startDate: h.startDate, endDate: h.endDate }, ver, pauses, pastDate)) {
          continue;
        }
        if (!logsLookup.has(`${h.id}::${pastDate}`)) {
          const cat = catMap.get(h.categoryId);
          const rawVer = allVersions.find((v) => v.habitId === h.id && v.effectiveToDate === null);
          unloggedHabits.push({
            id: h.id,
            name: h.name,
            categoryName: cat?.name ?? h.categoryId,
            categoryColor: cat?.colorHex ?? '#3B82F6',
            habitType: h.habitType,
            targetValue: rawVer?.targetValue ?? null,
            targetUnit: rawVer?.targetUnit ?? null,
          });
        }
      }

      const focusMinutes = recentSessions
        .filter((s) => s.sessionDate === pastDate)
        .reduce((acc, s) => acc + s.durationMinutes, 0);

      if (unloggedHabits.length > 0) {
        gaps.push({
          date: pastDate,
          dayOffset: -offset,
          unloggedHabits,
          focusMinutes,
          hasGap: true,
        });
      }
    }

    // Today & overdue tasks
    const projectMap = new Map(allProjects.map((p) => [p.id, p.title]));
    const todayTasks: TodayTaskItem[] = allTasks
      .filter((t) => {
        if (t.status === 'CANCELLED') return false;
        const isOverdue = Boolean(t.dueDate && t.dueDate < today && t.status !== 'DONE');
        return (
          isOverdue ||
          t.scheduledDate === today ||
          t.dueDate === today ||
          (!t.projectId && !t.scheduledDate && t.status !== 'DONE')
        );
      })
      .map((t) => ({
        id: t.id,
        projectId: t.projectId,
        projectTitle: t.projectId ? (projectMap.get(t.projectId) ?? null) : null,
        title: t.title,
        status: t.status,
        priority: t.priority,
        dueDate: t.dueDate,
        scheduledDate: t.scheduledDate,
        isOverdue: Boolean(t.dueDate && t.dueDate < today && t.status !== 'DONE'),
      }))
      .sort((a, b) => {
        const aDone = a.status === 'DONE' ? 1 : 0;
        const bDone = b.status === 'DONE' ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
        return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      });

    const todayTasksCompleted = todayTasks.filter((t) => t.status === 'DONE').length;
    const todayTasksTotal = todayTasks.length;
    const overdueTasksCount = todayTasks.filter((t) => t.isOverdue).length;

    // Due SM-2 reviews preview
    const dueReviewsAll = allReviews
      .filter((r) => r.nextReviewDate <= today)
      .sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate));
    const dueReviewsCount = dueReviewsAll.length;
    const dueReviewsPreview: DueReviewPreviewItem[] = dueReviewsAll.slice(0, 5).map((r) => {
      const cat = r.areaId ? catMap.get(r.areaId) : undefined;
      return {
        id: r.id,
        title: r.title,
        areaId: r.areaId,
        categoryName: cat?.name ?? null,
        categoryColor: cat?.colorHex ?? '#3B82F6',
        intervalDays: r.intervalDays,
        nextReviewDate: r.nextReviewDate,
      };
    });

    // Active goals snapshot
    const enrichedGoals = computeEnrichedGoals(
      allGoals,
      allCategories,
      allSessions,
      allProjects,
      allTasks,
      allLogs,
      today
    );
    const activeGoals = enrichedGoals
      .filter((g) => !g.isCompleted && g.status !== 'ABANDONED')
      .sort((a, b) => {
        if (a.deadlineDate && b.deadlineDate) return a.deadlineDate.localeCompare(b.deadlineDate);
        if (a.deadlineDate) return -1;
        if (b.deadlineDate) return 1;
        return b.progressPercent - a.progressPercent;
      })
      .slice(0, 4);

    // Transparent Daily Momentum Score (0..100)
    const focusBenchmark = Math.max(45, sevenDayAvgFocusMinutes);
    const focusScore = Math.min(1, todayFocusMinutes / focusBenchmark);
    const habitScore = habitsTotal > 0 ? habitsCompleted / habitsTotal : null;
    const taskScore = todayTasksTotal > 0 ? todayTasksCompleted / todayTasksTotal : null;

    let weightedSum = focusScore * 0.45;
    let weightTotal = 0.45;
    if (habitScore !== null) {
      weightedSum += habitScore * 0.35;
      weightTotal += 0.35;
    }
    if (taskScore !== null) {
      weightedSum += taskScore * 0.2;
      weightTotal += 0.2;
    }
    const dailyMomentumScore = Math.round((weightedSum / weightTotal) * 100);

    return {
      today,
      habitsCompleted,
      habitsTotal,
      todayFocusMinutes,
      sevenDayAvgFocusMinutes,
      todayQuestions,
      currentStreakDays,
      dueReviewsCount,
      dailyMomentumScore,
      todayTasksCompleted,
      todayTasksTotal,
      overdueTasksCount,
      activeHabits,
      todayTasks,
      todaySessions,
      todayCategoryFocus,
      weeklyPulse,
      activeGoals,
      dueReviewsPreview,
      gaps,
      categories: allCategories,
    };
  },
};
