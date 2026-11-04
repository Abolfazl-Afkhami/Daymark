import { invoke } from '@tauri-apps/api/core';
import { drizzle } from 'drizzle-orm/sqlite-proxy';
import * as schema from './schema';

export const db = drizzle(
  async (sql, params, method) => {
    try {
      const res = await invoke<{ rows: any }>('db_query', {
        sql,
        params,
        method,
      });
      return { rows: res?.rows ?? [] };
    } catch (e) {
      console.error('[DB Query Error]', e, { sql, params, method });
      throw e;
    }
  },
  { schema }
);

export async function executeTransaction(
  statements: { sql: string; params?: any[] }[]
): Promise<{ success: boolean }> {
  return await invoke<{ success: boolean }>('db_batch', { statements });
}
