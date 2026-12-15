import { daymarkRepository } from '@/infrastructure/repositories/daymark-repository';
import { AppError } from '@/application/errors/app-error';
import { CreateGoalSchema } from '@/application/validation/schemas';
import { diffCivilDays, getLogicalToday } from '@/domain/calendar/civil-date';
import { computeNetFocusedMinutes } from '@/domain/sessions/overlap';
import { calculateGoalDailyPace } from '@/domain/study/study-engine';
import type {
  CategoryRow,
  GoalRow,
  HabitLogRow,
  ProjectRow,
  StudySessionRow,
  TaskRow,
} from '@/infrastructure/db/schema';
import type { z } from 'zod';

export type CreateGoalInput = z.infer<typeof CreateGoalSchema>;
export type GoalPaceStatus = 'AHEAD' | 'ON_TRACK' | 'BEHIND' | 'OVERDUE';

export interface EnrichedGoal {
  id: string;
  title: string;
  description: string | null;
  status: GoalRow['status'];
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  progressSource: GoalRow['progressSource'];
  linkedHabitId: string | null;
  linkedSessionType: string | null;
  startDate: string;
  deadlineDate: string | null;
  targetValue: number;
  currentValue: number;
  manualCurrentValue: number;
  unit: string;
  progressPercent: number;
  paceStatus: GoalPaceStatus | null;
  requiredDailyPace: number;
  daysRemaining: number | null;
  isCompleted: boolean;
}

export function computeEnrichedGoals(
  allGoals: readonly GoalRow[],
  allCategories: readonly CategoryRow[],
  allSessions: readonly StudySessionRow[],
  allProjects: readonly ProjectRow[],
  allTasks: readonly TaskRow[],
  allHabitLogs: readonly HabitLogRow[],
  today: string
): EnrichedGoal[] {
  const catMap = new Map(allCategories.map((c) => [c.id, c]));

  return allGoals.map((goal) => {
    let currentValue = goal.manualCurrentValue;

    if (goal.progressSource === 'SESSION_DURATION') {
      const eligible = allSessions.filter((s) => {
        const matchesGoal =
          s.goalId === goal.id ||
          (goal.linkedSessionType
            ? s.sessionType === goal.linkedSessionType && s.categoryId === goal.categoryId
            : false);
        if (!matchesGoal) return false;
        if (s.sessionDate < goal.startDate) return false;
        if (goal.deadlineDate && s.sessionDate > goal.deadlineDate) return false;
        return true;
      });
      const netMinutes = computeNetFocusedMinutes(
        eligible.map((s) => ({ start: s.startTimeUtc, end: s.endTimeUtc }))
      );
      currentValue = Math.round((netMinutes / 60) * 10) / 10;
    } else if (goal.progressSource === 'SESSION_QUESTIONS') {
      const eligible = allSessions.filter((s) => {
        if (s.goalId !== goal.id) return false;
        if (s.sessionDate < goal.startDate) return false;
        if (goal.deadlineDate && s.sessionDate > goal.deadlineDate) return false;
        return true;
      });
      currentValue = eligible.reduce((sum, s) => sum + (s.questionsCompleted ?? 0), 0);
    } else if (goal.progressSource === 'HABIT_SUM' && goal.linkedHabitId) {
      const eligible = allHabitLogs.filter((l) => {
        if (l.habitId !== goal.linkedHabitId) return false;
        if (l.logDate < goal.startDate) return false;
        if (goal.deadlineDate && l.logDate > goal.deadlineDate) return false;
        return l.status === 'COMPLETED' || l.status === 'PARTIAL';
      });
      currentValue = Math.round(eligible.reduce((sum, l) => sum + (l.value || 1), 0) * 10) / 10;
    } else if (goal.progressSource === 'PROJECT_TASKS') {
      const linkedProjectIds = new Set(
        allProjects.filter((p) => p.goalId === goal.id).map((p) => p.id)
      );
      const eligible = allTasks.filter((t) => {
        const matchesGoal = t.goalId === goal.id || (t.projectId && linkedProjectIds.has(t.projectId));
        if (!matchesGoal) return false;
        const dateCheck = t.completedAt ? t.completedAt.slice(0, 10) : t.dueDate;
        if (dateCheck) {
          if (dateCheck < goal.startDate) return false;
          if (goal.deadlineDate && dateCheck > goal.deadlineDate) return false;
        }
        return true;
      });
      currentValue = eligible.filter((t) => t.status === 'DONE').length;
    }

    const progressPercent =
      goal.targetValue > 0 ? Math.min(100, Math.round((currentValue / goal.targetValue) * 100)) : 0;
    const isCompleted = goal.status === 'COMPLETED' || currentValue >= goal.targetValue;

    let paceStatus: GoalPaceStatus | null = null;
    let daysRemaining: number | null = null;
    let requiredDailyPace = 0;

    if (goal.deadlineDate) {
      daysRemaining = Math.max(0, diffCivilDays(goal.deadlineDate, today));
      const pace = calculateGoalDailyPace({
        targetValue: goal.targetValue,
        currentValue,
        daysRemaining,
      });
      requiredDailyPace = pace.requiredDailyPace;

      if (today > goal.deadlineDate) {
        paceStatus = isCompleted ? 'ON_TRACK' : 'OVERDUE';
      } else if (today >= goal.startDate && goal.deadlineDate > goal.startDate) {
        const totalDays = diffCivilDays(goal.deadlineDate, goal.startDate);
        const elapsedDays = diffCivilDays(today, goal.startDate);
        const timeRatio = Math.max(0, Math.min(1, elapsedDays / totalDays));
        const progressRatio = Math.max(0, Math.min(1, currentValue / goal.targetValue));
        if (progressRatio >= timeRatio + 0.05) {
          paceStatus = 'AHEAD';
        } else if (progressRatio >= timeRatio - 0.1) {
          paceStatus = 'ON_TRACK';
        } else {
          paceStatus = 'BEHIND';
        }
      }
    }

    const cat = catMap.get(goal.categoryId);
    return {
      id: goal.id,
      title: goal.title,
      description: goal.description,
      status: isCompleted ? 'COMPLETED' : goal.status,
      categoryId: goal.categoryId,
      categoryName: cat?.name ?? goal.categoryId,
      categoryColor: cat?.colorHex ?? '#3B82F6',
      progressSource: goal.progressSource,
      linkedHabitId: goal.linkedHabitId,
      linkedSessionType: goal.linkedSessionType,
      startDate: goal.startDate,
      deadlineDate: goal.deadlineDate,
      targetValue: goal.targetValue,
      currentValue,
      manualCurrentValue: goal.manualCurrentValue,
      unit: goal.unit,
      progressPercent,
      paceStatus,
      requiredDailyPace,
      daysRemaining,
      isCompleted,
    };
  });
}

