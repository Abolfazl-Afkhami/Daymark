// src/views/TodayView.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { db } from '@/db/client';
import {
  habits,
  categories,
  habitLogs,
  studySessions,
  tasks,
  appPreferences,
  habitScheduleVersions,
} from '@/db/schema';
import { eq, and, sql, desc, inArray } from 'drizzle-orm';
import { getLogicalToday, addCivilDays, CivilDate } from '@/domain/calendar/civil-date';
import { GapDetectorService, DayGapRecord } from '@/application/services/gap-detector';
import { ContinuityStrip } from '@/components/today/ContinuityStrip';
import { QuickLaunchpad } from '@/components/today/QuickLaunchpad';
import { RetroactiveGapBanner } from '@/components/today/RetroactiveGapBanner';
import { TodayTasksCard, TodayTaskItem } from '@/components/today/TodayTasksCard';
import { HabitRow } from '@/components/today/HabitRow';
import { useI18n } from '@/lib/i18n';
import { CheckCircle2, Plus } from 'lucide-react';
import { CalendarSystem } from '@/lib/calendar/format-date';

interface TodayViewProps {
  onNavigate?: (view: string) => void;
}

export function TodayView({ onNavigate }: TodayViewProps) {
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [calendarSystem, setCalendarSystem] = useState<CalendarSystem>('persian');
  const [todayDate, setTodayDate] = useState<string>('');

  // Strip metrics
  const [habitsCompleted, setHabitsCompleted] = useState(0);
  const [habitsTotal, setHabitsTotal] = useState(0);
  const [todayFocusMinutes, setTodayFocusMinutes] = useState(0);
  const [sevenDayAvgFocusMinutes, setSevenDayAvgFocusMinutes] = useState(0);
  const [todayQuestions, setTodayQuestions] = useState(0);
  const [currentStreakDays, setCurrentStreakDays] = useState(0);

  // Lists
  const [activeHabitsList, setActiveHabitsList] = useState<any[]>([]);
  const [todayTasksList, setTodayTasksList] = useState<TodayTaskItem[]>([]);
  const [gapsList, setGapsList] = useState<DayGapRecord[]>([]);
  const [categoriesList, setCategoriesList] = useState<any[]>([]);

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

      // Categories
      const allCats = await db.select().from(categories).all();
      setCategoriesList(allCats);

      // Active Habits
      const allHabits = await db
        .select({
          id: habits.id,
          name: habits.name,
          habitType: habits.habitType,
          categoryId: habits.categoryId,
          categoryName: categories.name,
          colorHex: categories.colorHex,
          targetValue: habitScheduleVersions.targetValue,
          targetUnit: habitScheduleVersions.targetUnit,
        })
        .from(habits)
        .innerJoin(categories, eq(habits.categoryId, categories.id))
        .leftJoin(habitScheduleVersions, eq(habits.id, habitScheduleVersions.habitId))
        .where(eq(habits.status, 'ACTIVE'))
        .all();

      // Today Habit Logs
      const todayLogs = await db
        .select()
        .from(habitLogs)
        .where(eq(habitLogs.logDate, logicalToday))
        .all();

      const habitsWithStatus = allHabits.map((h) => {
        const log = todayLogs.find((l) => l.habitId === h.id);
        const status = log ? log.status : 'UNLOGGED';
        return {
          ...h,
          currentValue: log?.value ?? 0,
          status,
          initialCompleted: status === 'COMPLETED',
        };
      });

      setActiveHabitsList(habitsWithStatus);
      const completedCount = habitsWithStatus.filter((h) => h.status === 'COMPLETED').length;
      setHabitsCompleted(completedCount);
      setHabitsTotal(habitsWithStatus.length);

      // Today Study Sessions
      const sessions = await db
        .select()
        .from(studySessions)
        .where(eq(studySessions.sessionDate, logicalToday))
        .all();

      const focusMins = sessions.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
      const questionsCount = sessions.reduce((acc, s) => acc + (s.questionsCompleted || 0), 0);
      setTodayFocusMinutes(focusMins);
      setTodayQuestions(questionsCount);

      // 7-day average focus
      const past7Dates: string[] = [];
      for (let i = 1; i <= 7; i++) {
        past7Dates.push(addCivilDays(logicalToday, -i));
      }
      const pastSessions = await db
        .select()
        .from(studySessions)
        .where(inArray(studySessions.sessionDate, past7Dates))
        .all();
      const pastTotal = pastSessions.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
      setSevenDayAvgFocusMinutes(Math.round(pastTotal / 7));

      // Streak computation (past 60 days)
      let streak = 0;
      const todayTotalActivity = completedCount + sessions.length;
      if (todayTotalActivity > 0) streak++;

      for (let i = 1; i <= 60; i++) {
        const pastDate = addCivilDays(logicalToday, -i);
        const pastHabitDone = await db
          .select({ count: sql<number>`count(*)` })
          .from(habitLogs)
          .where(and(eq(habitLogs.logDate, pastDate), sql`status IN ('COMPLETED', 'SKIPPED')`))
          .all();
        const pastSessionCount = await db
          .select({ count: sql<number>`count(*)` })
          .from(studySessions)
          .where(eq(studySessions.sessionDate, pastDate))
          .all();

        const dayActs = (pastHabitDone[0]?.count || 0) + (pastSessionCount[0]?.count || 0);
        if (dayActs > 0) {
          streak++;
        } else {
          break;
        }
      }
      setCurrentStreakDays(streak);

      // Gaps
      const gaps = await GapDetectorService.getPast7DaysGaps(logicalToday);
      setGapsList(gaps);

      // Today Tasks (standalone with scheduledDate = logicalToday or project tasks)
      const allTasks = await db
        .select({
          id: tasks.id,
          title: tasks.title,
          status: tasks.status,
          priority: tasks.priority,
          dueDate: tasks.dueDate,
          scheduledDate: tasks.scheduledDate,
          projectId: tasks.projectId,
        })
        .from(tasks)
        .all();

      const todayTasks = allTasks.filter(
        (t) =>
          t.status !== 'DONE' &&
          (t.scheduledDate === logicalToday || t.dueDate === logicalToday || (!t.projectId && !t.scheduledDate))
      );

      setTodayTasksList(
        todayTasks.map((t) => ({
          id: t.id,
          title: t.title,
          status: t.status as any,
          priority: t.priority as any,
          dueDate: t.dueDate,
          scheduledDate: t.scheduledDate,
        }))
      );
    } catch (err) {
      console.error('Failed to load today view data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="p-8 text-center text-text-muted text-xs animate-pulse">
        {t.common.loading}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Retroactive Gaps Banner */}
      <RetroactiveGapBanner
        gaps={gapsList}
        categories={categoriesList}
        calendarSystem={calendarSystem}
        onRefresh={loadData}
      />

      {/* 2. Continuity Strip */}
      <ContinuityStrip
        habitsCompleted={habitsCompleted}
        habitsTotal={habitsTotal}
        todayFocusMinutes={todayFocusMinutes}
        sevenDayAvgFocusMinutes={sevenDayAvgFocusMinutes}
        todayQuestions={todayQuestions}
        currentStreakDays={currentStreakDays}
      />

      {/* 3. Quick Launchpad */}
      <QuickLaunchpad onNavigate={onNavigate} />

      {/* 4. Tasks and Habits Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today Tasks Card */}
        <TodayTasksCard
          tasks={todayTasksList}
          todayCivilDate={todayDate}
          onRefresh={loadData}
        />

        {/* Today Habits Checklist Card */}
        <div className="bg-surface border border-border-subtle rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-text-main flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>{t.today.scheduledHabits}</span>
              </h3>
              <p className="text-xs text-text-muted mt-0.5">
                {t.today.subtitle}
              </p>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('habits')}
                className="text-xs text-accent hover:underline font-semibold"
              >
                {t.common.all}
              </button>
            )}
          </div>

          <div className="space-y-2">
            {activeHabitsList.length === 0 ? (
              <div className="text-center py-8 text-xs text-text-muted border border-dashed border-border-subtle rounded-xl space-y-2">
                <p>{t.today.noHabitsToday}</p>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('habits')}
                    className="inline-flex items-center gap-1 text-xs text-accent font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t.today.defineFirstHabit}</span>
                  </button>
                )}
              </div>
            ) : (
              activeHabitsList.map((habit) => (
                <HabitRow
                  key={habit.id}
                  id={habit.id}
                  name={habit.name}
                  categoryName={habit.categoryName}
                  colorHex={habit.colorHex}
                  streak={0}
                  habitType={habit.habitType}
                  targetValue={habit.targetValue}
                  targetUnit={habit.targetUnit}
                  currentValue={habit.currentValue}
                  initialCompleted={habit.initialCompleted}
                  status={habit.status}
                  onRefresh={loadData}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
