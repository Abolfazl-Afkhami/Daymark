import { drizzle } from 'drizzle-orm/sqlite-proxy';
import { invokeCommand } from '@/infrastructure/platform/tauri-bridge';
import * as schema from './schema';

export interface BatchStatement {
  sql: string;
  params?: unknown[];
}

export const db = drizzle(
  async (sql, params, method) => {
    const res = await invokeCommand<{ rows: unknown }>('db_query', {
      sql,
      params,
      method,
    });
    return { rows: (res?.rows ?? []) as unknown[] };
  },
  { schema }
);

export async function executeTransaction(
  statements: BatchStatement[]
): Promise<{ success: boolean }> {
  return invokeCommand<{ success: boolean }>('db_batch', { statements });
}

export async function searchNotesFtsIds(query: string): Promise<string[]> {
  return invokeCommand<string[]>('search_notes_fts', { query });
}
