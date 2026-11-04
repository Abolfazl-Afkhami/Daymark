// src/components/today/ContinuityStrip.tsx
import React from 'react';
import { CheckCircle2, Clock, Flame, TrendingUp } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

interface Props {
  habitsCompleted: number;
  habitsTotal: number;
  todayFocusMinutes: number;
  sevenDayAvgFocusMinutes: number;
  todayQuestions: number;
  currentStreakDays: number;
}

export function ContinuityStrip({
  habitsCompleted,
  habitsTotal,
  todayFocusMinutes,
  sevenDayAvgFocusMinutes,
  todayQuestions,
  currentStreakDays,
}: Props) {
  const { t } = useI18n();

  const habitPercent =
    habitsTotal > 0 ? Math.round((habitsCompleted / habitsTotal) * 100) : 0;

  const todayHours = Math.floor(todayFocusMinutes / 60);
  const todayMins = todayFocusMinutes % 60;

  const avgHours = (sevenDayAvgFocusMinutes / 60).toFixed(1);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      {/* 1. Habit Completion Card */}
      <div className="p-4 rounded-xl bg-surface border border-border-subtle shadow-xs flex items-center justify-between">
        <div className="space-y-1.5 min-w-0">
          <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">
            {t.today.habitsProgressCard}
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-text-main tabular-nums">
              {habitsTotal > 0 ? `${habitsCompleted}/${habitsTotal}` : '0/0'}
            </span>
            <span className="text-xs font-bold text-emerald-500">
              ({habitPercent}%)
            </span>
          </div>
          <div className="w-28 sm:w-32 h-1.5 bg-elevated rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${habitPercent}%` }}
            />
          </div>
        </div>
        <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-6 h-6" />
        </div>
      </div>

      {/* 2. Today Focus Time Card */}
      <div className="p-4 rounded-xl bg-surface border border-border-subtle shadow-xs flex items-center justify-between">
        <div className="space-y-1.5 min-w-0">
          <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">
            {t.today.focusTimeCard}
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-text-main tabular-nums">
              {todayHours}
            </span>
            <span className="text-xs text-text-muted">{t.common.hour}</span>
            <span className="text-2xl font-black text-text-main tabular-nums">
              {todayMins}
            </span>
            <span className="text-xs text-text-muted">{t.common.minute}</span>
          </div>
          <div className="text-[11px] text-text-muted truncate">
            7d: {avgHours} {t.common.hours}
          </div>
        </div>
        <div className="w-11 h-11 rounded-xl bg-accent/10 text-accent flex items-center justify-center shrink-0">
          <Clock className="w-6 h-6" />
        </div>
      </div>

      {/* 3. Questions Solved Card */}
      <div className="p-4 rounded-xl bg-surface border border-border-subtle shadow-xs flex items-center justify-between">
        <div className="space-y-1.5 min-w-0">
          <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">
            {t.common.questions}
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-text-main tabular-nums">
              {todayQuestions}
            </span>
            <span className="text-xs font-semibold text-text-muted">
              {t.common.questions}
            </span>
          </div>
          <div className="text-[11px] text-text-muted truncate">
            {t.today.title}
          </div>
        </div>
        <div className="w-11 h-11 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
          <TrendingUp className="w-6 h-6" />
        </div>
      </div>

      {/* 4. Active Streak Card */}
      <div className="p-4 rounded-xl bg-surface border border-border-subtle shadow-xs flex items-center justify-between">
        <div className="space-y-1.5 min-w-0">
          <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">
            {t.common.streak}
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-text-main tabular-nums">
              {currentStreakDays}
            </span>
            <span className="text-xs font-bold text-amber-500">
              {t.common.days}
            </span>
          </div>
          <div className="text-[11px] text-text-muted truncate">
            {currentStreakDays > 0 ? t.common.active : t.common.pending}
          </div>
        </div>
        <div className="w-11 h-11 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
          <Flame className="w-6 h-6 fill-amber-500/20" />
        </div>
      </div>
    </div>
  );
}
