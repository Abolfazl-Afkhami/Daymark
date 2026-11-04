// src/application/actions/delete-actions.ts
import { db, executeTransaction } from '@/db/client';
import { SYSTEM_CATEGORY_IDS } from '@/domain/category/constants';
import {
  categories,
  habits,
  goals,
  projects,
  tasks,
  studySessions,
  knowledgeNotes,
  practiceLogs,
} from '@/db/schema';
import { eq } from 'drizzle-orm';

/**
 * 1. Safe Category Deletion with system guard and reassigning children to fallback category
 */
export async function deleteCategoryAction(
  categoryId: string,
  fallbackCategoryId: string = 'cat_personal'
) {
  if (SYSTEM_CATEGORY_IDS.has(categoryId)) {
    return {
      success: false,
      error: 'ERR_CANNOT_DELETE_SYSTEM_CATEGORY',
    };
  }

  const safeFallback =
    SYSTEM_CATEGORY_IDS.has(fallbackCategoryId) && fallbackCategoryId !== categoryId
      ? fallbackCategoryId
      : 'cat_personal';

  const statements = [
    {
      sql: 'UPDATE habits SET category_id = ? WHERE category_id = ?;',
      params: [safeFallback, categoryId],
    },
    {
      sql: 'UPDATE goals SET category_id = ? WHERE category_id = ?;',
      params: [safeFallback, categoryId],
    },
    {
      sql: 'UPDATE projects SET category_id = ? WHERE category_id = ?;',
      params: [safeFallback, categoryId],
    },
    {
      sql: 'UPDATE study_sessions SET category_id = ? WHERE category_id = ?;',
      params: [safeFallback, categoryId],
    },
    {
      sql: 'UPDATE knowledge_notes SET area_id = ? WHERE area_id = ?;',
      params: [safeFallback, categoryId],
    },
    {
      sql: 'UPDATE practice_logs SET area_id = ? WHERE area_id = ?;',
      params: [safeFallback, categoryId],
    },
    {
      sql: 'DELETE FROM categories WHERE id = ?;',
      params: [categoryId],
    },
  ];

  await executeTransaction(statements);
  return { success: true };
}

/**
 * 2. Archive habit
 */
export async function archiveHabitAction(habitId: string) {
  const nowIso = new Date().toISOString();
  await db
    .update(habits)
    .set({ status: 'ARCHIVED', updatedAt: nowIso })
    .where(eq(habits.id, habitId));
  return { success: true };
}

/**
 * 3. Delete habit permanently
 */
export async function deleteHabitAction(habitId: string) {
  await db.delete(habits).where(eq(habits.id, habitId));
  return { success: true };
}

/**
 * 4. Delete goal
 */
export async function deleteGoalAction(goalId: string) {
  await db.delete(goals).where(eq(goals.id, goalId));
  return { success: true };
}

/**
 * 5. Delete project
 */
export async function deleteProjectAction(projectId: string) {
  await db.delete(projects).where(eq(projects.id, projectId));
  return { success: true };
}

/**
 * 6. Delete task
 */
export async function deleteTaskAction(taskId: string) {
  await db.delete(tasks).where(eq(tasks.id, taskId));
  return { success: true };
}
