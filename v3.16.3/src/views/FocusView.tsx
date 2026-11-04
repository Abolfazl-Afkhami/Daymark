import { useI18n } from '@/lib/i18n';
// src/views/FocusView.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { db } from '@/db/client';
import { categories, goals, studySessions } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { FocusTimer } from '@/components/focus/FocusTimer';
import { Clock, Calendar, Tag, FileText, CheckCircle2 } from 'lucide-react';
import { formatDateBySystem } from '@/lib/calendar/format-date';

export function FocusView() {
  const { t, locale } = useI18n();
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [goalsList, setGoalsList] = useState<any[]>([]);
  const [recentSessions, setRecentSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const cats = await db.select().from(categories).all();
      setCategoriesList(cats);

      const gls = await db.select().from(goals).where(eq(goals.status, 'ACTIVE')).all();
      setGoalsList(gls);

      const recents = await db
        .select({
          id: studySessions.id,
          sessionDate: studySessions.sessionDate,
          startTimeUtc: studySessions.startTimeUtc,
          endTimeUtc: studySessions.endTimeUtc,
          durationMinutes: studySessions.durationMinutes,
          mode: studySessions.mode,
          breakSeconds: studySessions.breakSeconds,
          resumeNote: studySessions.resumeNote,
          notes: studySessions.notes,
          questionsCompleted: studySessions.questionsCompleted,
          categoryId: studySessions.categoryId,
          categoryName: categories.name,
          categoryColor: categories.colorHex,
        })
        .from(studySessions)
        .leftJoin(categories, eq(studySessions.categoryId, categories.id))
        .orderBy(desc(studySessions.sessionDate), desc(studySessions.startTimeUtc))
        .limit(10)
        .all();

      setRecentSessions(recents);
    } catch (err) {
      console.error('Failed to load focus view data:', err);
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
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* 1. Main Focus Timer */}
      <FocusTimer onSessionComplete={loadData} />

      {/* 2. Recent Sessions Log */}
      <div className="bg-surface border border-border-subtle rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-text-main flex items-center gap-2">
            <Clock className="w-4 h-4 text-accent" />
            <span>{t.focus.recentSessionsTitle}</span>
          </h3>
          <span className="text-xs text-text-muted">{recentSessions.length}</span>
        </div>

        <div className="overflow-x-auto">
          {recentSessions.length === 0 ? (
            <div className="text-center py-8 text-xs text-text-muted border border-dashed border-border-subtle rounded-xl">
              {t.focus.noSessionsYet}
            </div>
          ) : (
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-border-subtle text-text-muted">
                  <th className="py-2 px-3 text-start font-semibold">{t.common.status}</th>
                  <th className="py-2 px-3 text-start font-semibold">{t.focus.categoryLabel}</th>
                  <th className="py-2 px-3 text-start font-semibold">{t.common.hour} / {t.common.minute}</th>
                  <th className="py-2 px-3 text-start font-semibold">{t.focus.tabStopwatch} / {t.focus.breakRest}</th>
                  <th className="py-2 px-3 text-start font-semibold">{t.focus.resumeFromNoteTitle}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {recentSessions.map((session) => (
                  <tr key={session.id} className="hover:bg-canvas/50 transition-colors">
                    <td className="py-2.5 px-3 font-mono text-text-muted">
                      {session.sessionDate}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: session.categoryColor || '#3B82F6' }}
                        />
                        <span className="font-medium text-text-main">
                          {t('category.' + session.categoryId, session.categoryName || t.common.all)}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-bold text-text-main tabular-nums">
                      {session.durationMinutes} {t.common.minute}
                    </td>
                    <td className="py-2.5 px-3 text-text-muted">
                      <span>{session.mode === 'stopwatch' ? t.focus.tabStopwatch : t.focus.tabTimer}</span>
                      {session.breakSeconds > 0 && (
                        <span className="ms-1 text-[11px] text-amber-500">
                          ({Math.round(session.breakSeconds / 60)} {t.common.minute} {t.focus.breakRest})
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-text-muted max-w-xs truncate">
                      {session.resumeNote || session.notes || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
