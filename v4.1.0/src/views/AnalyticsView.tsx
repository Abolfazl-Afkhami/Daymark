import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Brain,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  HelpCircle,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  analyticsService,
  computeAnalyticsSnapshot,
} from '@/application/services/analytics-service';
import type {
  AnalyticsRange,
  AnalyticsRawDataset,
} from '@/application/services/analytics-service';
import { addCivilDays } from '@/domain/calendar/civil-date';
import {
  formatDateBySystem,
  formatDigits,
  getWeekdayFullNames,
} from '@/domain/calendar/format-date';
import type { CalendarSystem } from '@/domain/calendar/format-date';
import { useApp } from '@/application/stores/AppContext';
import { useToast } from '@/application/stores/ToastContext';
import { useI18n } from '@/i18n';
import { Select } from '@/components/ui/Select';
import { DateRangePicker } from '@/components/ui/DateRangePicker';
import { ActivityHeatmap } from '@/components/analytics/ActivityHeatmap';
import { AnalyticsCharts } from '@/components/analytics/AnalyticsCharts';
import { cn } from '@/lib/cn';

type PresetAnalyticsRange = Exclude<AnalyticsRange, 'custom'>;
const RANGE_OPTIONS: readonly PresetAnalyticsRange[] = ['7d', '14d', '30d', '90d', 'all'];

function DeltaBadge({
  value,
  suffix = '%',
  locale,
}: {
  value: number | null;
  suffix?: string;
  locale: 'fa' | 'en' | 'ar' | 'es';
}) {
  if (value === null) return null;
  const positive = value >= 0;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md font-mono text-[10px] font-bold tabular-nums',
        positive ? 'bg-emerald-500/12 text-emerald-500' : 'bg-rose-500/12 text-rose-500'
      )}
      dir="ltr"
    >
      {positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
      <span>
        {positive ? '+' : ''}
        {formatDigits(value, locale)}
        {suffix}
      </span>
    </span>
  );
}

