import { daymarkRepository } from '@/infrastructure/repositories/daymark-repository';
import { AppError } from '@/application/errors/app-error';
import { CreateProjectSchema, CreateTaskSchema } from '@/application/validation/schemas';
import type { ProjectRow, TaskRow } from '@/infrastructure/db/schema';
import type { z } from 'zod';

export type CreateProjectInput = z.infer<typeof CreateProjectSchema>;
export type CreateTaskInput = z.infer<typeof CreateTaskSchema>;

export interface EnrichedProject extends ProjectRow {
  categoryName: string;
  categoryColor: string;
  goalTitle: string | null;
  totalTasks: number;
  completedTasks: number;
}

export const projectService = {
  async listEnrichedProjects(): Promise<EnrichedProject[]> {
    const [allProjects, allCategories, allGoals, allTasks] = await Promise.all([
      daymarkRepository.listProjects(),
      daymarkRepository.listCategories(),
      daymarkRepository.listGoals(),
      daymarkRepository.listTasks(),
    ]);

    const catMap = new Map(allCategories.map((c) => [c.id, c]));
    const goalMap = new Map(allGoals.map((g) => [g.id, g]));

    return allProjects.map((p) => {
      const cat = catMap.get(p.categoryId);
      const goal = p.goalId ? goalMap.get(p.goalId) : undefined;
      const pTasks = allTasks.filter((t) => t.projectId === p.id);
      return {
        ...p,
        categoryName: cat?.name ?? p.categoryId,
        categoryColor: cat?.colorHex ?? '#3B82F6',
        goalTitle: goal?.title ?? null,
        totalTasks: pTasks.length,
        completedTasks: pTasks.filter((t) => t.status === 'DONE').length,
      };
    });
  },

  async createProject(input: CreateProjectInput): Promise<ProjectRow> {
    const parsed = CreateProjectSchema.safeParse(input);
    if (!parsed.success) {
      throw new AppError('ERR_INVALID_INPUT', parsed.error.message);
    }
    return daymarkRepository.createProject({
      categoryId: parsed.data.categoryId,
      goalId: parsed.data.goalId ?? null,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      status: 'ACTIVE',
      deadlineDate: parsed.data.deadlineDate ?? null,
      sortOrder: 0,
    });
  },

  async updateProjectStatus(
    projectId: string,
    status: ProjectRow['status']
  ): Promise<void> {
    await daymarkRepository.updateProjectStatus(projectId, status);
  },

  async deleteProject(projectId: string): Promise<void> {
    await daymarkRepository.deleteProject(projectId);
  },

  async listProjectTasks(projectId: string): Promise<TaskRow[]> {
    return daymarkRepository.listTasks(projectId);
  },

  async createTask(input: CreateTaskInput): Promise<TaskRow> {
    const parsed = CreateTaskSchema.safeParse(input);
    if (!parsed.success) {
      throw new AppError('ERR_INVALID_INPUT', parsed.error.message);
    }
    return daymarkRepository.createTask({
      projectId: parsed.data.projectId ?? null,
      goalId: parsed.data.goalId ?? null,
      scheduledDate: parsed.data.scheduledDate ?? null,
      parentTaskId: null,
      categoryId: parsed.data.categoryId ?? null,
      title: parsed.data.title,
      notes: null,
      status: 'TODO',
      priority: parsed.data.priority,
      dueDate: parsed.data.dueDate ?? null,
      completedAt: null,
      sortOrder: 0,
    });
  },

  async createStandaloneDailyTask(
    title: string,
    todayCivilDate: string,
    priority: TaskRow['priority'] = 'MEDIUM'
  ): Promise<TaskRow> {
    return this.createTask({
      projectId: null,
      goalId: null,
      title,
      priority,
      scheduledDate: todayCivilDate,
      dueDate: todayCivilDate,
    });
  },

  async toggleTask(taskId: string, currentStatus: TaskRow['status']): Promise<TaskRow['status']> {
    return daymarkRepository.toggleTaskStatus(taskId, currentStatus);
  },

  async deleteTask(taskId: string): Promise<void> {
    await daymarkRepository.deleteTask(taskId);
  },
};
