// src/components/ui/DeleteConfirmButton.tsx
import React, { useState, useTransition } from 'react';
import { Trash2, Archive, Check, X } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

interface Props {
  onDelete: () => Promise<any>;
  onArchive?: () => Promise<any>;
  itemLabel?: string;
  confirmText?: string;
  archiveText?: string;
  size?: 'sm' | 'md';
}

export function DeleteConfirmButton({
  onDelete,
  onArchive,
  itemLabel,
  confirmText,
  archiveText,
  size = 'sm',
}: Props) {
  const { t } = useI18n();
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();

  const resolvedConfirmText = confirmText || t('common.delete');
  const resolvedArchiveText = archiveText || t('common.archive');

  const handleConfirmDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    startTransition(() => {
      void (async () => {
        await onDelete();
        setConfirming(false);
      })();
    });
  };

  const handleConfirmArchive = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onArchive) return;
    startTransition(() => {
      void (async () => {
        await onArchive();
        setConfirming(false);
      })();
    });
  };

  if (!confirming) {
    const titleText = itemLabel ? `${t('common.delete')} ${itemLabel}` : t('common.delete');
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setConfirming(true);
        }}
        className={`inline-flex items-center justify-center rounded-lg text-text-muted hover:text-red-500 hover:bg-red-500/10 transition-colors ${
          size === 'sm' ? 'p-1.5' : 'p-2'
        }`}
        title={titleText}
        aria-label={titleText}
      >
        <Trash2 className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
      </button>
    );
  }

  return (
    <div
      className="inline-flex items-center gap-1 bg-surface border border-border-subtle rounded-lg p-0.5 shadow-md z-10"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        disabled={isPending}
        onClick={handleConfirmDelete}
        className="flex items-center gap-1 px-2 py-1 rounded bg-red-500 text-white text-xs font-semibold hover:bg-red-600 transition-colors disabled:opacity-50"
      >
        <Check className="w-3 h-3" />
        <span>{resolvedConfirmText}</span>
      </button>

      {onArchive && (
        <button
          type="button"
          disabled={isPending}
          onClick={handleConfirmArchive}
          className="flex items-center gap-1 px-2 py-1 rounded bg-amber-500/20 text-amber-500 text-xs font-semibold hover:bg-amber-500/30 transition-colors disabled:opacity-50"
        >
          <Archive className="w-3 h-3" />
          <span>{resolvedArchiveText}</span>
        </button>
      )}

      <button
        type="button"
        disabled={isPending}
        onClick={(e) => {
          e.stopPropagation();
          setConfirming(false);
        }}
        className="p-1 rounded text-text-muted hover:text-text-main hover:bg-elevated transition-colors"
        title={t('common.cancel')}
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