export function AnalyticsView() {
  const { preferences, logicalToday, dataRevision } = useApp();
  const { t, locale } = useI18n();
  const toast = useToast();

  const [rawDataset, setRawDataset] = useState<AnalyticsRawDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<AnalyticsRange>('14d');
  const [customStartDate, setCustomStartDate] = useState<string>(() =>
    addCivilDays(logicalToday, -13)
  );
  const [customEndDate, setCustomEndDate] = useState<string>(logicalToday);
  const [categoryId, setCategoryId] = useState<string>('all');

  const loadData = useCallback(async () => {
    try {
      const data = await analyticsService.loadRawDataset();
      setRawDataset(data);
    } catch (err) {
      toast.error(err);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadData();
  }, [loadData, dataRevision]);

  const snapshot = useMemo(() => {
    if (!rawDataset) return null;
    return computeAnalyticsSnapshot(rawDataset, {
      range,
      categoryId,
      customStartDate: range === 'custom' ? customStartDate : null,
      customEndDate: range === 'custom' ? customEndDate : null,
    });
  }, [rawDataset, range, categoryId, customStartDate, customEndDate]);

  const handleApplyCustomRange = (start: string, end: string) => {
    setCustomStartDate(start);
    setCustomEndDate(end);
    setRange('custom');
  };

  const categoryOptions = useMemo(() => {
    const base = [{ value: 'all', label: t.vault.allCategories }];
    if (!rawDataset) return base;
    return [
      ...base,
      ...rawDataset.categories.map((c) => ({
        value: c.id,
        label: t(`category.${c.id}`, c.name),
        colorDot: c.colorHex,
      })),
    ];
  }, [rawDataset, t]);

  const rangeLabels: Record<PresetAnalyticsRange, string> = useMemo(
    () => ({
      '7d': t.analytics.range7d,
      '14d': t.analytics.range14d,
      '30d': t.analytics.range30d,
      '90d': t.analytics.range90d,
      all: t.analytics.rangeAll,
    }),
    [t.analytics]
  );

  const calSystem = preferences.calendarSystem as CalendarSystem;
  const weekdayNames = useMemo(() => getWeekdayFullNames(locale), [locale]);

  const activeStartDate = snapshot?.startDate ?? customStartDate;
  const activeEndDate = snapshot?.endDate ?? customEndDate;
  const formattedRangeBanner = useMemo(() => {
    if (!snapshot) return '';
    const s = formatDateBySystem(
      snapshot.startDate,
      calSystem,
      locale,
      preferences.hijriOffset,
      'medium'
    );
    const e = formatDateBySystem(
      snapshot.endDate,
      calSystem,
      locale,
      preferences.hijriOffset,
      'medium'
    );
    const daysLabel = t.analytics.daysCount.replace(
      '{n}',
      formatDigits(snapshot.windowDays, locale)
    );
    return `${s}  —  ${e}  (${daysLabel})`;
  }, [snapshot, calSystem, locale, preferences.hijriOffset, t.analytics.daysCount]);

  return (
    <div className="space-y-6 pb-8">
      {/* Header + Interactive Preset, Custom Calendar Range & Category Filter Bar */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-text-main tracking-tight">
            {t.analytics.title}
          </h2>
          <p className="text-xs text-text-muted mt-1">{t.analytics.subtitle}</p>
          {formattedRangeBanner && (
            <div
              data-testid="analytics-active-range-badge"
              className="inline-flex items-center gap-1.5 mt-2 px-2.5 py-1 rounded-lg bg-surface border border-border-subtle text-[11px] font-medium text-text-muted"
            >
              <Calendar className="w-3.5 h-3.5 text-accent shrink-0" />
              <span>{t.analytics.selectedRangeLabel}:</span>
              <span className="font-mono font-bold text-text-main">{formattedRangeBanner}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Preset Range Switcher */}
          <div
            data-testid="analytics-range-bar"
            className="inline-flex items-center p-1 rounded-xl bg-surface border border-border-subtle shadow-xs"
          >
            {RANGE_OPTIONS.map((r) => (
              <button
                key={r}
                type="button"
                data-testid={`analytics-range-${r}`}
                onClick={() => setRange(r)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-bold transition-all',
                  range === r
                    ? 'bg-accent text-white shadow-xs'
                    : 'text-text-muted hover:text-text-main'
                )}
              >
                {rangeLabels[r]}
              </button>
            ))}
          </div>

          {/* Interactive Multi-Calendar Custom Date Range Picker */}
          <DateRangePicker
            startDate={activeStartDate}
            endDate={activeEndDate}
            isCustomActive={range === 'custom'}
            onApply={handleApplyCustomRange}
            calendarSystem={calSystem}
            hijriOffset={preferences.hijriOffset}
            weekStartDay={preferences.weekStartDay}
            todayCivilDate={snapshot?.today ?? logicalToday}
          />

          {/* Category Filter */}
          <div className="w-44">
            <Select
              size="sm"
              value={categoryId}
              onValueChange={setCategoryId}
              options={categoryOptions}
              ariaLabel={t.focus.categoryLabel}
            />
          </div>
        </div>
      </div>

      {loading && !snapshot ? (
        <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-6 gap-3.5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-surface border border-border-subtle animate-pulse"
            />
          ))}
        </div>
      ) : snapshot ? (
        <>
          {/* 6 KPI Hero Cards with Period-over-Period Deltas */}
          <section
            data-tour="analytics-kpis"
            className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-6 gap-3.5"
          >
            {/* KPI 1: Net Focus Time */}
            <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2 text-xs text-text-muted">
                <span className="font-semibold truncate">{t.analytics.totalFocusHours}</span>
                <Clock className="w-4 h-4 text-accent shrink-0" />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-2xl font-display font-extrabold font-mono tabular-nums text-text-main">
                  {formatDigits(snapshot.totalFocusHours, locale)}{' '}
                  <span className="text-xs font-sans font-normal text-text-muted">
                    {t.common.hours}
                  </span>
                </div>
                <DeltaBadge value={snapshot.focusDeltaPct} suffix="%" locale={locale} />
              </div>
              <div className="text-[11px] text-text-muted font-mono tabular-nums truncate">
                {t.analytics.dailyAvgFocus}:{' '}
                <strong className="text-text-main">
                  {formatDigits(snapshot.dailyAvgFocusMinutes, locale)}
                </strong>{' '}
                {t.common.minutes}
              </div>
            </div>

            {/* KPI 2: Habit Consistency (CR_strict + CR_quant) */}
            <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2 text-xs text-text-muted">
                <span className="font-semibold truncate">{t.analytics.consistencyScore}</span>
                <CheckCircle2 className="w-4 h-4 text-status-complete shrink-0" />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-2xl font-display font-extrabold font-mono tabular-nums text-text-main">
                  {formatDigits(`${snapshot.consistencyRate}%`, locale)}
                </div>
                <DeltaBadge value={snapshot.consistencyDeltaPts} suffix="pt" locale={locale} />
              </div>
              <div className="text-[11px] text-text-muted font-mono tabular-nums truncate">
                {formatDigits(snapshot.habitsCompletedCount, locale)} /{' '}
                {formatDigits(snapshot.habitsScheduledCount, locale)} {t.common.completed}
              </div>
            </div>

            {/* KPI 3: Questions Solved & Net Accuracy */}
            <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2 text-xs text-text-muted">
                <span className="font-semibold truncate">{t.common.questions}</span>
                <HelpCircle className="w-4 h-4 text-emerald-500 shrink-0" />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-2xl font-display font-extrabold font-mono tabular-nums text-text-main">
                  {formatDigits(snapshot.totalQuestions, locale)}
                </div>
                <DeltaBadge value={snapshot.questionsDeltaPct} suffix="%" locale={locale} />
              </div>
              <div className="text-[11px] text-text-muted font-mono tabular-nums truncate">
                {t.vault.accuracyPercentage}:{' '}
                <strong className="text-amber-500">
                  {formatDigits(`${snapshot.netAccuracyPct}%`, locale)}
                </strong>
              </div>
            </div>

            {/* KPI 4: Sessions & Avg Depth */}
            <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2 text-xs text-text-muted">
                <span className="font-semibold truncate">{t.analytics.sessionsLogged}</span>
                <Award className="w-4 h-4 text-amber-500 shrink-0" />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-2xl font-display font-extrabold font-mono tabular-nums text-text-main">
                  {formatDigits(snapshot.sessionsCount, locale)}
                </div>
                <span className="text-[11px] font-mono font-bold text-emerald-500 tabular-nums">
                  {formatDigits(`${snapshot.focusEfficiencyPct}%`, locale)}
                </span>
              </div>
              <div className="text-[11px] text-text-muted font-mono tabular-nums truncate">
                {t.analytics.avgSessionLabel}:{' '}
                <strong className="text-text-main">
                  {formatDigits(snapshot.avgSessionMinutes, locale)}
                </strong>{' '}
                {t.common.minutes}
              </div>
            </div>

            {/* KPI 5: Continuity Streak & Active Days */}
            <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2 text-xs text-text-muted">
                <span className="font-semibold truncate">{t.common.streak}</span>
                <Flame className="w-4 h-4 text-amber-500 shrink-0" />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-2xl font-display font-extrabold font-mono tabular-nums text-text-main">
                  {formatDigits(snapshot.currentStreakDays, locale)}{' '}
                  <span className="text-xs font-sans font-normal text-text-muted">
                    {t.common.days}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-text-muted tabular-nums">
                  {formatDigits(`${snapshot.activeDaysCount}/${snapshot.windowDays}`, locale)}
                </span>
              </div>
              <div className="text-[11px] text-text-muted font-mono tabular-nums truncate">
                {t.habits.longestStreakLabel}:{' '}
                <strong className="text-text-main">
                  {formatDigits(snapshot.longestStreakDays, locale)}
                </strong>{' '}
                {t.common.days}
              </div>
            </div>

            {/* KPI 6: Vault SM-2 & Strategic Goals Pulse */}
            <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2 text-xs text-text-muted">
                <span className="font-semibold truncate">{t.analytics.vaultGoalsHealth}</span>
                <Brain className="w-4 h-4 text-purple-500 shrink-0" />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-2xl font-display font-extrabold font-mono tabular-nums text-text-main">
                  {formatDigits(snapshot.vaultMasteredReviews, locale)}
                  <span className="text-sm text-text-muted">
                    /{formatDigits(snapshot.vaultTotalReviews, locale)}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-accent tabular-nums">
                  <Target className="w-3 h-3" />
                  {formatDigits(snapshot.goalsActiveCount, locale)}
                </span>
              </div>
              <div className="text-[11px] text-text-muted font-mono tabular-nums truncate">
                {t.analytics.masteredCardsLabel} · {formatDigits(snapshot.goalsCompletedCount, locale)}{' '}
                {t.common.completed}
              </div>
            </div>
          </section>

          {/* Automated Data-Driven Insights Coaching Strip */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-accent-soft/45 border border-accent/25 px-4 py-3 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-accent shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-accent">{t.analytics.insightPeakHour}</div>
                <div className="text-xs font-mono font-bold text-text-main mt-0.5 truncate">
                  {snapshot.peakHour
                    ? `${formatDigits(snapshot.peakHour.hourLabel, locale)} (${formatDigits(snapshot.peakHour.minutes, locale)} ${t.common.minutes})`
                    : '—'}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-emerald-500/8 border border-emerald-500/25 px-4 py-3 flex items-start gap-2.5">
              <TrendingUp className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-emerald-500">
                  {t.analytics.insightBestDay}
                </div>
                <div className="text-xs font-bold text-text-main mt-0.5 truncate">
                  {snapshot.bestWeekday
                    ? `${weekdayNames[snapshot.bestWeekday.dayOfWeek]} (${formatDigits(snapshot.bestWeekday.avgFocusMinutes, locale)}m)`
                    : '—'}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-amber-500/8 border border-amber-500/25 px-4 py-3 flex items-start gap-2.5">
              <Award className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-amber-500">
                  {t.analytics.insightRecordDay}
                </div>
                <div className="text-xs font-bold text-text-main mt-0.5 truncate">
                  {snapshot.bestDay
                    ? `${formatDateBySystem(snapshot.bestDay.civilDate, calSystem, locale, preferences.hijriOffset, 'short')} · ${formatDigits(snapshot.bestDay.focusMinutes, locale)}m`
                    : '—'}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-purple-500/8 border border-purple-500/25 px-4 py-3 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-purple-500">
                  {t.analytics.quantFulfillmentLabel}
                </div>
                <div className="text-xs font-mono font-bold text-text-main mt-0.5 truncate">
                  {formatDigits(`${snapshot.quantFulfillmentRate}%`, locale)} ·{' '}
                  {t.analytics.activeDaysLabel}: {formatDigits(snapshot.activeDaysCount, locale)}
                </div>
              </div>
            </div>
          </section>

          {/* 26-Week Interactive Aligned Activity Heatmap */}
          <ActivityHeatmap
            todayCivilDate={snapshot.today}
            activityData={snapshot.activityData}
            heatmapDetails={snapshot.heatmapDetails}
            currentStreakDays={snapshot.currentStreakDays}
            longestStreakDays={snapshot.longestStreakDays}
            highlightStartDate={snapshot.startDate}
            highlightEndDate={snapshot.endDate}
          />

          {/* 6-Chart Telemetry Suite */}
          <AnalyticsCharts snapshot={snapshot} />

          {/* Per-Habit Consistency Leaderboard */}
          <section className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-status-complete" />
                  <span>{t.analytics.habitLeaderboardTitle}</span>
                </h3>
                <p className="text-[11px] text-text-muted mt-0.5">
                  {t.analytics.habitLeaderboardSubtitle}
                </p>
              </div>
              <span className="text-xs font-mono text-text-muted tabular-nums">
                {formatDigits(snapshot.habitBreakdown.length, locale)} {t.nav.habits}
              </span>
            </div>

            {snapshot.habitBreakdown.length === 0 ? (
              <div className="py-10 text-center text-xs text-text-muted border border-dashed border-border-subtle rounded-xl">
                {t.habits.noHabitsYet}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                {snapshot.habitBreakdown.map((h) => {
                  const pct = h.strictRate ?? 0;
                  return (
                    <div
                      key={h.id}
                      className="rounded-xl bg-canvas border border-border-subtle p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: h.categoryColor }}
                            />
                            <span className="font-display font-bold text-xs text-text-main truncate">
                              {h.name}
                            </span>
                            {h.needsAttention && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-rose-500/12 text-rose-500 text-[10px] font-bold shrink-0">
                                <AlertTriangle className="w-2.5 h-2.5" />
                                {t.analytics.needsAttentionBadge}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-text-muted mt-0.5 flex items-center gap-2 font-mono tabular-nums">
                            <span>{t(`category.${h.categoryId}`, h.categoryName)}</span>
                            <span>·</span>
                            <span>
                              {formatDigits(h.completedCount, locale)}/
                              {formatDigits(h.scheduledCount, locale)}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-amber-500 font-bold">
                            <Flame className="w-3 h-3" />
                            {formatDigits(h.currentStreak, locale)}
                          </span>
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded-lg text-xs font-extrabold',
                              pct >= 80
                                ? 'bg-emerald-500/12 text-emerald-500'
                                : pct >= 50
                                ? 'bg-amber-500/12 text-amber-500'
                                : 'bg-rose-500/12 text-rose-500'
                            )}
                          >
                            {h.strictRate !== null ? formatDigits(`${pct}%`, locale) : '—'}
                          </span>
                        </div>
                      </div>

                      <div className="h-1.5 w-full bg-elevated rounded-full overflow-hidden">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all duration-300',
                            pct >= 80
                              ? 'bg-status-complete'
                              : pct >= 50
                              ? 'bg-status-partial'
                              : 'bg-status-missed'
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
