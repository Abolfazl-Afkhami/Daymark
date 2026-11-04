// src/components/settings/BackupRestoreManager.tsx
import React, { useState } from 'react';
import {
  Download,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Database,
  FileSpreadsheet,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import { BackupService } from '@/application/services/backup-service';
import { useI18n } from '@/lib/i18n';

export function BackupRestoreManager({ onRefresh }: { onRefresh?: () => void }) {
  const { t } = useI18n();
  const [status, setStatus] = useState<'IDLE' | 'LOADING' | 'SUCCESS' | 'ERROR'>('IDLE');
  const [message, setMessage] = useState<string>('');

  const handleExport = async (format: 'db' | 'xlsx' | 'json' | 'csv') => {
    setStatus('LOADING');
    setMessage(t.settings.saving);

    try {
      const res = await BackupService.exportBackup(format);
      if (res.success && res.path) {
        setStatus('SUCCESS');
        setMessage(res.path);
      } else {
        setStatus('IDLE');
      }
    } catch (err: any) {
      setStatus('ERROR');
      setMessage(err?.message || t.common.error);
    }
  };

  const handleRestore = async () => {
    if (!confirm(t.settings.restoreConfirm)) {
      return;
    }

    setStatus('LOADING');
    setMessage(t.settings.restoringData);

    try {
      const res = await BackupService.restoreBackup();
      if (res.success) {
        setStatus('SUCCESS');
        setMessage(t.common.success);
        onRefresh?.();
      } else {
        setStatus('IDLE');
      }
    } catch (err: any) {
      setStatus('ERROR');
      setMessage(err?.message || t.common.error);
    }
  };

  return (
    <div className="bg-surface border border-border-subtle rounded-xl p-5 shadow-xs space-y-4">
      <div>
        <h2 className="text-base font-bold text-text-main flex items-center gap-2">
          <Database className="w-4 h-4 text-accent" />
          <span>{t.settings.backupTitle}</span>
        </h2>
        <p className="text-xs text-text-muted mt-1">
          {t.settings.backupDesc}
        </p>
      </div>

      {status === 'LOADING' && (
        <div className="p-3 rounded-lg bg-accent/10 border border-accent/20 text-accent text-xs animate-pulse">
          {message}
        </div>
      )}

      {status === 'SUCCESS' && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {status === 'ERROR' && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-xs">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => handleExport('db')}
          className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-accent text-white font-medium text-xs hover:opacity-95 shadow-xs transition-opacity"
        >
          <Database className="w-4 h-4" />
          <span>{t.settings.exportDbBtn}</span>
        </button>

        <button
          type="button"
          onClick={() => handleExport('xlsx')}
          className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-600 text-white font-medium text-xs hover:bg-emerald-700 shadow-xs transition-colors"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>{t.settings.exportXlsxBtn}</span>
        </button>

        <button
          type="button"
          onClick={() => handleExport('json')}
          className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-elevated hover:bg-accent/15 border border-border-subtle font-medium text-xs text-text-main transition-colors"
        >
          <Download className="w-4 h-4" />
          <span>{t.settings.exportJsonBtn}</span>
        </button>

        <button
          type="button"
          onClick={() => handleExport('csv')}
          className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-elevated hover:bg-accent/15 border border-border-subtle font-medium text-xs text-text-main transition-colors"
        >
          <FileText className="w-4 h-4" />
          <span>{t.settings.exportCsvBtn}</span>
        </button>
      </div>

      <div className="pt-3 border-t border-border-subtle flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleRestore}
          className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-xs font-semibold transition-colors"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{t.settings.restoreBtn}</span>
        </button>
      </div>
    </div>
  );
}
