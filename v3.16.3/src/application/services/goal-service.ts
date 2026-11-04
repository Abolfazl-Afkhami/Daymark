// src/application/services/goal-service.ts
import { db } from '@/db/client';
import { goals, studySessions, tasks, projects } from '@/db/schema';
import { eq, and, gte, lte, isNull, or } from 'drizzle-orm';
import { computeNetFocusedMinutes, TimeInterval } from '@/domain/sessions/overlap';
import { getLogicalToday, diffCivilDays } from '@/domain/calendar/civil-date';

export type GoalPaceStatus = 'AHEAD' | 'ON_TRACK' | 'BEHIND' | 'OVERDUE';

export interface GoalProgressResult {
  goalId: string;
  targetValue: number;
  currentValue: number;
  progressPercent: number;
  paceStatus: GoalPaceStatus | null;
  isCompleted: boolean;
}

export class GoalService {
  static async getGoal(goalId: string) {
    const res = await db.select().from(goals).where(eq(goals.id, goalId));
    return res[0] ?? null;
  }

  static async calculateGoalProgress(goalId: string): Promise<GoalProgressResult | null> {
    const goal = await this.getGoal(goalId);
    if (!goal) return null;

    let currentValue = goal.manualCurrentValue;

    if (goal.progressSource === 'SESSION_DURATION') {
      // Fetch matching sessions within date boundary
      const allSessions = await db
        .select()
        .from(studySessions)
        .where(eq(studySessions.goalId, goal.id));

      const filteredSessions = allSessions.filter((s) => {
        if (s.sessionDate < goal.startDate) return false;
        if (goal.deadlineDate && s.sessionDate > goal.deadlineDate) return false;
        return true;
      });

      const intervals: TimeInterval[] = filteredSessions.map((s) => ({
        start: s.startTimeUtc,
        end: s.endTimeUtc,
      }));

      const netMinutes = computeNetFocusedMinutes(intervals);
      // Unit is hours with 1 decimal place
      currentValue = Math.round((netMinutes / 60) * 10) / 10;
    } else if (goal.progressSource === 'PROJECT_TASKS') {
      // Direct tasks or via linked projects
      const linkedProjects = await db
        .select()
        .from(projects)
        .where(eq(projects.goalId, goal.id));
      const projectIds = new Set(linkedProjects.map((p) => p.id));

      const allTasks = await db.select().from(tasks);
      const eligibleTasks = allTasks.filter((t) => {
        const matchesGoal =
          t.goalId === goal.id || (t.projectId && projectIds.has(t.projectId));
        if (!matchesGoal) return false;

        const dateToCheck = t.completedAt ? t.completedAt.slice(0, 10) : t.dueDate;
        if (dateToCheck) {
          if (dateToCheck < goal.startDate) return false;
          if (goal.deadlineDate && dateToCheck > goal.deadlineDate) return false;
        }
        return true;
      });

      const completedCount = eligibleTasks.filter((t) => t.status === 'DONE').length;
      currentValue = completedCount;
    }

    const progressPercent =
      goal.targetValue > 0
        ? Math.min(100, Math.round((currentValue / goal.targetValue) * 100))
        : 0;
    const isCompleted = currentValue >= goal.targetValue;

    // Calculate paceStatus
    let paceStatus: GoalPaceStatus | null = null;
    const today = getLogicalToday(new Date(), 'Asia/Tehran');

    if (goal.deadlineDate) {
      if (today > goal.deadlineDate) {
        paceStatus = isCompleted ? 'ON_TRACK' : 'OVERDUE';
      } else if (today >= goal.startDate && goal.deadlineDate > goal.startDate) {
        const totalDurationDays = diffCivilDays(goal.deadlineDate, goal.startDate);
        const elapsedDays = diffCivilDays(today, goal.startDate);
        const timeRatio = Math.max(0, Math.min(1.0, elapsedDays / totalDurationDays));
        const progressRatio = Math.max(0, Math.min(1.0, currentValue / goal.targetValue));

        if (progressRatio >= timeRatio + 0.05) {
          paceStatus = 'AHEAD';
        } else if (progressRatio >= timeRatio - 0.1) {
          paceStatus = 'ON_TRACK';
        } else {
          paceStatus = 'BEHIND';
        }
      }
    }

    return {
      goalId: goal.id,
      targetValue: goal.targetValue,
      currentValue,
      progressPercent,
      paceStatus,
      isCompleted,
    };
  }
}
