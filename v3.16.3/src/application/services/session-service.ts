// src/application/services/session-service.ts
import { db } from '@/db/client';
import { studySessions } from '@/db/schema';
import { checkIntervalOverlap } from '@/domain/sessions/overlap';
import { eq } from 'drizzle-orm';

export interface CreateSessionInput {
  categoryId: string;
  projectId?: string | null;
  goalId?: string | null;
  subjectTag?: string;
  sessionType:
    | 'STUDY'
    | 'PRACTICE_QUESTIONS'
    | 'ERROR_REVIEW'
    | 'CODING'
    | 'RESEARCH'
    | 'MOCK_EXAM';
  mode: 'stopwatch' | 'timer';
  sessionDate: string;
  startTimeUtc: string;
  endTimeUtc: string;
  breakSeconds?: number;
  resumeNote?: string;
  questionsCompleted?: number | null;
  notes?: string;
}

export class SessionService {
  static async logSession(input: CreateSessionInput) {
    const id = `ses_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date().toISOString();

    const startMs = new Date(input.startTimeUtc).getTime();
    const endMs = new Date(input.endTimeUtc).getTime();
    const durationSeconds = Math.max(1, Math.round((endMs - startMs) / 1000));
    const durationMinutes = Math.max(1, Math.round(durationSeconds / 60));

    // Check overlap with existing sessions on the same date
    const sameDateSessions = await db
      .select()
      .from(studySessions)
      .where(eq(studySessions.sessionDate, input.sessionDate));

    let hasOverlap = false;
    for (const prev of sameDateSessions) {
      if (
        checkIntervalOverlap(
          { start: input.startTimeUtc, end: input.endTimeUtc },
          { start: prev.startTimeUtc, end: prev.endTimeUtc }
        )
      ) {
        hasOverlap = true;
        break;
      }
    }

    await db.insert(studySessions).values({
      id,
      categoryId: input.categoryId,
      projectId: input.projectId || null,
      goalId: input.goalId || null,
      subjectTag: input.subjectTag?.trim() || null,
      sessionType: input.sessionType,
      mode: input.mode,
      sessionDate: input.sessionDate,
      startTimeUtc: input.startTimeUtc,
      endTimeUtc: input.endTimeUtc,
      timeZone: 'Asia/Tehran',
      durationMinutes,
      breakSeconds: input.breakSeconds || 0,
      resumeNote: input.resumeNote?.trim() || null,
      questionsCompleted: input.questionsCompleted ?? null,
      isConcurrentOverlap: hasOverlap ? 1 : 0,
      notes: input.notes?.trim() || null,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    return { success: true, id };
  }

  static async getRecentSessions(limit: number = 20) {
    const res = await db.select().from(studySessions);
    return res
      .sort((a, b) => b.startTimeUtc.localeCompare(a.startTimeUtc))
      .slice(0, limit);
  }

  static async deleteSession(id: string) {
    await db.delete(studySessions).where(eq(studySessions.id, id));
    return { success: true };
  }
}
