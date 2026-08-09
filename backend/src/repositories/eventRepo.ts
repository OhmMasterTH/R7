import { all, get, run, transaction } from './base.js';
import type { Event, EventRound } from '../types/index.js';

export interface ListOptions {
  type?: string;
  status?: string;
  featured?: boolean;
  category?: string;
  search?: string;
  limit?: number;
  offset?: number;
}

const SELECT = `SELECT * FROM events`;

function where(options: ListOptions): { clause: string; params: (string | number)[] } {
  const conds: string[] = [];
  const params: (string | number)[] = [];
  if (options.type) { conds.push('type = ?'); params.push(options.type); }
  if (options.status) { conds.push('status = ?'); params.push(options.status); }
  if (options.featured) { conds.push('is_featured = 1'); }
  if (options.category) { conds.push('category = ?'); params.push(options.category); }
  if (options.search) { conds.push('(title LIKE ? OR subtitle LIKE ? OR description LIKE ?)'); params.push(`%${options.search}%`, `%${options.search}%`, `%${options.search}%`); }
  return { clause: conds.length ? `WHERE ${conds.join(' AND ')}` : '', params };
}

export const eventRepo = {
  list(options: ListOptions): Event[] {
    const { clause, params } = where(options);
    const limit = options.limit || 50;
    const offset = options.offset || 0;
    const events = all<Event>(`${SELECT} ${clause} ORDER BY is_featured DESC, id ASC LIMIT ? OFFSET ?`, ...params, limit, offset);
    if (!events.length) return events;
    const ids = events.map((e) => e.id);
    const rounds = all<EventRound>(
      `SELECT * FROM event_rounds WHERE event_id IN (${ids.map(() => '?').join(',')}) ORDER BY date, start_time`,
      ...ids,
    );
    const byEvent = new Map<number, EventRound[]>();
    for (const r of rounds) {
      const arr = byEvent.get(r.event_id) ?? [];
      arr.push(r);
      byEvent.set(r.event_id, arr);
    }
    return events.map((e) => ({ ...e, rounds: byEvent.get(e.id) ?? [] }));
  },

  count(options: ListOptions): number {
    const { clause, params } = where(options);
    const row = get<{ c: number }>(`SELECT COUNT(*) AS c FROM events ${clause}`, ...params);
    return row?.c ?? 0;
  },

  findById(id: number): Event | undefined {
    return get<Event>(`${SELECT} WHERE id = ?`, id);
  },

  findBySlug(slug: string): Event | undefined {
    return get<Event>(`${SELECT} WHERE slug = ?`, slug);
  },

  create(data: Partial<Event>): number {
    const result = run(
      `INSERT INTO events (type, title, slug, subtitle, description, category, image, banner, status, start_date, end_date, instructor, price, capacity, venue, is_featured)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      data.type || 'event',
      data.title,
      data.slug ?? null,
      data.subtitle ?? null,
      data.description ?? null,
      data.category ?? null,
      data.image ?? null,
      data.banner ?? null,
      data.status ?? 'published',
      data.start_date ?? null,
      data.end_date ?? null,
      data.instructor ?? null,
      data.price ?? 0,
      data.capacity ?? 0,
      data.venue ?? null,
      data.is_featured ?? 0,
    );
    return result.lastInsertRowid;
  },

  update(id: number, fields: Partial<Event>): void {
    const allowed = ['title', 'slug', 'subtitle', 'description', 'category', 'image', 'banner', 'status', 'start_date', 'end_date', 'instructor', 'price', 'capacity', 'venue', 'is_featured'];
    const entries = Object.entries(fields).filter(([k]) => allowed.includes(k) && fields[k as keyof Event] !== undefined);
    if (!entries.length) return;
    const sets = entries.map(([k]) => `${k} = ?`).join(', ');
    run(`UPDATE events SET ${sets}, updated_at = datetime('now') WHERE id = ?`, ...entries.map(([, v]) => v as never), id);
  },

  remove(id: number): void {
    run('DELETE FROM events WHERE id = ?', id);
  },

  removeRound(id: number): void {
    run('DELETE FROM event_rounds WHERE id = ?', id);
  },

  removeEventWithDeps(id: number): void {
    transaction(() => {
      const rounds = all<{ id: number }>('SELECT id FROM event_rounds WHERE event_id = ?', id).map((r) => Number(r.id));
      const bids = all<{ booking_id: number }>(
        `SELECT DISTINCT bi.booking_id FROM booking_items bi
         WHERE bi.event_id = ? OR bi.event_round_id IN (SELECT id FROM event_rounds WHERE event_id = ?)`,
        id,
        id,
      ).map((r) => Number(r.booking_id));

      if (bids.length) {
        const inB = bids.map(() => '?').join(',');
        const tickets = all<{ id: number }>(`SELECT id FROM tickets WHERE booking_id IN (${inB})`, ...bids).map((t) => Number(t.id));
        if (tickets.length) {
          const inT = tickets.map(() => '?').join(',');
          run(`DELETE FROM ticket_qr WHERE ticket_id IN (${inT})`, ...tickets);
          run(`DELETE FROM checkins WHERE ticket_id IN (${inT})`, ...tickets);
        }
        run(`DELETE FROM booking_visitors WHERE booking_id IN (${inB})`, ...bids);
        run(`DELETE FROM tickets WHERE booking_id IN (${inB})`, ...bids);
        run(`DELETE FROM payments WHERE booking_id IN (${inB})`, ...bids);
      }

      const inR = rounds.length ? `(${rounds.map(() => '?').join(',')})` : '(SELECT 0 WHERE 0)';
      run(`DELETE FROM booking_items WHERE event_id = ? OR event_round_id IN ${inR}`, id, ...rounds);
      if (bids.length) {
        const inB = bids.map(() => '?').join(',');
        run(`DELETE FROM bookings WHERE id IN (${inB})`, ...bids);
      }
      run(`DELETE FROM waiting_lists WHERE event_id = ? OR event_round_id IN ${inR}`, id, ...rounds);
      for (const rid of rounds) run('DELETE FROM event_rounds WHERE id = ?', rid);
      run('DELETE FROM events WHERE id = ?', id);
    });
  },

  removeRoundWithDeps(id: number): void {
    transaction(() => {
      const bids = all<{ booking_id: number }>(
        'SELECT DISTINCT bi.booking_id FROM booking_items bi WHERE bi.event_round_id = ?',
        id,
      ).map((r) => Number(r.booking_id));

      if (bids.length) {
        const inB = bids.map(() => '?').join(',');
        const tickets = all<{ id: number }>(`SELECT id FROM tickets WHERE booking_id IN (${inB})`, ...bids).map((t) => Number(t.id));
        if (tickets.length) {
          const inT = tickets.map(() => '?').join(',');
          run(`DELETE FROM ticket_qr WHERE ticket_id IN (${inT})`, ...tickets);
          run(`DELETE FROM checkins WHERE ticket_id IN (${inT})`, ...tickets);
        }
        run(`DELETE FROM booking_visitors WHERE booking_id IN (${inB})`, ...bids);
        run(`DELETE FROM tickets WHERE booking_id IN (${inB})`, ...bids);
        run(`DELETE FROM payments WHERE booking_id IN (${inB})`, ...bids);
      }

      run('DELETE FROM booking_items WHERE event_round_id = ?', id);
      if (bids.length) {
        const inB = bids.map(() => '?').join(',');
        run(`DELETE FROM bookings WHERE id IN (${inB})`, ...bids);
      }
      run('DELETE FROM waiting_lists WHERE event_round_id = ?', id);
      run('DELETE FROM event_rounds WHERE id = ?', id);
    });
  },

  rounds(eventId: number): EventRound[] {
    return all<EventRound>('SELECT * FROM event_rounds WHERE event_id = ? ORDER BY date, start_time', eventId);
  },

  roundById(id: number): EventRound | undefined {
    return get<EventRound>('SELECT * FROM event_rounds WHERE id = ?', id);
  },

  createRound(data: Partial<EventRound>): number {
    const result = run(
      `INSERT INTO event_rounds (event_id, date, start_time, end_time, label, price, capacity, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      data.event_id!,
      data.date!,
      data.start_time ?? null,
      data.end_time ?? null,
      data.label ?? null,
      data.price ?? 0,
      data.capacity ?? 0,
      data.status ?? 'open',
    );
    return result.lastInsertRowid;
  },

  updateRound(id: number, fields: Partial<EventRound>): void {
    const allowed = ['date', 'start_time', 'end_time', 'label', 'price', 'capacity', 'status'];
    const entries = Object.entries(fields).filter(([k]) => allowed.includes(k) && fields[k as keyof EventRound] !== undefined);
    if (!entries.length) return;
    const sets = entries.map(([k]) => `${k} = ?`).join(', ');
    run(`UPDATE event_rounds SET ${sets} WHERE id = ?`, ...entries.map(([, v]) => v as never), id);
  },
};