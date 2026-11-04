// src/application/actions/project-actions.ts
import { db } from '@/db/client';
import { projects, tasks } from '@/db/schema';
import { eq } from 'drizzle-orm';

export interface CreateProjectInput {
  title: string;
  categoryId: string;
  goalId?: string | null;
  description?: string | null;
  deadlineDate?: string | null;
}

export async function createProjectAction(input: CreateProjectInput) {
  if (!input.title || !input.categoryId) {
    return { success: false, error: 'ERR_INVALID_INPUT' };
  }

  const now = new Date().toISOString();
  const id = `proj_${Date.now()}`;

  await db.insert(projects).values({
    id,
    categoryId: input.categoryId,
    goalId: input.goalId || null,
    title: input.title.trim(),
    description: input.description?.trim() || null,
    status: 'ACTIVE',
    deadlineDate: input.deadlineDate || null,
    sortOrder: 0,
    createdAt: now,
    updatedAt: now,
  });

  return { success: true, id };
}

export async function addTaskAction(params: {
  projectId?: string | null;
  goalId?: string | null;
  scheduledDate?: string | null;
  title: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  dueDate?: string | null;
}) {
  if (!params.title.trim()) {
    return { success: false, error: 'ERR_INVALID_INPUT' };
  }

  const now = new Date().toISOString();
  const id = `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  await db.insert(tasks).values({
    id,
    projectId: params.projectId || null,
    goalId: params.goalId || null,
    scheduledDate: params.scheduledDate || null,
    parentTaskId: null,
    categoryId: null,
    title: params.title.trim(),
    notes: null,
    status: 'TODO',
    priority: params.priority || 'MEDIUM',
    dueDate: params.dueDate || null,
    completedAt: null,
    sortOrder: 0,
    createdAt: now,
    updatedAt: now,
  });

  return { success: true, id };
}

/**
 * Creates an independent daily task with project_id: null and scheduled_date: todayCivilDate
 */
export async function createStandaloneDailyTaskAction(
  title: string,
  todayCivilDate: string,
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'MEDIUM'
) {
  return await addTaskAction({
    projectId: null,
    goalId: null,
    scheduledDate: todayCivilDate,
    title,
    priority,
    dueDate: todayCivilDate,
  });
}

export async function toggleTaskAction(taskId: string, currentStatus: string) {
  const nextStatus = currentStatus === 'DONE' ? 'TODO' : 'DONE';
  const now = new Date().toISOString();

  await db
    .update(tasks)
    .set({
      status: nextStatus,
      completedAt: nextStatus === 'DONE' ? now : null,
      updatedAt: now,
    })
    .where(eq(tasks.id, taskId));

  return { success: true, nextStatus };
}
