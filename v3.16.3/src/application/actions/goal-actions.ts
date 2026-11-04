// src/application/actions/goal-actions.ts
import { db } from '@/db/client';
import { goals } from '@/db/schema';
import { eq } from 'drizzle-orm';

export interface CreateGoalInput {
  title: string;
  categoryId: string;
  description?: string | null;
  targetValue: number;
  unit?: string;
  progressSource?: 'MANUAL' | 'HABIT_SUM' | 'SESSION_DURATION' | 'SESSION_QUESTIONS' | 'PROJECT_TASKS';
  deadlineDate?: string | null;
}

export async function createGoalAction(input: CreateGoalInput) {
  if (!input.title || !input.categoryId || !input.targetValue) {
    return { success: false, error: 'ERR_INVALID_INPUT' };
  }

  const now = new Date().toISOString();
  const todayCivil = now.slice(0, 10);
  const id = `goal_${Date.now()}`;

  await db.insert(goals).values({
    id,
    categoryId: input.categoryId,
    title: input.title.trim(),
    description: input.description?.trim() || null,
    status: 'ACTIVE',
    startDate: todayCivil,
    deadlineDate: input.deadlineDate || null,
    progressSource: input.progressSource || 'MANUAL',
    targetValue: input.targetValue,
    manualCurrentValue: 0,
    unit: input.unit || 'ساعت',
    createdAt: now,
    updatedAt: now,
  });

  return { success: true, id };
}

export async function updateGoalProgressAction(goalId: string, increment: number) {
  const rows = await db.select().from(goals).where(eq(goals.id, goalId));
  const goal = rows[0];
  if (!goal) return { success: false, error: 'ERR_NOT_FOUND' };

  const rawVal = goal.manualCurrentValue + increment;
  const nextVal = Math.max(0, Math.min(goal.targetValue, Math.round(rawVal * 100) / 100));
  const isCompleted = nextVal >= goal.targetValue;
  const now = new Date().toISOString();

  await db
    .update(goals)
    .set({
      manualCurrentValue: nextVal,
      status: isCompleted ? 'COMPLETED' : goal.status === 'COMPLETED' ? 'ACTIVE' : goal.status,
      updatedAt: now,
    })
    .where(eq(goals.id, goalId));

  return { success: true };
}

export async function setGoalExactValueAction(goalId: string, exactValue: number) {
  const rows = await db.select().from(goals).where(eq(goals.id, goalId));
  const goal = rows[0];
  if (!goal) return { success: false, error: 'ERR_NOT_FOUND' };

  const nextVal = Math.max(0, Math.min(goal.targetValue, Math.round(exactValue * 100) / 100));
  const isCompleted = nextVal >= goal.targetValue;
  const now = new Date().toISOString();

  await db
    .update(goals)
    .set({
      manualCurrentValue: nextVal,
      status: isCompleted ? 'COMPLETED' : goal.status === 'COMPLETED' ? 'ACTIVE' : goal.status,
      updatedAt: now,
    })
    .where(eq(goals.id, goalId));

  return { success: true };
}
