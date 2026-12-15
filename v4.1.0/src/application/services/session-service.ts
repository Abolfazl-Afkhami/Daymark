import { daymarkRepository } from '@/infrastructure/repositories/daymark-repository';
import { AppError } from '@/application/errors/app-error';
import { LogSessionSchema } from '@/application/validation/schemas';
import { checkIntervalOverlap } from '@/domain/sessions/overlap';
import type { StudySessionRow } from '@/infrastructure/db/schema';
import type { z } from 'zod';

export type LogSessionInput = z.infer<typeof LogSessionSchema>;

export interface EnrichedSession extends StudySessionRow {
  categoryName: string;
  categoryColor: string;
}

export const sessionService = {
  async logSession(input: LogSessionInput): Promise<StudySessionRow> {
    const parsed = LogSessionSchema.safeParse(input);
    if (!parsed.success) {
      throw new AppError('ERR_INVALID_INPUT', parsed.error.message);
    }

    const startMs = new Date(parsed.data.startTimeUtc).getTime();
    let endMs = new Date(parsed.data.endTimeUtc).getTime();
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
      endMs = startMs + 60_000;
    }

    const endIso = new Date(endMs).toISOString();
    const durationMinutes = Math.max(1, Math.min(960, Math.round((endMs - startMs) / 60_000)));

    const sameDaySessions = (await daymarkRepository.listStudySessions(parsed.data.sessionDate)).filter(
      (s) => s.sessionDate === parsed.data.sessionDate
    );

    const hasOverlap = sameDaySessions.some((prev) =>
      checkIntervalOverlap(
        { start: parsed.data.startTimeUtc, end: endIso },
        { start: prev.startTimeUtc, end: prev.endTimeUtc }
      )
    );

    return daymarkRepository.insertStudySession({
      categoryId: parsed.data.categoryId,
      projectId: parsed.data.projectId ?? null,
      goalId: parsed.data.goalId ?? null,
      subjectTag: parsed.data.subjectTag ?? null,
      sessionType: parsed.data.sessionType,
      mode: parsed.data.mode,
      sessionDate: parsed.data.sessionDate,
      startTimeUtc: parsed.data.startTimeUtc,
      endTimeUtc: endIso,
      timeZone: parsed.data.timeZone,
      durationMinutes,
      breakSeconds: parsed.data.breakSeconds,
      resumeNote: parsed.data.resumeNote ?? null,
      questionsCompleted: parsed.data.questionsCompleted ?? null,
      isConcurrentOverlap: hasOverlap ? 1 : 0,
      notes: parsed.data.notes ?? null,
    });
  },

  async listRecentSessions(limit = 20): Promise<EnrichedSession[]> {
    const [sessions, categories] = await Promise.all([
      daymarkRepository.listStudySessions(),
      daymarkRepository.listCategories(),
    ]);
    const catMap = new Map(categories.map((c) => [c.id, c]));
    return sessions.slice(0, limit).map((s) => {
      const cat = catMap.get(s.categoryId);
      return {
        ...s,
        categoryName: cat?.name ?? s.categoryId,
        categoryColor: cat?.colorHex ?? '#3B82F6',
      };
    });
  },

  async getLatestResumeNote(): Promise<string | null> {
    const sessions = await daymarkRepository.listStudySessions();
    const match = sessions.find((s) => s.resumeNote && s.resumeNote.trim().length > 0);
    return match?.resumeNote ?? null;
  },

  async deleteSession(sessionId: string): Promise<void> {
    await daymarkRepository.deleteStudySession(sessionId);
  },
};