export const goalService = {
  async listEnrichedGoals(): Promise<EnrichedGoal[]> {
    const prefs = await daymarkRepository.getPreferences();
    const today = getLogicalToday(new Date(), prefs.timeZone, prefs.dayRolloverHour);

    const [allGoals, allCategories, allSessions, allProjects, allTasks, allHabitLogs] =
      await Promise.all([
        daymarkRepository.listGoals(),
        daymarkRepository.listCategories(),
        daymarkRepository.listStudySessions(),
        daymarkRepository.listProjects(),
        daymarkRepository.listTasks(),
        daymarkRepository.listHabitLogs(),
      ]);

    return computeEnrichedGoals(
      allGoals,
      allCategories,
      allSessions,
      allProjects,
      allTasks,
      allHabitLogs,
      today
    );
  },

  async createGoal(input: CreateGoalInput): Promise<GoalRow> {
    const parsed = CreateGoalSchema.safeParse(input);
    if (!parsed.success) {
      throw new AppError('ERR_INVALID_INPUT', parsed.error.message);
    }
    const prefs = await daymarkRepository.getPreferences();
    const startDate =
      parsed.data.startDate ?? getLogicalToday(new Date(), prefs.timeZone, prefs.dayRolloverHour);

    if (parsed.data.deadlineDate && parsed.data.deadlineDate < startDate) {
      throw new AppError('ERR_INVALID_INPUT', 'Deadline must be on or after start date');
    }

    return daymarkRepository.createGoal({
      categoryId: parsed.data.categoryId,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      status: 'ACTIVE',
      startDate,
      deadlineDate: parsed.data.deadlineDate ?? null,
      progressSource: parsed.data.progressSource,
      linkedHabitId: parsed.data.linkedHabitId ?? null,
      linkedSessionType: parsed.data.linkedSessionType ?? null,
      targetValue: parsed.data.targetValue,
      manualCurrentValue: 0,
      unit: parsed.data.unit,
    });
  },

  async adjustManualProgress(goalId: string, delta: number): Promise<void> {
    const all = await daymarkRepository.listGoals();
    const goal = all.find((g) => g.id === goalId);
    if (!goal) throw new AppError('ERR_NOT_FOUND');

    const nextVal = Math.max(
      0,
      Math.min(goal.targetValue, Math.round((goal.manualCurrentValue + delta) * 100) / 100)
    );
    const isCompleted = nextVal >= goal.targetValue;
    await daymarkRepository.updateGoal(goalId, {
      manualCurrentValue: nextVal,
      status: isCompleted ? 'COMPLETED' : goal.status === 'COMPLETED' ? 'ACTIVE' : goal.status,
    });
  },

  async setManualExactValue(goalId: string, exactValue: number): Promise<void> {
    const all = await daymarkRepository.listGoals();
    const goal = all.find((g) => g.id === goalId);
    if (!goal) throw new AppError('ERR_NOT_FOUND');

    const nextVal = Math.max(
      0,
      Math.min(goal.targetValue, Math.round(exactValue * 100) / 100)
    );
    const isCompleted = nextVal >= goal.targetValue;
    await daymarkRepository.updateGoal(goalId, {
      manualCurrentValue: nextVal,
      status: isCompleted ? 'COMPLETED' : goal.status === 'COMPLETED' ? 'ACTIVE' : goal.status,
    });
  },

  async deleteGoal(goalId: string): Promise<void> {
    await daymarkRepository.deleteGoal(goalId);
  },
};
