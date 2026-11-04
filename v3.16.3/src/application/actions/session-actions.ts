// src/application/actions/session-actions.ts
import { db, executeTransaction } from '@/db/client';
import { studySessions, goals } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { SessionService, CreateSessionInput } from '../services/session-service';
import { GoalService } from '../services/goal-service';

export async function logStudySessionAction(payload: CreateSessionInput) {
  const result = await SessionService.logSession(payload);

  // Sync linked goals if goalId is present
  if (payload.goalId) {
    const progress = await GoalService.calculateGoalProgress(payload.goalId);
    if (progress) {
      const nowIso = new Date().toISOString();
      await db
        .update(goals)
        .set({
          manualCurrentValue: progress.currentValue,
          status: progress.isCompleted ? 'COMPLETED' : 'ACTIVE',
          updatedAt: nowIso,
        })
        .where(eq(goals.id, payload.goalId));
    }
  }

  return result;
}

export async function deleteStudySessionAction(sessionId: string) {
  const list = await db.select().from(studySessions).where(eq(studySessions.id, sessionId));
  const session = list[0];
  await SessionService.deleteSession(sessionId);

  if (session?.goalId) {
    const progress = await GoalService.calculateGoalProgress(session.goalId);
    if (progress) {
      const nowIso = new Date().toISOString();
      await db
        .update(goals)
        .set({
          manualCurrentValue: progress.currentValue,
          status: progress.isCompleted ? 'COMPLETED' : 'ACTIVE',
          updatedAt: nowIso,
        })
        .where(eq(goals.id, session.goalId));
    }
  }

  return { success: true };
}
