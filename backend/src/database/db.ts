import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });

export const db = new DatabaseSync(config.dbFile);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function migrate(): void {
  const schema = fs.readFileSync(path.resolve(__dirname, '../migrations/schema.sql'), 'utf-8');
  db.exec(schema);
  const cols = db.prepare("PRAGMA table_info(bookings)").all() as Array<{ name: string }>;
  if (cols.length && !cols.some((c) => c.name === 'group_name')) {
    db.exec('ALTER TABLE bookings ADD COLUMN group_name TEXT');
  }
  const ecols = db.prepare("PRAGMA table_info(events)").all() as Array<{ name: string }>;
  if (ecols.length) {
    if (!ecols.some((c) => c.name === 'exhibition_kind')) db.exec('ALTER TABLE events ADD COLUMN exhibition_kind TEXT');
    if (!ecols.some((c) => c.name === 'round_template')) db.exec('ALTER TABLE events ADD COLUMN round_template TEXT');
    db.exec("UPDATE events SET exhibition_kind = 'permanent' WHERE type = 'exhibition' AND exhibition_kind IS NULL");
  }
  const wcols = db.prepare('PRAGMA table_info(waiting_lists)').all() as Array<{ name: string }>;
  if (wcols.length && !wcols.some((c) => c.name === 'redeem_token')) {
    db.exec('ALTER TABLE waiting_lists ADD COLUMN redeem_token TEXT');
  }
  console.log('[db] migrations applied');
}

export type SQLiteValue = null | number | bigint | string | Uint8Array;

export function all<T = unknown>(sql: string, ...params: unknown[]): T[] {
  return db.prepare(sql).all(...(params as never[])) as T[];
}

export function get<T = unknown>(sql: string, ...params: unknown[]): T | undefined {
  return db.prepare(sql).get(...(params as never[])) as T | undefined;
}

export function run(sql: string, ...params: unknown[]): { changes: number; lastInsertRowid: number } {
  const result = db.prepare(sql).run(...(params as never[]));
  return { changes: Number(result.changes), lastInsertRowid: Number(result.lastInsertRowid) };
}

export function transaction<T>(fn: () => T): T {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export default db;
