// src/components/analytics/AnalyticsChartsClient.tsx
import React from 'react';
import { useI18n } from '@/lib/i18n';
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from 'recharts';

export interface DailyTrendPoint {
  date: string;
  focusMinutes: number;
  questionsSolved: number;
  habitCompletionRate: number;
}

export interface CategoryDistributionPoint {
  name: string;
  color: string;
  minutes: number;
  hours: number;
  questions: number;
}

export interface MockExamTrendPoint {
  title: string;
  date: string;
  taraz: number;
  percentage: number;
}

export interface HourlyDistributionPoint {
  hourLabel: string;
  minutes: number;
}

interface Props {
  dailyTrend: DailyTrendPoint[];
  categoryDist: CategoryDistributionPoint[];
  mockExamTrend: MockExamTrendPoint[];
  hourlyDist: HourlyDistributionPoint[];
}

export function AnalyticsChartsClient({
  dailyTrend,
  categoryDist,
  mockExamTrend,
  hourlyDist,
}: Props) {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. Daily Focus & Questions Trend */}
      <div className="bg-surface border border-border-subtle rounded-xl p-5 shadow-xs space-y-4">
        <div>
          <h3 className="text-sm font-bold text-text-main">
            {t.analytics.netFocusTitle}
          </h3>
          <p className="text-xs text-text-muted mt-0.5">
            {t.analytics.subtitle}
          </p>
        </div>
        <div className="h-64 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={dailyTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis yAxisId="left" tick={{ fontSize: 10 }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--color-surface, #1e293b)',
                  borderColor: 'var(--color-border-subtle, #334155)',
                  borderRadius: '0.75rem',
                  fontSize: '11px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar yAxisId="left" dataKey="focusMinutes" name={t.common.minute} fill="#3B82F6" radius={[4, 4, 0, 0]} />
              <Line yAxisId="right" type="monotone" dataKey="questionsSolved" name={t.common.questions} stroke="#10B981" strokeWidth={2} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2. Category Time Distribution */}
      <div className="bg-surface border border-border-subtle rounded-xl p-5 shadow-xs space-y-4">
        <div>
          <h3 className="text-sm font-bold text-text-main">
            {t.today.lifeAreasTitle}
          </h3>
          <p className="text-xs text-text-muted mt-0.5">
            {t.analytics.totalFocusHours}
          </p>
        </div>
        <div className="h-64 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryDist} layout="vertical" margin={{ top: 10, right: 20, left: 20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 10 }} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={80} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--color-surface, #1e293b)',
                  borderColor: 'var(--color-border-subtle, #334155)',
                  borderRadius: '0.75rem',
                  fontSize: '11px',
                }}
              />
              <Bar dataKey="hours" name={t.common.hours} radius={[0, 4, 4, 0]}>
                {categoryDist.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color || '#3B82F6'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. Hourly Focus Distribution */}
      <div className="bg-surface border border-border-subtle rounded-xl p-5 shadow-xs space-y-4">
        <div>
          <h3 className="text-sm font-bold text-text-main">
            {t.analytics.goldenHoursTitle}
          </h3>
          <p className="text-xs text-text-muted mt-0.5">
            {t.analytics.goldenHoursTitle}
          </p>
        </div>
        <div className="h-64 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={hourlyDist} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey="hourLabel" tick={{ fontSize: 9 }} interval={2} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--color-surface, #1e293b)',
                  borderColor: 'var(--color-border-subtle, #334155)',
                  borderRadius: '0.75rem',
                  fontSize: '11px',
                }}
              />
              <Bar dataKey="minutes" name={t.common.minute} fill="#8B5CF6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 4. Mock Exam Taraz Trend */}
      <div className="bg-surface border border-border-subtle rounded-xl p-5 shadow-xs space-y-4">
        <div>
          <h3 className="text-sm font-bold text-text-main">
            {t.analytics.examTrendsTitle}
          </h3>
          <p className="text-xs text-text-muted mt-0.5">
            {t.analytics.studyTarazCorrelation}
          </p>
        </div>
        <div className="h-64 w-full" dir="ltr">
          {mockExamTrend.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-text-muted">
              {t.vault.noExamsYet}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mockExamTrend} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="title" tick={{ fontSize: 10 }} />
                <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-surface, #1e293b)',
                    borderColor: 'var(--color-border-subtle, #334155)',
                    borderRadius: '0.75rem',
                    fontSize: '11px',
                  }}
                />
                <Line type="monotone" dataKey="taraz" name={t.vault.taraz} stroke="#EC4899" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
