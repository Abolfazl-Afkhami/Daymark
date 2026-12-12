import { BookMarked, CheckCircle2, Clock, Flame, HelpCircle } from 'lucide-react';
import { formatDigits } from '@/domain/calendar/format-date';
import { useI18n } from '@/i18n';
import { useApp } from '@/application/stores/AppContext';

interface ContinuityStripProps {
  habitsCompleted: number;
  habitsTotal: number;
  todayFocusMinutes: number;
  sevenDayAvgFocusMinutes: number;
  todayQuestions: number;
  currentStreakDays: number;
  dueReviewsCount: number;
}

export function ContinuityStrip({
  habitsCompleted,
  habitsTotal,
  todayFocusMinutes,
  sevenDayAvgFocusMinutes,
  todayQuestions,
  currentStreakDays,
  dueReviewsCount,
}: ContinuityStripProps) {
  const { t, locale } = useI18n();
  const { navigate } = useApp();

  const habitPercent = habitsTotal > 0 ? Math.round((habitsCompleted / habitsTotal) * 100) : 0;

  return (
    <section data-tour="today-continuity" className="space-y-3">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Habits Progress */}
        <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 text-text-muted text-xs mb-2">
            <span className="font-semibold truncate">{t.today.habitsProgressCard}</span>
            <CheckCircle2 className="w-4 h-4 text-status-complete shrink-0" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-2xl font-display font-extrabold text-text-main font-mono tabular-nums">
              {formatDigits(`${habitsCompleted}/${habitsTotal}`, locale)}
            </div>
            <span className="text-xs font-mono font-bold text-status-complete tabular-nums">
              {formatDigits(`${habitPercent}%`, locale)}
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full bg-elevated rounded-full overflow-hidden">
            <div
              className="h-full bg-status-complete rounded-full transition-all duration-300"
              style={{ width: `${habitPercent}%` }}
            />
          </div>
        </div>

        {/* Net Focus Time */}
        <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 text-text-muted text-xs mb-2">
            <span className="font-semibold truncate">{t.today.focusTimeCard}</span>
            <Clock className="w-4 h-4 text-accent shrink-0" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-display font-extrabold text-text-main font-mono tabular-nums">
              {formatDigits(todayFocusMinutes, locale)}
            </span>
            <span className="text-xs text-text-muted">{t.common.minutes}</span>
          </div>
          <div className="mt-2 text-[11px] text-text-muted font-mono tabular-nums truncate">
            {t.today.sevenDayAvg}: {formatDigits(sevenDayAvgFocusMinutes, locale)} {t.common.minutes}
          </div>
        </div>

        {/* Questions Solved */}
        <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 text-text-muted text-xs mb-2">
            <span className="font-semibold truncate">{t.common.questions}</span>
            <HelpCircle className="w-4 h-4 text-emerald-500 shrink-0" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-display font-extrabold text-text-main font-mono tabular-nums">
              {formatDigits(todayQuestions, locale)}
            </span>
            <span className="text-xs text-text-muted">{t.common.questions}</span>
          </div>
          <div className="mt-2 text-[11px] text-text-muted truncate">{t.today.readyToLog}</div>
        </div>

        {/* Active Continuity Streak */}
        <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 text-text-muted text-xs mb-2">
            <span className="font-semibold truncate">{t.common.streak}</span>
            <Flame className="w-4 h-4 text-amber-500 shrink-0" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-display font-extrabold text-text-main font-mono tabular-nums">
              {formatDigits(currentStreakDays, locale)}
            </span>
            <span className="text-xs text-text-muted">{t.common.days}</span>
          </div>
          <div className="mt-2 text-[11px] text-amber-500 font-semibold truncate">
            {t.habits.currentStreakLabel}
          </div>
        </div>
      </div>

      {/* SM-2 Due Reviews Banner */}
      {dueReviewsCount > 0 && (
        <button
          type="button"
          onClick={() => navigate('vault', { vaultTab: 'reviews' })}
          className="w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-accent-soft/80 border border-accent/25 hover:bg-accent-soft transition-colors text-start"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <BookMarked className="w-4 h-4 text-accent shrink-0" />
            <span className="text-xs font-bold text-text-main truncate">{t.today.sm2DueTitle}</span>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-accent text-white text-[11px] font-mono font-bold tabular-nums shrink-0">
            {t.today.reviewsWaiting.replace('{n}', formatDigits(dueReviewsCount, locale))}
          </span>
        </button>
      )}
    </section>
  );
}
