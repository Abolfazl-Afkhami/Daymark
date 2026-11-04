// src/components/analytics/ActivityHeatmap.tsx
import React, { useMemo } from 'react';
import { useI18n } from '@/lib/i18n';
import { addCivilDays, CivilDate } from '@/domain/calendar/civil-date';
import { formatDateBySystem, CalendarSystem } from '@/lib/calendar/format-date';

interface HeatmapDay {
  date: CivilDate | string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

interface ActivityHeatmapProps {
  activityData: Record<string, number>;
  weeksToShow?: number;
  calendarSystem?: CalendarSystem;
}

export function ActivityHeatmap({
  activityData,
  weeksToShow = 26,
  calendarSystem = 'persian',
}: ActivityHeatmapProps) {
  const { t, locale } = useI18n();

  const days = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const totalDays = weeksToShow * 7;
    const list: HeatmapDay[] = [];

    for (let i = totalDays - 1; i >= 0; i--) {
      const d = addCivilDays(today, -i);
      const count = activityData[d] || 0;
      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (count >= 4) level = 4;
      else if (count >= 3) level = 3;
      else if (count >= 2) level = 2;
      else if (count >= 1) level = 1;

      list.push({ date: d, count, level });
    }

    return list;
  }, [activityData, weeksToShow]);

  const levelColors = {
    0: 'bg-elevated',
    1: 'bg-emerald-500/30',
    2: 'bg-emerald-500/60',
    3: 'bg-emerald-500/80',
    4: 'bg-emerald-500',
  };

  return (
    <div className="bg-surface border border-border-subtle rounded-xl p-5 shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-text-main">
          {t.analytics.habitHeatmapTitle}
        </h2>
        <div className="flex items-center gap-1.5 text-xs text-text-muted">
          <span>{t.common.less}</span>
          <span className="w-2.5 h-2.5 rounded-xs bg-elevated" />
          <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500/30" />
          <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500/60" />
          <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500/80" />
          <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
          <span>{t.common.more}</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="inline-grid grid-rows-7 grid-flow-col gap-1 min-w-[500px]">
          {days.map((day) => {
            const formatted = formatDateBySystem(day.date, calendarSystem, locale as any, 0, 'short');
            return (
              <div
                key={day.date}
                className={`w-3 h-3 rounded-xs transition-colors cursor-pointer hover:ring-1 hover:ring-accent ${
                  levelColors[day.level]
                }`}
                title={`${formatted}: ${day.count} ${t.common.activities}`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
