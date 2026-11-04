// src/application/actions/habit-actions.ts
import { db, executeTransaction } from '@/db/client';
import { habits, habitScheduleVersions, habitLogs, goals } from '@/db/schema';
import { HabitService } from '@/application/services/habit-service';
import { getLogicalToday } from '@/domain/calendar/civil-date';
import { eq } from 'drizzle-orm';

export interface CreateHabitInput {
  name: string;
  categoryId: string;
  habitType: 'BINARY' | 'QUANTITATIVE';
  targetValue?: number | null;
  targetUnit?: string | null;
  scheduleType: 'DAILY' | 'WEEKDAYS' | 'WEEKLY_TARGET' | 'INTERVAL';
  weekdaysMask?: number | null;
  intervalDays?: number | null;
}

export async function createHabitAction(input: CreateHabitInput) {
  if (!input.name || !input.categoryId) {
    return { success: false, error: 'ERR_INVALID_INPUT' };
  }

  const habitId = `hab_${Date.now()}`;
  const now = new Date().toISOString();
  const todayCivil = now.slice(0, 10);

  const statements = [
    {
      sql: `INSERT INTO habits (
        id, category_id, name, habit_type, status, start_date, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 'ACTIVE', ?, 0, ?, ?);`,
      params: [habitId, input.categoryId, input.name.trim(), input.habitType, todayCivil, now, now],
    },
    {
      sql: `INSERT INTO habit_schedule_versions (
        id, habit_id, effective_from_date, effective_to_date, schedule_type,
        weekdays_mask, interval_days, target_value, target_unit, created_at
      ) VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, ?);`,
      params: [
        `ver_${Date.now()}`,
        habitId,
        todayCivil,
        input.scheduleType,
        input.weekdaysMask ?? null,
        input.intervalDays ?? null,
        input.targetValue ?? null,
        input.targetUnit ?? null,
        now,
      ],
    },
  ];

  await executeTransaction(statements);
  return { success: true, habitId };
}

export async function logHabitAction(
  habitId: string,
  status: 'COMPLETED' | 'PARTIAL' | 'SKIPPED',
  value: number,
  targetDateCivil?: string
) {
  const now = new Date();
  const targetCivil = targetDateCivil || getLogicalToday(now, 'Asia/Tehran', 4);

  await HabitService.logHabit({
    habitId,
    logDate: targetCivil,
    status,
    value,
  });

  return { success: true };
}

export async function unarchiveHabitAction(habitId: string) {
  const now = new Date().toISOString();
  await db.update(habits).set({ status: 'ACTIVE', updatedAt: now }).where(eq(habits.id, habitId));
  return { success: true };
}

