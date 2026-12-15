import { useMemo, useState } from 'react';
import { AlertTriangle, Check, ChevronDown, ChevronUp, Clock, FastForward } from 'lucide-react';
import type { DayGapRecord } from '@/application/services/dashboard-service';
import type { CategoryRow } from '@/infrastructure/db/schema';
import { habitService } from '@/application/services/habit-service';
import { sessionService } from '@/application/services/session-service';
import { useApp } from '@/application/stores/AppContext';
import { useToast } from '@/application/stores/ToastContext';
import { formatDateBySystem, formatDigits } from '@/domain/calendar/format-date';
import type { CalendarSystem } from '@/domain/calendar/format-date';
import { useI18n } from '@/i18n';
import { Select } from '@/components/ui/Select';

interface RetroactiveGapBannerProps {
  gaps: DayGapRecord[];
  categories: CategoryRow[];
  onRefresh: () => void;
}

export function RetroactiveGapBanner({
  gaps,
  categories,
  onRefresh,
}: RetroactiveGapBannerProps) {
  const { preferences } = useApp();
  const { t, locale } = useI18n();
  const toast = useToast();

  const [expanded, setExpanded] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [studyCatByDate, setStudyCatByDate] = useState<Record<string, string>>({});

  const categoryOptions = useMemo(
    () =>
      categories.map((c) => ({
        value: c.id,
        label: t(`category.${c.id}`, c.name),
        colorDot: c.colorHex,
      })),
    [categories, t]
  );

  if (gaps.length === 0) return null;

  const calSystem = preferences.calendarSystem as CalendarSystem;

  const handleRetroHabit = async (
    habitId: string,
    targetDate: string,
    status: 'COMPLETED' | 'SKIPPED',
    value: number
  ) => {
    const key = `${habitId}-${targetDate}`;
    setBusyKey(key);
    try {
      await habitService.logHabit({ habitId, targetDate, status, value });
      onRefresh();
    } catch (err) {
      toast.error(err);
    } finally {
      setBusyKey(null);
    }
  };

  const handleQuickLogStudy = async (targetDate: string) => {
    const key = `study-${targetDate}`;
    setBusyKey(key);
    try {
      const catId = studyCatByDate[targetDate] || categories[0]?.id || 'cat_academic';
      const startIso = `${targetDate}T10:00:00.000Z`;
      const endIso = `${targetDate}T10:30:00.000Z`;
      await sessionService.logSession({
        categoryId: catId,
        sessionType: 'STUDY',
        mode: 'stopwatch',
        sessionDate: targetDate,
        startTimeUtc: startIso,
        endTimeUtc: endIso,
        timeZone: preferences.timeZone,
        breakSeconds: 0,
        notes: t.today.logRetroactive,
      });
      toast.success(t.focus.sessionSavedToast);
      onRefresh();
    } catch (err) {
      toast.error(err);
    } finally {
      setBusyKey(null);
    }
  };

  const totalUnlogged = gaps.reduce((sum, g) => sum + g.unloggedHabits.length, 0);

  return (
    <section className="rounded-2xl border border-status-partial/35 bg-status-partial/8 overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-start hover:bg-status-partial/10 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <AlertTriangle className="w-4 h-4 text-status-partial shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-bold text-text-main truncate">
              {t.today.gapBannerTitle} ({formatDigits(gaps.length, locale)} {t.common.days})
            </div>
            <div className="text-[11px] text-text-muted truncate">
              {formatDigits(totalUnlogged, locale)} {t.today.unlogged}
            </div>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-text-muted shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-text-muted shrink-0" />
        )}
      </button>

      {expanded && (
        <div className="px-4 pb-4 pt-2 border-t border-status-partial/20 space-y-3">
          {gaps.map((gap) => {
            const formattedDate = formatDateBySystem(
              gap.date,
              calSystem,
              locale,
              preferences.hijriOffset,
              'medium'
            );
            const selectedCat = studyCatByDate[gap.date] || categories[0]?.id || 'cat_academic';

            return (
              <div
                key={gap.date}
                className="rounded-xl bg-surface border border-border-subtle p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-text-main">
                    {formattedDate}
                    <span className="ms-2 text-[11px] font-normal text-text-muted">
                      ({formatDigits(gap.unloggedHabits.length, locale)} {t.today.unlogged})
                    </span>
                  </div>

                  {/* Quick +30m Retroactive Focus Log with custom Radix Select */}
                  <div className="flex items-center gap-2">
                    <div className="w-36">
                      <Select
                        size="sm"
                        value={selectedCat}
                        onValueChange={(val) =>
                          setStudyCatByDate((prev) => ({ ...prev, [gap.date]: val }))
                        }
                        options={categoryOptions}
                        ariaLabel={t.focus.categoryLabel}
                      />
                    </div>
                    <button
                      type="button"
                      disabled={busyKey === `study-${gap.date}`}
                      onClick={() => void handleQuickLogStudy(gap.date)}
                      className="flex items-center gap-1.5 h-9 px-3 rounded-xl bg-accent-soft text-accent hover:bg-accent hover:text-white text-[11px] font-bold transition-colors shrink-0 disabled:opacity-50"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{t.today.quickLogFocus}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {gap.unloggedHabits.map((h) => {
                    const isBusy = busyKey === `${h.id}-${gap.date}`;
                    return (
                      <div
                        key={h.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-canvas border border-border-subtle text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: h.categoryColor }}
                          />
                          <span className="font-medium text-text-main truncate">{h.name}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleRetroHabit(h.id, gap.date, 'COMPLETED', h.targetValue ?? 1)
                            }
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-status-complete/15 text-status-complete hover:bg-status-complete hover:text-white text-[11px] font-bold transition-colors disabled:opacity-50"
                          >
                            <Check className="w-3 h-3" />
                            <span>{t.common.done}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleRetroHabit(h.id, gap.date, 'SKIPPED', 0)}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-elevated text-text-muted hover:text-text-main text-[11px] font-semibold transition-colors disabled:opacity-50"
                          >
                            <FastForward className="w-3 h-3" />
                            <span>{t.common.skip}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
