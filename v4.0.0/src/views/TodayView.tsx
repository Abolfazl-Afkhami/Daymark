import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Plus } from 'lucide-react';
import { dashboardService } from '@/application/services/dashboard-service';
import type { TodayDashboardData } from '@/application/services/dashboard-service';
import { useApp } from '@/application/stores/AppContext';
import { useToast } from '@/application/stores/ToastContext';
import { useI18n } from '@/i18n';
import { ContinuityStrip } from '@/components/today/ContinuityStrip';
import { QuickLaunchpad } from '@/components/today/QuickLaunchpad';
import { RetroactiveGapBanner } from '@/components/today/RetroactiveGapBanner';
import { TodayTasksCard } from '@/components/today/TodayTasksCard';
import { HabitCheckItem } from '@/components/habits/HabitCheckItem';

export function TodayView() {
  const { navigate, dataRevision, bumpDataRevision } = useApp();
  const { t } = useI18n();
  const toast = useToast();

  const [data, setData] = useState<TodayDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const snapshot = await dashboardService.loadTodayDashboard();
      setData(snapshot);
    } catch (err) {
      toast.error(err);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadData();
  }, [loadData, dataRevision]);

  const handleRefresh = useCallback(() => {
    bumpDataRevision();
  }, [bumpDataRevision]);

  const scheduledToday = data?.activeHabits.filter((h) => h.isScheduledToday) ?? [];

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h2 className="font-display text-2xl font-extrabold text-text-main tracking-tight">
          {t.today.title}
        </h2>
        <p className="text-xs text-text-muted mt-1">{t.today.subtitle}</p>
      </div>

      {loading && !data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-surface border border-border-subtle animate-pulse" />
          ))}
        </div>
      ) : data ? (
        <>
          <ContinuityStrip
            habitsCompleted={data.habitsCompleted}
            habitsTotal={data.habitsTotal}
            todayFocusMinutes={data.todayFocusMinutes}
            sevenDayAvgFocusMinutes={data.sevenDayAvgFocusMinutes}
            todayQuestions={data.todayQuestions}
            currentStreakDays={data.currentStreakDays}
            dueReviewsCount={data.dueReviewsCount}
          />

          <QuickLaunchpad />

          <RetroactiveGapBanner
            gaps={data.gaps}
            categories={data.categories}
            onRefresh={handleRefresh}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Scheduled Habits for Today */}
            <div className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-status-complete" />
                  <span>{t.today.scheduledHabits}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => navigate('habits')}
                  className="text-xs font-semibold text-accent hover:underline flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.habits.newHabit}</span>
                </button>
              </div>

              {scheduledToday.length === 0 ? (
                <div className="py-8 text-center space-y-3 border border-dashed border-border-subtle rounded-xl">
                  <p className="text-xs text-text-muted">{t.today.noHabitsToday}</p>
                  <button
                    type="button"
                    onClick={() => navigate('habits')}
                    className="px-4 py-2 rounded-xl bg-accent-soft text-accent hover:bg-accent hover:text-white text-xs font-bold transition-colors"
                  >
                    {t.today.defineFirstHabit}
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {scheduledToday.map((habit) => (
                    <HabitCheckItem key={habit.id} habit={habit} onRefresh={handleRefresh} />
                  ))}
                </div>
              )}
            </div>

            {/* Today's Tasks */}
            <TodayTasksCard tasks={data.todayTasks} onRefresh={handleRefresh} />
          </div>
        </>
      ) : null}
    </div>
  );
}
