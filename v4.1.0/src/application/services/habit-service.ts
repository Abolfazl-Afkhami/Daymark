import { daymarkRepository } from '@/infrastructure/repositories/daymark-repository';
import { AppError } from '@/application/errors/app-error';
import { CreateHabitSchema } from '@/application/validation/schemas';
import { getLogicalToday } from '@/domain/calendar/civil-date';
import { isHabitScheduledOnDate } from '@/domain/habits/recurrence';
import { computeOccurrenceStreaks } from '@/domain/habits/streaks';
import type { HabitLog, PausePeriod, ScheduleVersion, StreakResult } from '@/domain/habits/streaks';
import type {
  CategoryRow,
  HabitLogRow,
  HabitPausePeriodRow,
  HabitRow,
  HabitScheduleVersionRow,
} from '@/infrastructure/db/schema';
import type { z } from 'zod';

export type CreateHabitInput = z.infer<typeof CreateHabitSchema>;

export interface EnrichedHabit {
  id: string;
  name: string;
  description: string | null;
  status: HabitRow['status'];
  habitType: HabitRow['habitType'];
  startDate: string;
  endDate: string | null;
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  scheduleType: HabitScheduleVersionRow['scheduleType'];
  weekdaysMask: number | null;
  weeklyTargetCount: number | null;
  intervalDays: number | null;
  targetValue: number | null;
  targetUnit: string | null;
  todayStatus: 'COMPLETED' | 'PARTIAL' | 'SKIPPED' | 'MISSED' | 'UNLOGGED';
  todayValue: number;
  isScheduledToday: boolean;
  streak: StreakResult;
}

export function computeEnrichedHabits(
  allHabits: readonly HabitRow[],
  allCategories: readonly CategoryRow[],
  allVersions: readonly HabitScheduleVersionRow[],
  allPauses: readonly HabitPausePeriodRow[],
  allLogs: readonly HabitLogRow[],
  today: string
): EnrichedHabit[] {
  const catMap = new Map(allCategories.map((c) => [c.id, c]));
  const versionsByHabit = new Map<string, HabitScheduleVersionRow[]>();
  for (const v of allVersions) {
    const list = versionsByHabit.get(v.habitId) ?? [];
    list.push(v);
    versionsByHabit.set(v.habitId, list);
  }
  const pausesByHabit = new Map<string, PausePeriod[]>();
  for (const p of allPauses) {
    const list = pausesByHabit.get(p.habitId) ?? [];
    list.push({ pausedFromDate: p.pausedFromDate, pausedToDate: p.pausedToDate });
    pausesByHabit.set(p.habitId, list);
  }
  const logsByHabit = new Map<string, Map<string, HabitLog>>();
  for (const l of allLogs) {
    let map = logsByHabit.get(l.habitId);
    if (!map) {
      map = new Map();
      logsByHabit.set(l.habitId, map);
    }
    map.set(l.logDate, { status: l.status, value: l.value });
  }

  return allHabits.map((h) => {
    const cat = catMap.get(h.categoryId);
    const versions = (versionsByHabit.get(h.id) ?? []).sort((a, b) =>
      b.effectiveFromDate.localeCompare(a.effectiveFromDate)
    );
    const activeVersion =
      versions.find((v) => v.effectiveToDate === null) ??
      versions.find(
        (v) =>
          today >= v.effectiveFromDate &&
          (v.effectiveToDate === null || today <= v.effectiveToDate)
      ) ??
      versions[0];

    const pauses = pausesByHabit.get(h.id) ?? [];
    const logsMap = logsByHabit.get(h.id) ?? new Map<string, HabitLog>();

    const domainVersions: ScheduleVersion[] = versions.map((v) => ({
      scheduleType: v.scheduleType,
      effectiveFromDate: v.effectiveFromDate,
      effectiveToDate: v.effectiveToDate,
      weekdaysMask: v.weekdaysMask,
      intervalDays: v.intervalDays,
    }));

    const streak = computeOccurrenceStreaks(
      { startDate: h.startDate, endDate: h.endDate },
      domainVersions,
      pauses,
      logsMap,
      today
    );

    const todayLog = logsMap.get(today);
    const isScheduledToday = activeVersion
      ? isHabitScheduledOnDate(
          { startDate: h.startDate, endDate: h.endDate },
          {
            scheduleType: activeVersion.scheduleType,
            effectiveFromDate: activeVersion.effectiveFromDate,
            weekdaysMask: activeVersion.weekdaysMask,
            intervalDays: activeVersion.intervalDays,
          },
          pauses,
          today
        )
      : true;

    return {
      id: h.id,
      name: h.name,
      description: h.description,
      status: h.status,
      habitType: h.habitType,
      startDate: h.startDate,
      endDate: h.endDate,
      categoryId: h.categoryId,
      categoryName: cat?.name ?? h.categoryId,
      categoryColor: cat?.colorHex ?? '#3B82F6',
      scheduleType: activeVersion?.scheduleType ?? 'DAILY',
      weekdaysMask: activeVersion?.weekdaysMask ?? null,
      weeklyTargetCount: activeVersion?.weeklyTargetCount ?? null,
      intervalDays: activeVersion?.intervalDays ?? null,
      targetValue: activeVersion?.targetValue ?? null,
      targetUnit: activeVersion?.targetUnit ?? null,
      todayStatus: todayLog ? todayLog.status : 'UNLOGGED',
      todayValue: todayLog?.value ?? 0,
      isScheduledToday,
      streak,
    };
  });
}

