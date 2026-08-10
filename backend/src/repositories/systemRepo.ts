import { all, get, run } from './base.js';
import { db } from '../database/db.js';

export const settingsRepo = {
  all() {
    const rows = all<{ key: string; value: string | null; group_name: string | null }>('SELECT * FROM settings ORDER BY group_name, key');
    return rows;
  },
  get(key: string): string | null {
    return get<{ value: string | null }>('SELECT value FROM settings WHERE key = ?', key)?.value ?? null;
  },
  getJson<T>(key: string, fallback: T): T {
    const raw = this.get(key);
    if (!raw) return fallback;
    try { return JSON.parse(raw) as T; } catch { return fallback; }
  },
  set(key: string, value: string, group?: string): void {
    run(
      `INSERT INTO settings (key, value, group_name, updated_at) VALUES (?, ?, ?, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, group_name = COALESCE(excluded.group_name, settings.group_name), updated_at = datetime('now')`,
      key, value, group ?? null,
    );
  },
  setJson(key: string, value: unknown, group?: string): void {
    this.set(key, JSON.stringify(value), group);
  },
  delete(key: string): void {
    run('DELETE FROM settings WHERE key = ?', key);
  },
};

export const notificationRepo = {
  create(data: { user_id?: number | null; member_id?: number | null; channel: string; type?: string | null; title: string; body?: string | null }): number {
    return run(
      `INSERT INTO notifications (user_id, member_id, channel, type, title, body) VALUES (?, ?, ?, ?, ?, ?)`,
      data.user_id ?? null, data.member_id ?? null, data.channel, data.type ?? null, data.title, data.body ?? null,
    ).lastInsertRowid;
  },
  list(userId?: number, limit = 50) {
    return all('SELECT * FROM notifications WHERE (? IS NULL OR user_id = ?) ORDER BY created_at DESC LIMIT ?', userId ?? null, userId ?? null, limit);
  },
};

export const activityRepo = {
  log(data: { user_id?: number | null; action: string; entity?: string | null; entity_id?: number | null; meta?: unknown | null; ip?: string | null }): void {
    run(
      `INSERT INTO activity_logs (user_id, action, entity, entity_id, meta, ip) VALUES (?, ?, ?, ?, ?, ?)`,
      data.user_id ?? null, data.action, data.entity ?? null, data.entity_id ?? null,
      data.meta ? JSON.stringify(data.meta) : null, data.ip ?? null,
    );
  },
  recent(limit = 50) {
    return all(
      `SELECT a.*, u.full_name AS user_name FROM activity_logs a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.created_at DESC LIMIT ?`,
      limit,
    );
  },
};

export interface AnalyticsEvent {
  visitor_id?: string | null;
  user_id?: number | null;
  event: string;
  category?: string | null;
  label?: string | null;
  page?: string | null;
  properties?: unknown | null;
  session_id?: string | null;
}

export const analyticsRepo = {
  track(events: AnalyticsEvent[]): number {
    if (!events.length) return 0;
    const stmt = db.prepare(
      `INSERT INTO analytics_events (visitor_id, user_id, event, category, label, page, properties, session_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const now = new Date().toISOString();
    for (const e of events) {
      stmt.run(
        e.visitor_id ?? null,
        e.user_id ?? null,
        e.event,
        e.category ?? null,
        e.label ?? null,
        e.page ?? null,
        e.properties ? JSON.stringify(e.properties) : null,
        e.session_id ?? null,
      );
    }
    return events.length;
  },
  summary() {
    const totals = get<{ total: number; visitors: number; pages: number; sessions: number; last_24h: number }>(
      `SELECT
         COUNT(*) AS total,
         COUNT(DISTINCT visitor_id) AS visitors,
         COUNT(DISTINCT page) AS pages,
         COUNT(DISTINCT session_id) AS sessions,
         SUM(CASE WHEN created_at >= datetime('now', '-1 day') THEN 1 ELSE 0 END) AS last_24h
       FROM analytics_events`,
    ) ?? { total: 0, visitors: 0, pages: 0, sessions: 0, last_24h: 0 };
    const byEvent = all<{ event: string; count: number }>(
      `SELECT event, COUNT(*) AS count FROM analytics_events GROUP BY event ORDER BY count DESC LIMIT 30`,
    );
    const byPage = all<{ page: string | null; count: number }>(
      `SELECT COALESCE(page, '(none)') AS page, COUNT(*) AS count FROM analytics_events WHERE page IS NOT NULL GROUP BY page ORDER BY count DESC LIMIT 20`,
    );
    const daily = all<{ date: string; count: number }>(
      `SELECT date(created_at) AS date, COUNT(*) AS count FROM analytics_events WHERE created_at >= datetime('now', '-14 days') GROUP BY date(created_at) ORDER BY date`,
    );
    return { totals, byEvent, byPage, daily };
  },
  recent(limit = 100) {
    return all(
      `SELECT * FROM analytics_events ORDER BY created_at DESC LIMIT ?`,
      limit,
    );
  },
};

export const newsRepo = {
  list(options: { status?: string; limit?: number; offset?: number } = {}) {
    const where = options.status ? 'WHERE status = ?' : '';
    return all(
      `SELECT * FROM news ${where} ORDER BY published_at DESC LIMIT ? OFFSET ?`,
      ...(options.status ? [options.status] : []),
      options.limit ?? 20,
      options.offset ?? 0,
    );
  },
  findBySlug(slug: string) {
    return get('SELECT * FROM news WHERE slug = ?', slug);
  },
  findById(id: number) {
    return get('SELECT * FROM news WHERE id = ?', id);
  },
  create(data: Record<string, unknown>): number {
    return run(
      `INSERT INTO news (title, slug, summary, content, image, published_at, status) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      data.title, data.slug ?? null, data.summary ?? null, data.content ?? null, data.image ?? null,
      data.published_at ?? new Date().toISOString(), data.status ?? 'published',
    ).lastInsertRowid;
  },
  update(id: number, fields: Partial<Record<string, unknown>>): void {
    const allowed = ['title', 'slug', 'summary', 'content', 'image', 'published_at', 'status'];
    const entries = Object.entries(fields).filter(([k]) => allowed.includes(k) && fields[k] !== undefined);
    if (!entries.length) return;
    run(`UPDATE news SET ${entries.map(([k]) => `${k} = ?`).join(', ')}, updated_at = datetime('now') WHERE id = ?`, ...entries.map(([, v]) => v as never), id);
  },
  remove(id: number): void {
    run('DELETE FROM news WHERE id = ?', id);
  },
};
