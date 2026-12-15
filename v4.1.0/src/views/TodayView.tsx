import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Clock,
  HelpCircle,
  Pause,
  Play,
  Plus,
  Sparkles,
  Target,
  Timer,
} from 'lucide-react';
import { dashboardService } from '@/application/services/dashboard-service';
import type { TodayDashboardData, TodaySessionItem } from '@/application/services/dashboard-service';
import { formatClockText } from '@/domain/sessions/timer-engine';
import {
  formatDateBySystem,
  formatDigits,
  getWeekdayShortNames,
} from '@/domain/calendar/format-date';
import type { CalendarSystem } from '@/domain/calendar/format-date';
import { getDayOfWeek } from '@/domain/calendar/civil-date';
import { useApp } from '@/application/stores/AppContext';
import { useFocusTimer } from '@/application/stores/FocusTimerContext';
import { useToast } from '@/application/stores/ToastContext';
import { useI18n } from '@/i18n';
import { ContinuityStrip } from '@/components/today/ContinuityStrip';
import { RetroactiveGapBanner } from '@/components/today/RetroactiveGapBanner';
import { TodayTasksCard } from '@/components/today/TodayTasksCard';
import { HabitCheckItem } from '@/components/habits/HabitCheckItem';
import { cn } from '@/lib/cn';

const QUICK_FOCUS_PRESETS = [25, 45, 60, 90] as const;

function resolveGreeting(
  hour: number,
  t: ReturnType<typeof useI18n>['t']
): string {
  if (hour >= 5 && hour < 12) return t.today.greetingMorning;
  if (hour >= 12 && hour < 17) return t.today.greetingAfternoon;
  if (hour >= 17 && hour < 22) return t.today.greetingEvening;
  return t.today.greetingNight;
}

