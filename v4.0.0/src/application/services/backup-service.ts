import { invokeCommand, isTauriRuntime } from '@/infrastructure/platform/tauri-bridge';
import { getBrowserDb } from '@/infrastructure/repositories/browser-fallback';
import { AppError } from '@/application/errors/app-error';

export type BackupExportFormat = 'db' | 'json' | 'csv' | 'xlsx';

export interface ExportResult {
  success: boolean;
  path?: string;
  checksumSha256?: string;
  cancelled?: boolean;
}

export interface RestoreResult {
  success: boolean;
  cancelled?: boolean;
  reloadRequired?: boolean;
}

export const backupService = {
  async exportBackup(format: BackupExportFormat): Promise<ExportResult> {
    const today = new Date().toISOString().slice(0, 10);
    const defaultName = `daymark-v4-backup-${today}.${format}`;

    if (!isTauriRuntime()) {
      // Browser preview fallback: trigger JSON download cleanly
      if (format !== 'json') {
        throw new AppError('ERR_INVALID_INPUT', 'Binary/XLSX export requires the native Daymark desktop app');
      }
      const payload = {
        appVersion: '4.0.0',
        backupFormatVersion: '2.0.0',
        exportedAtUtc: new Date().toISOString(),
        tables: getBrowserDb(),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = defaultName;
      a.click();
      URL.revokeObjectURL(url);
      return { success: true, path: defaultName };
    }

    const { save } = await import('@tauri-apps/plugin-dialog');
    const targetPath = await save({
      defaultPath: defaultName,
      filters: [{ name: `${format.toUpperCase()} Backup`, extensions: [format] }],
    });

    if (!targetPath) {
      return { success: false, cancelled: true };
    }

    switch (format) {
      case 'db':
        return invokeCommand<ExportResult>('backup_db_binary', { targetPath });
      case 'json':
        return invokeCommand<ExportResult>('export_json_snapshot', { targetPath });
      case 'csv':
        return invokeCommand<ExportResult>('export_csv_bundle', { targetPath });
      case 'xlsx':
        return invokeCommand<ExportResult>('export_excel_workbook', { targetPath });
    }
  },

  async restoreBackup(): Promise<RestoreResult> {
    if (!isTauriRuntime()) {
      throw new AppError('ERR_RESTORE_FAILED', 'Database restore requires the native Daymark desktop app');
    }

    const { open } = await import('@tauri-apps/plugin-dialog');
    const selected = await open({
      multiple: false,
      filters: [{ name: 'Daymark Backup', extensions: ['db', 'json'] }],
    });

    if (!selected) return { success: false, cancelled: true };
    const sourcePath = typeof selected === 'string' ? selected : selected[0];
    if (!sourcePath) return { success: false, cancelled: true };

    if (sourcePath.toLowerCase().endsWith('.db')) {
      await invokeCommand('restore_db_binary', { sourcePath });
      return { success: true, reloadRequired: true };
    }

    if (sourcePath.toLowerCase().endsWith('.json')) {
      await invokeCommand('restore_json_snapshot', { sourcePath });
      return { success: true, reloadRequired: true };
    }

    throw new AppError('ERR_INVALID_INPUT', 'Unsupported backup file extension');
  },
};
