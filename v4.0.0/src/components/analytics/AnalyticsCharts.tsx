import React, { useMemo } from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AnalyticsSnapshot } from '@/application/services/analytics-service';
import { formatDigits, formatShortAxisDate } from '@/domain/calendar/format-date';
import type { CalendarSystem } from '@/domain/calendar/format-date';
import { useApp } from '@/application/stores/AppContext';
import { useI18n } from '@/i18n';

interface AnalyticsChartsProps {
  snapshot: AnalyticsSnapshot;
}

const TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: 'var(--bg-surface)',
  border: '1px solid var(--border-strong)',
  borderRadius: '12px',
  color: 'var(--text-primary)',
  fontSize: '12px',
  fontFamily: 'var(--font-mono)',
};

export function AnalyticsCharts({ snapshot }: AnalyticsChartsProps) {
  const { preferences } = useApp();
  const { t, locale } = useI18n();

  const calSystem = preferences.calendarSystem as CalendarSystem;

  const dailyData = useMemo(
    () =>
      snapshot.dailyTrend.map((d) => ({
        ...d,
        label: formatShortAxisDate(d.civilDate, calSystem, locale, preferences.hijriOffset),
      })),
    [snapshot.dailyTrend, calSystem, locale, preferences.hijriOffset]
  );

  const categoryData = useMemo(
    () =>
      snapshot.categoryDist.map((c) => ({
        ...c,
        displayName: t(`category.${c.id}`, c.name),
      })),
    [snapshot.categoryDist, t]
  );

  const examData = useMemo(
    () =>
      snapshot.mockExamTrend.map((e) => ({
        ...e,
        label: formatShortAxisDate(e.civilDate, calSystem, locale, preferences.hijriOffset),
      })),
    [snapshot.mockExamTrend, calSystem, locale, preferences.hijriOffset]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Chart 1: 14-Day Net Focus & Habit Consistency */}
      <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-4">
        <h3 className="font-display font-bold text-sm text-text-main">
          {t.analytics.netFocusTitle}
        </h3>
        <div className="h-64 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={dailyData} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="dmFocusGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="var(--accent)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
              <XAxis
                dataKey="label"
                tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                tickLine={false}
              />
              <YAxis
                yAxisId="left"
                tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                tickLine={false}
                tickFormatter={(v: number) => formatDigits(v, locale)}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[0, 100]}
                tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                tickLine={false}
                tickFormatter={(v: number) => `${formatDigits(v, locale)}%`}
              />
              <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="focusMinutes"
                name={`${t.today.focusTimeCard} (${t.common.minutes})`}
                stroke="var(--accent)"
                strokeWidth={2}
                fill="url(#dmFocusGrad)"
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="habitCompletionRate"
                name={t.analytics.habitRateSeries}
                stroke="var(--status-complete)"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Chart 2: Category Hours Distribution */}
      <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-4">
        <h3 className="font-display font-bold text-sm text-text-main">
          {t.today.lifeAreasTitle} ({t.common.hours})
        </h3>
        <div className="h-64 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryData} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
              <XAxis
                dataKey="displayName"
                tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                tickLine={false}
                tickFormatter={(v: number) => formatDigits(v, locale)}
              />
              <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="hours" name={t.common.hours} radius={[8, 8, 0, 0]}>
                {categoryData.map((entry) => (
                  <Cell key={entry.id} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Chart 3: 24-Hour Golden Hours */}
      <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-4">
        <h3 className="font-display font-bold text-sm text-text-main">
          {t.analytics.goldenHoursTitle}
        </h3>
        <div className="h-64 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={snapshot.hourlyDist}
              margin={{ top: 8, right: 10, left: -16, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
              <XAxis
                dataKey="hourLabel"
                interval={2}
                tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                tickLine={false}
                tickFormatter={(v: number) => formatDigits(v, locale)}
              />
              <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
              <Bar
                dataKey="minutes"
                name={t.common.minutes}
                fill="var(--accent)"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Chart 4: Mock Exam Normalized Taraz Trend */}
      <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-4">
        <h3 className="font-display font-bold text-sm text-text-main">
          {t.analytics.examTrendsTitle}
        </h3>
        {examData.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-xs text-text-muted border border-dashed border-border-subtle rounded-xl">
            {t.vault.noExamsYet}
          </div>
        ) : (
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={examData} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 10000]}
                  tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                  tickLine={false}
                  tickFormatter={(v: number) => formatDigits(v, locale)}
                />
                <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
                <Line
                  type="monotone"
                  dataKey="normalizedTaraz"
                  name={t.analytics.normalizedSeries}
                  stroke="#F59E0B"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
