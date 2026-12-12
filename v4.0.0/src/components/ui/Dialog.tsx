import React from 'react';
import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
  hideCloseButton?: boolean;
}

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  maxWidthClass = 'max-w-md',
  hideCloseButton = false,
}: ModalProps) {
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="dm-dialog-overlay fixed inset-0 z-[80] bg-black/65 backdrop-blur-sm" />
        <RadixDialog.Content
          className={cn(
            'dm-dialog-content fixed start-1/2 top-1/2 z-[90] w-[calc(100vw-2rem)] -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2',
            'max-h-[90vh] overflow-y-auto rounded-2xl border border-border-strong bg-surface p-6 text-text-main shadow-modal focus:outline-none',
            maxWidthClass
          )}
        >
          <div className="flex items-start justify-between gap-4 pb-4 mb-4 border-b border-border-subtle">
            <div className="min-w-0">
              <RadixDialog.Title className="font-display text-base font-bold text-text-main leading-snug">
                {title}
              </RadixDialog.Title>
              {description && (
                <RadixDialog.Description className="text-xs text-text-muted mt-1 leading-relaxed">
                  {description}
                </RadixDialog.Description>
              )}
            </div>
            {!hideCloseButton && (
              <RadixDialog.Close asChild>
                <button
                  type="button"
                  className="p-1.5 rounded-lg text-text-muted hover:text-text-main hover:bg-elevated transition-colors shrink-0"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </RadixDialog.Close>
            )}
          </div>
          {children}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = false,
  busy = false,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={title} maxWidthClass="max-w-md">
      <p className="text-xs text-text-muted leading-relaxed mb-5">{message}</p>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => onOpenChange(false)}
          className="px-4 py-2 rounded-xl text-xs font-semibold text-text-muted hover:text-text-main hover:bg-elevated transition-colors disabled:opacity-50"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void onConfirm()}
          className={cn(
            'px-4 py-2 rounded-xl text-xs font-bold text-white shadow-xs transition-all active:scale-[0.98] disabled:opacity-50',
            destructive
              ? 'bg-status-missed hover:opacity-90'
              : 'bg-accent hover:bg-accent-hover'
          )}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