export function TodayView() {
  const { preferences, logicalToday, navigate, dataRevision, bumpDataRevision } = useApp();
  const {
    isRunning,
    status: timerStatus,
    elapsedSeconds,
    displaySeconds,
    progressPercent,
    start,
    pause,
    startQuickTimer,
  } = useFocusTimer();
  const { t, locale } = useI18n();
  const toast = useToast();

  const [data, setData] = useState<TodayDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [habitFilter, setHabitFilter] = useState<'all' | 'pending'>('all');
  const [selectedPulseDate, setSelectedPulseDate] = useState<string | null>(null);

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

  const calSystem = preferences.calendarSystem as CalendarSystem;
  const formattedToday = useMemo(
    () =>
      formatDateBySystem(logicalToday, calSystem, locale, preferences.hijriOffset, 'full'),
    [logicalToday, calSystem, locale, preferences.hijriOffset]
  );

  const greeting = useMemo(() => resolveGreeting(new Date().getHours(), t), [t]);
  const weekdayShort = useMemo(() => getWeekdayShortNames(locale), [locale]);

  const scheduledToday = useMemo(
    () => data?.activeHabits.filter((h) => h.isScheduledToday) ?? [],
    [data]
  );

  const visibleHabits = useMemo(() => {
    if (habitFilter === 'pending') {
      return scheduledToday.filter(
        (h) => h.todayStatus !== 'COMPLETED' && h.todayStatus !== 'SKIPPED'
      );
    }
    return scheduledToday;
  }, [scheduledToday, habitFilter]);

  const timerActive = isRunning || elapsedSeconds > 0;
  const timerClock = formatClockText(displaySeconds);

  const sessionTypeLabel = (type: TodaySessionItem['sessionType']): string => {
    switch (type) {
      case 'PRACTICE_QUESTIONS':
        return t.focus.typePractice;
      case 'ERROR_REVIEW':
        return t.focus.typeErrorReview;
      case 'CODING':
        return t.focus.typeCoding;
      case 'RESEARCH':
        return t.focus.typeResearch;
      case 'MOCK_EXAM':
        return t.focus.typeMockExam;
      default:
        return t.focus.typeStudy;
    }
  };

  const paceLabel = (pace: NonNullable<TodayDashboardData['activeGoals'][number]['paceStatus']>) => {
    if (pace === 'AHEAD') return { cls: 'bg-emerald-500/12 text-emerald-500', label: t.goals.paceAhead };
    if (pace === 'ON_TRACK') return { cls: 'bg-blue-500/12 text-blue-500', label: t.goals.paceOnTrack };
    if (pace === 'BEHIND') return { cls: 'bg-amber-500/15 text-amber-500', label: t.goals.paceBehind };
    return { cls: 'bg-rose-500/15 text-rose-500', label: t.goals.paceOverdue };
  };

  const handleLaunchPreset = (minutes: number) => {
    startQuickTimer(minutes);
    navigate('focus');
  };

  // Momentum mini ring geometry
  const score = data?.dailyMomentumScore ?? 0;
  const ringR = 20;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - Math.min(1, Math.max(0, score / 100)));

  const maxPulseFocus = useMemo(() => {
    if (!data) return 60;
    return Math.max(30, ...data.weeklyPulse.map((p) => p.focusMinutes));
  }, [data]);

  const activePulsePoint = useMemo(() => {
    if (!data || data.weeklyPulse.length === 0) return null;
    if (selectedPulseDate) {
      return (
        data.weeklyPulse.find((p) => p.civilDate === selectedPulseDate) ??
        data.weeklyPulse[data.weeklyPulse.length - 1]!
      );
    }
    return data.weeklyPulse[data.weeklyPulse.length - 1]!;
  }, [data, selectedPulseDate]);

  return (
    <div className="space-y-5 pb-8" data-testid="today-dashboard">
      {/* Hero Top Strip */}
      <section className="bg-surface border border-border-subtle rounded-2xl p-4 sm:p-5 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-accent-soft text-accent text-[11px] font-bold">
              {greeting}
            </span>
            <span className="text-xs text-text-muted font-medium truncate">{formattedToday}</span>
          </div>
          <h2 className="font-display text-2xl font-extrabold text-text-main tracking-tight">
            {t.today.title}
          </h2>
          <p className="text-xs text-text-muted">{t.today.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {/* Daily Momentum Score Ring */}
          {data && (
            <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-canvas border border-border-subtle">
              <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 48 48">
                  <circle
                    cx="24"
                    cy="24"
                    r={ringR}
                    fill="none"
                    stroke="var(--border-strong)"
                    strokeOpacity={0.35}
                    strokeWidth="4.5"
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r={ringR}
                    fill="none"
                    stroke={score >= 80 ? 'var(--status-complete)' : 'var(--accent-primary)'}
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray={ringC}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <span className="absolute text-[11px] font-mono font-extrabold text-text-main tabular-nums">
                  {formatDigits(`${score}%`, locale)}
                </span>
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-text-main">{t.today.dailyMomentum}</div>
                <div className="text-[10px] text-text-muted font-mono tabular-nums">
                  {formatDigits(data.todayFocusMinutes, locale)} {t.common.minutes} ·{' '}
                  {formatDigits(`${data.habitsCompleted}/${data.habitsTotal}`, locale)}
                </div>
              </div>
            </div>
          )}

          {/* Primary Focus Action */}
          <button
            type="button"
            onClick={() => navigate('focus')}
            className="inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-sm transition-all active:scale-[0.98]"
          >
            <Timer className="w-4 h-4" />
            <span>
              {timerActive
                ? `${t.today.liveFocusActive} · ${formatDigits(timerClock, locale)}`
                : t.today.quickFocus}
            </span>
          </button>
        </div>
      </section>

      {loading && !data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-surface border border-border-subtle animate-pulse"
            />
          ))}
        </div>
      ) : data ? (
        <>
          {/* 4-Card KPI Strip */}
          <ContinuityStrip
            habitsCompleted={data.habitsCompleted}
            habitsTotal={data.habitsTotal}
            todayFocusMinutes={data.todayFocusMinutes}
            sevenDayAvgFocusMinutes={data.sevenDayAvgFocusMinutes}
            todayQuestions={data.todayQuestions}
            currentStreakDays={data.currentStreakDays}
            todayTasksCompleted={data.todayTasksCompleted}
            todayTasksTotal={data.todayTasksTotal}
            overdueTasksCount={data.overdueTasksCount}
          />

          {/* Retroactive Past-7-Days Gap Recovery */}
          <RetroactiveGapBanner
            gaps={data.gaps}
            categories={data.categories}
            onRefresh={handleRefresh}
          />

          {/* Main Full-Width 12-Column Bento Workspace */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Primary 8 Columns: Habits + Tasks + 7-Day Pulse + Today's Focus Sessions */}
            <div className="xl:col-span-8 space-y-5">
              {/* Row 1: Habits & Tasks side-by-side on wide/fullscreen screens */}
              <div className="grid grid-cols-1 2xl:grid-cols-2 gap-5 items-start">
                {/* Today's Scheduled Habits Card */}
                <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-status-complete" />
                      <span>{t.today.scheduledHabits}</span>
                      <span className="px-2 py-0.5 rounded-lg bg-elevated text-[11px] font-mono font-bold text-text-muted tabular-nums">
                        {formatDigits(`${data.habitsCompleted}/${data.habitsTotal}`, locale)}
                      </span>
                    </h3>

                    <div className="flex items-center gap-2">
                      <div className="inline-flex items-center p-0.5 rounded-lg bg-elevated border border-border-subtle text-[10px] font-bold">
                        <button
                          type="button"
                          onClick={() => setHabitFilter('all')}
                          className={cn(
                            'px-2 py-1 rounded-md transition-colors',
                            habitFilter === 'all'
                              ? 'bg-accent text-white'
                              : 'text-text-muted hover:text-text-main'
                          )}
                        >
                          {t.today.allHabitsTab}
                        </button>
                        <button
                          type="button"
                          onClick={() => setHabitFilter('pending')}
                          className={cn(
                            'px-2 py-1 rounded-md transition-colors',
                            habitFilter === 'pending'
                              ? 'bg-accent text-white'
                              : 'text-text-muted hover:text-text-main'
                          )}
                        >
                          {t.today.pendingHabitsTab}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => navigate('habits')}
                        className="text-xs font-semibold text-accent hover:underline inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{t.habits.newHabit}</span>
                      </button>
                    </div>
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
                  ) : visibleHabits.length === 0 ? (
                    <div className="py-8 text-center space-y-2 border border-dashed border-status-complete/30 bg-status-complete/5 rounded-xl">
                      <CheckCircle2 className="w-6 h-6 text-status-complete mx-auto" />
                      <p className="text-xs font-semibold text-status-complete">
                        {t.today.allHabitsLogged}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-[380px] overflow-y-auto pe-0.5">
                      {visibleHabits.map((habit) => (
                        <HabitCheckItem key={habit.id} habit={habit} onRefresh={handleRefresh} />
                      ))}
                    </div>
                  )}
                </section>

                {/* Today's Tasks Card */}
                <TodayTasksCard tasks={data.todayTasks} onRefresh={handleRefresh} />
              </div>

              {/* Row 2: 7-Day Weekly Pulse + Today's Focus Sessions */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* 7-Day Momentum Strip */}
                <section className="lg:col-span-5 bg-surface border border-border-subtle rounded-2xl p-5 shadow-card flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-accent" />
                      <span>{t.today.weeklyPulseTitle}</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => navigate('analytics')}
                      className="text-[11px] font-bold text-accent hover:underline inline-flex items-center gap-0.5"
                    >
                      <span>{t.nav.analytics}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Interactive 7-Bar Mini Chart */}
                  <div className="grid grid-cols-7 gap-2 items-end h-36 pt-2" dir="ltr">
                    {data.weeklyPulse.map((pt) => {
                      const heightPct =
                        pt.focusMinutes > 0
                          ? Math.max(12, Math.round((pt.focusMinutes / maxPulseFocus) * 100))
                          : 6;
                      const dow = getDayOfWeek(pt.civilDate);
                      const isSelected = activePulsePoint?.civilDate === pt.civilDate;
                      const habitRatio =
                        pt.habitsTotal > 0 ? pt.habitsCompleted / pt.habitsTotal : 0;

                      return (
                        <button
                          key={pt.civilDate}
                          type="button"
                          onMouseEnter={() => setSelectedPulseDate(pt.civilDate)}
                          onClick={() => setSelectedPulseDate(pt.civilDate)}
                          className="flex flex-col items-center justify-end gap-1.5 h-full group focus:outline-none"
                        >
                          <div className="w-full flex-1 flex items-end justify-center">
                            <div
                              className={cn(
                                'w-full max-w-[26px] rounded-t-lg transition-all duration-200',
                                pt.isToday
                                  ? 'bg-accent shadow-xs'
                                  : pt.focusMinutes > 0
                                  ? 'bg-accent/45 group-hover:bg-accent/80'
                                  : 'bg-elevated',
                                isSelected && 'ring-2 ring-accent/50'
                              )}
                              style={{ height: `${heightPct}%` }}
                            />
                          </div>
                          <span
                            className={cn(
                              'w-1.5 h-1.5 rounded-full',
                              pt.habitsTotal === 0
                                ? 'bg-border-subtle'
                                : habitRatio >= 0.8
                                ? 'bg-status-complete'
                                : habitRatio > 0
                                ? 'bg-status-partial'
                                : 'bg-border-strong'
                            )}
                          />
                          <span
                            className={cn(
                              'text-[10px] font-bold',
                              pt.isToday ? 'text-accent' : 'text-text-muted'
                            )}
                          >
                            {weekdayShort[dow]}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Inspected Day Mini Footer */}
                  {activePulsePoint && (
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-canvas border border-border-subtle text-[11px]">
                      <span className="font-semibold text-text-main truncate">
                        {formatDateBySystem(
                          activePulsePoint.civilDate,
                          calSystem,
                          locale,
                          preferences.hijriOffset,
                          'medium'
                        )}
                      </span>
                      <span className="font-mono tabular-nums text-text-muted shrink-0">
                        <strong className="text-accent">
                          {formatDigits(activePulsePoint.focusMinutes, locale)}m
                        </strong>{' '}
                        · {formatDigits(`${activePulsePoint.habitsCompleted}/${activePulsePoint.habitsTotal}`, locale)}
                      </span>
                    </div>
                  )}
                </section>

                {/* Today's Focus Sessions Timeline */}
                <section className="lg:col-span-7 bg-surface border border-border-subtle rounded-2xl p-5 shadow-card flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
                      <Clock className="w-4 h-4 text-accent" />
                      <span>{t.today.todaySessionsTitle}</span>
                    </h3>
                    <span className="text-[11px] font-mono font-bold text-accent tabular-nums">
                      {formatDigits(data.todayFocusMinutes, locale)} {t.common.minutes}
                    </span>
                  </div>

                  {/* Category Share Bar (when sessions exist today) */}
                  {data.todayCategoryFocus.length > 0 && (
                    <div className="space-y-2">
                      <div className="h-2.5 w-full bg-elevated rounded-full overflow-hidden flex gap-0.5">
                        {data.todayCategoryFocus.map((cat) => (
                          <div
                            key={cat.id}
                            style={{
                              width: `${Math.max(5, cat.sharePct)}%`,
                              backgroundColor: cat.color,
                            }}
                            title={`${t(`category.${cat.id}`, cat.name)}: ${cat.minutes}m`}
                            className="h-full first:rounded-s-full last:rounded-e-full"
                          />
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-text-muted">
                        {data.todayCategoryFocus.map((cat) => (
                          <span key={cat.id} className="inline-flex items-center gap-1.5">
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: cat.color }}
                            />
                            <span className="font-medium text-text-main">
                              {t(`category.${cat.id}`, cat.name)}
                            </span>
                            <span className="font-mono tabular-nums">
                              {formatDigits(cat.minutes, locale)}m
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {data.todaySessions.length === 0 ? (
                    <div className="flex-1 py-7 text-center space-y-3 border border-dashed border-border-subtle rounded-xl flex flex-col items-center justify-center">
                      <Clock className="w-6 h-6 text-text-muted opacity-60" />
                      <p className="text-xs text-text-muted">{t.today.noSessionsToday}</p>
                      <button
                        type="button"
                        onClick={() => handleLaunchPreset(25)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent-soft text-accent hover:bg-accent hover:text-white text-xs font-bold transition-colors"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>{t.today.startFirstSession}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[220px] overflow-y-auto pe-0.5">
                      {data.todaySessions.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-canvas border border-border-subtle"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: s.categoryColor }}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-text-main truncate">
                                  {t(`category.${s.categoryId}`, s.categoryName)}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-elevated text-[10px] font-semibold text-text-muted shrink-0">
                                  {sessionTypeLabel(s.sessionType)}
                                </span>
                              </div>
                              {s.notes && (
                                <p className="text-[11px] text-text-muted truncate mt-0.5">
                                  {s.notes}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 font-mono text-[11px] tabular-nums shrink-0">
                            <span className="px-2 py-0.5 rounded-lg bg-accent-soft text-accent font-bold">
                              {formatDigits(s.durationMinutes, locale)}m
                            </span>
                            {s.questionsCompleted > 0 && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg bg-elevated text-text-main font-semibold">
                                <HelpCircle className="w-3 h-3 text-emerald-500" />
                                {formatDigits(s.questionsCompleted, locale)}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>

            {/* Secondary Side Rail (4 Columns): Quick Focus, Due Reviews, Active Goals, Quick Shortcuts */}
            <aside className="xl:col-span-4 space-y-5">
              {/* 1. Live Timer / 1-Click Focus Launcher */}
              <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
                    <Timer className="w-4 h-4 text-accent" />
                    <span>
                      {timerActive ? t.today.liveFocusActive : t.today.quickFocusLauncher}
                    </span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => navigate('focus')}
                    className="text-[11px] font-bold text-accent hover:underline inline-flex items-center gap-0.5"
                  >
                    <span>{t.today.openFocusTimer}</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>

                {timerActive ? (
                  <div className="rounded-xl bg-accent-soft/50 border border-accent/25 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-2xl font-display font-extrabold font-mono tabular-nums text-text-main"
                        dir="ltr"
                      >
                        {formatDigits(timerClock, locale)}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-accent text-white text-[11px] font-mono font-bold tabular-nums">
                        {formatDigits(`${progressPercent}%`, locale)}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-surface rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent rounded-full transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={isRunning ? pause : start}
                        className={cn(
                          'flex-1 h-9 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors',
                          isRunning
                            ? 'bg-status-partial hover:opacity-90'
                            : 'bg-accent hover:bg-accent-hover'
                        )}
                      >
                        {isRunning ? (
                          <>
                            <Pause className="w-3.5 h-3.5 fill-current" />
                            <span>{t.focus.pauseFocus}</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>
                              {timerStatus === 'paused'
                                ? t.focus.resumeFocus
                                : t.focus.startFocus}
                            </span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('focus')}
                        className="h-9 px-3.5 rounded-xl bg-surface border border-border-subtle hover:border-accent text-xs font-bold text-text-main transition-colors"
                      >
                        {t.today.openFocusTimer}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {QUICK_FOCUS_PRESETS.map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => handleLaunchPreset(mins)}
                        className="group flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-canvas border border-border-subtle hover:border-accent hover:bg-accent-soft/40 transition-all text-start"
                      >
                        <div>
                          <div className="font-mono font-extrabold text-sm text-text-main tabular-nums">
                            {formatDigits(mins, locale)} {t.common.minutes}
                          </div>
                          <div className="text-[10px] text-text-muted">
                            {t.today.quickFocus}
                          </div>
                        </div>
                        <span className="w-7 h-7 rounded-lg bg-accent-soft text-accent group-hover:bg-accent group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                          <Play className="w-3.5 h-3.5 fill-current" />
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* 2. Today's Spaced Reviews (SM-2) */}
              <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
                    <BookMarked className="w-4 h-4 text-accent" />
                    <span>{t.today.sm2DueTitle}</span>
                  </h3>
                  <span
                    className={cn(
                      'px-2 py-0.5 rounded-full text-[11px] font-mono font-bold tabular-nums',
                      data.dueReviewsCount > 0
                        ? 'bg-accent text-white'
                        : 'bg-status-complete/15 text-status-complete'
                    )}
                  >
                    {formatDigits(data.dueReviewsCount, locale)}
                  </span>
                </div>

                {data.dueReviewsCount === 0 ? (
                  <div className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-status-complete/8 border border-status-complete/25 text-xs text-status-complete font-semibold">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>{t.today.allReviewsDone}</span>
                  </div>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      {data.dueReviewsPreview.slice(0, 4).map((card) => (
                        <div
                          key={card.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-canvas border border-border-subtle text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: card.categoryColor }}
                            />
                            <span className="font-medium text-text-main truncate">{card.title}</span>
                          </div>
                          <span className="text-[10px] font-mono text-text-muted shrink-0">
                            {formatDigits(card.intervalDays, locale)}d
                          </span>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('vault', { vaultTab: 'reviews' })}
                      className="w-full h-9 rounded-xl bg-accent-soft text-accent hover:bg-accent hover:text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                    >
                      <span>{t.today.startReviewsBtn}</span>
                      <span className="font-mono text-[11px]">
                        ({formatDigits(data.dueReviewsCount, locale)})
                      </span>
                    </button>
                  </>
                )}
              </section>

              {/* 3. Active Goals Progress */}
              <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
                    <Target className="w-4 h-4 text-rose-500" />
                    <span>{t.today.activeGoalsTitle}</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => navigate('goals')}
                    className="text-[11px] font-bold text-accent hover:underline inline-flex items-center gap-0.5"
                  >
                    <span>{t.today.viewAllGoals}</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>

                {data.activeGoals.length === 0 ? (
                  <div className="py-5 text-center space-y-2 border border-dashed border-border-subtle rounded-xl">
                    <p className="text-xs text-text-muted">{t.goals.noGoalsYet}</p>
                    <button
                      type="button"
                      onClick={() => navigate('goals')}
                      className="px-3 py-1.5 rounded-lg bg-accent-soft text-accent hover:bg-accent hover:text-white text-[11px] font-bold transition-colors"
                    >
                      {t.goals.newGoal}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {data.activeGoals.map((goal) => {
                      const pace = goal.paceStatus ? paceLabel(goal.paceStatus) : null;
                      return (
                        <div
                          key={goal.id}
                          className="p-3 rounded-xl bg-canvas border border-border-subtle space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: goal.categoryColor }}
                              />
                              <span className="text-xs font-bold text-text-main truncate">
                                {goal.title}
                              </span>
                            </div>
                            {pace && (
                              <span
                                className={cn(
                                  'px-1.5 py-0.5 rounded-md text-[10px] font-bold shrink-0',
                                  pace.cls
                                )}
                              >
                                {pace.label}
                              </span>
                            )}
                          </div>

                          <div className="h-1.5 w-full bg-elevated rounded-full overflow-hidden">
                            <div
                              className="h-full bg-accent rounded-full transition-all duration-300"
                              style={{ width: `${goal.progressPercent}%` }}
                            />
                          </div>

                          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-text-muted">
                            <span>
                              {formatDigits(goal.currentValue, locale)} /{' '}
                              {formatDigits(goal.targetValue, locale)} {goal.unit}
                            </span>
                            <span className="font-bold text-accent">
                              {formatDigits(`${goal.progressPercent}%`, locale)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* 4. Compact Quick Actions 2x2 Grid */}
              <section className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card space-y-3">
                <h3 className="font-display font-bold text-xs text-text-muted px-0.5">
                  {t.today.quickActionsTitle}
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('vault', { vaultTab: 'practice' })}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-canvas border border-border-subtle hover:border-emerald-500/40 text-start transition-colors"
                  >
                    <span className="p-1.5 rounded-lg bg-emerald-500/12 text-emerald-500 shrink-0">
                      <CheckSquare className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-xs font-bold text-text-main truncate">
                      {t.today.quickPractice}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('vault', { vaultTab: 'exams' })}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-canvas border border-border-subtle hover:border-amber-500/40 text-start transition-colors"
                  >
                    <span className="p-1.5 rounded-lg bg-amber-500/12 text-amber-500 shrink-0">
                      <Award className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-xs font-bold text-text-main truncate">
                      {t.today.quickExam}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('vault', { vaultTab: 'vault' })}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-canvas border border-border-subtle hover:border-purple-500/40 text-start transition-colors"
                  >
                    <span className="p-1.5 rounded-lg bg-purple-500/12 text-purple-500 shrink-0">
                      <BookOpen className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-xs font-bold text-text-main truncate">
                      {t.today.quickNote}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('analytics')}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-canvas border border-border-subtle hover:border-accent/40 text-start transition-colors"
                  >
                    <span className="p-1.5 rounded-lg bg-accent-soft text-accent shrink-0">
                      <BarChart3 className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-xs font-bold text-text-main truncate">
                      {t.nav.analytics}
                    </span>
                  </button>
                </div>
              </section>
            </aside>
          </div>
        </>
      ) : null}
    </div>
  );
}
