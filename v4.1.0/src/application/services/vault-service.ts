import { daymarkRepository } from '@/infrastructure/repositories/daymark-repository';
import { AppError } from '@/application/errors/app-error';
import {
  CreateMockExamSchema,
  CreateNoteSchema,
  CreatePracticeLogSchema,
} from '@/application/validation/schemas';
import {
  calculateNegativeMarkingPercentage,
  calculateNextReview,
  computeNormalizedTaraz,
  computeWeightedExamPercentage,
  validateTaraz,
} from '@/domain/study/study-engine';
import type { ReviewQuality } from '@/domain/study/study-engine';
import type {
  ExamInstituteRow,
  MockExamRow,
  MockExamSubjectRow,
  PracticeLogRow,
  StudyReviewRow,
} from '@/infrastructure/db/schema';
import type { z } from 'zod';

export type CreateNoteInput = z.infer<typeof CreateNoteSchema>;
export type CreatePracticeLogInput = z.infer<typeof CreatePracticeLogSchema>;
export type CreateMockExamInput = z.infer<typeof CreateMockExamSchema>;

export interface ParsedKnowledgeNote {
  id: string;
  title: string;
  content: string;
  language: string;
  tags: string[];
  areaId: string | null;
  isPinned: boolean;
  civilDate: string;
  createdAt: string;
}

export interface EnrichedMockExam extends MockExamRow {
  subjects: MockExamSubjectRow[];
}

function safeParseTags(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is string => typeof x === 'string');
    }
    return [];
  } catch {
    return [];
  }
}

