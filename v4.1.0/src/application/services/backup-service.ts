import {
  invokeCommand,
  isMobileRuntime,
  isTauriRuntime,
} from '@/infrastructure/platform/tauri-bridge';
import { getBrowserDb, persistBrowserDb } from '@/infrastructure/repositories/browser-fallback';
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

function triggerBlobDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function pickLocalJsonFile(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.style.display = 'none';
    document.body.appendChild(input);

    let settled = false;
    const cleanup = () => {
      if (input.parentNode) input.parentNode.removeChild(input);
    };

    input.onchange = async () => {
      settled = true;
      const file = input.files?.[0];
      cleanup();
      if (!file) {
        resolve(null);
        return;
      }
      try {
        const text = await file.text();
        resolve(text);
      } catch {
        resolve(null);
      }
    };

    input.oncancel = () => {
      settled = true;
      cleanup();
      resolve(null);
    };

    window.addEventListener(
      'focus',
      () => {
        window.setTimeout(() => {
          if (!settled) {
            cleanup();
            resolve(null);
          }
        }, 500);
      },
      { once: true }
    );

    input.click();
  });
}

export const backupService = {
  async exportBackup(format: BackupExportFormat): Promise<ExportResult> {
    const today = new Date().toISOString().slice(0, 10);
    const defaultName = `daymark-v4.1-backup-${today}.${format}`;

    // Browser preview fallback
    if (!isTauriRuntime()) {
      if (format !== 'json') {
        throw new AppError(
          'ERR_INVALID_INPUT',
          'Binary/XLSX/CSV export requires the native Daymark app'
        );
      }
      const payload = {
        appVersion: '4.1.0',
        backupFormatVersion: '2.0.0',
        exportedAtUtc: new Date().toISOString(),
        tables: getBrowserDb(),
      };
      triggerBlobDownload(JSON.stringify(payload, null, 2), defaultName, 'application/json');
      return { success: true, path: defaultName };
    }

    // Android / Mobile Tauri path: use in-memory verified string export & WebView download/share
    if (isMobileRuntime()) {
      if (format === 'json') {
        const res = await invokeCommand<{
          success: boolean;
          content: string;
          checksumSha256: string;
        }>('export_json_string');
        triggerBlobDownload(res.content, defaultName, 'application/json');
        return { success: true, path: defaultName, checksumSha256: res.checksumSha256 };
      }
      if (format === 'csv') {
        const res = await invokeCommand<{ success: boolean; content: string }>('export_csv_string');
        triggerBlobDownload(res.content, defaultName, 'text/csv;charset=utf-8');
        return { success: true, path: defaultName };
      }
      throw new AppError(
        'ERR_INVALID_INPUT',
        'On Android, use Verified JSON (.json) or CSV (.csv) backup export.'
      );
    }

    // Desktop Tauri path (Windows / macOS / Linux)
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
    // Browser preview JSON restore
    if (!isTauriRuntime()) {
      const text = await pickLocalJsonFile();
      if (!text) return { success: false, cancelled: true };
      try {
        const parsed = JSON.parse(text) as { tables?: ReturnType<typeof getBrowserDb> };
        if (!parsed.tables) throw new Error('Invalid JSON');
        Object.assign(getBrowserDb(), parsed.tables);
        persistBrowserDb();
        return { success: true, reloadRequired: true };
      } catch {
        throw new AppError('ERR_RESTORE_FAILED');
      }
    }

    // Android / Mobile Tauri JSON restore via file input + Rust SHA-256 verified atomic restore
    if (isMobileRuntime()) {
      const jsonText = await pickLocalJsonFile();
      if (!jsonText) return { success: false, cancelled: true };
      await invokeCommand('restore_json_string', { jsonText });
      return { success: true, reloadRequired: true };
    }

    // Desktop Tauri path (.db or .json)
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