export const habitService = {
  async listEnrichedHabits(): Promise<{ habits: EnrichedHabit[]; today: string }> {
    const prefs = await daymarkRepository.getPreferences();
    const today = getLogicalToday(new Date(), prefs.timeZone, prefs.dayRolloverHour);
    const [allHabits, allCategories, allVersions, allPauses, allLogs] = await Promise.all([
      daymarkRepository.listHabits(),
      daymarkRepository.listCategories(),
      daymarkRepository.listHabitScheduleVersions(),
      daymarkRepository.listHabitPausePeriods(),
      daymarkRepository.listHabitLogs(),
    ]);

    return {
      habits: computeEnrichedHabits(allHabits, allCategories, allVersions, allPauses, allLogs, today),
      today,
    };
  },

  async createHabit(input: CreateHabitInput): Promise<string> {
    const parsed = CreateHabitSchema.safeParse(input);
    if (!parsed.success) {
      throw new AppError('ERR_INVALID_INPUT', parsed.error.message);
    }

    const prefs = await daymarkRepository.getPreferences();
    const startDate =
      parsed.data.startDate ?? getLogicalToday(new Date(), prefs.timeZone, prefs.dayRolloverHour);

    const weekdaysMask =
      parsed.data.scheduleType === 'WEEKDAYS' ? (parsed.data.weekdaysMask ?? 0b0111110) : null;
    const weeklyTargetCount =
      parsed.data.scheduleType === 'WEEKLY_TARGET' ? (parsed.data.weeklyTargetCount ?? 4) : null;
    const intervalDays =
      parsed.data.scheduleType === 'INTERVAL' ? (parsed.data.intervalDays ?? 2) : null;

    return daymarkRepository.createHabitWithVersion(
      {
        categoryId: parsed.data.categoryId,
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        iconName: null,
        status: 'ACTIVE',
        habitType: parsed.data.habitType,
        startDate,
        endDate: null,
        reminderTime: null,
        sortOrder: 0,
      },
      {
        effectiveFromDate: startDate,
        effectiveToDate: null,
        scheduleType: parsed.data.scheduleType,
        weekdaysMask,
        weeklyTargetCount,
        intervalDays,
        targetValue:
          parsed.data.habitType === 'QUANTITATIVE' ? (parsed.data.targetValue ?? 1) : null,
        targetUnit:
          parsed.data.habitType === 'QUANTITATIVE' ? (parsed.data.targetUnit ?? null) : null,
      }
    );
  },

  async logHabit(params: {
    habitId: string;
    status: 'COMPLETED' | 'PARTIAL' | 'SKIPPED' | 'MISSED';
    value: number;
    targetDate?: string;
    notes?: string;
  }): Promise<void> {
    const prefs = await daymarkRepository.getPreferences();
    const logDate =
      params.targetDate ?? getLogicalToday(new Date(), prefs.timeZone, prefs.dayRolloverHour);

    const versions = await daymarkRepository.listHabitScheduleVersions();
    const activeVersion = versions.find(
      (v) => v.habitId === params.habitId && v.effectiveToDate === null
    );

    await daymarkRepository.upsertHabitLog({
      habitId: params.habitId,
      logDate,
      status: params.status,
      value: Math.max(0, params.value),
      targetValueSnapshot: activeVersion?.targetValue ?? null,
      targetUnitSnapshot: activeVersion?.targetUnit ?? null,
      wasScheduledSnapshot: 1,
      notes: params.notes ?? null,
    });
  },

  async setHabitStatus(habitId: string, status: 'ACTIVE' | 'PAUSED' | 'ARCHIVED'): Promise<void> {
    const prefs = await daymarkRepository.getPreferences();
    const today = getLogicalToday(new Date(), prefs.timeZone, prefs.dayRolloverHour);
    await daymarkRepository.updateHabitStatus(habitId, status, today);
  },

  async deleteHabit(habitId: string): Promise<void> {
    await daymarkRepository.deleteHabit(habitId);
  },
};
