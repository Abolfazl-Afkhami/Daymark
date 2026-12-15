import { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Flame, HelpCircle, Sparkles } from 'lucide-react';
import { addCivilDays, getDayOfWeek } from '@/domain/calendar/civil-date';
import {
  formatDateBySystem,
  formatDigits,
  getMonthNames,
  getWeekdayShortNames,
} from '@/domain/calendar/format-date';
import type { CalendarSystem } from '@/domain/calendar/format-date';
import { civilToJalali } from '@/domain/calendar/jalali';
import { civilToHijri } from '@/domain/calendar/hijri';
import type { HeatmapDayDetail } from '@/application/services/analytics-service';
import { useApp } from '@/application/stores/AppContext';
import { useI18n } from '@/i18n';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/lib/cn';

interface ActivityHeatmapProps {
  todayCivilDate: string;
  activityData: Record<string, number>;
  heatmapDetails?: Record<string, HeatmapDayDetail>;
  currentStreakDays?: number;
  longestStreakDays?: number;
  highlightStartDate?: string;
  highlightEndDate?: string;
}

interface HeatmapCell {
  date: string;
  count: number;
  detail: HeatmapDayDetail | null;
  isFuture: boolean;
  isToday: boolean;
}

function getIntensityClass(count: number, isFuture: boolean): string {
  if (isFuture) return 'bg-transparent border-transparent pointer-events-none';
  if (count <= 0) return 'bg-elevated/85 border-border-subtle/60';
  if (count === 1) return 'bg-emerald-500/25 border-emerald-500/35';
  if (count <= 3) return 'bg-emerald-500/50 border-emerald-500/45';
  if (count <= 5) return 'bg-emerald-500/75 border-emerald-500/65';
  return 'bg-emerald-500 border-emerald-400 shadow-[0_0_6px_rgba(16,185,129,0.28)]';
}

function getMonthNumberForSystem(
  civilDate: string,
  system: CalendarSystem,
  hijriOffset: number
): number {
  if (system === 'persian') return civilToJalali(civilDate).month;
  if (system === 'hijri') return civilToHijri(civilDate, hijriOffset).month;
  return Number(civilDate.slice(5, 7)) || 1;
}

