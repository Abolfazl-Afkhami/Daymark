import { useI18n } from '@/lib/i18n';
// src/views/AnalyticsView.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { db } from '@/db/client';
import {
  studySessions,
  practiceLogs,
  mockExams,
  categories,
  habitLogs,
  appPreferences,
} from '@/db/schema';
import { eq, desc, sql, inArray } from 'drizzle-orm';
import {
  AnalyticsChartsClient,
  DailyTrendPoint,
  CategoryDistributionPoint,
  MockExamTrendPoint,
  HourlyDistributionPoint,
} from '@/components/analytics/AnalyticsChartsClient';
import { ActivityHeatmap } from '@/components/analytics/ActivityHeatmap';
import { addCivilDays } from '@/domain/calendar/civil-date';
import { Clock, Target, TrendingUp, Award, BarChart3 } from 'lucide-react';
import { CalendarSystem } from '@/lib/calendar/format-date';

export function AnalyticsView() {
  const { t, locale } = useI18n();
  const [loading, setLoading] = useState(true);
  const [calendarSystem, setCalendarSystem] = useState<CalendarSystem>('persian');

  // KPI Metrics
  const [totalFocusHours, setTotalFocusHours] = useState('0');
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [netAccuracyPct, setNetAccuracyPct] = useState(0);
  const [sessionsCount, setSessionsCount] = useState(0);

  // Chart datasets
  const [activityData, setActivityData] = useState<Record<string, number>>({});
  const [dailyTrend, setDailyTrend] = useState<DailyTrendPoint[]>([]);
  const [categoryDist, setCategoryDist] = useState<CategoryDistributionPoint[]>([]);
  const [mockExamTrend, setMockExamTrend] = useState<MockExamTrendPoint[]>([]);
  const [hourlyDist, setHourlyDist] = useState<HourlyDistributionPoint[]>([]);

  const loadData = useCallback(async () => {
    try {
      const prefs = (await db.query.appPreferences.findFirst()) || {
        calendarSystem: 'persian',
      };
      setCalendarSystem((prefs.calendarSystem as CalendarSystem) || 'persian');

      const todayIso = new Date().toISOString().slice(0, 10);

      // 1. Sessions KPI
      const allSessions = await db.select().from(studySessions).all();
      const totalMinutes = allSessions.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
      const totalSessionQ = allSessions.reduce((acc, s) => acc + (s.questionsCompleted || 0), 0);
      setTotalFocusHours((totalMinutes / 60).toFixed(1));
      setSessionsCount(allSessions.length);

      // 2. Practice logs KPI
      const allPractices = await db.select().from(practiceLogs).all();
      const practiceQ = allPractices.reduce((acc, p) => acc + (p.totalQuestions || 0), 0);
      const practiceC = allPractices.reduce((acc, p) => acc + (p.correctCount || 0), 0);
      const practiceW = allPractices.reduce((acc, p) => acc + (p.wrongCount || 0), 0);
      setTotalQuestions(totalSessionQ + practiceQ);

      const netAcc =
        practiceQ > 0
          ? Math.round((((practiceC * 3 - practiceW) / (practiceQ * 3)) * 100) * 10) / 10
          : 0;
      setNetAccuracyPct(netAcc);

      // 3. Heatmap Data (Habit logs + study sessions per date)
      const acts: Record<string, number> = {};
      const allHabitLogs = await db
        .select({ logDate: habitLogs.logDate, status: habitLogs.status })
        .from(habitLogs)
        .all();

      for (const hl of allHabitLogs) {
        if (hl.status === 'COMPLETED') {
          acts[hl.logDate] = (acts[hl.logDate] || 0) + 1;
        }
      }
      for (const s of allSessions) {
        acts[s.sessionDate] = (acts[s.sessionDate] || 0) + 1;
      }
      setActivityData(acts);

      // 4. Daily Trend (14 days)
      const dTrend: DailyTrendPoint[] = [];
      for (let i = 13; i >= 0; i--) {
        const d = addCivilDays(todayIso, -i);
        const daySessions = allSessions.filter((s) => s.sessionDate === d);
        const dayPractices = allPractices.filter((p) => p.civilDate === d);

        const focusM = daySessions.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
        const qM =
          daySessions.reduce((acc, s) => acc + (s.questionsCompleted || 0), 0) +
          dayPractices.reduce((acc, p) => acc + (p.totalQuestions || 0), 0);

        dTrend.push({
          date: d.slice(5),
          focusMinutes: focusM,
          questionsSolved: qM,
          habitCompletionRate: 0,
        });
      }
      setDailyTrend(dTrend);

      // 5. Category Distribution
      const allCats = await db.select().from(categories).all();
      const catD: CategoryDistributionPoint[] = allCats.map((cat) => {
        const catSessions = allSessions.filter((s) => s.categoryId === cat.id);
        const catPractices = allPractices.filter((p) => p.areaId === cat.id);
        const m = catSessions.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
        const q =
          catSessions.reduce((acc, s) => acc + (s.questionsCompleted || 0), 0) +
          catPractices.reduce((acc, p) => acc + (p.totalQuestions || 0), 0);
        return {
          name: cat.name,
          color: cat.colorHex,
          minutes: m,
          hours: Math.round((m / 60) * 10) / 10,
          questions: q,
        };
      });
      setCategoryDist(catD);

      // 6. Hourly Distribution
      const hoursMap: Record<number, number> = {};
      for (let h = 0; h < 24; h++) hoursMap[h] = 0;

      for (const s of allSessions) {
        if (s.startTimeUtc) {
          const dateObj = new Date(s.startTimeUtc);
          const h = dateObj.getHours();
          if (!isNaN(h) && h >= 0 && h < 24) {
            hoursMap[h] = (hoursMap[h] || 0) + (s.durationMinutes || 0);
          }
        }
      }
      const hDist: HourlyDistributionPoint[] = Object.entries(hoursMap).map(([hour, mins]) => ({
        hourLabel: `${String(hour).padStart(2, '0')}:00`,
        minutes: mins,
      }));
      setHourlyDist(hDist);

      // 7. Mock Exam Taraz Trend
      const allExams = await db
        .select()
        .from(mockExams)
        .orderBy(mockExams.examDate)
        .all();

      const eTrend: MockExamTrendPoint[] = allExams.map((e) => ({
        title: e.title,
        date: e.examDate.slice(5),
        taraz: e.totalTaraz ?? 0,
        percentage: e.overallPercentage ?? 0,
      }));
      setMockExamTrend(eTrend);
    } catch (err) {
      console.error('Failed to load analytics data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return <div className="p-8 text-center text-xs text-text-muted">{t.common.loading}</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold tracking-tight text-text-main">
          {t.analytics.title}
        </h2>
        <p className="text-xs text-text-muted mt-0.5">
          {t.analytics.subtitle}
        </p>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-xl bg-surface border border-border-subtle shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">
              {t.analytics.totalFocusHours}
            </span>
            <div className="text-2xl font-black text-text-main tabular-nums">
              {totalFocusHours} <span className="text-xs font-semibold text-text-muted">{t.common.hours}</span>
            </div>
            <div className="text-[11px] text-text-muted">{sessionsCount} {t.focus.recentSessionsTitle}</div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-accent/10 text-accent flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-surface border border-border-subtle shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">
              {t.common.questions}
            </span>
            <div className="text-2xl font-black text-text-main tabular-nums">
              {totalQuestions} <span className="text-xs font-semibold text-text-muted">{t.common.questions}</span>
            </div>
            <div className="text-[11px] text-text-muted">{t.vault.tabPractice}</div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
            <Target className="w-6 h-6" />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-surface border border-border-subtle shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">
              {t.vault.accuracyPercentage}
            </span>
            <div className="text-2xl font-black text-text-main tabular-nums">
              {netAccuracyPct}%
            </div>
            <div className="text-[11px] text-text-muted">{t.vault.accuracyPercentage}</div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-surface border border-border-subtle shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">
              {t.settings.categoriesTitle}
            </span>
            <div className="text-2xl font-black text-text-main tabular-nums">
              {categoryDist.length}
            </div>
            <div className="text-[11px] text-text-muted">{t.today.lifeAreasTitle}</div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0">
            <BarChart3 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Activity Heatmap */}
      <ActivityHeatmap
        activityData={activityData}
        weeksToShow={26}
        calendarSystem={calendarSystem}
      />

      {/* Recharts Analytics Charts */}
      <AnalyticsChartsClient
        dailyTrend={dailyTrend}
        categoryDist={categoryDist}
        mockExamTrend={mockExamTrend}
        hourlyDist={hourlyDist}
      />
    </div>
  );
}
