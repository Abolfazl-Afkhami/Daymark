// src/application/services/gap-detector.ts
import { db } from '@/db/client';
import { habits, categories, habitScheduleVersions, habitLogs, studySessions } from '@/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { CivilDate, addCivilDays, getDayOfWeek } from '@/domain/calendar/civil-date';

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
  date: CivilDate | string;
  dayOffset: number;
  unloggedHabits: UnloggedHabitItem[];
  focusMinutes: number;
  hasGap: boolean;
}

export class GapDetectorService {
  static async getPast7DaysGaps(todayCivilDate: CivilDate | string): Promise<DayGapRecord[]> {
    const gaps: DayGapRecord[] = [];

    // Active habits
    const activeHabits = await db
      .select({
        id: habits.id,
        name: habits.name,
        habitType: habits.habitType,
        startDate: habits.startDate,
        categoryName: categories.name,
        categoryColor: categories.colorHex,
        scheduleType: habitScheduleVersions.scheduleType,
        weekdaysMask: habitScheduleVersions.weekdaysMask,
        targetValue: habitScheduleVersions.targetValue,
        targetUnit: habitScheduleVersions.targetUnit,
      })
      .from(habits)
      .innerJoin(categories, eq(habits.categoryId, categories.id))
      .leftJoin(habitScheduleVersions, eq(habits.id, habitScheduleVersions.habitId))
      .where(eq(habits.status, 'ACTIVE'));

    const allLogs = await db.select().from(habitLogs);
    const allSessions = await db.select().from(studySessions);

    for (let offset = 1; offset <= 7; offset++) {
      const pastDate = addCivilDays(todayCivilDate, -offset);
      const unloggedHabits: UnloggedHabitItem[] = [];

      for (const h of activeHabits) {
        if (h.startDate > pastDate) continue;

        let isScheduled = true;
        if (h.scheduleType === 'WEEKDAYS' && h.weekdaysMask !== null) {
          const dow = getDayOfWeek(pastDate);
          isScheduled = (h.weekdaysMask & (1 << dow)) !== 0;
        }

        if (!isScheduled) continue;

        const log = allLogs.find((l) => l.habitId === h.id && l.logDate === pastDate);
        if (!log) {
          unloggedHabits.push({
            id: h.id,
            name: h.name,
            categoryName: h.categoryName,
            categoryColor: h.categoryColor,
            habitType: h.habitType as 'BINARY' | 'QUANTITATIVE',
            targetValue: h.targetValue,
            targetUnit: h.targetUnit,
          });
        }
      }

      const sessionsOnDate = allSessions.filter((s) => s.sessionDate === pastDate);
      const focusMinutes = sessionsOnDate.reduce((acc, s) => acc + s.durationMinutes, 0);

      if (unloggedHabits.length > 0 || focusMinutes === 0) {
        gaps.push({
          date: pastDate,
          dayOffset: -offset,
          unloggedHabits,
          focusMinutes,
          hasGap: true,
        });
      }
    }

    return gaps;
  }
}
