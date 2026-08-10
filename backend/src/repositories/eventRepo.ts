import { all, get, run, transaction } from './base.js';
import type { Event, EventRound, RoundTemplateSlot } from '../types/index.js';

export interface ListOptions {
  type?: string;
  status?: string;
  featured?: boolean;
  category?: string;
  search?: string;
  exhibition_kind?: 'permanent' | 'special';
  limit?: number;
  offset?: number;
}

/** ระยะเวลาที่ระบบสร้างรอบอัตโนมัติให้ล่วงหน้า (วัน) */
export const PERMANENT_WINDOW_DAYS = 90;

const SELECT = `SELECT * FROM events`;

function where(options: ListOptions): { clause: string; params: (string | number)[] } {
  const conds: string[] = [];
  const params: (string | number)[] = [];
  if (options.type) { conds.push('type = ?'); params.push(options.type); }
  if (options.status) { conds.push('status = ?'); params.push(options.status); }
  if (options.featured) { conds.push('is_featured = 1'); }
  if (options.category) { conds.push('category = ?'); params.push(options.category); }
  if (options.search) { conds.push('(title LIKE ? OR subtitle LIKE ? OR description LIKE ?)'); params.push(`%${options.search}%`, `%${options.search}%`, `%${options.search}%`); }
  if (options.exhibition_kind === 'special') conds.push("exhibition_kind = 'special'");
  else if (options.exhibition_kind === 'permanent') conds.push("(exhibition_kind = 'permanent' OR exhibition_kind IS NULL)");
  return { clause: conds.length ? `WHERE ${conds.join(' AND ')}` : '', params };
}

export function defaultTemplate(event: { price: number; capacity: number }): RoundTemplateSlot[] {
  return [
    { label: 'รอบเช้า', start_time: '09:00', end_time: '10:00', price: Number(event.price ?? 0), capacity: Number(event.capacity ?? 0) },
    { label: 'รอบบ่าย', start_time: '13:00', end_time: '14:00', price: Number(event.price ?? 0), capacity: Number(event.capacity ?? 0) },
  ];
}

export function parseTemplate(event: Event): RoundTemplateSlot[] {
  if (!event.round_template) return defaultTemplate(event);
  try {
    const parsed = JSON.parse(event.round_template);
    if (Array.isArray(parsed) && parsed.length) {
      return parsed.map((s: Record<string, unknown>) => ({
        label: String(s.label ?? ''),
        start_time: String(s.start_time ?? ''),
        end_time: s.end_time ? String(s.end_time) : null,
        price: Number(s.price ?? event.price ?? 0),
        capacity: Number(s.capacity ?? event.capacity ?? 0),
      }));
    }
  } catch { /* ignore malformed template */ }
  return defaultTemplate(event);
}

/** คืน event ให้ frontend โดย round_template เป็น array (หรือ null) แทน JSON string */
export function apiEvent(
  event: Event & { rounds?: EventRound[] },
): Omit<Event, 'round_template'> & { rounds?: EventRound[]; round_template: RoundTemplateSlot[] | null } {
  let template: RoundTemplateSlot[] | null = null;
  if (event.round_template) {
    try {
      const parsed = JSON.parse(event.round_template);
      if (Array.isArray(parsed)) template = parsed as RoundTemplateSlot[];
    } catch { /* ignore */ }
  }
  const { round_template: _t, ...rest } = event;
  return { ...rest, round_template: template };
}

function fmtDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function isOperatingDay(d: Date): boolean {
  // เปิดอังคาร–อาทิตย์ (getDay(): อาทิตย์=0, จันทร์=1) => ปิดวันจันทร์
  return d.getDay() !== 1;
}

