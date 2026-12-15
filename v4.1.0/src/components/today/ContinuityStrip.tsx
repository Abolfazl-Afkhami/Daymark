import {
  CheckCircle2,
  Clock,
  Flame,
  HelpCircle,
  ListChecks,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { formatDigits } from '@/domain/calendar/format-date';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

interface ContinuityStripProps {
  habitsCompleted: number;
  habitsTotal: number;
  todayFocusMinutes: number;
  sevenDayAvgFocusMinutes: number;
  todayQuestions: number;
  currentStreakDays: number;
  todayTasksCompleted: number;
  todayTasksTotal: number;
  overdueTasksCount: number;
}

export function ContinuityStrip({
  habitsCompleted,
  habitsTotal,
  todayFocusMinutes,
  sevenDayAvgFocusMinutes,
  todayQuestions,
  currentStreakDays,
  todayTasksCompleted,
  todayTasksTotal,
  overdueTasksCount,
}: ContinuityStripProps) {
  const { t, locale } = useI18n();

  const habitPercent = habitsTotal > 0 ? Math.round((habitsCompleted / habitsTotal) * 100) : 0;
  const taskPercent =
    todayTasksTotal > 0 ? Math.round((todayTasksCompleted / todayTasksTotal) * 100) : 0;
  const remainingTasks = Math.max(0, todayTasksTotal - todayTasksCompleted);

  const focusBenchmark = Math.max(45, sevenDayAvgFocusMinutes);
  const focusPercent = Math.min(100, Math.round((todayFocusMinutes / focusBenchmark) * 100));
  const focusDeltaMin = todayFocusMinutes - sevenDayAvgFocusMinutes;

  const focusHours = Math.floor(todayFocusMinutes / 60);
  const focusRemMin = todayFocusMinutes % 60;

  return (
    <section
      data-tour="today-continuity"
      className="grid grid-cols-2 lg:grid-cols-4 gap-3.5"
    >
      {/* 1. Today's Focus */}
      <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2 text-text-muted text-xs">
          <span className="font-semibold truncate">{t.today.focusTimeCard}</span>
          <span className="w-7 h-7 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
            <Clock className="w-3.5 h-3.5" />
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span className="text-2xl font-display font-extrabold text-text-main font-mono tabular-nums">
              {formatDigits(todayFocusMinutes, locale)}
            </span>
            <span className="text-xs text-text-muted">{t.common.minutes}</span>
            {focusHours > 0 && (
              <span className="hidden sm:inline text-[10px] font-mono text-text-muted tabular-nums">
                ({formatDigits(`${focusHours}h ${focusRemMin}m`, locale)})
              </span>
            )}
          </div>

          {sevenDayAvgFocusMinutes > 0 && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md font-mono text-[10px] font-bold tabular-nums shrink-0',
                focusDeltaMin >= 0
                  ? 'bg-emerald-500/12 text-emerald-500'
                  : 'bg-elevated text-text-muted'
              )}
              dir="ltr"
            >
              {focusDeltaMin >= 0 ? (
                <TrendingUp className="w-3 h-3" />
              ) : (
                <TrendingDown className="w-3 h-3" />
              )}
              {focusDeltaMin >= 0 ? '+' : ''}
              {formatDigits(focusDeltaMin, locale)}m
            </span>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="h-1.5 w-full bg-elevated rounded-full overflow-hidden">
            <div
              className="h-full bg-accent rounded-full transition-all duration-300"
              style={{ width: `${focusPercent}%` }}
            />
          </div>
          <div className="text-[11px] text-text-muted font-mono tabular-nums truncate">
            {t.today.sevenDayAvg}: {formatDigits(sevenDayAvgFocusMinutes, locale)}{' '}
            {t.common.minutes}
          </div>
        </div>
      </div>

      {/* 2. Today's Habits */}
      <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2 text-text-muted text-xs">
          <span className="font-semibold truncate">{t.today.habitsProgressCard}</span>
          <span className="w-7 h-7 rounded-xl bg-status-complete/15 text-status-complete flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <div className="text-2xl font-display font-extrabold text-text-main font-mono tabular-nums">
            {formatDigits(`${habitsCompleted}/${habitsTotal}`, locale)}
          </div>
          <span className="px-2 py-0.5 rounded-md bg-status-complete/12 text-status-complete text-[11px] font-mono font-bold tabular-nums">
            {formatDigits(`${habitPercent}%`, locale)}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="h-1.5 w-full bg-elevated rounded-full overflow-hidden">
            <div
              className="h-full bg-status-complete rounded-full transition-all duration-300"
              style={{ width: `${habitPercent}%` }}
            />
          </div>
          <div className="text-[11px] text-text-muted truncate">
            {habitsTotal > 0
              ? `${formatDigits(Math.max(0, habitsTotal - habitsCompleted), locale)} ${t.today.pendingHabitsTab}`
              : t.today.noHabitsToday}
          </div>
        </div>
      </div>

      {/* 3. Today's Tasks */}
      <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2 text-text-muted text-xs">
          <span className="font-semibold truncate">{t.today.tasksDoneRatio}</span>
          <span className="w-7 h-7 rounded-xl bg-purple-500/12 text-purple-500 flex items-center justify-center shrink-0">
            <ListChecks className="w-3.5 h-3.5" />
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <div className="text-2xl font-display font-extrabold text-text-main font-mono tabular-nums">
            {formatDigits(`${todayTasksCompleted}/${todayTasksTotal}`, locale)}
          </div>
          {overdueTasksCount > 0 ? (
            <span className="px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-500 text-[10px] font-bold shrink-0">
              {t.today.overdueTasksBadge.replace('{n}', formatDigits(overdueTasksCount, locale))}
            </span>
          ) : (
            <span className="text-[11px] font-mono font-bold text-purple-500 tabular-nums">
              {formatDigits(`${taskPercent}%`, locale)}
            </span>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="h-1.5 w-full bg-elevated rounded-full overflow-hidden">
            <div
              className="h-full bg-purple-500 rounded-full transition-all duration-300"
              style={{ width: `${taskPercent}%` }}
            />
          </div>
          <div className="text-[11px] text-text-muted truncate">
            {t.today.remainingTasks.replace('{n}', formatDigits(remainingTasks, locale))}
          </div>
        </div>
      </div>

      {/* 4. Continuity Streak & Practice Questions */}
      <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2 text-text-muted text-xs">
          <span className="font-semibold truncate">{t.common.streak}</span>
          <span className="w-7 h-7 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
            <Flame className="w-3.5 h-3.5" />
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-display font-extrabold text-text-main font-mono tabular-nums">
              {formatDigits(currentStreakDays, locale)}
            </span>
            <span className="text-xs text-text-muted">{t.common.days}</span>
          </div>

          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/12 text-emerald-500 text-[11px] font-mono font-bold tabular-nums shrink-0">
            <HelpCircle className="w-3 h-3" />
            {formatDigits(todayQuestions, locale)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-text-muted pt-1 border-t border-border-subtle/70">
          <span className="text-amber-500 font-semibold truncate">
            {t.habits.currentStreakLabel}
          </span>
          <span className="truncate">{t.today.readyToLog}</span>
        </div>
      </div>
    </section>
  );
}
