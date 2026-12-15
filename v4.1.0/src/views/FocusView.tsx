import { useCallback, useEffect, useState } from 'react';
import { Clock, Coffee, HelpCircle, Sparkles } from 'lucide-react';
import { sessionService } from '@/application/services/session-service';
import type { EnrichedSession } from '@/application/services/session-service';
import { daymarkRepository } from '@/infrastructure/repositories/daymark-repository';
import type { CategoryRow, GoalRow, ProjectRow } from '@/infrastructure/db/schema';
import { useApp } from '@/application/stores/AppContext';
import { useToast } from '@/application/stores/ToastContext';
import { formatDateBySystem, formatDigits } from '@/domain/calendar/format-date';
import type { CalendarSystem } from '@/domain/calendar/format-date';
import { useI18n } from '@/i18n';
import { FocusTimer } from '@/components/focus/FocusTimer';
import { DeleteConfirmButton } from '@/components/ui/DeleteConfirmButton';

export function FocusView() {
  const { preferences, logicalToday, dataRevision, bumpDataRevision } = useApp();
  const { t, locale } = useI18n();
  const toast = useToast();

  const [sessions, setSessions] = useState<EnrichedSession[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [goals, setGoals] = useState<GoalRow[]>([]);
  const [projects, setProjects] = useState<ProjectRow[]>([]);

  const loadData = useCallback(async () => {
    try {
      const [recent, cats, allGoals, allProjects] = await Promise.all([
        sessionService.listRecentSessions(25),
        daymarkRepository.listCategories(),
        daymarkRepository.listGoals(),
        daymarkRepository.listProjects(),
      ]);
      setSessions(recent);
      setCategories(cats);
      setGoals(allGoals);
      setProjects(allProjects);
    } catch (err) {
      toast.error(err);
    }
  }, [toast]);

  useEffect(() => {
    void loadData();
  }, [loadData, dataRevision]);

  const handleDeleteSession = async (id: string) => {
    try {
      await sessionService.deleteSession(id);
      bumpDataRevision();
    } catch (err) {
      toast.error(err);
    }
  };

  const sessionTypeLabel = (type: EnrichedSession['sessionType']): string => {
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

  const calSystem = preferences.calendarSystem as CalendarSystem;
  const todaySessions = sessions.filter((s) => s.sessionDate === logicalToday);
  const todayMinutes = todaySessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const todayQuestions = todaySessions.reduce((acc, s) => acc + (s.questionsCompleted ?? 0), 0);

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-text-main tracking-tight">
            {t.focus.title}
          </h2>
          <p className="text-xs text-text-muted mt-1">{t.focus.subtitle}</p>
        </div>

        {/* Today's Focus Quick Telemetry */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface border border-border-subtle text-text-main">
            <Clock className="w-3.5 h-3.5 text-accent" />
            <strong className="text-accent">{formatDigits(todayMinutes, locale)}</strong>
            <span className="font-sans text-text-muted">{t.common.minutes}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface border border-border-subtle text-text-main">
            <strong>{formatDigits(todaySessions.length, locale)}</strong>
            <span className="font-sans text-text-muted">{t.analytics.sessionsLogged}</span>
          </span>
          {todayQuestions > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface border border-border-subtle text-text-main">
              <HelpCircle className="w-3.5 h-3.5 text-emerald-500" />
              <strong>{formatDigits(todayQuestions, locale)}</strong>
            </span>
          )}
        </div>
      </div>

      {/* Responsive Split: Timer Main Studio + Live Side Session Log on Wide/Fullscreen Displays */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-7 2xl:col-span-8">
          <FocusTimer categories={categories} goals={goals} projects={projects} />
        </div>

        {/* Recent Sessions History */}
        <section className="xl:col-span-5 2xl:col-span-4 bg-surface border border-border-subtle rounded-2xl p-5 shadow-card flex flex-col gap-4 xl:max-h-[calc(100vh-11.5rem)]">
          <div className="flex items-center justify-between gap-2 shrink-0">
            <h3 className="font-display font-bold text-sm text-text-main flex items-center gap-2">
              <Clock className="w-4 h-4 text-accent" />
              <span>{t.focus.recentSessionsTitle}</span>
            </h3>
            <span className="px-2 py-0.5 rounded-lg bg-elevated text-[11px] font-mono font-bold text-text-muted tabular-nums">
              {formatDigits(sessions.length, locale)}
            </span>
          </div>

          {sessions.length === 0 ? (
            <div className="py-12 text-center text-xs text-text-muted border border-dashed border-border-subtle rounded-xl">
              {t.focus.noSessionsYet}
            </div>
          ) : (
            <div className="space-y-2.5 overflow-y-auto pe-0.5">
              {sessions.map((s) => {
                const formattedDate = formatDateBySystem(
                  s.sessionDate,
                  calSystem,
                  locale,
                  preferences.hijriOffset,
                  'medium'
                );
                const breakMin = Math.round((s.breakSeconds ?? 0) / 60);
                return (
                  <div
                    key={s.id}
                    className="flex flex-col gap-2.5 p-3.5 rounded-xl bg-canvas border border-border-subtle hover:border-border-strong transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: s.categoryColor }}
                          />
                          <span className="text-xs font-bold text-text-main">
                            {t(`category.${s.categoryId}`, s.categoryName)}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-elevated text-[10px] font-semibold text-text-muted">
                            {sessionTypeLabel(s.sessionType)}
                          </span>
                        </div>
                        <div className="text-[11px] text-text-muted font-mono">{formattedDate}</div>
                      </div>

                      <DeleteConfirmButton
                        onDelete={() => handleDeleteSession(s.id)}
                        itemLabel={s.notes ?? s.categoryName}
                      />
                    </div>

                    {s.notes && (
                      <div className="text-xs text-text-main/90 line-clamp-2">{s.notes}</div>
                    )}

                    {s.resumeNote && (
                      <div className="flex items-center gap-1.5 text-[11px] text-accent">
                        <Sparkles className="w-3 h-3 shrink-0" />
                        <span className="truncate">{s.resumeNote}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums pt-1 border-t border-border-subtle/70">
                      <span className="px-2.5 py-0.5 rounded-lg bg-accent-soft text-accent font-bold">
                        {formatDigits(s.durationMinutes, locale)} {t.common.minutes}
                      </span>
                      {breakMin > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-500 text-[11px] font-semibold">
                          <Coffee className="w-3 h-3" />
                          {formatDigits(breakMin, locale)}m
                        </span>
                      )}
                      {s.questionsCompleted !== null && s.questionsCompleted > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-elevated text-text-main text-[11px] font-semibold">
                          <HelpCircle className="w-3 h-3 text-accent" />
                          {formatDigits(s.questionsCompleted, locale)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
