import { useI18n } from '@/lib/i18n';
// src/views/VaultView.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { db } from '@/db/client';
import {
  knowledgeNotes,
  studyReviews,
  practiceLogs,
  mockExams,
  categories,
  goals,
  appPreferences,
} from '@/db/schema';
import { eq, desc, lte } from 'drizzle-orm';
import { VaultClient } from '@/components/vault/VaultClient';
import { getLogicalToday } from '@/domain/calendar/civil-date';
import { CalendarSystem } from '@/lib/calendar/format-date';

export function VaultView() {
  const { t, locale } = useI18n();
  const [loading, setLoading] = useState(true);
  const [notesList, setNotesList] = useState<any[]>([]);
  const [dueReviews, setDueReviews] = useState<any[]>([]);
  const [allReviews, setAllReviews] = useState<any[]>([]);
  const [practiceList, setPracticeList] = useState<any[]>([]);
  const [mockExamsList, setMockExamsList] = useState<any[]>([]);
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [questionGoals, setQuestionGoals] = useState<any[]>([]);
  const [todayDate, setTodayDate] = useState<string>('');
  const [calendarSystem, setCalendarSystem] = useState<CalendarSystem>('persian');

  const loadData = useCallback(async () => {
    try {
      const prefs = (await db.query.appPreferences.findFirst()) || {
        uiLocale: 'fa',
        calendarSystem: 'persian',
        timeZone: 'Asia/Tehran',
        dayRolloverHour: 4,
      };

      const calSys = (prefs.calendarSystem as CalendarSystem) || 'persian';
      setCalendarSystem(calSys);

      const logicalToday = getLogicalToday(
        new Date(),
        prefs.timeZone || 'Asia/Tehran',
        prefs.dayRolloverHour ?? 4
      );
      setTodayDate(logicalToday);

      const cats = await db.select().from(categories).all();
      setCategoriesList(cats);

      // Notes
      const rawNotes = await db
        .select()
        .from(knowledgeNotes)
        .orderBy(desc(knowledgeNotes.isPinned), desc(knowledgeNotes.createdAt))
        .all();

      const parsedNotes = rawNotes.map((n) => ({
        id: n.id,
        categoryId: n.areaId || '',
        title: n.title,
        content: n.content,
        tags: n.tags ? (typeof n.tags === 'string' ? JSON.parse(n.tags) : n.tags) : [],
        isPinned: Boolean(n.isPinned),
        createdAt: n.createdAt,
      }));
      setNotesList(parsedNotes);

      // Reviews
      const revs = await db
        .select()
        .from(studyReviews)
        .orderBy(studyReviews.nextReviewDate)
        .all();

      setAllReviews(revs);
      setDueReviews(revs.filter((r) => r.nextReviewDate <= logicalToday));

      // Practice Logs
      const practices = await db
        .select()
        .from(practiceLogs)
        .orderBy(desc(practiceLogs.civilDate))
        .all();
      setPracticeList(practices);

      // Mock Exams
      const exams = await db
        .select()
        .from(mockExams)
        .orderBy(desc(mockExams.examDate))
        .all();
      setMockExamsList(exams);

      // Question Goals
      const gls = await db
        .select({ id: goals.id, title: goals.title })
        .from(goals)
        .where(eq(goals.status, 'ACTIVE'))
        .all();
      setQuestionGoals(gls);
    } catch (err) {
      console.error('Failed to load vault data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return <div className="p-8 text-center text-xs text-text-muted">{t.common.loading}</div>;
  }

  return (
    <div className="space-y-6">
      <VaultClient
        initialNotes={notesList}
        dueReviews={dueReviews}
        allReviews={allReviews}
        practiceLogs={practiceList}
        mockExams={mockExamsList}
        questionGoals={questionGoals}
        categories={categoriesList}
        todayCivilDate={todayDate}
        calendarSystem={calendarSystem}
        onRefresh={loadData}
      />
    </div>
  );
}
