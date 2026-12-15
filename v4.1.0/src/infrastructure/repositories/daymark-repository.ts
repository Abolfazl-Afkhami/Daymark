import { desc, eq, gte } from 'drizzle-orm';
import { db, executeTransaction, searchNotesFtsIds } from '@/infrastructure/db/client';
import {
  appPreferences,
  categories,
  examInstitutes,
  goals,
  habitLogs,
  habitPausePeriods,
  habits,
  habitScheduleVersions,
  knowledgeNotes,
  mockExams,
  mockExamSubjects,
  practiceLogs,
  projects,
  studyReviews,
  studySessions,
  tasks,
} from '@/infrastructure/db/schema';
import type {
  AppPreferencesRow,
  CategoryRow,
  ExamInstituteRow,
  GoalRow,
  HabitLogRow,
  HabitPausePeriodRow,
  HabitRow,
  HabitScheduleVersionRow,
  KnowledgeNoteRow,
  MockExamRow,
  MockExamSubjectRow,
  PracticeLogRow,
  ProjectRow,
  StudyReviewRow,
  StudySessionRow,
  TaskRow,
} from '@/infrastructure/db/schema';
import { isTauriRuntime } from '@/infrastructure/platform/tauri-bridge';
import { getBrowserDb, persistBrowserDb } from './browser-fallback';

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export const daymarkRepository = {
  // ---- Preferences ----
  async getPreferences(): Promise<AppPreferencesRow> {
    if (!isTauriRuntime()) {
      return { ...getBrowserDb().appPreferences };
    }
    const rows = await db.select().from(appPreferences).where(eq(appPreferences.id, 1)).all();
    const row = rows[0];
    if (row) return row;

    const now = new Date().toISOString();
    const fallback: AppPreferencesRow = {
      id: 1,
      uiLocale: 'fa',
      calendarSystem: 'persian',
      numeralSystem: 'arabext',
      timeZone: 'Asia/Tehran',
      weekStartDay: 6,
      dayRolloverHour: 4,
      theme: 'dark',
      hijriOffset: 0,
      reducedMotion: 0,
      bringToFrontOnBreak: 1,
      onboardingCompleted: 0,
      showStartupQuote: 1,
      updatedAt: now,
    };
    await db.insert(appPreferences).values(fallback).onConflictDoNothing();
    return fallback;
  },

  async updatePreferences(patch: Partial<Omit<AppPreferencesRow, 'id'>>): Promise<AppPreferencesRow> {
    const now = new Date().toISOString();
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.appPreferences = { ...store.appPreferences, ...patch, updatedAt: now };
      persistBrowserDb();
      return { ...store.appPreferences };
    }
    await db
      .update(appPreferences)
      .set({ ...patch, updatedAt: now })
      .where(eq(appPreferences.id, 1));
    return this.getPreferences();
  },

  // ---- Categories ----
  async listCategories(): Promise<CategoryRow[]> {
    if (!isTauriRuntime()) {
      return [...getBrowserDb().categories].sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return db.select().from(categories).orderBy(categories.sortOrder).all();
  },

  async createCategory(input: {
    name: string;
    slug: string;
    colorHex: string;
    iconName: string;
  }): Promise<CategoryRow> {
    const now = new Date().toISOString();
    const row: CategoryRow = {
      id: makeId('cat'),
      name: input.name,
      slug: input.slug,
      colorHex: input.colorHex,
      iconName: input.iconName,
      sortOrder: 10,
      isArchived: 0,
      createdAt: now,
      updatedAt: now,
    };
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.categories.push(row);
      persistBrowserDb();
      return row;
    }
    await db.insert(categories).values(row);
    return row;
  },

  async deleteCategoryReassign(categoryId: string, fallbackCategoryId: string): Promise<void> {
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.habits.forEach((h) => {
        if (h.categoryId === categoryId) h.categoryId = fallbackCategoryId;
      });
      store.goals.forEach((g) => {
        if (g.categoryId === categoryId) g.categoryId = fallbackCategoryId;
      });
      store.projects.forEach((p) => {
        if (p.categoryId === categoryId) p.categoryId = fallbackCategoryId;
      });
      store.studySessions.forEach((s) => {
        if (s.categoryId === categoryId) s.categoryId = fallbackCategoryId;
      });
      store.knowledgeNotes.forEach((n) => {
        if (n.areaId === categoryId) n.areaId = fallbackCategoryId;
      });
      store.practiceLogs.forEach((p) => {
        if (p.areaId === categoryId) p.areaId = fallbackCategoryId;
      });
      store.categories = store.categories.filter((c) => c.id !== categoryId);
      persistBrowserDb();
      return;
    }

    await executeTransaction([
      { sql: 'UPDATE habits SET category_id = ? WHERE category_id = ?;', params: [fallbackCategoryId, categoryId] },
      { sql: 'UPDATE goals SET category_id = ? WHERE category_id = ?;', params: [fallbackCategoryId, categoryId] },
      { sql: 'UPDATE projects SET category_id = ? WHERE category_id = ?;', params: [fallbackCategoryId, categoryId] },
      { sql: 'UPDATE study_sessions SET category_id = ? WHERE category_id = ?;', params: [fallbackCategoryId, categoryId] },
      { sql: 'UPDATE knowledge_notes SET area_id = ? WHERE area_id = ?;', params: [fallbackCategoryId, categoryId] },
      { sql: 'UPDATE practice_logs SET area_id = ? WHERE area_id = ?;', params: [fallbackCategoryId, categoryId] },
      { sql: 'DELETE FROM categories WHERE id = ?;', params: [categoryId] },
    ]);
  },

  // ---- Habits ----
  async listHabits(): Promise<HabitRow[]> {
    if (!isTauriRuntime()) return [...getBrowserDb().habits];
    return db.select().from(habits).orderBy(habits.sortOrder, desc(habits.createdAt)).all();
  },

  async listHabitScheduleVersions(): Promise<HabitScheduleVersionRow[]> {
    if (!isTauriRuntime()) return [...getBrowserDb().habitScheduleVersions];
    return db.select().from(habitScheduleVersions).all();
  },

  async listHabitPausePeriods(): Promise<HabitPausePeriodRow[]> {
    if (!isTauriRuntime()) return [...getBrowserDb().habitPausePeriods];
    return db.select().from(habitPausePeriods).all();
  },

  async listHabitLogs(fromDate?: string): Promise<HabitLogRow[]> {
    if (!isTauriRuntime()) {
      const logs = getBrowserDb().habitLogs;
      return fromDate ? logs.filter((l) => l.logDate >= fromDate) : [...logs];
    }
    if (fromDate) {
      return db.select().from(habitLogs).where(gte(habitLogs.logDate, fromDate)).all();
    }
    return db.select().from(habitLogs).all();
  },

  async createHabitWithVersion(
    habit: Omit<HabitRow, 'id' | 'createdAt' | 'updatedAt'>,
    version: Omit<HabitScheduleVersionRow, 'id' | 'habitId' | 'createdAt'>
  ): Promise<string> {
    const id = makeId('hab');
    const verId = makeId('ver');
    const now = new Date().toISOString();

    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.habits.push({ ...habit, id, createdAt: now, updatedAt: now });
      store.habitScheduleVersions.push({ ...version, id: verId, habitId: id, createdAt: now });
      persistBrowserDb();
      return id;
    }

    await executeTransaction([
      {
        sql: `INSERT INTO habits (
          id, category_id, name, description, icon_name, status, habit_type,
          start_date, end_date, reminder_time, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        params: [
          id,
          habit.categoryId,
          habit.name,
          habit.description,
          habit.iconName,
          habit.status,
          habit.habitType,
          habit.startDate,
          habit.endDate,
          habit.reminderTime,
          habit.sortOrder,
          now,
          now,
        ],
      },
      {
        sql: `INSERT INTO habit_schedule_versions (
          id, habit_id, effective_from_date, effective_to_date, schedule_type,
          weekdays_mask, weekly_target_count, interval_days, target_value, target_unit, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        params: [
          verId,
          id,
          version.effectiveFromDate,
          version.effectiveToDate,
          version.scheduleType,
          version.weekdaysMask,
          version.weeklyTargetCount,
          version.intervalDays,
          version.targetValue,
          version.targetUnit,
          now,
        ],
      },
    ]);

    return id;
  },

  async upsertHabitLog(input: {
    habitId: string;
    logDate: string;
    status: 'COMPLETED' | 'PARTIAL' | 'SKIPPED' | 'MISSED';
    value: number;
    targetValueSnapshot: number | null;
    targetUnitSnapshot: string | null;
    wasScheduledSnapshot: number;
    notes?: string | null;
  }): Promise<void> {
    const now = new Date().toISOString();
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      const idx = store.habitLogs.findIndex(
        (l) => l.habitId === input.habitId && l.logDate === input.logDate
      );
      if (idx >= 0) {
        store.habitLogs[idx] = {
          ...store.habitLogs[idx]!,
          status: input.status,
          value: input.value,
          targetValueSnapshot: input.targetValueSnapshot,
          targetUnitSnapshot: input.targetUnitSnapshot,
          wasScheduledSnapshot: input.wasScheduledSnapshot,
          notes: input.notes ?? null,
          updatedAt: now,
        };
      } else {
        store.habitLogs.push({
          id: makeId('hl'),
          habitId: input.habitId,
          logDate: input.logDate,
          status: input.status,
          value: input.value,
          targetValueSnapshot: input.targetValueSnapshot,
          targetUnitSnapshot: input.targetUnitSnapshot,
          wasScheduledSnapshot: input.wasScheduledSnapshot,
          notes: input.notes ?? null,
          createdAt: now,
          updatedAt: now,
        });
      }
      persistBrowserDb();
      return;
    }

    await db
      .insert(habitLogs)
      .values({
        id: makeId('hl'),
        habitId: input.habitId,
        logDate: input.logDate,
        status: input.status,
        value: input.value,
        targetValueSnapshot: input.targetValueSnapshot,
        targetUnitSnapshot: input.targetUnitSnapshot,
        wasScheduledSnapshot: input.wasScheduledSnapshot,
        notes: input.notes ?? null,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [habitLogs.habitId, habitLogs.logDate],
        set: {
          status: input.status,
          value: input.value,
          targetValueSnapshot: input.targetValueSnapshot,
          targetUnitSnapshot: input.targetUnitSnapshot,
          wasScheduledSnapshot: input.wasScheduledSnapshot,
          notes: input.notes ?? null,
          updatedAt: now,
        },
      });
  },

  async updateHabitStatus(
    habitId: string,
    status: 'ACTIVE' | 'PAUSED' | 'ARCHIVED',
    logicalToday?: string
  ): Promise<void> {
    const now = new Date().toISOString();
    const today = logicalToday ?? now.slice(0, 10);

    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      const h = store.habits.find((x) => x.id === habitId);
      if (h) {
        const prevStatus = h.status;
        h.status = status;
        h.updatedAt = now;
        if (status === 'PAUSED' && prevStatus !== 'PAUSED') {
          const hasOpen = store.habitPausePeriods.some(
            (p) => p.habitId === habitId && p.pausedToDate === null
          );
          if (!hasOpen) {
            store.habitPausePeriods.push({
              id: makeId('pau'),
              habitId,
              pausedFromDate: today,
              pausedToDate: null,
              reason: null,
              createdAt: now,
            });
          }
        } else if (status === 'ACTIVE' && prevStatus === 'PAUSED') {
          for (const p of store.habitPausePeriods) {
            if (p.habitId === habitId && p.pausedToDate === null) {
              p.pausedToDate = p.pausedFromDate <= today ? today : p.pausedFromDate;
            }
          }
        }
      }
      persistBrowserDb();
      return;
    }

    await db.update(habits).set({ status, updatedAt: now }).where(eq(habits.id, habitId));

    if (status === 'PAUSED') {
      const existing = await db
        .select()
        .from(habitPausePeriods)
        .where(eq(habitPausePeriods.habitId, habitId))
        .all();
      const hasOpen = existing.some((p) => p.pausedToDate === null);
      if (!hasOpen) {
        await db.insert(habitPausePeriods).values({
          id: makeId('pau'),
          habitId,
          pausedFromDate: today,
          pausedToDate: null,
          reason: null,
          createdAt: now,
        });
      }
    } else if (status === 'ACTIVE') {
      const existing = await db
        .select()
        .from(habitPausePeriods)
        .where(eq(habitPausePeriods.habitId, habitId))
        .all();
      for (const p of existing) {
        if (p.pausedToDate === null) {
          const endDate = p.pausedFromDate <= today ? today : p.pausedFromDate;
          await db
            .update(habitPausePeriods)
            .set({ pausedToDate: endDate })
            .where(eq(habitPausePeriods.id, p.id));
        }
      }
    }
  },

  async deleteHabit(habitId: string): Promise<void> {
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.habits = store.habits.filter((h) => h.id !== habitId);
      store.habitScheduleVersions = store.habitScheduleVersions.filter((v) => v.habitId !== habitId);
      store.habitPausePeriods = store.habitPausePeriods.filter((p) => p.habitId !== habitId);
      store.habitLogs = store.habitLogs.filter((l) => l.habitId !== habitId);
      persistBrowserDb();
      return;
    }
    await db.delete(habits).where(eq(habits.id, habitId));
  },

  // ---- Goals ----
  async listGoals(): Promise<GoalRow[]> {
    if (!isTauriRuntime()) {
      return [...getBrowserDb().goals].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return db.select().from(goals).orderBy(desc(goals.createdAt)).all();
  },

  async createGoal(input: Omit<GoalRow, 'id' | 'createdAt' | 'updatedAt'>): Promise<GoalRow> {
    const now = new Date().toISOString();
    const row: GoalRow = { ...input, id: makeId('goal'), createdAt: now, updatedAt: now };
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.goals.push(row);
      persistBrowserDb();
      return row;
    }
    await db.insert(goals).values(row);
    return row;
  },

  async updateGoal(goalId: string, patch: Partial<Omit<GoalRow, 'id'>>): Promise<void> {
    const now = new Date().toISOString();
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      const idx = store.goals.findIndex((g) => g.id === goalId);
      if (idx >= 0) {
        store.goals[idx] = { ...store.goals[idx]!, ...patch, updatedAt: now };
        persistBrowserDb();
      }
      return;
    }
    await db.update(goals).set({ ...patch, updatedAt: now }).where(eq(goals.id, goalId));
  },

  async deleteGoal(goalId: string): Promise<void> {
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.goals = store.goals.filter((g) => g.id !== goalId);
      persistBrowserDb();
      return;
    }
    await db.delete(goals).where(eq(goals.id, goalId));
  },

  // ---- Projects & Tasks ----
  async listProjects(): Promise<ProjectRow[]> {
    if (!isTauriRuntime()) {
      return [...getBrowserDb().projects].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return db.select().from(projects).orderBy(desc(projects.createdAt)).all();
  },

  async createProject(input: Omit<ProjectRow, 'id' | 'createdAt' | 'updatedAt'>): Promise<ProjectRow> {
    const now = new Date().toISOString();
    const row: ProjectRow = { ...input, id: makeId('proj'), createdAt: now, updatedAt: now };
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.projects.push(row);
      persistBrowserDb();
      return row;
    }
    await db.insert(projects).values(row);
    return row;
  },

  async updateProjectStatus(
    projectId: string,
    status: 'ACTIVE' | 'COMPLETED' | 'ON_HOLD' | 'ARCHIVED'
  ): Promise<void> {
    const now = new Date().toISOString();
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      const p = store.projects.find((x) => x.id === projectId);
      if (p) {
        p.status = status;
        p.updatedAt = now;
        persistBrowserDb();
      }
      return;
    }
    await db.update(projects).set({ status, updatedAt: now }).where(eq(projects.id, projectId));
  },

  async deleteProject(projectId: string): Promise<void> {
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.projects = store.projects.filter((p) => p.id !== projectId);
      store.tasks = store.tasks.filter((t) => t.projectId !== projectId);
      persistBrowserDb();
      return;
    }
    await db.delete(projects).where(eq(projects.id, projectId));
  },

  async listTasks(projectId?: string): Promise<TaskRow[]> {
    if (!isTauriRuntime()) {
      const all = getBrowserDb().tasks;
      return projectId ? all.filter((t) => t.projectId === projectId) : [...all];
    }
    if (projectId) {
      return db
        .select()
        .from(tasks)
        .where(eq(tasks.projectId, projectId))
        .orderBy(tasks.sortOrder, desc(tasks.createdAt))
        .all();
    }
    return db.select().from(tasks).orderBy(tasks.sortOrder, desc(tasks.createdAt)).all();
  },

  async createTask(input: Omit<TaskRow, 'id' | 'createdAt' | 'updatedAt'>): Promise<TaskRow> {
    const now = new Date().toISOString();
    const row: TaskRow = { ...input, id: makeId('task'), createdAt: now, updatedAt: now };
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.tasks.push(row);
      persistBrowserDb();
      return row;
    }
    await db.insert(tasks).values(row);
    return row;
  },

  async toggleTaskStatus(taskId: string, currentStatus: TaskRow['status']): Promise<TaskRow['status']> {
    const nextStatus: TaskRow['status'] = currentStatus === 'DONE' ? 'TODO' : 'DONE';
    const now = new Date().toISOString();
    const completedAt = nextStatus === 'DONE' ? now : null;
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      const t = store.tasks.find((x) => x.id === taskId);
      if (t) {
        t.status = nextStatus;
        t.completedAt = completedAt;
        t.updatedAt = now;
        persistBrowserDb();
      }
      return nextStatus;
    }
    await db
      .update(tasks)
      .set({ status: nextStatus, completedAt, updatedAt: now })
      .where(eq(tasks.id, taskId));
    return nextStatus;
  },

  async deleteTask(taskId: string): Promise<void> {
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.tasks = store.tasks.filter((t) => t.id !== taskId);
      persistBrowserDb();
      return;
    }
    await db.delete(tasks).where(eq(tasks.id, taskId));
  },

  // ---- Study Sessions ----
  async listStudySessions(fromDate?: string): Promise<StudySessionRow[]> {
    if (!isTauriRuntime()) {
      const all = getBrowserDb().studySessions;
      const filtered = fromDate ? all.filter((s) => s.sessionDate >= fromDate) : [...all];
      return filtered.sort((a, b) => b.startTimeUtc.localeCompare(a.startTimeUtc));
    }
    if (fromDate) {
      return db
        .select()
        .from(studySessions)
        .where(gte(studySessions.sessionDate, fromDate))
        .orderBy(desc(studySessions.sessionDate), desc(studySessions.startTimeUtc))
        .all();
    }
    return db
      .select()
      .from(studySessions)
      .orderBy(desc(studySessions.sessionDate), desc(studySessions.startTimeUtc))
      .all();
  },

  async insertStudySession(
    input: Omit<StudySessionRow, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<StudySessionRow> {
    const now = new Date().toISOString();
    const row: StudySessionRow = { ...input, id: makeId('ses'), createdAt: now, updatedAt: now };
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.studySessions.push(row);
      persistBrowserDb();
      return row;
    }
    await db.insert(studySessions).values(row);
    return row;
  },

  async deleteStudySession(sessionId: string): Promise<void> {
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.studySessions = store.studySessions.filter((s) => s.id !== sessionId);
      persistBrowserDb();
      return;
    }
    await db.delete(studySessions).where(eq(studySessions.id, sessionId));
  },

  // ---- Knowledge Vault Notes + FTS5 ----
  async listKnowledgeNotes(): Promise<KnowledgeNoteRow[]> {
    if (!isTauriRuntime()) {
      return [...getBrowserDb().knowledgeNotes].sort((a, b) => {
        if (a.isPinned !== b.isPinned) return b.isPinned - a.isPinned;
        return b.createdAt.localeCompare(a.createdAt);
      });
    }
    return db
      .select()
      .from(knowledgeNotes)
      .orderBy(desc(knowledgeNotes.isPinned), desc(knowledgeNotes.createdAt))
      .all();
  },

  async searchKnowledgeNoteIds(query: string): Promise<string[] | null> {
    const q = query.trim();
    if (!q) return null;
    if (!isTauriRuntime()) {
      const lower = q.toLowerCase();
      return getBrowserDb()
        .knowledgeNotes.filter(
          (n) =>
            n.title.toLowerCase().includes(lower) ||
            n.content.toLowerCase().includes(lower) ||
            n.tags.toLowerCase().includes(lower)
        )
        .map((n) => n.id);
    }
    try {
      return await searchNotesFtsIds(q);
    } catch {
      return null;
    }
  },

  async insertKnowledgeNote(
    input: Omit<KnowledgeNoteRow, 'id' | 'createdAt'>
  ): Promise<KnowledgeNoteRow> {
    const id = makeId('not');
    const now = new Date().toISOString();
    const row: KnowledgeNoteRow = { ...input, id, createdAt: now };
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.knowledgeNotes.push(row);
      persistBrowserDb();
      return row;
    }

    await executeTransaction([
      {
        sql: `INSERT INTO knowledge_notes (id, title, content, language, tags, area_id, is_pinned, civil_date, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        params: [
          row.id,
          row.title,
          row.content,
          row.language,
          row.tags,
          row.areaId,
          row.isPinned,
          row.civilDate,
          row.createdAt,
        ],
      },
      {
        sql: `INSERT INTO knowledge_notes_fts (note_id, title, content, tags) VALUES (?, ?, ?, ?);`,
        params: [row.id, row.title, row.content, row.tags],
      },
    ]);
    return row;
  },

  async togglePinNote(noteId: string, currentlyPinned: boolean): Promise<void> {
    const next = currentlyPinned ? 0 : 1;
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      const n = store.knowledgeNotes.find((x) => x.id === noteId);
      if (n) {
        n.isPinned = next;
        persistBrowserDb();
      }
      return;
    }
    await db.update(knowledgeNotes).set({ isPinned: next }).where(eq(knowledgeNotes.id, noteId));
  },

  async deleteKnowledgeNote(noteId: string): Promise<void> {
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.knowledgeNotes = store.knowledgeNotes.filter((n) => n.id !== noteId);
      persistBrowserDb();
      return;
    }
    await executeTransaction([
      { sql: 'DELETE FROM knowledge_notes WHERE id = ?;', params: [noteId] },
      { sql: 'DELETE FROM knowledge_notes_fts WHERE note_id = ?;', params: [noteId] },
    ]);
  },

  // ---- SM-2 Study Reviews ----
  async listStudyReviews(): Promise<StudyReviewRow[]> {
    if (!isTauriRuntime()) {
      return [...getBrowserDb().studyReviews].sort((a, b) =>
        a.nextReviewDate.localeCompare(b.nextReviewDate)
      );
    }
    return db.select().from(studyReviews).orderBy(studyReviews.nextReviewDate).all();
  },

  async createStudyReview(
    input: Omit<StudyReviewRow, 'id' | 'createdAt'>
  ): Promise<StudyReviewRow> {
    const now = new Date().toISOString();
    const row: StudyReviewRow = { ...input, id: makeId('rev'), createdAt: now };
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.studyReviews.push(row);
      persistBrowserDb();
      return row;
    }
    await db.insert(studyReviews).values(row);
    return row;
  },

  async updateStudyReview(
    reviewId: string,
    patch: Partial<Omit<StudyReviewRow, 'id'>>
  ): Promise<void> {
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      const idx = store.studyReviews.findIndex((r) => r.id === reviewId);
      if (idx >= 0) {
        store.studyReviews[idx] = { ...store.studyReviews[idx]!, ...patch };
        persistBrowserDb();
      }
      return;
    }
    await db.update(studyReviews).set(patch).where(eq(studyReviews.id, reviewId));
  },

  async deleteStudyReview(reviewId: string): Promise<void> {
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.studyReviews = store.studyReviews.filter((r) => r.id !== reviewId);
      persistBrowserDb();
      return;
    }
    await db.delete(studyReviews).where(eq(studyReviews.id, reviewId));
  },

  // ---- Practice Logs ----
  async listPracticeLogs(): Promise<PracticeLogRow[]> {
    if (!isTauriRuntime()) {
      return [...getBrowserDb().practiceLogs].sort((a, b) =>
        b.civilDate.localeCompare(a.civilDate)
      );
    }
    return db
      .select()
      .from(practiceLogs)
      .orderBy(desc(practiceLogs.civilDate), desc(practiceLogs.createdAt))
      .all();
  },

  async createPracticeLogWithSession(
    log: Omit<PracticeLogRow, 'id' | 'createdAt'>,
    linkedSession: Omit<StudySessionRow, 'id' | 'createdAt' | 'updatedAt'> | null
  ): Promise<string> {
    const logId = makeId('prc');
    const now = new Date().toISOString();
    const sessionId = linkedSession ? makeId('ses') : null;

    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      if (linkedSession && sessionId) {
        store.studySessions.push({ ...linkedSession, id: sessionId, createdAt: now, updatedAt: now });
      }
      store.practiceLogs.push({ ...log, id: logId, sessionId, createdAt: now });
      persistBrowserDb();
      return logId;
    }

    const statements: Array<{ sql: string; params: unknown[] }> = [];
    if (linkedSession && sessionId) {
      statements.push({
        sql: `INSERT INTO study_sessions (
          id, category_id, project_id, goal_id, subject_tag, session_type, mode,
          session_date, start_time_utc, end_time_utc, time_zone, duration_minutes,
          break_seconds, resume_note, questions_completed, is_concurrent_overlap,
          notes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        params: [
          sessionId,
          linkedSession.categoryId,
          linkedSession.projectId,
          linkedSession.goalId,
          linkedSession.subjectTag,
          linkedSession.sessionType,
          linkedSession.mode,
          linkedSession.sessionDate,
          linkedSession.startTimeUtc,
          linkedSession.endTimeUtc,
          linkedSession.timeZone,
          linkedSession.durationMinutes,
          linkedSession.breakSeconds,
          linkedSession.resumeNote,
          linkedSession.questionsCompleted,
          linkedSession.isConcurrentOverlap,
          linkedSession.notes,
          now,
          now,
        ],
      });
    }

    statements.push({
      sql: `INSERT INTO practice_logs (
        id, session_id, area_id, topic, total_questions, correct_count,
        wrong_count, blank_count, duration_minutes, civil_date, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      params: [
        logId,
        sessionId,
        log.areaId,
        log.topic,
        log.totalQuestions,
        log.correctCount,
        log.wrongCount,
        log.blankCount,
        log.durationMinutes,
        log.civilDate,
        now,
      ],
    });

    await executeTransaction(statements);
    return logId;
  },

  async deletePracticeLog(logId: string): Promise<void> {
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      const target = store.practiceLogs.find((p) => p.id === logId);
      store.practiceLogs = store.practiceLogs.filter((p) => p.id !== logId);
      if (target?.sessionId) {
        store.studySessions = store.studySessions.filter((s) => s.id !== target.sessionId);
      }
      persistBrowserDb();
      return;
    }
    const rows = await db.select().from(practiceLogs).where(eq(practiceLogs.id, logId)).all();
    const linkedSessionId = rows[0]?.sessionId ?? null;
    if (linkedSessionId) {
      await executeTransaction([
        { sql: 'DELETE FROM practice_logs WHERE id = ?;', params: [logId] },
        { sql: 'DELETE FROM study_sessions WHERE id = ?;', params: [linkedSessionId] },
      ]);
    } else {
      await db.delete(practiceLogs).where(eq(practiceLogs.id, logId));
    }
  },

  // ---- Mock Exams & Institutes ----
  async listExamInstitutes(): Promise<ExamInstituteRow[]> {
    if (!isTauriRuntime()) return [...getBrowserDb().examInstitutes];
    return db.select().from(examInstitutes).all();
  },

  async updateInstituteCeiling(instituteId: string, ceilingTaraz: number): Promise<void> {
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      const inst = store.examInstitutes.find((i) => i.id === instituteId);
      if (inst) {
        inst.ceilingTaraz = ceilingTaraz;
        persistBrowserDb();
      }
      return;
    }
    await db
      .update(examInstitutes)
      .set({ ceilingTaraz })
      .where(eq(examInstitutes.id, instituteId));
  },

  async createCustomInstitute(name: string, ceilingTaraz: number): Promise<ExamInstituteRow> {
    const row: ExamInstituteRow = {
      id: makeId('inst'),
      nameKey: null,
      customName: name.trim(),
      ceilingTaraz,
      isSystem: 0,
    };
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.examInstitutes.push(row);
      persistBrowserDb();
      return row;
    }
    await db.insert(examInstitutes).values(row);
    return row;
  },

  async deleteCustomInstitute(instituteId: string): Promise<void> {
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.examInstitutes = store.examInstitutes.filter(
        (i) => i.id !== instituteId || i.isSystem === 1
      );
      persistBrowserDb();
      return;
    }
    await db.delete(examInstitutes).where(eq(examInstitutes.id, instituteId));
  },

  async listMockExams(): Promise<MockExamRow[]> {
    if (!isTauriRuntime()) {
      return [...getBrowserDb().mockExams].sort((a, b) => b.examDate.localeCompare(a.examDate));
    }
    return db.select().from(mockExams).orderBy(desc(mockExams.examDate)).all();
  },

  async listMockExamSubjects(): Promise<MockExamSubjectRow[]> {
    if (!isTauriRuntime()) return [...getBrowserDb().mockExamSubjects];
    return db.select().from(mockExamSubjects).all();
  },

  async createMockExamWithSubjects(
    exam: Omit<MockExamRow, 'id' | 'createdAt'>,
    subjects: Array<Omit<MockExamSubjectRow, 'id' | 'examId' | 'createdAt'>>
  ): Promise<string> {
    const examId = makeId('exm');
    const now = new Date().toISOString();

    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.mockExams.push({ ...exam, id: examId, createdAt: now });
      for (const s of subjects) {
        store.mockExamSubjects.push({ ...s, id: makeId('sub'), examId, createdAt: now });
      }
      persistBrowserDb();
      return examId;
    }

    const statements: Array<{ sql: string; params: unknown[] }> = [
      {
        sql: `INSERT INTO mock_exams (
          id, title, organization, exam_date, total_taraz, ceiling_taraz, normalized_taraz,
          rank_city, rank_country, overall_percentage, duration_minutes, notes, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        params: [
          examId,
          exam.title,
          exam.organization,
          exam.examDate,
          exam.totalTaraz,
          exam.ceilingTaraz,
          exam.normalizedTaraz,
          exam.rankCity,
          exam.rankCountry,
          exam.overallPercentage,
          exam.durationMinutes,
          exam.notes,
          now,
        ],
      },
    ];

    for (const s of subjects) {
      statements.push({
        sql: `INSERT INTO mock_exam_subjects (
          id, exam_id, area_id, subject_name, coefficient, total_questions,
          correct_count, wrong_count, blank_count, raw_percentage, subject_taraz, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        params: [
          makeId('sub'),
          examId,
          s.areaId,
          s.subjectName,
          s.coefficient,
          s.totalQuestions,
          s.correctCount,
          s.wrongCount,
          s.blankCount,
          s.rawPercentage,
          s.subjectTaraz,
          now,
        ],
      });
    }

    await executeTransaction(statements);
    return examId;
  },

  async deleteMockExam(examId: string): Promise<void> {
    if (!isTauriRuntime()) {
      const store = getBrowserDb();
      store.mockExams = store.mockExams.filter((e) => e.id !== examId);
      store.mockExamSubjects = store.mockExamSubjects.filter((s) => s.examId !== examId);
      persistBrowserDb();
      return;
    }
    await db.delete(mockExams).where(eq(mockExams.id, examId));
  },
};
