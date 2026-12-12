import { daymarkRepository } from '@/infrastructure/repositories/daymark-repository';
import { computeEnrichedHabits } from './habit-service';
import type { EnrichedHabit } from './habit-service';
import { addCivilDays, getLogicalToday } from '@/domain/calendar/civil-date';
import { isHabitScheduledOnDate } from '@/domain/habits/recurrence';
import { resolveVersionForDate } from '@/domain/habits/streaks';
import type { ScheduleVersion } from '@/domain/habits/streaks';
import { computeNetFocusedMinutes } from '@/domain/sessions/overlap';
import type { CategoryRow, TaskRow } from '@/infrastructure/db/schema';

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
  activeHabits: EnrichedHabit[];
  todayTasks: TodayTaskItem[];
  gaps: DayGapRecord[];
  categories: CategoryRow[];
}

export const dashboardService = {
  /**
   * Loads the entire Today Command Center in one batched parallel round-trip
   * (replacing legacy v3's 120-query N+1 loop).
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
      recentSessions,
      allProjects,
      allTasks,
      allReviews,
    ] = await Promise.all([
      daymarkRepository.listCategories(),
      daymarkRepository.listHabits(),
      daymarkRepository.listHabitScheduleVersions(),
      daymarkRepository.listHabitPausePeriods(),
      daymarkRepository.listHabitLogs(),
      daymarkRepository.listStudySessions(windowStart60d),
      daymarkRepository.listProjects(),
      daymarkRepository.listTasks(),
      daymarkRepository.listStudyReviews(),
    ]);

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

    // Today focus & questions (overlap-safe net focused minutes)
    const todaySessions = recentSessions.filter((s) => s.sessionDate === today);
    const todayFocusMinutes = computeNetFocusedMinutes(
      todaySessions.map((s) => ({ start: s.startTimeUtc, end: s.endTimeUtc }))
    );
    const todayQuestions = todaySessions.reduce((acc, s) => acc + (s.questionsCompleted ?? 0), 0);

    // Past 7-day focus average
    const past7Set = new Set<string>();
    for (let i = 1; i <= 7; i++) past7Set.add(addCivilDays(today, -i));
    const past7Sessions = recentSessions.filter((s) => past7Set.has(s.sessionDate));
    const past7Minutes = past7Sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    const sevenDayAvgFocusMinutes = Math.round(past7Minutes / 7);

    // 60-day global continuity streak computed in O(N) memory (ZERO per-day queries!)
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

    // Past 7-day retroactive gaps (in-memory)
    const logsLookup = new Set(allLogs.map((l) => `${l.habitId}::${l.logDate}`));
    const catMap = new Map(allCategories.map((c) => [c.id, c]));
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

    // Today tasks
    const projectMap = new Map(allProjects.map((p) => [p.id, p.title]));
    const todayTasks: TodayTaskItem[] = allTasks
      .filter(
        (t) =>
          t.status !== 'CANCELLED' &&
          (t.scheduledDate === today ||
            t.dueDate === today ||
            (!t.projectId && !t.scheduledDate && t.status !== 'DONE'))
      )
      .map((t) => ({
        id: t.id,
        projectId: t.projectId,
        projectTitle: t.projectId ? (projectMap.get(t.projectId) ?? null) : null,
        title: t.title,
        status: t.status,
        priority: t.priority,
        dueDate: t.dueDate,
        scheduledDate: t.scheduledDate,
      }));

    const dueReviewsCount = allReviews.filter((r) => r.nextReviewDate <= today).length;

    return {
      today,
      habitsCompleted,
      habitsTotal,
      todayFocusMinutes,
      sevenDayAvgFocusMinutes,
      todayQuestions,
      currentStreakDays,
      dueReviewsCount,
      activeHabits,
      todayTasks,
      gaps,
      categories: allCategories,
    };
  },
};