export function ActivityHeatmap({
  todayCivilDate,
  activityData,
  heatmapDetails = {},
  currentStreakDays = 0,
  longestStreakDays = 0,
  highlightStartDate,
  highlightEndDate,
}: ActivityHeatmapProps) {
  const { preferences } = useApp();
  const { t, locale } = useI18n();
  const [selectedDate, setSelectedDate] = useState<string>(highlightEndDate || todayCivilDate);

  useEffect(() => {
    if (highlightEndDate) {
      setSelectedDate(highlightEndDate);
    }
  }, [highlightEndDate]);

  const calSystem = preferences.calendarSystem as CalendarSystem;
  const weekStartDay = Math.max(0, Math.min(6, preferences.weekStartDay ?? 6));

  // Build 26 weekday-aligned columns anchored on preferences.weekStartDay
  const { weeks, monthLabels, weekdayLabels, activeDaysInGrid } = useMemo(() => {
    const todayDow = getDayOfWeek(todayCivilDate);
    const daysSinceWeekStart = (todayDow - weekStartDay + 7) % 7;
    const currentWeekStart = addCivilDays(todayCivilDate, -daysSinceWeekStart);
    const gridStart = addCivilDays(currentWeekStart, -(25 * 7));

    const cols: HeatmapCell[][] = [];
    const mLabels: Array<{ weekIndex: number; label: string }> = [];
    const monthNames = getMonthNames(calSystem, locale);
    let lastMonth = -1;
    let activeCount = 0;

    for (let w = 0; w < 26; w++) {
      const col: HeatmapCell[] = [];
      for (let d = 0; d < 7; d++) {
        const date = addCivilDays(gridStart, w * 7 + d);
        const isFuture = date > todayCivilDate;
        const count = isFuture ? 0 : (activityData[date] ?? 0);
        if (!isFuture && count > 0) activeCount++;

        if (d === 0 && !isFuture) {
          const m = getMonthNumberForSystem(date, calSystem, preferences.hijriOffset);
          if (m !== lastMonth) {
            const label = monthNames[m - 1] ?? '';
            // Prevent crowding adjacent month headers
            const prevIdx = mLabels[mLabels.length - 1]?.weekIndex ?? -10;
            if (w - prevIdx >= 3) {
              mLabels.push({ weekIndex: w, label });
            }
            lastMonth = m;
          }
        }

        col.push({
          date,
          count,
          detail: heatmapDetails[date] ?? null,
          isFuture,
          isToday: date === todayCivilDate,
        });
      }
      cols.push(col);
    }

    const shortWeekdays = getWeekdayShortNames(locale);
    const orderedWeekdays = Array.from({ length: 7 }, (_, i) => shortWeekdays[(weekStartDay + i) % 7] ?? '');

    return {
      weeks: cols,
      monthLabels: mLabels,
      weekdayLabels: orderedWeekdays,
      activeDaysInGrid: activeCount,
    };
  }, [todayCivilDate, weekStartDay, activityData, heatmapDetails, calSystem, locale, preferences.hijriOffset]);

  const monthByWeek = useMemo(() => {
    const map = new Map<number, string>();
    for (const m of monthLabels) map.set(m.weekIndex, m.label);
    return map;
  }, [monthLabels]);

  const inspectedDetail = heatmapDetails[selectedDate] ?? {
    score: activityData[selectedDate] ?? 0,
    focusMinutes: 0,
    habitsCompleted: 0,
    questionsSolved: 0,
    sessionsCount: 0,
  };
  const inspectedDateLabel = formatDateBySystem(
    selectedDate,
    calSystem,
    locale,
    preferences.hijriOffset,
    'full'
  );

  return (
    <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-4">
      {/* Header & Summary Badges */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-500" />
            <span>{t.analytics.habitHeatmapTitle}</span>
          </h3>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-text-muted font-mono tabular-nums">
            <span className="px-2 py-0.5 rounded-md bg-elevated">
              {t.analytics.activeDaysLabel}:{' '}
              <strong className="text-text-main">{formatDigits(activeDaysInGrid, locale)}</strong>
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-500 font-bold">
              <Flame className="w-3 h-3" />
              {formatDigits(currentStreakDays, locale)} {t.common.days}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-elevated">
              {t.habits.longestStreakLabel}:{' '}
              <strong className="text-text-main">{formatDigits(longestStreakDays, locale)}</strong>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-text-muted">
          <span>{t.common.less}</span>
          {[0, 1, 2, 4, 6].map((level) => (
            <span
              key={level}
              className={cn('w-3 h-3 rounded-[4px] border', getIntensityClass(level, false))}
            />
          ))}
          <span>{t.common.more}</span>
        </div>
      </div>

      {/* Full-Width Adaptive Aligned Grid */}
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[600px] w-full flex flex-col gap-1.5" dir="ltr">
          {/* Month Headers Row */}
          <div className="grid grid-cols-[28px_repeat(26,minmax(0,1fr))] gap-1 sm:gap-1.5 items-center h-4">
            <div />
            {weeks.map((_, wIdx) => {
              const label = monthByWeek.get(wIdx);
              return (
                <div
                  key={wIdx}
                  className="text-[10px] font-semibold text-text-muted whitespace-nowrap overflow-visible"
                >
                  {label ?? ''}
                </div>
              );
            })}
          </div>

          {/* Weekday Labels + 26 Responsive Week Columns */}
          <div className="grid grid-cols-[28px_repeat(26,minmax(0,1fr))] gap-1 sm:gap-1.5">
            <div className="grid grid-rows-7 gap-1 sm:gap-1.5 text-[10px] font-semibold text-text-muted text-right pe-1 items-center">
              {weekdayLabels.map((wd, idx) => (
                <div key={idx} className="leading-none">
                  {idx % 2 === 0 ? wd : ''}
                </div>
              ))}
            </div>

            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="grid grid-rows-7 gap-1 sm:gap-1.5">
                {week.map((cell) => {
                  const dateLabel = formatDateBySystem(
                    cell.date,
                    calSystem,
                    locale,
                    preferences.hijriOffset,
                    'medium'
                  );
                  const isSelected = cell.date === selectedDate;
                  const isInHighlight =
                    Boolean(highlightStartDate && highlightEndDate) &&
                    cell.date >= highlightStartDate! &&
                    cell.date <= highlightEndDate!;
                  if (cell.isFuture) {
                    return <div key={cell.date} className="aspect-square w-full max-w-6" />;
                  }
                  return (
                    <Tooltip
                      key={cell.date}
                      content={
                        <div className="text-center space-y-0.5">
                          <div className="font-bold">{dateLabel}</div>
                          <div className="font-mono text-[10px] opacity-90">
                            {formatDigits(cell.detail?.focusMinutes ?? 0, locale)} {t.common.minutes} ·{' '}
                            {formatDigits(cell.detail?.habitsCompleted ?? 0, locale)}{' '}
                            {t.common.completed}
                          </div>
                        </div>
                      }
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedDate(cell.date)}
                        aria-label={`${dateLabel} - ${cell.count}`}
                        className={cn(
                          'aspect-square w-full max-w-6 rounded-[4px] border transition-transform hover:scale-110 focus:outline-none',
                          getIntensityClass(cell.count, false),
                          isInHighlight && !isSelected && 'ring-1 ring-accent/45',
                          isSelected && 'ring-2 ring-accent ring-offset-1 ring-offset-surface scale-110',
                          cell.isToday && !isSelected && 'ring-1 ring-text-main/70'
                        )}
                      />
                    </Tooltip>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Day Inspector Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-canvas border border-border-subtle text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-accent shrink-0" />
          <span className="font-bold text-text-main truncate">{inspectedDateLabel}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono tabular-nums text-text-muted">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-accent" />
            <strong className="text-text-main">
              {formatDigits(inspectedDetail.focusMinutes, locale)}
            </strong>{' '}
            {t.common.minutes}
          </span>
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-status-complete" />
            <strong className="text-text-main">
              {formatDigits(inspectedDetail.habitsCompleted, locale)}
            </strong>{' '}
            {t.common.completed}
          </span>
          <span className="inline-flex items-center gap-1">
            <HelpCircle className="w-3.5 h-3.5 text-emerald-500" />
            <strong className="text-text-main">
              {formatDigits(inspectedDetail.questionsSolved, locale)}
            </strong>{' '}
            {t.common.questions}
          </span>
        </div>
      </div>
    </section>
  );
}
