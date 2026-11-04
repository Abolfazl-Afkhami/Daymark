// src/application/actions/vault-actions.ts
import { db, executeTransaction } from '@/db/client';
import {
  practiceLogs,
  mockExams,
  mockExamSubjects,
  studySessions,
  studyReviews,
  knowledgeNotes,
  goals,
  examInstitutes,
} from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { validateTaraz, computeNormalizedTaraz, calculateNextReview, ReviewQuality } from '@/domain/study/study-engine';

export interface PracticeLogInput {
  areaId: string | null;
  topic: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  durationMinutes: number;
  civilDate: string;
  goalId?: string | null;
}

export interface MockExamSubjectInput {
  areaId: string | null;
  subjectName: string;
  coefficient: number;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  subjectTaraz: number | null;
}

export interface MockExamInput {
  title: string;
  organization: string; // institute id or custom name
  examDate: string;
  totalTaraz: number | null;
  ceilingTaraz: number;
  rankCity: number | null;
  rankCountry: number | null;
  durationMinutes: number;
  notes?: string;
  subjects: MockExamSubjectInput[];
}

function calculateRawPercentage(correct: number, wrong: number, total: number): number {
  if (total <= 0) return 0;
  const raw = ((correct * 3 - wrong) / (total * 3)) * 100;
  return Math.round(raw * 100) / 100;
}

