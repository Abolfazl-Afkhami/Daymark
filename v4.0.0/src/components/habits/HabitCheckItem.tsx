import React, { useState } from 'react';
import { Check, FastForward, Flame, Hash } from 'lucide-react';
import type { EnrichedHabit } from '@/application/services/habit-service';
import { habitService } from '@/application/services/habit-service';
import { evaluateHabitCompletion } from '@/domain/habits/completion';
import { formatDigits } from '@/domain/calendar/format-date';
import { useToast } from '@/application/stores/ToastContext';
import { useI18n } from '@/i18n';
import { Modal } from '@/components/ui/Dialog';
import { cn } from '@/lib/cn';

interface HabitCheckItemProps {
  habit: EnrichedHabit;
  onRefresh: () => void;
}

export function HabitCheckItem({ habit, onRefresh }: HabitCheckItemProps) {
  const { t, locale } = useI18n();
  const toast = useToast();

  const [busy, setBusy] = useState(false);
  const [quantModalOpen, setQuantModalOpen] = useState(false);
  const [quantInput, setQuantInput] = useState(
    String(habit.todayValue > 0 ? habit.todayValue : (habit.targetValue ?? 1))
  );

  const isCompleted = habit.todayStatus === 'COMPLETED';
  const isPartial = habit.todayStatus === 'PARTIAL';
  const isSkipped = habit.todayStatus === 'SKIPPED';

  const handlePrimaryClick = async () => {
    if (habit.habitType === 'QUANTITATIVE') {
      setQuantInput(String(habit.todayValue > 0 ? habit.todayValue : (habit.targetValue ?? 1)));
      setQuantModalOpen(true);
      return;
    }

    setBusy(true);
    try {
      const nextStatus = isCompleted ? 'MISSED' : 'COMPLETED';
      await habitService.logHabit({
        habitId: habit.id,
        status: nextStatus,
        value: nextStatus === 'COMPLETED' ? 1 : 0,
      });
      onRefresh();
    } catch (err) {
      toast.error(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSkip = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setBusy(true);
    try {
      await habitService.logHabit({
        habitId: habit.id,
        status: 'SKIPPED',
        value: 0,
      });
      onRefresh();
    } catch (err) {
      toast.error(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveQuant = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(quantInput);
    if (!Number.isFinite(numeric) || numeric < 0) return;
    setBusy(true);
    try {
      const target = habit.targetValue ?? 1;
      const evalStatus = evaluateHabitCompletion('QUANTITATIVE', numeric, target).status;
      await habitService.logHabit({
        habitId: habit.id,
        status: evalStatus,
        value: numeric,
      });
      setQuantModalOpen(false);
      onRefresh();
    } catch (err) {
      toast.error(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div
        className={cn(
          'flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border transition-all',
          isCompleted
            ? 'bg-status-complete/8 border-status-complete/30'
            : isPartial
            ? 'bg-status-partial/8 border-status-partial/30'
            : isSkipped
            ? 'bg-elevated/60 border-border-subtle opacity-80'
            : 'bg-canvas border-border-subtle hover:border-border-strong'
        )}
      >
        <button
          type="button"
          disabled={busy}
          onClick={() => void handlePrimaryClick()}
          className="flex items-center gap-3 min-w-0 flex-1 text-start disabled:opacity-60"
        >
          <span
            className={cn(
              'w-6 h-6 rounded-lg flex items-center justify-center border shrink-0 transition-colors',
              isCompleted
                ? 'bg-status-complete border-status-complete text-white'
                : isPartial
                ? 'bg-status-partial/20 border-status-partial text-status-partial'
                : isSkipped
                ? 'bg-elevated border-border-strong text-text-muted'
                : 'bg-surface border-border-strong text-transparent hover:border-accent'
            )}
          >
            {isCompleted ? (
              <Check className="w-3.5 h-3.5 stroke-[2.8]" />
            ) : habit.habitType === 'QUANTITATIVE' ? (
              <Hash className="w-3.5 h-3.5 text-accent" />
            ) : (
              <Check className="w-3.5 h-3.5" />
            )}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: habit.categoryColor }}
              />
              <span
                className={cn(
                  'text-xs font-semibold truncate',
                  isCompleted ? 'text-text-main' : 'text-text-main'
                )}
              >
                {habit.name}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-text-muted mt-0.5">
              <span className="truncate">{t(`category.${habit.categoryId}`, habit.categoryName)}</span>
              {habit.habitType === 'QUANTITATIVE' && habit.targetValue !== null && (
                <span className="font-mono tabular-nums text-accent font-semibold">
                  {formatDigits(`${habit.todayValue}/${habit.targetValue}`, locale)}{' '}
                  {habit.targetUnit ?? ''}
                </span>
              )}
              {isSkipped && (
                <span className="px-1.5 py-0.5 rounded bg-elevated text-[10px] font-bold">
                  {t.common.skipped}
                </span>
              )}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {/* Live Streak Badge */}
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/12 text-amber-500 text-[11px] font-mono font-bold tabular-nums"
            title={t.habits.currentStreakLabel}
          >
            <Flame className="w-3 h-3" />
            <span>{formatDigits(habit.streak.currentStreak, locale)}</span>
          </span>

          {!isCompleted && !isSkipped && (
            <button
              type="button"
              disabled={busy}
              onClick={(e) => void handleSkip(e)}
              title={t.habits.skipForToday}
              className="p-1.5 rounded-lg text-text-muted hover:text-text-main hover:bg-elevated transition-colors"
            >
              <FastForward className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Quantitative Value Input Modal */}
      <Modal
        open={quantModalOpen}
        onOpenChange={setQuantModalOpen}
        title={`${t.habits.logValueFor} ${habit.name}`}
      >
        <form onSubmit={(e) => void handleSaveQuant(e)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-text-muted mb-1.5">
              {t.habits.target}: {formatDigits(habit.targetValue ?? 0, locale)}{' '}
              {habit.targetUnit ?? ''}
            </label>
            <input
              type="number"
              step="any"
              min={0}
              value={quantInput}
              onChange={(e) => setQuantInput(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl bg-canvas border border-border-subtle text-sm font-mono text-text-main focus:outline-none focus:border-accent"
              autoFocus
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setQuantModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-text-muted hover:bg-elevated"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold disabled:opacity-50"
            >
              {t.common.save}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
