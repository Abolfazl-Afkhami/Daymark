// src/components/habits/HabitCard.tsx
import React, { useTransition } from 'react';
import { RotateCcw } from 'lucide-react';
import { deleteHabitAction, archiveHabitAction } from '@/application/actions/delete-actions';
import { unarchiveHabitAction } from '@/application/actions/habit-actions';
import { DeleteConfirmButton } from '@/components/ui/DeleteConfirmButton';
import { useI18n } from '@/lib/i18n';

interface HabitCardProps {
  id: string;
  name: string;
  status: string;
  habitType: string;
  categoryName: string;
  categoryColor: string;
  scheduleType?: string | null;
  targetValue?: number | null;
  targetUnit?: string | null;
  onRefresh?: () => void;
}

export function HabitCard({
  id,
  name,
  status,
  habitType,
  categoryName,
  categoryColor,
  scheduleType,
  targetValue,
  targetUnit,
  onRefresh,
}: HabitCardProps) {
  const { t } = useI18n();
  const [isPending, startTransition] = useTransition();
  const isArchived = status === 'ARCHIVED';

  const handleUnarchive = () => {
    startTransition(() => {
      void (async () => {
        await unarchiveHabitAction(id);
        onRefresh?.();
      })();
    });
  };

  const handleDelete = async () => {
    await deleteHabitAction(id);
    onRefresh?.();
  };

  const handleArchive = async () => {
    await archiveHabitAction(id);
    onRefresh?.();
  };

  return (
    <div
      className={`p-4 rounded-xl border shadow-xs transition-all space-y-3 ${
        isArchived
          ? 'bg-elevated/40 border-border-subtle opacity-70'
          : 'bg-surface border-border-subtle hover:border-accent/40'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-2.5 h-8 rounded-full shrink-0"
            style={{ backgroundColor: categoryColor || '#3B82F6' }}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-text-main truncate">{name}</h3>
              {isArchived && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 font-bold">
                  {t.common.archived}
                </span>
              )}
            </div>
            <p className="text-xs text-text-muted mt-0.5">
              <span>{categoryName}</span>
              {scheduleType && <span> • {t.habits.schedule}: {scheduleType}</span>}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isArchived ? (
            <button
              type="button"
              disabled={isPending}
              onClick={handleUnarchive}
              className="p-1.5 rounded-lg text-text-muted hover:text-accent hover:bg-elevated transition-colors disabled:opacity-50"
              title={t.common.unarchive}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          ) : (
            <DeleteConfirmButton
              itemLabel={name}
              onDelete={handleDelete}
              onArchive={handleArchive}
              confirmText={t.common.delete}
              archiveText={t.common.archive}
            />
          )}
        </div>
      </div>

      {habitType === 'QUANTITATIVE' && targetValue && (
        <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-xs text-text-muted">
          <span>{t.habits.target}:</span>
          <span className="font-semibold text-text-main tabular-nums">
            {targetValue} {targetUnit || t.common.unit}
          </span>
        </div>
      )}
    </div>
  );
}
