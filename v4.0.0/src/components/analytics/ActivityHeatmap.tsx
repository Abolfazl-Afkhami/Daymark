import { useMemo } from 'react';
import { addCivilDays } from '@/domain/calendar/civil-date';
import { formatDateBySystem, formatDigits } from '@/domain/calendar/format-date';
import type { CalendarSystem } from '@/domain/calendar/format-date';
import { useApp } from '@/application/stores/AppContext';
import { useI18n } from '@/i18n';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/lib/cn';

interface ActivityHeatmapProps {
  todayCivilDate: string;
  activityData: Record<string, number>;
}

function getIntensityClass(count: number): string {
  if (count <= 0) return 'bg-elevated border-border-subtle/50';
  if (count === 1) return 'bg-emerald-500/25 border-emerald-500/30';
  if (count <= 3) return 'bg-emerald-500/50 border-emerald-500/40';
  if (count <= 5) return 'bg-emerald-500/75 border-emerald-500/60';
  return 'bg-emerald-500 border-emerald-400';
}

export function ActivityHeatmap({ todayCivilDate, activityData }: ActivityHeatmapProps) {
  const { preferences } = useApp();
  const { t, locale } = useI18n();

  const calSystem = preferences.calendarSystem as CalendarSystem;

  // Build 26 weeks (182 days) anchored on logicalToday
  const weeks = useMemo(() => {
    const totalDays = 26 * 7;
    const cols: Array<Array<{ date: string; count: number }>> = [];
    for (let w = 0; w < 26; w++) {
      const col: Array<{ date: string; count: number }> = [];
      for (let d = 0; d < 7; d++) {
        const offset = -(totalDays - 1 - (w * 7 + d));
        const date = addCivilDays(todayCivilDate, offset);
        col.push({ date, count: activityData[date] ?? 0 });
      }
      cols.push(col);
    }
    return cols;
  }, [todayCivilDate, activityData]);

  return (
    <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display font-bold text-sm text-text-main">
          {t.analytics.habitHeatmapTitle}
        </h3>
        <div className="flex items-center gap-1.5 text-[11px] text-text-muted">
          <span>{t.common.less}</span>
          {[0, 1, 2, 4, 6].map((level) => (
            <span
              key={level}
              className={cn('w-3 h-3 rounded-sm border', getIntensityClass(level))}
            />
          ))}
          <span>{t.common.more}</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="inline-flex gap-1.5" dir="ltr">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="flex flex-col gap-1.5">
              {week.map((cell) => {
                const dateLabel = formatDateBySystem(
                  cell.date,
                  calSystem,
                  locale,
                  preferences.hijriOffset,
                  'medium'
                );
                return (
                  <Tooltip
                    key={cell.date}
                    content={
                      <div className="text-center">
                        <div className="font-bold">{dateLabel}</div>
                        <div className="font-mono text-[10px] opacity-85">
                          {formatDigits(cell.count, locale)} {t.common.activities}
                        </div>
                      </div>
                    }
                  >
                    <div
                      className={cn(
                        'w-3.5 h-3.5 rounded-[4px] border transition-transform hover:scale-125',
                        getIntensityClass(cell.count)
                      )}
                    />
                  </Tooltip>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
