import React, { useState } from 'react';
import { Archive, Check, Trash2, X } from 'lucide-react';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

interface DeleteConfirmButtonProps {
  onDelete: () => Promise<void> | void;
  onArchive?: () => Promise<void> | void;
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
}: DeleteConfirmButtonProps) {
  const { t } = useI18n();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleConfirmDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setBusy(true);
    try {
      await onDelete();
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmArchive = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onArchive) return;
    setBusy(true);
    try {
      await onArchive();
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  };

  if (!confirming) {
    const titleText = itemLabel ? `${t.common.delete}: ${itemLabel}` : t.common.delete;
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setConfirming(true);
        }}
        className={cn(
          'inline-flex items-center justify-center rounded-lg text-text-muted hover:text-status-missed hover:bg-status-missed/10 transition-colors',
          size === 'sm' ? 'p-1.5' : 'p-2'
        )}
        title={titleText}
        aria-label={titleText}
      >
        <Trash2 className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
      </button>
    );
  }

  return (
    <div
      className="inline-flex items-center gap-1 rounded-xl border border-border-strong bg-surface p-0.5 shadow-popover z-10"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        disabled={busy}
        onClick={(e) => void handleConfirmDelete(e)}
        className="flex items-center gap-1 px-2 py-1 rounded-lg bg-status-missed text-white text-[11px] font-bold hover:opacity-90 transition-opacity disabled:opacity-50"
      >
        <Check className="w-3 h-3" />
        <span>{confirmText ?? t.common.delete}</span>
      </button>

      {onArchive && (
        <button
          type="button"
          disabled={busy}
          onClick={(e) => void handleConfirmArchive(e)}
          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-status-partial/15 text-status-partial text-[11px] font-bold hover:bg-status-partial/25 transition-colors disabled:opacity-50"
        >
          <Archive className="w-3 h-3" />
          <span>{archiveText ?? t.common.archive}</span>
        </button>
      )}

      <button
        type="button"
        disabled={busy}
        onClick={(e) => {
          e.stopPropagation();
          setConfirming(false);
        }}
        className="p-1 rounded-lg text-text-muted hover:text-text-main hover:bg-elevated transition-colors"
        title={t.common.cancel}
        aria-label={t.common.cancel}
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
