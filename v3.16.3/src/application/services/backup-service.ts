// src/application/services/backup-service.ts
import { invoke } from '@tauri-apps/api/core';
import { save, open } from '@tauri-apps/plugin-dialog';
import { writeTextFile, readTextFile } from '@tauri-apps/plugin-fs';

const ALL_TABLES = [
  'app_preferences',
  'categories',
  'habits',
  'habit_schedule_versions',
  'habit_pause_periods',
  'habit_logs',
  'goals',
  'projects',
  'tasks',
  'study_sessions',
  'study_reviews',
  'practice_logs',
  'knowledge_notes',
  'mock_exams',
  'mock_exam_subjects',
  'exam_institutes',
];

interface QueryResult {
  rows: any[];
}

export class BackupService {
  private static async fetchTable(table: string): Promise<any[]> {
    const res = await invoke<QueryResult>('db_query', {
      sql: `SELECT * FROM ${table};`,
      params: [],
      method: 'all',
    });
    return res.rows ?? [];
  }

  static async exportBackup(format: 'db' | 'json' | 'csv' | 'xlsx'): Promise<{ success: boolean; path?: string }> {
    const today = new Date().toISOString().slice(0, 10);

    const defaultPath = `daymark-backup-${today}.${format}`;
    const targetPath = await save({
      defaultPath,
      filters: [
        {
          name: `${format.toUpperCase()} Backup`,
          extensions: [format],
        },
      ],
    });

    if (!targetPath) {
      return { success: false };
    }

    if (format === 'db') {
      await invoke('backup_db_binary', { targetPath });
      return { success: true, path: targetPath };
    }

    // Fetch data for all tables
    const tableData: Record<string, any[]> = {};
    for (const table of ALL_TABLES) {
      tableData[table] = await this.fetchTable(table);
    }

    if (format === 'json') {
      const payload = {
        appVersion: '3.16.3',
        backupFormatVersion: '2.0.0',
        exportedAtUtc: new Date().toISOString(),
        tables: tableData,
      };
      await writeTextFile(targetPath, JSON.stringify(payload, null, 2));
      return { success: true, path: targetPath };
    }

    if (format === 'csv') {
      // Prepend UTF-8 BOM
      let csvContent = '\uFEFF';
      for (const table of ALL_TABLES) {
        const rows = tableData[table] || [];
        csvContent += `=== TABLE: ${table} ===\n`;
        if (rows.length > 0) {
          const headers = Object.keys(rows[0]);
          csvContent += headers.map((h) => `"${h}"`).join(',') + '\n';
          for (const row of rows) {
            const values = headers.map((h) => {
              const val = row[h];
              if (val === null || val === undefined) return '';
              const strVal = typeof val === 'object' ? JSON.stringify(val) : String(val);
              return `"${strVal.replace(/"/g, '""')}"`;
            });
            csvContent += values.join(',') + '\n';
          }
        }
        csvContent += '\n';
      }
      await writeTextFile(targetPath, csvContent);
      return { success: true, path: targetPath };
    }

    if (format === 'xlsx') {
      const sheetsData = ALL_TABLES.map((table) => {
        const rows = tableData[table] || [];
        const headers = rows.length > 0 ? Object.keys(rows[0]) : ['id'];
        const formattedRows = rows.map((row) =>
          headers.map((h) => {
            const val = row[h];
            if (val === null || val === undefined) return null;
            return val;
          })
        );
        return {
          sheet_name: table.slice(0, 31),
          headers,
          rows: formattedRows,
        };
      });

      await invoke('export_excel_file', { targetPath, sheetsData });
      return { success: true, path: targetPath };
    }

    return { success: false };
  }

  static async restoreBackup(): Promise<{ success: boolean; reloadRequired?: boolean }> {
    const selected = await open({
      multiple: false,
      filters: [
        {
          name: 'Daymark Backup',
          extensions: ['db', 'json'],
        },
      ],
    });

    if (!selected) return { success: false };
    const sourcePath = typeof selected === 'string' ? selected : selected[0];
    if (!sourcePath) return { success: false };

    if (sourcePath.endsWith('.db')) {
      await invoke('restore_db_binary', { sourcePath });
      window.location.reload();
      return { success: true, reloadRequired: true };
    }

    if (sourcePath.endsWith('.json')) {
      const text = await readTextFile(sourcePath);
      const raw = JSON.parse(text);

      const tables = raw.tables || {
        app_preferences: raw.preferences,
        categories: raw.categories,
        habits: raw.habits,
        habit_schedule_versions: raw.habitScheduleVersions,
        habit_pause_periods: raw.habitPausePeriods,
        habit_logs: raw.habitLogs,
        goals: raw.goals,
        projects: raw.projects,
        tasks: raw.tasks,
        study_sessions: raw.studySessions,
        study_reviews: raw.studyReviews,
        practice_logs: raw.practiceLogs,
        knowledge_notes: raw.knowledgeNotes,
        mock_exams: raw.mockExams,
        mock_exam_subjects: raw.mockExamSubjects,
      };

      const statements: Array<{ sql: string; params: any[] }> = [];

      // Delete in reverse FK order
      const reverseTables = [...ALL_TABLES].reverse();
      for (const t of reverseTables) {
        statements.push({ sql: `DELETE FROM ${t};`, params: [] });
      }

      // Insert into each table
      for (const table of ALL_TABLES) {
        const rows = tables[table];
        if (!Array.isArray(rows) || rows.length === 0) continue;

        for (const row of rows) {
          // If knowledge_notes, strip nonexistent columns tags_csv and updated_at
          if (table === 'knowledge_notes') {
            delete row.tags_csv;
            delete row.updated_at;
          }

          const cols = Object.keys(row);
          const placeholders = cols.map(() => '?').join(', ');
          const sql = `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders});`;
          const params = cols.map((c) => row[c]);
          statements.push({ sql, params });
        }
      }

      await invoke('db_batch', { statements });
      window.location.reload();
      return { success: true, reloadRequired: true };
    }

    return { success: false };
  }
}

export const exportBinaryDbBackup = () => BackupService.exportBackup('db');
export const exportMultiSheetExcel = () => BackupService.exportBackup('xlsx');
export const exportJsonBackup = () => BackupService.exportBackup('json');
export const exportSessionsCsv = () => BackupService.exportBackup('csv');
export const restoreAnyBackup = () => BackupService.restoreBackup();

