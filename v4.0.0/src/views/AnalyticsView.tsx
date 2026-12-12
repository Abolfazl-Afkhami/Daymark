import { useCallback, useEffect, useState } from 'react';
import { Award, CheckCircle2, Clock, HelpCircle } from 'lucide-react';
import { analyticsService } from '@/application/services/analytics-service';
import type { AnalyticsSnapshot } from '@/application/services/analytics-service';
import { formatDigits } from '@/domain/calendar/format-date';
import { useApp } from '@/application/stores/AppContext';
import { useToast } from '@/application/stores/ToastContext';
import { useI18n } from '@/i18n';
import { ActivityHeatmap } from '@/components/analytics/ActivityHeatmap';
import { AnalyticsCharts } from '@/components/analytics/AnalyticsCharts';

export function AnalyticsView() {
  const { dataRevision } = useApp();
  const { t, locale } = useI18n();
  const toast = useToast();

  const [snapshot, setSnapshot] = useState<AnalyticsSnapshot | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const data = await analyticsService.loadAnalytics();
      setSnapshot(data);
    } catch (err) {
      toast.error(err);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadData();
  }, [loadData, dataRevision]);

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h2 className="font-display text-2xl font-extrabold text-text-main tracking-tight">
          {t.analytics.title}
        </h2>
        <p className="text-xs text-text-muted mt-1">{t.analytics.subtitle}</p>
      </div>

      {loading && !snapshot ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-surface border border-border-subtle animate-pulse" />
          ))}
        </div>
      ) : snapshot ? (
        <>
          {/* 4 KPI Summary Cards */}
          <section data-tour="analytics-kpis" className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card">
              <div className="flex items-center justify-between text-xs text-text-muted mb-2">
                <span className="font-semibold">{t.analytics.totalFocusHours}</span>
                <Clock className="w-4 h-4 text-accent" />
              </div>
              <div className="text-2xl font-display font-extrabold font-mono tabular-nums text-text-main">
                {formatDigits(snapshot.totalFocusHours, locale)}{' '}
                <span className="text-xs font-sans font-normal text-text-muted">
                  {t.common.hours}
                </span>
              </div>
            </div>

            <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card">
              <div className="flex items-center justify-between text-xs text-text-muted mb-2">
                <span className="font-semibold">{t.common.questions}</span>
                <HelpCircle className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-display font-extrabold font-mono tabular-nums text-text-main">
                {formatDigits(snapshot.totalQuestions, locale)}
              </div>
            </div>

            <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card">
              <div className="flex items-center justify-between text-xs text-text-muted mb-2">
                <span className="font-semibold">{t.vault.accuracyPercentage}</span>
                <Award className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl font-display font-extrabold font-mono tabular-nums text-text-main">
                {formatDigits(`${snapshot.netAccuracyPct}%`, locale)}
              </div>
            </div>

            <div className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-card">
              <div className="flex items-center justify-between text-xs text-text-muted mb-2">
                <span className="font-semibold">{t.analytics.consistencyScore}</span>
                <CheckCircle2 className="w-4 h-4 text-status-complete" />
              </div>
              <div className="text-2xl font-display font-extrabold font-mono tabular-nums text-text-main">
                {formatDigits(`${snapshot.consistencyRate}%`, locale)}
              </div>
            </div>
          </section>

          <ActivityHeatmap
            todayCivilDate={snapshot.today}
            activityData={snapshot.activityData}
          />

          <AnalyticsCharts snapshot={snapshot} />
        </>
      ) : null}
    </div>
  );
}
