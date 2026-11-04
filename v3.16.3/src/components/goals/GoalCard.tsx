// src/components/goals/GoalCard.tsx
import React, { useState, useTransition } from 'react';
import { Target, CheckCircle2, Plus, Edit3, X, Calendar } from 'lucide-react';
import { updateGoalProgressAction, setGoalExactValueAction } from '@/application/actions/goal-actions';
import { deleteGoalAction } from '@/application/actions/delete-actions';
import { DeleteConfirmButton } from '@/components/ui/DeleteConfirmButton';
import { formatDateBySystem, CalendarSystem } from '@/lib/calendar/format-date';
import { useI18n } from '@/lib/i18n';

interface GoalCardProps {
  id: string;
  title: string;
  categoryName: string;
  colorHex: string;
  targetValue: number;
  currentValue: number;
  unit: string;
  status: string;
  progressSource?: string;
  deadlineDate?: string | null;
  calendarSystem?: CalendarSystem;
  onRefresh?: () => void;
}

export function GoalCard({
  id,
  title,
  categoryName,
  colorHex,
  targetValue,
  currentValue,
  unit,
  status,
  progressSource = 'MANUAL',
  deadlineDate,
  calendarSystem = 'persian',
  onRefresh,
}: GoalCardProps) {
  const { t, locale } = useI18n();
  const [isPending, startTransition] = useTransition();
  const [isCustomOpen, setIsCustomOpen] = useState(false);
  const [customDelta, setCustomDelta] = useState<string>('');
  const [mode, setMode] = useState<'add' | 'set'>('add');

  const percentage = Math.min(100, Math.round((currentValue / (targetValue || 1)) * 100));
  const isCompleted = status === 'COMPLETED' || currentValue >= targetValue;

  const getQuickPills = () => {
    const u = unit.toLowerCase();
    if (
      u.includes('تست') ||
      u.includes('سوال') ||
      u.includes('مسئله') ||
      u.includes('test') ||
      u.includes('question') ||
      u.includes('pregunta') ||
      u.includes('سؤال') ||
      targetValue >= 200
    ) {
      return [10, 25, 50, 100];
    }
    if (
      u.includes('ساعت') ||
      u.includes('hour') ||
      u.includes('hora') ||
      u.includes('ساعة')
    ) {
      return [1, 2, 4];
    }
    return [1, 5, 10];
  };

  const quickPills = getQuickPills();

  const handleQuickAdd = (delta: number) => {
    startTransition(() => {
      void (async () => {
        await updateGoalProgressAction(id, delta);
        onRefresh?.();
      })();
    });
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(customDelta);
    if (isNaN(val)) return;

    startTransition(() => {
      void (async () => {
        if (mode === 'add') {
          await updateGoalProgressAction(id, val);
        } else {
          await setGoalExactValueAction(id, val);
        }
        setIsCustomOpen(false);
        setCustomDelta('');
        onRefresh?.();
      })();
    });
  };

  const handleDelete = async () => {
    await deleteGoalAction(id);
    onRefresh?.();
  };

  return (
    <div
      className={`p-4 rounded-xl border shadow-xs transition-all space-y-3 ${
        isCompleted
          ? 'bg-emerald-500/5 border-emerald-500/30'
          : 'bg-surface border-border-subtle hover:border-accent/40'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-2.5 h-8 rounded-full shrink-0"
            style={{ backgroundColor: colorHex || '#3B82F6' }}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-text-main truncate">{title}</h3>
              {isCompleted && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{t('common.completed')}</span>
                </span>
              )}
            </div>
            <p className="text-xs text-text-muted mt-0.5 flex items-center gap-2">
              <span>{categoryName}</span>
              {deadlineDate && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    <span>{t('goals.deadline')}: {formatDateBySystem(deadlineDate, calendarSystem, locale as any, 0, 'short')}</span>
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <DeleteConfirmButton
          itemLabel={title}
          onDelete={handleDelete}
          confirmText={t('goals.deleteGoal')}
        />
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-text-main tabular-nums">
            {currentValue} / {targetValue} {unit}
          </span>
          <span className="font-bold text-accent tabular-nums">{percentage}%</span>
        </div>
        <div className="w-full h-2 bg-elevated rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isCompleted ? 'bg-emerald-500' : 'bg-accent'
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>

      {/* Quick Increment Controls */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex flex-wrap gap-1">
          {quickPills.map((pill) => (
            <button
              key={pill}
              type="button"
              disabled={isPending}
              onClick={() => handleQuickAdd(pill)}
              className="px-2 py-0.5 rounded-md bg-elevated hover:bg-accent/15 border border-border-subtle text-xs font-semibold text-text-main hover:text-accent transition-colors disabled:opacity-50"
            >
              +{pill}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setIsCustomOpen(true);
            setMode('add');
          }}
          className="p-1 rounded-md text-text-muted hover:text-text-main hover:bg-elevated text-xs flex items-center gap-1"
          title={t('goals.customAmount')}
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>{t('goals.customAmount')}</span>
        </button>
      </div>

      {isCustomOpen && (
        <form
          onSubmit={handleCustomSubmit}
          className="p-3 rounded-lg bg-canvas border border-border-subtle space-y-2 text-xs"
        >
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMode('add')}
              className={`flex-1 py-1 rounded font-semibold transition-colors ${
                mode === 'add' ? 'bg-accent text-white' : 'bg-elevated text-text-muted'
              }`}
            >
              {t('goals.addBatch')} (+)
            </button>
            <button
              type="button"
              onClick={() => setMode('set')}
              className={`flex-1 py-1 rounded font-semibold transition-colors ${
                mode === 'set' ? 'bg-accent text-white' : 'bg-elevated text-text-muted'
              }`}
            >
              {t('goals.setExact')} (=)
            </button>
          </div>
          <div className="flex gap-2">
            <input
              type="number"
              step="any"
              placeholder={t('goals.enterAmount')}
              value={customDelta}
              onChange={(e) => setCustomDelta(e.target.value)}
              className="flex-1 px-2.5 py-1.5 rounded-lg border border-border-subtle bg-surface text-text-main focus:outline-none focus:ring-1 focus:ring-accent"
              autoFocus
            />
            <button
              type="submit"
              disabled={isPending || !customDelta}
              className="px-3 py-1.5 rounded-lg bg-accent text-white font-semibold disabled:opacity-50"
            >
              {t('common.save')}
            </button>
            <button
              type="button"
              onClick={() => setIsCustomOpen(false)}
              className="p-1.5 rounded-lg hover:bg-elevated text-text-muted"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
