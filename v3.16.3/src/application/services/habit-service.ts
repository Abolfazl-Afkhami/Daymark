// src/application/services/habit-service.ts
import { db } from '@/db/client';
import { habits, habitLogs, habitScheduleVersions } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { CivilDate } from '@/domain/calendar/civil-date';

export class HabitService {
  static async logHabit(input: {
    habitId: string;
    logDate: CivilDate | string;
    status: 'COMPLETED' | 'PARTIAL' | 'SKIPPED' | 'MISSED';
    value?: number;
    notes?: string;
  }) {
    const now = new Date().toISOString();
    return db.insert(habitLogs).values({
      id: `hl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      habitId: input.habitId,
      logDate: input.logDate,
      status: input.status,
      value: input.value ?? 0,
      notes: input.notes,
      createdAt: now,
      updatedAt: now,
    }).onConflictDoUpdate({
      target: [habitLogs.habitId, habitLogs.logDate],
      set: {
        status: input.status,
        value: input.value ?? 0,
        notes: input.notes,
        updatedAt: now,
      },
    });
  }
}
