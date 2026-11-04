import { db } from '@/db/client';
import { projects, tasks } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';

export class ProjectService {
  static async getAllProjects() {
    return await db.select().from(projects).orderBy(desc(projects.createdAt));
  }

  static async getProjectById(id: string) {
    const list = await db.select().from(projects).where(eq(projects.id, id));
    const project = list[0];
    if (!project) return null;

    const projectTasks = await db
      .select()
      .from(tasks)
      .where(eq(tasks.projectId, id))
      .orderBy(tasks.sortOrder);

    return {
      ...project,
      tasks: projectTasks,
    };
  }

  static async createProject(data: typeof projects.$inferInsert) {
    return await db.insert(projects).values(data);
  }

  static async updateProjectStatus(id: string, status: 'ACTIVE' | 'COMPLETED' | 'ON_HOLD' | 'ARCHIVED') {
    const now = new Date().toISOString();
    return await db
      .update(projects)
      .set({ status, updatedAt: now })
      .where(eq(projects.id, id));
  }

  static async createTask(data: typeof tasks.$inferInsert) {
    return await db.insert(tasks).values(data);
  }

  static async updateTaskStatus(taskId: string, status: 'TODO' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED') {
    const now = new Date().toISOString();
    const completedAt = status === 'DONE' ? now : null;
    return await db
      .update(tasks)
      .set({ status, completedAt, updatedAt: now })
      .where(eq(tasks.id, taskId));
  }
}