export const vaultService = {
  async listNotes(searchQuery?: string): Promise<ParsedKnowledgeNote[]> {
    const allNotes = await daymarkRepository.listKnowledgeNotes();
    let filtered = allNotes;

    if (searchQuery && searchQuery.trim().length > 0) {
      const ftsIds = await daymarkRepository.searchKnowledgeNoteIds(searchQuery);
      if (ftsIds !== null) {
        const idSet = new Set(ftsIds);
        filtered = allNotes.filter((n) => idSet.has(n.id));
      } else {
        const q = searchQuery.trim().toLowerCase();
        filtered = allNotes.filter(
          (n) =>
            n.title.toLowerCase().includes(q) ||
            n.content.toLowerCase().includes(q) ||
            n.tags.toLowerCase().includes(q)
        );
      }
    }

    return filtered.map((n) => ({
      id: n.id,
      title: n.title,
      content: n.content,
      language: n.language ?? 'markdown',
      tags: safeParseTags(n.tags),
      areaId: n.areaId,
      isPinned: Boolean(n.isPinned),
      civilDate: n.civilDate,
      createdAt: n.createdAt,
    }));
  },

  async createNote(input: CreateNoteInput): Promise<ParsedKnowledgeNote> {
    const parsed = CreateNoteSchema.safeParse(input);
    if (!parsed.success) {
      throw new AppError('ERR_INVALID_INPUT', parsed.error.message);
    }

    const row = await daymarkRepository.insertKnowledgeNote({
      title: parsed.data.title,
      content: parsed.data.content,
      language: parsed.data.language,
      tags: JSON.stringify(parsed.data.tags),
      areaId: parsed.data.areaId ?? null,
      isPinned: 0,
      civilDate: parsed.data.civilDate,
    });

    return {
      id: row.id,
      title: row.title,
      content: row.content,
      language: row.language ?? 'markdown',
      tags: safeParseTags(row.tags),
      areaId: row.areaId,
      isPinned: Boolean(row.isPinned),
      civilDate: row.civilDate,
      createdAt: row.createdAt,
    };
  },

  async togglePinNote(noteId: string, currentlyPinned: boolean): Promise<void> {
    await daymarkRepository.togglePinNote(noteId, currentlyPinned);
  },

  async deleteNote(noteId: string): Promise<void> {
    await daymarkRepository.deleteKnowledgeNote(noteId);
  },

  // ---- SM-2 Spaced Repetition ----
  async listReviews(): Promise<StudyReviewRow[]> {
    return daymarkRepository.listStudyReviews();
  },

  async createReview(params: {
    title: string;
    todayCivilDate: string;
    areaId?: string | null;
    projectId?: string | null;
  }): Promise<StudyReviewRow> {
    if (!params.title.trim()) throw new AppError('ERR_INVALID_INPUT');
    return daymarkRepository.createStudyReview({
      title: params.title.trim(),
      areaId: params.areaId ?? null,
      projectId: params.projectId ?? null,
      repetitionCount: 0,
      easeFactor: 2.5,
      intervalDays: 1,
      nextReviewDate: params.todayCivilDate,
      lastReviewedDate: null,
    });
  },

  async gradeReview(
    reviewId: string,
    quality: ReviewQuality,
    todayCivilDate: string
  ): Promise<void> {
    const all = await daymarkRepository.listStudyReviews();
    const item = all.find((r) => r.id === reviewId);
    if (!item) throw new AppError('ERR_NOT_FOUND');

    const next = calculateNextReview(
      {
        repetitionCount: item.repetitionCount,
        easeFactor: item.easeFactor,
        intervalDays: item.intervalDays,
      },
      quality,
      todayCivilDate
    );

    await daymarkRepository.updateStudyReview(reviewId, {
      repetitionCount: next.repetitionCount,
      easeFactor: next.easeFactor,
      intervalDays: next.intervalDays,
      nextReviewDate: next.nextReviewDate,
      lastReviewedDate: todayCivilDate,
    });
  },

  async deleteReview(reviewId: string): Promise<void> {
    await daymarkRepository.deleteStudyReview(reviewId);
  },

  // ---- Practice Logs ----
  async listPracticeLogs(): Promise<PracticeLogRow[]> {
    return daymarkRepository.listPracticeLogs();
  },

  async createPracticeLog(input: CreatePracticeLogInput): Promise<string> {
    const parsed = CreatePracticeLogSchema.safeParse(input);
    if (!parsed.success) {
      throw new AppError('ERR_INVALID_INPUT', parsed.error.message);
    }

    const total = parsed.data.totalQuestions;
    const correct = Math.min(total, parsed.data.correctCount);
    const wrong = Math.min(total - correct, parsed.data.wrongCount);
    const blank = Math.max(0, total - correct - wrong);

    const areaId = parsed.data.areaId && parsed.data.areaId.trim() ? parsed.data.areaId : null;
    const goalId = parsed.data.goalId && parsed.data.goalId.trim() ? parsed.data.goalId : null;

    const endUtc = new Date();
    const startUtc = new Date(endUtc.getTime() - parsed.data.durationMinutes * 60_000);

    return daymarkRepository.createPracticeLogWithSession(
      {
        sessionId: null,
        areaId,
        topic: parsed.data.topic,
        totalQuestions: total,
        correctCount: correct,
        wrongCount: wrong,
        blankCount: blank,
        durationMinutes: parsed.data.durationMinutes,
        civilDate: parsed.data.civilDate,
      },
      areaId
        ? {
            categoryId: areaId,
            projectId: null,
            goalId,
            subjectTag: parsed.data.topic,
            sessionType: 'PRACTICE_QUESTIONS',
            mode: 'stopwatch',
            sessionDate: parsed.data.civilDate,
            startTimeUtc: startUtc.toISOString(),
            endTimeUtc: endUtc.toISOString(),
            timeZone: parsed.data.timeZone,
            durationMinutes: Math.min(960, Math.max(1, parsed.data.durationMinutes)),
            breakSeconds: 0,
            resumeNote: null,
            questionsCompleted: total,
            isConcurrentOverlap: 0,
            notes: parsed.data.topic,
          }
        : null
    );
  },

  async deletePracticeLog(logId: string): Promise<void> {
    await daymarkRepository.deletePracticeLog(logId);
  },

  // ---- Mock Exams ----
  async listInstitutes(): Promise<ExamInstituteRow[]> {
    return daymarkRepository.listExamInstitutes();
  },

  async listMockExams(): Promise<EnrichedMockExam[]> {
    const [exams, allSubjects] = await Promise.all([
      daymarkRepository.listMockExams(),
      daymarkRepository.listMockExamSubjects(),
    ]);

    const subByExam = new Map<string, MockExamSubjectRow[]>();
    for (const s of allSubjects) {
      const list = subByExam.get(s.examId) ?? [];
      list.push(s);
      subByExam.set(s.examId, list);
    }

    return exams.map((e) => ({
      ...e,
      subjects: subByExam.get(e.id) ?? [],
    }));
  },

  async createMockExam(input: CreateMockExamInput): Promise<string> {
    const parsed = CreateMockExamSchema.safeParse(input);
    if (!parsed.success) {
      throw new AppError('ERR_INVALID_INPUT', parsed.error.message);
    }

    const { totalTaraz, ceilingTaraz } = parsed.data;
    if (totalTaraz !== null && totalTaraz !== undefined) {
      if (!validateTaraz(totalTaraz, ceilingTaraz)) {
        throw new AppError('ERR_INVALID_TARAZ_CEILING');
      }
    }

    const normalizedTaraz =
      totalTaraz !== null && totalTaraz !== undefined
        ? computeNormalizedTaraz(totalTaraz, ceilingTaraz)
        : null;

    const overallPercentage = computeWeightedExamPercentage(parsed.data.subjects);

    const preparedSubjects = parsed.data.subjects.map((s) => {
      const correct = Math.min(s.totalQuestions, s.correctCount);
      const wrong = Math.min(s.totalQuestions - correct, s.wrongCount);
      const blank = Math.max(0, s.totalQuestions - correct - wrong);
      return {
        areaId: s.areaId ?? null,
        subjectName: s.subjectName,
        coefficient: s.coefficient,
        totalQuestions: s.totalQuestions,
        correctCount: correct,
        wrongCount: wrong,
        blankCount: blank,
        rawPercentage: calculateNegativeMarkingPercentage(correct, wrong, s.totalQuestions),
        subjectTaraz: s.subjectTaraz ?? null,
      };
    });

    return daymarkRepository.createMockExamWithSubjects(
      {
        title: parsed.data.title,
        organization: parsed.data.organization,
        examDate: parsed.data.examDate,
        totalTaraz: totalTaraz ?? null,
        ceilingTaraz,
        normalizedTaraz,
        rankCity: parsed.data.rankCity ?? null,
        rankCountry: parsed.data.rankCountry ?? null,
        overallPercentage,
        durationMinutes: parsed.data.durationMinutes,
        notes: parsed.data.notes ?? null,
      },
      preparedSubjects
    );
  },

  async deleteMockExam(examId: string): Promise<void> {
    await daymarkRepository.deleteMockExam(examId);
  },
};
