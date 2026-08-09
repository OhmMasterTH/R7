import { all, get, run, transaction } from '../database/db.js';
import type { SQLiteValue } from '../database/db.js';

export { all, get, run, transaction };
export type { SQLiteValue };

export function countRows(sql: string, ...params: unknown[]): number {
  const row = get<{ c: number }>(sql, ...params);
  return row?.c ?? 0;
}
