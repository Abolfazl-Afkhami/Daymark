import { useState } from 'react';
import { Calendar, Link2, Plus, Target } from 'lucide-react';
import type { EnrichedGoal } from '@/application/services/goal-service';
import { goalService } from '@/application/services/goal-service';
import { formatDateBySystem, formatDigits } from '@/domain/calendar/format-date';
import type { CalendarSystem } from '@/domain/calendar/format-date';
import { useApp } from '@/application/stores/AppContext';
import { useToast } from '@/application/stores/ToastContext';
import { useI18n } from '@/i18n';
import { DeleteConfirmButton } from '@/components/ui/DeleteConfirmButton';
import { cn } from '@/lib/cn';

interface GoalCardProps {
  goal: EnrichedGoal;
  onRefresh: () => void;
}

export function GoalCard({ goal, onRefresh }: GoalCardProps) {
  const { preferences } = useApp();
  const { t, locale } = useI18n();
  const toast = useToast();

  const [customVal, setCustomVal] = useState('');
  const [busy, setBusy] = useState(false);

  const calSystem = preferences.calendarSystem as CalendarSystem;
  const isManual = goal.progressSource === 'MANUAL';

  const paceBadge = () => {
    if (!goal.paceStatus) return null;
    const styles: Record<NonNullable<EnrichedGoal['paceStatus']>, { cls: string; label: string }> = {
      AHEAD: { cls: 'bg-emerald-500/12 text-emerald-500', label: t.goals.paceAhead },
      ON_TRACK: { cls: 'bg-blue-500/12 text-blue-500', label: t.goals.paceOnTrack },
      BEHIND: { cls: 'bg-amber-500/12 text-amber-500', label: t.goals.paceBehind },
      OVERDUE: { cls: 'bg-rose-500/12 text-rose-500', label: t.goals.paceOverdue },
    };
    const item = styles[goal.paceStatus];
    return (
      <span className={cn('px-2 py-0.5 rounded-md text-[10px] font-bold', item.cls)}>
        {item.label}
      </span>
    );
  };

  const handleAdjust = async (delta: number) => {
    setBusy(true);
    try {
      await goalService.adjustManualProgress(goal.id, delta);
      onRefresh();
    } catch (err) {
      toast.error(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSetExact = async () => {
    const val = Number(customVal);
    if (!Number.isFinite(val) || val < 0) return;
    setBusy(true);
    try {
      await goalService.setManualExactValue(goal.id, val);
      setCustomVal('');
      onRefresh();
    } catch (err) {
      toast.error(err);
    } finally {
      setBusy(false);
    }
  };

  const handleAddBatch = async () => {
    const val = Number(customVal);
    if (!Number.isFinite(val) || val === 0) return;
    setBusy(true);
    try {
      await goalService.adjustManualProgress(goal.id, val);
      setCustomVal('');
      onRefresh();
    } catch (err) {
      toast.error(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    try {
      await goalService.deleteGoal(goal.id);
      onRefresh();
    } catch (err) {
      toast.error(err);
    }
  };

  return (
    <div className="bg-surface border border-border-subtle rounded-2xl p-5 shadow-card flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: goal.categoryColor }}
              />
              <h3 className="font-display font-bold text-sm text-text-main truncate">
                {goal.title}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-text-muted">
              <span>{t(`category.${goal.categoryId}`, goal.categoryName)}</span>
              {paceBadge()}
              {!isManual && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-accent-soft text-accent text-[10px] font-bold">
                  <Link2 className="w-2.5 h-2.5" />
                  {t.goals.autoTrackedBadge}
                </span>
              )}
            </div>
          </div>

          <DeleteConfirmButton onDelete={handleDelete} itemLabel={goal.title} />
        </div>

        {goal.description && (
          <p className="text-xs text-text-muted line-clamp-2 leading-relaxed">{goal.description}</p>
        )}

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2 text-xs font-mono tabular-nums">
            <span className="font-bold text-text-main">
              {formatDigits(goal.currentValue, locale)} / {formatDigits(goal.targetValue, locale)}{' '}
              <span className="font-sans font-normal text-text-muted">{goal.unit}</span>
            </span>
            <span className="font-extrabold text-accent">
              {formatDigits(`${goal.progressPercent}%`, locale)}
            </span>
          </div>
          <div className="h-2.5 w-full bg-elevated rounded-full overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-300',
                goal.isCompleted ? 'bg-status-complete' : 'bg-accent'
              )}
              style={{ width: `${goal.progressPercent}%` }}
            />
          </div>
        </div>

        {/* Deadline & Required Daily Pace */}
        {goal.deadlineDate && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-text-muted pt-1">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-accent" />
              {t.goals.deadline}:{' '}
              <strong className="font-mono text-text-main">
                {formatDateBySystem(
                  goal.deadlineDate,
                  calSystem,
                  locale,
                  preferences.hijriOffset,
                  'medium'
                )}
              </strong>
            </span>
            {!goal.isCompleted && goal.requiredDailyPace > 0 && (
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Target className="w-3 h-3 text-accent" />
                <strong className="text-text-main">
                  {t.goals.dailyPaceRequired
                    .replace('{pace}', formatDigits(goal.requiredDailyPace, locale))
                    .replace('{unit}', goal.unit)}
                </strong>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Manual Controls */}
      {isManual && !goal.isCompleted && (
        <div className="pt-3 border-t border-border-subtle space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {[1, 5, 10].map((inc) => (
              <button
                key={inc}
                type="button"
                disabled={busy}
                onClick={() => void handleAdjust(inc)}
                className="px-2.5 py-1 rounded-lg bg-elevated hover:bg-accent-soft hover:text-accent text-xs font-mono font-bold transition-colors disabled:opacity-50"
              >
                +{formatDigits(inc, locale)}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              step="any"
              value={customVal}
              onChange={(e) => setCustomVal(e.target.value)}
              placeholder={t.goals.enterAmount}
              className="flex-1 h-8 px-2.5 rounded-lg bg-canvas border border-border-subtle text-xs font-mono text-text-main focus:outline-none focus:border-accent"
            />
            <button
              type="button"
              disabled={busy || !customVal.trim()}
              onClick={() => void handleAddBatch()}
              className="h-8 px-2.5 rounded-lg bg-accent-soft text-accent hover:bg-accent hover:text-white text-[11px] font-bold transition-colors disabled:opacity-50 flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>{t.goals.addBatch}</span>
            </button>
            <button
              type="button"
              disabled={busy || !customVal.trim()}
              onClick={() => void handleSetExact()}
              className="h-8 px-2.5 rounded-lg bg-elevated text-text-main hover:bg-border-strong text-[11px] font-semibold transition-colors disabled:opacity-50"
            >
              {t.goals.setExact}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
