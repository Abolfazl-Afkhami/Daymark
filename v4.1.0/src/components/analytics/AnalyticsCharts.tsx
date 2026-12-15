import { useMemo, useState } from 'react';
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
import {
  Activity,
  Award,
  BarChart3,
  Clock,
  Layers,
  Sun,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { AnalyticsSnapshot } from '@/application/services/analytics-service';
import type { StudySessionRow } from '@/infrastructure/db/schema';
import {
  formatDigits,
  formatShortAxisDate,
  getWeekdayFullNames,
  getWeekdayShortNames,
} from '@/domain/calendar/format-date';
import type { CalendarSystem } from '@/domain/calendar/format-date';
import { useApp } from '@/application/stores/AppContext';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

interface AnalyticsChartsProps {
  snapshot: AnalyticsSnapshot;
}

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  label?: string;
  payload?: CustomTooltipPayloadItem[];
  locale: 'fa' | 'en' | 'ar' | 'es';
  suffixByKey?: Record<string, string>;
}

function ChartTooltipCard({ active, label, payload, locale, suffixByKey }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-border-strong bg-overlay backdrop-blur-md px-3 py-2.5 shadow-popover text-xs space-y-1.5 min-w-[140px]">
      {label && (
        <div className="font-display font-bold text-text-main border-b border-border-subtle pb-1">
          {label}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const suffix = (entry.dataKey && suffixByKey?.[entry.dataKey]) || '';
          const val = entry.value ?? 0;
          return (
            <div key={idx} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5 text-text-muted truncate">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color || 'var(--accent-primary)' }}
                />
                <span className="truncate">{entry.name}</span>
              </span>
              <span className="font-mono font-bold text-text-main tabular-nums shrink-0" dir="ltr">
                {formatDigits(val, locale)}
                {suffix ? ` ${suffix}` : ''}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const SESSION_TYPE_COLORS: Record<StudySessionRow['sessionType'], string> = {
  STUDY: '#3B82F6',
  PRACTICE_QUESTIONS: '#10B981',
  ERROR_REVIEW: '#F59E0B',
  CODING: '#8B5CF6',
  RESEARCH: '#06B6D4',
  MOCK_EXAM: '#F43F5E',
};

export function AnalyticsCharts({ snapshot }: AnalyticsChartsProps) {
  const { preferences } = useApp();
  const { t, locale } = useI18n();
  const [trendMetric, setTrendMetric] = useState<'focus' | 'questions'>('focus');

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

  const weekdayData = useMemo(() => {
    const shortNames = getWeekdayShortNames(locale);
    const fullNames = getWeekdayFullNames(locale);
    return snapshot.weekdayDist.map((w) => ({
      ...w,
      shortName: shortNames[w.dayOfWeek] ?? '',
      fullName: fullNames[w.dayOfWeek] ?? '',
    }));
  }, [snapshot.weekdayDist, locale]);

  const hourlyData = useMemo(
    () =>
      snapshot.hourlyDist.map((h) => ({
        ...h,
        localizedHour: formatDigits(h.hourLabel, locale),
      })),
    [snapshot.hourlyDist, locale]
  );

  const examData = useMemo(
    () =>
      snapshot.mockExamTrend.map((e) => ({
        ...e,
        label: formatShortAxisDate(e.civilDate, calSystem, locale, preferences.hijriOffset),
      })),
    [snapshot.mockExamTrend, calSystem, locale, preferences.hijriOffset]
  );

  const sessionTypeLabel = (type: StudySessionRow['sessionType']): string => {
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

  const peakHourIndex = snapshot.peakHour?.hour ?? -1;
  const bestDow = snapshot.bestWeekday?.dayOfWeek ?? -1;
  const latestExam = examData.length > 0 ? examData[examData.length - 1] : null;
  const hasAnyCategoryMinutes = categoryData.some((c) => c.minutes > 0);
  const xInterval = dailyData.length > 45 ? Math.floor(dailyData.length / 10) : dailyData.length > 18 ? 2 : 0;

  return (
    <div className="space-y-5">
      {/* Chart 1 (Hero Full-Width): Focus / Questions Velocity & Habit Consistency */}
      <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
              <Activity className="w-4 h-4 text-accent" />
              <span>{t.analytics.velocityTitle}</span>
            </h3>
            <p className="text-[11px] text-text-muted mt-0.5">{t.analytics.velocitySubtitle}</p>
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-elevated border border-border-subtle">
            <button
              type="button"
              onClick={() => setTrendMetric('focus')}
              className={cn(
                'px-3 py-1 rounded-lg text-[11px] font-bold transition-colors',
                trendMetric === 'focus'
                  ? 'bg-accent text-white shadow-xs'
                  : 'text-text-muted hover:text-text-main'
              )}
            >
              {t.today.focusTimeCard}
            </button>
            <button
              type="button"
              onClick={() => setTrendMetric('questions')}
              className={cn(
                'px-3 py-1 rounded-lg text-[11px] font-bold transition-colors',
                trendMetric === 'questions'
                  ? 'bg-accent text-white shadow-xs'
                  : 'text-text-muted hover:text-text-main'
              )}
            >
              {t.common.questions}
            </button>
          </div>
        </div>

        <div className="h-72 xl:h-80 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={dailyData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="dmFocusAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.38} />
                  <stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="dmQuestionsAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.36} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
              <XAxis
                dataKey="label"
                interval={xInterval}
                tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                yAxisId="left"
                tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => formatDigits(v, locale)}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[0, 100]}
                tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => `${formatDigits(v, locale)}%`}
              />
              <RechartsTooltip
                content={
                  <ChartTooltipCard
                    locale={locale}
                    suffixByKey={{
                      focusMinutes: t.common.minutes,
                      rollingAvgMinutes: t.common.minutes,
                      questionsSolved: t.common.questions,
                      habitCompletionRate: '%',
                    }}
                  />
                }
              />

              {trendMetric === 'focus' ? (
                <>
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="focusMinutes"
                    name={t.today.focusTimeCard}
                    stroke="var(--accent-primary)"
                    strokeWidth={2.4}
                    fill="url(#dmFocusAreaGrad)"
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="rollingAvgMinutes"
                    name={t.analytics.rollingAvgSeries}
                    stroke="#F59E0B"
                    strokeWidth={1.8}
                    strokeDasharray="4 4"
                    dot={false}
                  />
                </>
              ) : (
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="questionsSolved"
                  name={t.common.questions}
                  stroke="#10B981"
                  strokeWidth={2.4}
                  fill="url(#dmQuestionsAreaGrad)"
                />
              )}

              <Line
                yAxisId="right"
                type="monotone"
                dataKey="habitCompletionRate"
                name={t.analytics.habitRateSeries}
                stroke="var(--status-complete)"
                strokeWidth={2}
                dot={dailyData.length <= 31 ? { r: 2.5 } : false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Inline Legend */}
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-text-muted pt-1">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{
                backgroundColor: trendMetric === 'focus' ? 'var(--accent-primary)' : '#10B981',
              }}
            />
            {trendMetric === 'focus' ? t.today.focusTimeCard : t.common.questions}
          </span>
          {trendMetric === 'focus' && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-0.5 bg-amber-500 inline-block" />
              {t.analytics.rollingAvgSeries}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: 'var(--status-complete)' }}
            />
            {t.analytics.habitRateSeries}
          </span>
        </div>
      </section>

      {/* Row 2: 24-Hour Golden Hours + Weekday Productivity Rhythm */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Chart 2: 24-Hour Golden Hours */}
        <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
              <Sun className="w-4 h-4 text-amber-500" />
              <span>{t.analytics.goldenHoursTitle}</span>
            </h3>
            {snapshot.peakHour && (
              <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/12 text-amber-500 font-mono text-[11px] font-bold tabular-nums">
                {t.analytics.peakLabel}: {formatDigits(snapshot.peakHour.hourLabel, locale)}
              </span>
            )}
          </div>

          <div className="h-60 xl:h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                <XAxis
                  dataKey="localizedHour"
                  interval={2}
                  tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => formatDigits(v, locale)}
                />
                <RechartsTooltip
                  content={
                    <ChartTooltipCard
                      locale={locale}
                      suffixByKey={{ minutes: t.common.minutes }}
                    />
                  }
                />
                <Bar dataKey="minutes" name={t.common.minutes} radius={[6, 6, 0, 0]}>
                  {hourlyData.map((entry) => (
                    <Cell
                      key={entry.hour}
                      fill={entry.hour === peakHourIndex ? '#F59E0B' : 'var(--accent-primary)'}
                      fillOpacity={entry.minutes > 0 ? 0.92 : 0.25}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Chart 3: Weekday Productivity Rhythm */}
        <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-accent" />
              <span>{t.analytics.weekdayRhythmTitle}</span>
            </h3>
            {snapshot.bestWeekday && (
              <span className="px-2.5 py-0.5 rounded-lg bg-accent-soft text-accent text-[11px] font-bold">
                {getWeekdayFullNames(locale)[snapshot.bestWeekday.dayOfWeek]}
              </span>
            )}
          </div>

          <div className="h-60 xl:h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={weekdayData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                <XAxis
                  dataKey="shortName"
                  tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => formatDigits(v, locale)}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, 100]}
                  tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => `${formatDigits(v, locale)}%`}
                />
                <RechartsTooltip
                  content={
                    <ChartTooltipCard
                      locale={locale}
                      suffixByKey={{
                        avgFocusMinutes: t.common.minutes,
                        habitCompletionRate: '%',
                      }}
                    />
                  }
                />
                <Bar
                  yAxisId="left"
                  dataKey="avgFocusMinutes"
                  name={t.analytics.dailyAvgFocus}
                  radius={[8, 8, 0, 0]}
                >
                  {weekdayData.map((w) => (
                    <Cell
                      key={w.dayOfWeek}
                      fill={w.dayOfWeek === bestDow ? '#10B981' : 'var(--accent-primary)'}
                    />
                  ))}
                </Bar>
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="habitCompletionRate"
                  name={t.analytics.habitRateSeries}
                  stroke="#F59E0B"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Row 3: Life Areas Breakdown + Session Type Mix & Deep Work Efficiency */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Chart 4: Core Life Areas Breakdown */}
        <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
              <Layers className="w-4 h-4 text-accent" />
              <span>
                {t.today.lifeAreasTitle} ({t.common.hours})
              </span>
            </h3>
            <span className="text-[11px] font-mono text-text-muted tabular-nums">
              {formatDigits(snapshot.totalFocusHours, locale)} {t.common.hours}
            </span>
          </div>

          {!hasAnyCategoryMinutes ? (
            <div className="h-56 flex items-center justify-center text-xs text-text-muted border border-dashed border-border-subtle rounded-xl">
              {t.focus.noSessionsYet}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="h-44 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryData} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--border-subtle)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="displayName"
                      tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: number) => formatDigits(v, locale)}
                    />
                    <RechartsTooltip
                      content={
                        <ChartTooltipCard
                          locale={locale}
                          suffixByKey={{ hours: t.common.hours }}
                        />
                      }
                    />
                    <Bar dataKey="hours" name={t.common.hours} radius={[8, 8, 0, 0]}>
                      {categoryData.map((entry) => (
                        <Cell key={entry.id} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2 pt-2 border-t border-border-subtle">
                {categoryData.map((cat) => (
                  <div key={cat.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="font-semibold text-text-main truncate">
                          {cat.displayName}
                        </span>
                      </span>
                      <span className="font-mono text-[11px] text-text-muted tabular-nums shrink-0">
                        <strong className="text-text-main">
                          {formatDigits(cat.hours, locale)}
                        </strong>{' '}
                        {t.common.hours} ({formatDigits(`${cat.sharePct}%`, locale)})
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-elevated rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${cat.sharePct}%`, backgroundColor: cat.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Chart 5: Session Type Mix & Focus/Break Efficiency */}
        <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-500" />
                <span>{t.analytics.sessionMixTitle}</span>
              </h3>
              <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/12 text-emerald-500 font-mono text-[11px] font-bold tabular-nums">
                {t.analytics.efficiencyLabel}: {formatDigits(`${snapshot.focusEfficiencyPct}%`, locale)}
              </span>
            </div>

            {snapshot.sessionTypeDist.length === 0 ? (
              <div className="h-44 flex items-center justify-center text-xs text-text-muted border border-dashed border-border-subtle rounded-xl">
                {t.focus.noSessionsYet}
              </div>
            ) : (
              <>
                {/* Segmented Composition Bar */}
                <div className="h-3.5 w-full bg-elevated rounded-full overflow-hidden flex gap-0.5">
                  {snapshot.sessionTypeDist.map((item) => (
                    <div
                      key={item.type}
                      style={{
                        width: `${Math.max(4, item.sharePct)}%`,
                        backgroundColor: SESSION_TYPE_COLORS[item.type],
                      }}
                      title={`${sessionTypeLabel(item.type)}: ${item.sharePct}%`}
                      className="h-full first:rounded-s-full last:rounded-e-full transition-all"
                    />
                  ))}
                </div>

                {/* Breakdown Rows */}
                <div className="space-y-2.5">
                  {snapshot.sessionTypeDist.map((item) => (
                    <div
                      key={item.type}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-canvas border border-border-subtle text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: SESSION_TYPE_COLORS[item.type] }}
                        />
                        <span className="font-semibold text-text-main truncate">
                          {sessionTypeLabel(item.type)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5 font-mono text-[11px] tabular-nums shrink-0">
                        <span className="text-text-muted">
                          {formatDigits(item.sessionsCount, locale)}×
                        </span>
                        <span className="font-bold text-text-main">
                          {formatDigits(item.minutes, locale)} {t.common.minutes}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-elevated text-text-muted font-bold">
                          {formatDigits(`${item.sharePct}%`, locale)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Focus vs Break Discipline Footer */}
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-border-subtle text-center">
            <div className="rounded-xl bg-canvas border border-border-subtle p-2.5">
              <div className="text-[10px] text-text-muted">{t.analytics.avgSessionLabel}</div>
              <div className="font-mono font-extrabold text-sm text-text-main tabular-nums mt-0.5">
                {formatDigits(snapshot.avgSessionMinutes, locale)}m
              </div>
            </div>
            <div className="rounded-xl bg-canvas border border-border-subtle p-2.5">
              <div className="text-[10px] text-text-muted">{t.focus.breakRest}</div>
              <div className="font-mono font-extrabold text-sm text-emerald-500 tabular-nums mt-0.5">
                {formatDigits(snapshot.totalBreakMinutes, locale)}m
              </div>
            </div>
            <div className="rounded-xl bg-canvas border border-border-subtle p-2.5">
              <div className="text-[10px] text-text-muted">{t.analytics.secPerQuestionLabel}</div>
              <div className="font-mono font-extrabold text-sm text-accent tabular-nums mt-0.5">
                {snapshot.avgSecondsPerQuestion > 0
                  ? `${formatDigits(snapshot.avgSecondsPerQuestion, locale)}s`
                  : '—'}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Chart 6 (Full-Width): Mock Exam Normalized Taraz & Weighted Percentage Trajectory */}
      <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" />
              <span>{t.analytics.examTrendsTitle}</span>
            </h3>
            <p className="text-[11px] text-text-muted mt-0.5">{t.analytics.studyTarazCorrelation}</p>
          </div>

          {latestExam && (
            <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
              <span className="px-2.5 py-1 rounded-xl bg-amber-500/12 text-amber-500 font-bold">
                {formatDigits(latestExam.normalizedTaraz, locale)} / {formatDigits(10000, locale)}
              </span>
              {latestExam.deltaNormalized !== null && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1 px-2 py-1 rounded-xl font-bold',
                    latestExam.deltaNormalized >= 0
                      ? 'bg-emerald-500/12 text-emerald-500'
                      : 'bg-rose-500/12 text-rose-500'
                  )}
                >
                  {latestExam.deltaNormalized >= 0 ? (
                    <TrendingUp className="w-3.5 h-3.5" />
                  ) : (
                    <TrendingDown className="w-3.5 h-3.5" />
                  )}
                  {latestExam.deltaNormalized >= 0 ? '+' : ''}
                  {formatDigits(latestExam.deltaNormalized, locale)}
                </span>
              )}
            </div>
          )}
        </div>

        {examData.length === 0 ? (
          <div className="h-56 flex items-center justify-center text-xs text-text-muted border border-dashed border-border-subtle rounded-xl">
            {t.vault.noExamsYet}
          </div>
        ) : (
          <div className="h-64 xl:h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={examData} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  yAxisId="left"
                  domain={[0, 10000]}
                  tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => formatDigits(v, locale)}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[-35, 100]}
                  tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => `${formatDigits(v, locale)}%`}
                />
                <RechartsTooltip
                  content={
                    <ChartTooltipCard
                      locale={locale}
                      suffixByKey={{ percentage: '%' }}
                    />
                  }
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="normalizedTaraz"
                  name={t.analytics.normalizedSeries}
                  stroke="#F59E0B"
                  strokeWidth={2.6}
                  dot={{ r: 4, fill: '#F59E0B' }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="percentage"
                  name={t.vault.percentage}
                  stroke="var(--accent-primary)"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
