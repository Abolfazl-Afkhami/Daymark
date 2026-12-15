import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';
import { normalizeAppError } from '@/application/errors/app-error';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

export type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  variant: ToastVariant;
  message: string;
}

interface ToastContextValue {
  pushToast: (variant: ToastVariant, message: string) => void;
  success: (message: string) => void;
  info: (message: string) => void;
  error: (err: unknown) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (variant: ToastVariant, message: string) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, variant, message }]);
      window.setTimeout(() => dismiss(id), 4000);
    },
    [dismiss]
  );

  const success = useCallback((message: string) => pushToast('success', message), [pushToast]);
  const info = useCallback((message: string) => pushToast('info', message), [pushToast]);

  const error = useCallback(
    (err: unknown) => {
      const normalized = normalizeAppError(err);
      const localized = t.errors[normalized.code] ?? t.common.error;
      pushToast('error', localized);
    },
    [pushToast, t]
  );

  const value = useMemo<ToastContextValue>(
    () => ({ pushToast, success, info, error }),
    [pushToast, success, info, error]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-20 md:bottom-5 end-4 z-[120] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            className={cn(
              'pointer-events-auto flex items-start gap-2.5 rounded-xl border bg-overlay backdrop-blur-md px-3.5 py-3 text-xs shadow-popover transition-all',
              item.variant === 'success' && 'border-status-complete/40 text-text-main',
              item.variant === 'error' && 'border-status-missed/40 text-text-main',
              item.variant === 'info' && 'border-accent/40 text-text-main'
            )}
          >
            {item.variant === 'success' && (
              <CheckCircle2 className="w-4 h-4 text-status-complete shrink-0 mt-0.5" />
            )}
            {item.variant === 'error' && (
              <AlertTriangle className="w-4 h-4 text-status-missed shrink-0 mt-0.5" />
            )}
            {item.variant === 'info' && <Info className="w-4 h-4 text-accent shrink-0 mt-0.5" />}
            <span className="flex-1 leading-relaxed font-medium">{item.message}</span>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              className="p-0.5 rounded text-text-muted hover:text-text-main shrink-0"
              aria-label={t.common.close}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      pushToast: () => {},
      success: () => {},
      info: () => {},
      error: () => {},
    };
  }
  return ctx;
}
