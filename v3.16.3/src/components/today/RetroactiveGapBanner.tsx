// src/components/today/RetroactiveGapBanner.tsx
import React, { useState, useTransition } from 'react';
import { DayGapRecord } from '@/application/services/gap-detector';
import { logHabitAction } from '@/application/actions/habit-actions';
import { logStudySessionAction } from '@/application/actions/session-actions';
import { formatDateBySystem, CalendarSystem } from '@/lib/calendar/format-date';
import { useI18n } from '@/lib/i18n';
import {
  AlertCircle,
  CheckCircle2,
  FastForward,
  Clock,
  ChevronDown,
  ChevronUp,
  X,
  Sparkles,
} from 'lucide-react';

interface Props {
  gaps: DayGapRecord[];
  categories: Array<{ id: string; name: string; colorHex: string }>;
  calendarSystem?: CalendarSystem;
  onRefresh?: () => void;
}

export function RetroactiveGapBanner({
  gaps,
  categories,
  calendarSystem = 'persian',
  onRefresh,
}: Props) {
  const { t, locale } = useI18n();
  const [dismissed, setDismissed] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>(gaps[0]?.date || '');
  const [isExpanded, setIsExpanded] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [customMinutes, setCustomMinutes] = useState<number>(45);
  const [customCategoryId, setCustomCategoryId] = useState<string>(
    categories[0]?.id || ''
  );

  if (dismissed || gaps.length === 0) return null;

  const activeRecord = gaps.find((g) => g.date === selectedDate) || gaps[0];
  if (!activeRecord) return null;

  const totalUnloggedHabits = gaps.reduce((acc, g) => acc + g.unloggedHabits.length, 0);

  const handleHabitStatus = (habitId: string, status: 'COMPLETED' | 'SKIPPED') => {
    startTransition(() => {
      void (async () => {
        await logHabitAction(habitId, status, status === 'COMPLETED' ? 1 : 0, activeRecord.date);
        onRefresh?.();
      })();
    });
  };

  const handleQuickStudyLog = (minutes: number) => {
    const targetCatId = customCategoryId || categories[0]?.id;
    if (!targetCatId) return;
    const start = new Date(`${activeRecord.date}T10:00:00.000Z`);
    const end = new Date(start.getTime() + minutes * 60_000);
    startTransition(() => {
      void (async () => {
        await logStudySessionAction({
          categoryId: targetCatId,
          sessionDate: activeRecord.date,
          startTimeUtc: start.toISOString(),
          endTimeUtc: end.toISOString(),
          sessionType: 'STUDY',
          mode: 'stopwatch',
        });
        onRefresh?.();
      })();
    });
  };

  return (
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{t('today.gapBannerTitle')} ({gaps.length} {t('common.days')})</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className="p-1 rounded text-text-muted hover:text-text-main"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="p-1 rounded text-text-muted hover:text-text-main"
            title={t('common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="space-y-3 pt-2 border-t border-amber-500/20">
          <div className="flex flex-wrap gap-1.5">
            {gaps.map((g) => {
              const isSelected = g.date === activeRecord.date;
              const dateLabel = formatDateBySystem(g.date, calendarSystem, locale as any, 0, 'short');
              return (
                <button
                  key={g.date}
                  type="button"
                  onClick={() => setSelectedDate(g.date)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    isSelected
                      ? 'bg-amber-500 text-white shadow-xs'
                      : 'bg-surface border border-border-subtle text-text-muted hover:text-text-main'
                  }`}
                >
                  {dateLabel} ({g.unloggedHabits.length} {t('today.unlogged')})
                </button>
              );
            })}
          </div>

          <div className="bg-surface p-3 rounded-lg border border-border-subtle space-y-2">
            <div className="text-xs font-medium text-text-muted">
              {t('today.unloggedHabitsOnDate')}
            </div>
            {activeRecord.unloggedHabits.length === 0 ? (
              <div className="text-xs text-emerald-500 font-medium">
                {t('today.allHabitsLogged')}
              </div>
            ) : (
              <div className="space-y-1.5">
                {activeRecord.unloggedHabits.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-canvas border border-border-subtle text-xs"
                  >
                    <span className="font-semibold text-text-main">{h.name}</span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleHabitStatus(h.id, 'COMPLETED')}
                        className="px-2 py-0.5 rounded bg-emerald-500 text-white font-medium hover:bg-emerald-600 disabled:opacity-50"
                      >
                        {t('common.done')}
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleHabitStatus(h.id, 'SKIPPED')}
                        className="px-2 py-0.5 rounded bg-elevated text-text-muted hover:text-text-main disabled:opacity-50"
                      >
                        {t('common.skip')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