function operatingDates(from: Date, to: Date): string[] {
  const out: string[] = [];
  const d = new Date(from);
  while (d <= to) {
    if (isOperatingDay(d)) out.push(fmtDate(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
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
      `INSERT INTO events (type, exhibition_kind, round_template, title, slug, subtitle, description, category, image, banner, status, start_date, end_date, instructor, price, capacity, venue, is_featured)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      data.type || 'event',
      data.exhibition_kind ?? null,
      data.round_template ?? null,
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
    const allowed = ['title', 'slug', 'subtitle', 'description', 'category', 'image', 'banner', 'status', 'start_date', 'end_date', 'instructor', 'price', 'capacity', 'venue', 'is_featured', 'exhibition_kind'];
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

  /** สร้าง/ซิงค์รอบอัตโนมัติของนิทรรศการถาวรจาก round_template สำหรับทุกวันทำการล่วงหน้า */
  generatePermanentRounds(eventId: number): number {
    const event = get<Event>('SELECT * FROM events WHERE id = ?', eventId);
    if (!event) return 0;
    const slots = parseTemplate(event);

    const now = new Date();
    const from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const to = new Date(from);
    to.setDate(from.getDate() + PERMANENT_WINDOW_DAYS);
    const targetDates = operatingDates(from, to);

    const target = new Set<string>();
    const targetRows: Array<{ date: string; slot: RoundTemplateSlot }> = [];
    for (const date of targetDates) {
      for (const slot of slots) {
        target.add(`${date}|${slot.start_time}`);
        targetRows.push({ date, slot });
      }
    }

    const existing = all<EventRound>('SELECT * FROM event_rounds WHERE event_id = ?', eventId);
    let created = 0;

    for (const row of targetRows) {
      const match = existing.find((r) => r.date === row.date && (r.start_time ?? '') === row.slot.start_time);
      if (match) {
        if (match.booked === 0) {
          run(
            "UPDATE event_rounds SET start_time = ?, end_time = ?, label = ?, price = ?, capacity = ?, status = 'open' WHERE id = ?",
            row.slot.start_time, row.slot.end_time, row.slot.label, row.slot.price, row.slot.capacity, match.id,
          );
        }
      } else {
        run(
          "INSERT INTO event_rounds (event_id, date, start_time, end_time, label, price, capacity, status) VALUES (?, ?, ?, ?, ?, ?, ?, 'open')",
          eventId, row.date, row.slot.start_time, row.slot.end_time, row.slot.label, row.slot.price, row.slot.capacity,
        );
        created++;
      }
    }

    // ลบรอบที่ไม่อยู่ในตารางวันทำการปัจจุบัน เฉพาะรอบที่ยังไม่มีคนจอง
    for (const r of existing) {
      if (r.booked === 0 && !target.has(`${r.date}|${r.start_time ?? ''}`)) {
        run('DELETE FROM event_rounds WHERE id = ?', r.id);
      }
    }

    return created;
  },

  /** ตั้งค่า template รอบเช้า/บ่าย แล้วสร้างรอบอัตโนมัติทันที */
  setPermanentTemplate(eventId: number, template: RoundTemplateSlot[]): void {
    run('UPDATE events SET round_template = ?, updated_at = datetime("now") WHERE id = ?', JSON.stringify(template), eventId);
    eventRepo.generatePermanentRounds(eventId);
  },

  /** เติม exhibition_kind + สร้างรอบให้ permanent ทั้งหมด (ใช้ตอนเริ่มระบบ) */
  ensurePermanentRounds(): void {
    const events = all<Event>("SELECT * FROM events WHERE type = 'exhibition' AND (exhibition_kind = 'permanent' OR exhibition_kind IS NULL)");
    for (const e of events) {
      run("UPDATE events SET exhibition_kind = 'permanent' WHERE id = ?", e.id);
      if (!e.round_template) {
        run("UPDATE events SET round_template = ?, updated_at = datetime('now') WHERE id = ?", JSON.stringify(defaultTemplate(e)), e.id);
      }
      eventRepo.generatePermanentRounds(e.id);
    }
  },
};