export async function createPracticeLogAction(input: PracticeLogInput) {
  const id = `prc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const nowIso = new Date().toISOString();

  const total = Math.max(1, Number(input.totalQuestions) || 1);
  const correct = Math.max(0, Number(input.correctCount) || 0);
  const wrong = Math.max(0, Number(input.wrongCount) || 0);
  const blank = Math.max(0, total - (correct + wrong));
  const duration = Math.max(1, Number(input.durationMinutes) || 1);
  const cleanAreaId = input.areaId && input.areaId.trim().length > 0 ? input.areaId : null;
  const cleanGoalId = input.goalId && input.goalId.trim().length > 0 ? input.goalId : null;

  const statements: Array<{ sql: string; params: any[] }> = [
    {
      sql: `INSERT INTO practice_logs (
        id, area_id, topic, total_questions, correct_count, wrong_count, blank_count, duration_minutes, civil_date, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      params: [
        id,
        cleanAreaId,
        input.topic.trim(),
        total,
        correct,
        wrong,
        blank,
        duration,
        input.civilDate,
        nowIso,
      ],
    },
  ];

  if (cleanAreaId) {
    const sessionId = `ses_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const endUtc = new Date();
    const startUtc = new Date(endUtc.getTime() - duration * 60_000);

    statements.push({
      sql: `INSERT INTO study_sessions (
        id, category_id, goal_id, subject_tag, session_type, mode, session_date,
        start_time_utc, end_time_utc, time_zone, duration_minutes,
        questions_completed, is_concurrent_overlap, notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 'PRACTICE_QUESTIONS', 'stopwatch', ?, ?, ?, 'Asia/Tehran', ?, ?, 0, ?, ?, ?);`,
      params: [
        sessionId,
        cleanAreaId,
        cleanGoalId,
        input.topic.trim(),
        input.civilDate,
        startUtc.toISOString(),
        endUtc.toISOString(),
        duration,
        total,
        `ثبت تست‌زنی مبحث: ${input.topic.trim()}`,
        nowIso,
        nowIso,
      ],
    });
  }

  await executeTransaction(statements);
  return { success: true, id };
}

export async function deletePracticeLogAction(id: string) {
  await db.delete(practiceLogs).where(eq(practiceLogs.id, id));
  return { success: true };
}

export async function createMockExamAction(input: MockExamInput) {
  if (input.totalTaraz !== null && input.ceilingTaraz > 0) {
    if (!validateTaraz(input.totalTaraz, input.ceilingTaraz)) {
      return { success: false, error: 'ERR_INVALID_TARAZ_CEILING' };
    }
  }

  const normalizedTaraz =
    input.totalTaraz !== null && input.ceilingTaraz > 0
      ? computeNormalizedTaraz(input.totalTaraz, input.ceilingTaraz)
      : null;

  const examId = `exm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const nowIso = new Date().toISOString();

  let overallPct = 0;
  if (input.subjects.length > 0) {
    const weightedSum = input.subjects.reduce((acc, s) => {
      const pct = calculateRawPercentage(s.correctCount, s.wrongCount, s.totalQuestions);
      return acc + pct * (s.coefficient || 1);
    }, 0);
    const totalCoeff = input.subjects.reduce((acc, s) => acc + (s.coefficient || 1), 0);
    overallPct = totalCoeff > 0 ? Math.round((weightedSum / totalCoeff) * 100) / 100 : 0;
  }

  const statements: Array<{ sql: string; params: any[] }> = [
    {
      sql: `INSERT INTO mock_exams (
        id, title, organization, exam_date, total_taraz, ceiling_taraz, normalized_taraz,
        rank_city, rank_country, overall_percentage, duration_minutes, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      params: [
        examId,
        input.title.trim(),
        input.organization.trim(),
        input.examDate,
        input.totalTaraz,
        input.ceilingTaraz,
        normalizedTaraz,
        input.rankCity,
        input.rankCountry,
        overallPct,
        input.durationMinutes || 0,
        input.notes?.trim() || null,
        nowIso,
      ],
    },
  ];

  for (const s of input.subjects) {
    const subId = `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const pct = calculateRawPercentage(s.correctCount, s.wrongCount, s.totalQuestions);
    statements.push({
      sql: `INSERT INTO mock_exam_subjects (
        id, exam_id, area_id, subject_name, coefficient, total_questions, correct_count,
        wrong_count, blank_count, raw_percentage, subject_taraz, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      params: [
        subId,
        examId,
        s.areaId || null,
        s.subjectName.trim(),
        s.coefficient || 1,
        s.totalQuestions,
        s.correctCount,
        s.wrongCount,
        s.blankCount,
        pct,
        s.subjectTaraz,
        nowIso,
      ],
    });
  }

  await executeTransaction(statements);
  return { success: true, examId };
}

export async function deleteMockExamAction(id: string) {
  await db.delete(mockExams).where(eq(mockExams.id, id));
  return { success: true };
}

// Spaced Repetition (SM-2) Reviews
export async function createReviewItemAction(params: {
  title: string;
  todayCivilDate: string;
  areaId?: string | null;
  projectId?: string | null;
}) {
  const id = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  await db.insert(studyReviews).values({
    id,
    title: params.title.trim(),
    areaId: params.areaId || null,
    projectId: params.projectId || null,
    repetitionCount: 0,
    easeFactor: 2.5,
    intervalDays: 1,
    nextReviewDate: params.todayCivilDate,
    lastReviewedDate: null,
    createdAt: now,
  });
  return { success: true, id };
}

export async function gradeReviewAction(
  id: string,
  quality: ReviewQuality,
  todayCivilDate: string
) {
  const rows = await db.select().from(studyReviews).where(eq(studyReviews.id, id));
  const item = rows[0];
  if (!item) return { success: false, error: 'ERR_NOT_FOUND' };

  const next = calculateNextReview(
    {
      repetitionCount: item.repetitionCount,
      easeFactor: item.easeFactor,
      intervalDays: item.intervalDays,
    },
    quality,
    todayCivilDate
  );

  await db
    .update(studyReviews)
    .set({
      repetitionCount: next.repetitionCount,
      easeFactor: next.easeFactor,
      intervalDays: next.intervalDays,
      nextReviewDate: next.nextReviewDate,
      lastReviewedDate: todayCivilDate,
    })
    .where(eq(studyReviews.id, id));

  return { success: true, next };
}

export async function deleteReviewAction(id: string) {
  await db.delete(studyReviews).where(eq(studyReviews.id, id));
  return { success: true };
}

// Knowledge Notes (TIL & Snippet Vault)
export async function addKnowledgeNoteAction(params: {
  title: string;
  content: string;
  language?: string;
  tags?: string[];
  areaId?: string | null;
  civilDate: string;
}) {
  const id = `not_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();
  await db.insert(knowledgeNotes).values({
    id,
    title: params.title.trim(),
    content: params.content.trim(),
    language: params.language || 'markdown',
    tags: JSON.stringify(params.tags || []),
    areaId: params.areaId || null,
    isPinned: 0,
    civilDate: params.civilDate,
    createdAt: nowIso,
  });
  return { success: true, id };
}

export async function togglePinNoteAction(id: string, currentPinned: number) {
  await db
    .update(knowledgeNotes)
    .set({ isPinned: currentPinned ? 0 : 1 })
    .where(eq(knowledgeNotes.id, id));
  return { success: true };
}

export async function deleteKnowledgeNoteAction(id: string) {
  await db.delete(knowledgeNotes).where(eq(knowledgeNotes.id, id));
  return { success: true };
}
