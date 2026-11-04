import { useI18n } from '@/lib/i18n';
// src/components/habits/HabitCheckItem.tsx
import React, { useState, useTransition } from 'react';
import { CheckCircle2, Circle, FastForward, Plus, Flame } from 'lucide-react';

export interface HabitCheckProps {
  id: string;
  name: string;
  categoryName: string;
  categoryColor: string;
  habitType: 'BINARY' | 'QUANTITATIVE';
  targetValue: number | null;
  targetUnit: string | null;
  currentValue: number;
  currentStatus: 'COMPLETED' | 'PARTIAL' | 'SKIPPED' | 'MISSED' | 'UNLOGGED';
  currentStreak: number;
  onLogHabit: (
    habitId: string,
    status: 'COMPLETED' | 'PARTIAL' | 'SKIPPED',
    value: number
  ) => Promise<any>;
}

export function HabitCheckItem({
  id,
  name,
  categoryName,
  categoryColor,
  habitType,
  targetValue,
  targetUnit,
  currentValue,
  currentStatus,
  currentStreak,
  onLogHabit,
}: HabitCheckProps) {
  const { t } = useI18n();
  const [isPending, startTransition] = useTransition();
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [inputValue, setInputValue] = useState<string>(String(targetValue || 1));

  const isCompleted = currentStatus === 'COMPLETED';
  const isSkipped = currentStatus === 'SKIPPED';

  const handleBinaryToggle = () => {
    startTransition(() => {
      void (async () => {
        const nextStatus = isCompleted ? 'PARTIAL' : 'COMPLETED';
        const nextVal = isCompleted ? 0 : targetValue || 1;
        await onLogHabit(id, nextStatus, nextVal);
      })();
    });
  };

  const handleQuantitativeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Math.max(0, Number(inputValue) || 0);
    const target = targetValue || 1;
    const status = val >= target ? 'COMPLETED' : 'PARTIAL';

    startTransition(() => {
      void (async () => {
        await onLogHabit(id, status, val);
        setShowCustomInput(false);
      })();
    });
  };

  const handleSkip = () => {
    startTransition(() => {
      void (async () => {
        await onLogHabit(id, 'SKIPPED', 0);
      })();
    });
  };

  return (
    <div
      className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
        isCompleted
          ? 'bg-emerald-500/5 border-emerald-500/30'
          : isSkipped
          ? 'bg-elevated/40 border-border-subtle opacity-75'
          : 'bg-surface border-border-subtle hover:border-accent/40 shadow-xs'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <button
          type="button"
          disabled={isPending}
          onClick={handleBinaryToggle}
          className={`shrink-0 transition-transform active:scale-90 disabled:opacity-50 ${
            isCompleted ? 'text-emerald-500' : 'text-text-muted hover:text-accent'
          }`}
          title={isCompleted ? t('common.completed') : t('habits.logCompletion')}
        >
          {isCompleted ? (
            <CheckCircle2 className="w-6 h-6 fill-emerald-500/20" />
          ) : (
            <Circle className="w-6 h-6" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: categoryColor || '#3B82F6' }}
            />
            <h4
              className={`text-sm font-semibold truncate ${
                isCompleted
                  ? 'line-through text-text-muted'
                  : isSkipped
                  ? 'italic text-text-muted'
                  : 'text-text-main'
              }`}
            >
              {name}
            </h4>
          </div>

          <div className="flex items-center gap-2 mt-0.5 text-xs text-text-muted">
            <span>{categoryName}</span>
            {habitType === 'QUANTITATIVE' && targetValue && (
              <>
                <span>•</span>
                <span className="tabular-nums font-medium">
                  {currentValue} / {targetValue} {targetUnit || t('habits.unit')}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {currentStreak > 0 && (
          <div
            className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-500 text-xs font-bold tabular-nums"
            title={t('habits.streakDays').replace('{n}', String(currentStreak))}
          >
            <Flame className="w-3.5 h-3.5 fill-amber-500" />
            <span>{currentStreak}</span>
          </div>
        )}

        {habitType === 'QUANTITATIVE' && (
          <button
            type="button"
            onClick={() => setShowCustomInput((prev) => !prev)}
            className="p-1.5 rounded-lg bg-elevated hover:bg-accent/15 text-text-muted hover:text-accent transition-colors"
            title={t('habits.logValue')}
          >
            <Plus className="w-4 h-4" />
          </button>
        )}

        {!isCompleted && !isSkipped && (
          <button
            type="button"
            disabled={isPending}
            onClick={handleSkip}
            className="p-1.5 rounded-lg text-text-muted hover:text-amber-500 hover:bg-amber-500/10 transition-colors"
            title={t('habits.skipToday')}
          >
            <FastForward className="w-4 h-4" />
          </button>
        )}
      </div>

      {showCustomInput && (
        <form
          onSubmit={handleQuantitativeSubmit}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
        >
          <div className="bg-surface p-4 rounded-xl border border-border-subtle shadow-xl w-72 space-y-3">
            <h5 className="font-bold text-sm text-text-main">{t('habits.logValueFor')} «{name}»</h5>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm font-mono text-center focus:outline-none focus:ring-2 focus:ring-accent"
                autoFocus
              />
              <span className="text-xs text-text-muted shrink-0">{targetUnit || t('habits.unit')}</span>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setShowCustomInput(false)}
                className="px-3 py-1.5 text-xs text-text-muted hover:bg-elevated rounded-lg"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 text-xs bg-accent text-white font-medium rounded-lg hover:opacity-95"
              >
                {t('common.save')}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
