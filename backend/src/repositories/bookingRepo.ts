import { all, get, run } from './base.js';
import type { Booking, Ticket } from '../types/index.js';

const BOOKING_SELECT = `SELECT b.*, u.email AS user_email, m.member_no
  FROM bookings b
  LEFT JOIN users u ON u.id = b.user_id
  LEFT JOIN members m ON m.id = b.member_id`;

export const bookingRepo = {
  create(data: Partial<Booking> & { booking_no: string; title: string }): number {
    const result = run(
      `INSERT INTO bookings
        (booking_no, member_id, user_id, booking_type, group_type, group_name, title, status, total_amount, discount, coupon_code,
         payment_status, visitor_count, contact_name, contact_email, contact_phone, special_request, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      data.booking_no,
      data.member_id ?? null,
      data.user_id ?? null,
      data.booking_type ?? 'individual',
      data.group_type ?? null,
      data.group_name ?? null,
      data.title,
      data.status ?? 'pending',
      data.total_amount ?? 0,
      data.discount ?? 0,
      data.coupon_code ?? null,
      data.payment_status ?? 'unpaid',
      data.visitor_count ?? 0,
      data.contact_name ?? null,
      data.contact_email ?? null,
      data.contact_phone ?? null,
      data.special_request ?? null,
      data.expires_at ?? null,
    );
    return result.lastInsertRowid;
  },

  findById(id: number) {
    return get<ReturnType<typeof mapBooking>>(`${BOOKING_SELECT} WHERE b.id = ?`, id);
  },

  findByNo(bookingNo: string) {
    return get<ReturnType<typeof mapBooking>>(`${BOOKING_SELECT} WHERE b.booking_no = ?`, bookingNo);
  },

  list(options: { status?: string; userId?: number; memberId?: number; search?: string; from?: string; to?: string; limit?: number; offset?: number } = {}) {
    const conds: string[] = [];
    const params: (string | number)[] = [];
    if (options.status) { conds.push('b.status = ?'); params.push(options.status); }
    if (options.userId) { conds.push('b.user_id = ?'); params.push(options.userId); }
    if (options.memberId) { conds.push('b.member_id = ?'); params.push(options.memberId); }
    if (options.search) {
      conds.push('(b.booking_no LIKE ? OR b.contact_name LIKE ? OR b.contact_email LIKE ? OR b.title LIKE ?)');
      const s = `%${options.search}%`;
      params.push(s, s, s, s);
    }
    if (options.from) { conds.push('date(b.created_at) >= date(?)'); params.push(options.from); }
    if (options.to) { conds.push('date(b.created_at) <= date(?)'); params.push(options.to); }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const rows = all<ReturnType<typeof mapBooking>>(
      `${BOOKING_SELECT} ${where} ORDER BY b.created_at DESC LIMIT ? OFFSET ?`,
      ...params,
      options.limit ?? 50,
      options.offset ?? 0,
    );
    return rows;
  },

  calendar(options: { status?: string; from?: string; to?: string } = {}) {
    const conds: string[] = [];
    const params: (string | number)[] = [];
    if (options.status) { conds.push('b.status = ?'); params.push(options.status); }
    if (options.from) { conds.push('date(r.date) >= date(?)'); params.push(options.from); }
    if (options.to) { conds.push('date(r.date) <= date(?)'); params.push(options.to); }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    return all<Record<string, unknown>>(
      `SELECT bi.id AS item_id, bi.booking_id, bi.event_id, bi.event_round_id, bi.quantity,
              bi.unit_price, bi.line_total,
              r.date, r.start_time, r.end_time, r.label AS round_label,
              e.title AS event_title, e.type AS event_type,
              b.booking_no, b.title AS booking_title, b.status AS booking_status,
              b.booking_type, b.visitor_count, b.total_amount, b.contact_name, b.contact_email
       FROM booking_items bi
       JOIN bookings b ON b.id = bi.booking_id
       JOIN events e ON e.id = bi.event_id
       LEFT JOIN event_rounds r ON r.id = bi.event_round_id
       ${where}
       ORDER BY r.date, r.start_time`,
      ...params,
    );
  },

  count(options: { status?: string; from?: string; to?: string } = {}): number {
    const conds: string[] = [];
    const params: (string | number)[] = [];
    if (options.status) { conds.push('b.status = ?'); params.push(options.status); }
    if (options.from) { conds.push('date(b.created_at) >= date(?)'); params.push(options.from); }
    if (options.to) { conds.push('date(b.created_at) <= date(?)'); params.push(options.to); }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const row = get<{ c: number }>(`SELECT COUNT(*) AS c FROM bookings b ${where}`, ...params);
    return row?.c ?? 0;
  },

  update(id: number, fields: Partial<Record<string, unknown>>): void {
    const allowed = ['status', 'total_amount', 'discount', 'coupon_code', 'payment_status', 'visitor_count', 'contact_name', 'contact_email', 'contact_phone', 'special_request', 'admin_note', 'expires_at', 'paid_at'];
    const entries = Object.entries(fields).filter(([k]) => allowed.includes(k) && fields[k] !== undefined);
    if (!entries.length) return;
    const sets = entries.map(([k]) => `${k} = ?`).join(', ');
    run(`UPDATE bookings SET ${sets}, updated_at = datetime('now') WHERE id = ?`, ...entries.map(([, v]) => v as never), id);
  },

  addItem(bookingId: number, data: { event_id: number; event_round_id: number; quantity: number; unit_price: number; line_total: number }): void {
    run(
      'INSERT INTO booking_items (booking_id, event_id, event_round_id, quantity, unit_price, line_total) VALUES (?, ?, ?, ?, ?, ?)',
      bookingId,
      data.event_id,
      data.event_round_id,
      data.quantity,
      data.unit_price,
      data.line_total,
    );
  },

  items(bookingId: number) {
    return all<Record<string, unknown>>(
      `SELECT bi.*, e.title AS event_title, e.type AS event_type, e.image AS event_image, e.venue,
              r.date, r.start_time, r.end_time, r.label AS round_label
       FROM booking_items bi
       JOIN events e ON e.id = bi.event_id
       LEFT JOIN event_rounds r ON r.id = bi.event_round_id
       WHERE bi.booking_id = ?`,
      bookingId,
    );
  },

  addVisitor(bookingId: number, data: { name?: string | null; email?: string | null; phone?: string | null; ticket_id?: number | null }): void {
    run(
      'INSERT INTO booking_visitors (booking_id, name, email, phone, ticket_id) VALUES (?, ?, ?, ?, ?)',
      bookingId,
      data.name ?? null,
      data.email ?? null,
      data.phone ?? null,
      data.ticket_id ?? null,
    );
  },

  visitors(bookingId: number) {
    return all('SELECT * FROM booking_visitors WHERE booking_id = ?', bookingId);
  },

  createTicket(data: Partial<Ticket> & { ticket_no: string; booking_id: number }): number {
    const result = run(
      `INSERT INTO tickets (ticket_no, booking_id, event_id, event_round_id, visitor_name, visitor_email, status, qr_uuid)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      data.ticket_no,
      data.booking_id,
      data.event_id ?? null,
      data.event_round_id ?? null,
      data.visitor_name ?? null,
      data.visitor_email ?? null,
      data.status ?? 'unused',
      data.qr_uuid ?? null,
    );
    return result.lastInsertRowid;
  },

  ticketById(id: number) {
    return get<Ticket & Record<string, unknown>>(
      `SELECT t.*, b.booking_no, b.contact_email, e.title AS event_title, e.venue,
              r.date, r.start_time, r.end_time, r.label AS round_label
       FROM tickets t
       JOIN bookings b ON b.id = t.booking_id
       LEFT JOIN events e ON e.id = t.event_id
       LEFT JOIN event_rounds r ON r.id = t.event_round_id
       WHERE t.id = ?`,
      id,
    );
  },

  ticketByUuid(uuid: string) {
    return get<Ticket & Record<string, unknown>>(
      `SELECT t.*, b.booking_no, b.contact_email, e.title AS event_title, e.venue,
              r.date, r.start_time, r.end_time, r.label AS round_label
       FROM tickets t
       JOIN bookings b ON b.id = t.booking_id
       LEFT JOIN events e ON e.id = t.event_id
       LEFT JOIN event_rounds r ON r.id = t.event_round_id
       WHERE t.qr_uuid = ?`,
      uuid,
    );
  },

  ticketByNo(ticketNo: string) {
    return get<Ticket & Record<string, unknown>>(
      `SELECT t.*, b.booking_no, b.contact_email, e.title AS event_title, e.venue,
              r.date, r.start_time, r.end_time, r.label AS round_label
       FROM tickets t
       JOIN bookings b ON b.id = t.booking_id
       LEFT JOIN events e ON e.id = t.event_id
       LEFT JOIN event_rounds r ON r.id = t.event_round_id
       WHERE t.ticket_no = ?`,
      ticketNo,
    );
  },

  ticketsForBooking(bookingId: number) {
    return all<Ticket & Record<string, unknown>>(
      `SELECT t.*, b.booking_no, e.title AS event_title, e.venue,
              r.date, r.start_time, r.end_time, r.label AS round_label
       FROM tickets t
       JOIN bookings b ON b.id = t.booking_id
       LEFT JOIN events e ON e.id = t.event_id
       LEFT JOIN event_rounds r ON r.id = t.event_round_id
       WHERE t.booking_id = ? ORDER BY t.id`,
      bookingId,
    );
  },

  updateTicket(id: number, fields: Partial<Record<string, unknown>>): void {
    const allowed = ['status', 'visitor_name', 'visitor_email', 'qr_uuid', 'used_at'];
    const entries = Object.entries(fields).filter(([k]) => allowed.includes(k) && fields[k] !== undefined);
    if (!entries.length) return;
    const sets = entries.map(([k]) => `${k} = ?`).join(', ');
    run(`UPDATE tickets SET ${sets} WHERE id = ?`, ...entries.map(([, v]) => v as never), id);
  },

  saveQr(ticketId: number, payload: string, image: string): void {
    run('INSERT INTO ticket_qr (ticket_id, payload, image) VALUES (?, ?, ?)', ticketId, payload, image);
  },

  qrForTicket(ticketId: number) {
    return get<{ id: number; ticket_id: number; payload: string; image: string }>(
      'SELECT * FROM ticket_qr WHERE ticket_id = ? ORDER BY id DESC LIMIT 1',
      ticketId,
    );
  },

  createPayment(data: { payment_no: string; booking_id?: number | null; order_id?: number | null; amount: number; method: string; status?: string; ref?: string | null }): number {
    const result = run(
      `INSERT INTO payments (payment_no, booking_id, order_id, amount, method, status, ref)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      data.payment_no,
      data.booking_id ?? null,
      data.order_id ?? null,
      data.amount,
      data.method,
      data.status ?? 'pending',
      data.ref ?? null,
    );
    return result.lastInsertRowid;
  },

  updatePayment(id: number, fields: Partial<Record<string, unknown>>): void {
    const allowed = ['status', 'ref', 'paid_at'];
    const entries = Object.entries(fields).filter(([k]) => allowed.includes(k) && fields[k] !== undefined);
    if (!entries.length) return;
    const sets = entries.map(([k]) => `${k} = ?`).join(', ');
    run(`UPDATE payments SET ${sets} WHERE id = ?`, ...entries.map(([, v]) => v as never), id);
  },

  paymentsForBooking(bookingId: number) {
    return all('SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC', bookingId);
  },

  addCheckin(data: { ticket_id: number; booking_id?: number | null; member_id?: number | null; checkin_by?: number | null; status: string; location?: string | null }): number {
    const result = run(
      `INSERT INTO checkins (ticket_id, booking_id, member_id, checkin_by, status, location) VALUES (?, ?, ?, ?, ?, ?)`,
      data.ticket_id,
      data.booking_id ?? null,
      data.member_id ?? null,
      data.checkin_by ?? null,
      data.status,
      data.location ?? null,
    );
    return result.lastInsertRowid;
  },

  checkinLog(ticketId: number) {
    return all('SELECT * FROM checkins WHERE ticket_id = ? ORDER BY created_at DESC', ticketId);
  },

  addWaiting(data: { event_id: number; event_round_id?: number | null; member_id?: number | null; name?: string | null; email?: string | null; phone?: string | null; quantity: number; position: number; redeem_token?: string | null }): number {
    const result = run(
      `INSERT INTO waiting_lists (event_id, event_round_id, member_id, name, email, phone, quantity, position, redeem_token)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      data.event_id,
      data.event_round_id ?? null,
      data.member_id ?? null,
      data.name ?? null,
      data.email ?? null,
      data.phone ?? null,
      data.quantity,
      data.position,
      data.redeem_token ?? null,
    );
    return result.lastInsertRowid;
  },

  waitingList(options: { eventId?: number; roundId?: number; status?: string } = {}) {
    const conds: string[] = [];
    const params: (string | number)[] = [];
    if (options.eventId) { conds.push('w.event_id = ?'); params.push(options.eventId); }
    if (options.roundId) { conds.push('w.event_round_id = ?'); params.push(options.roundId); }
    if (options.status) { conds.push('w.status = ?'); params.push(options.status); }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    return all<Record<string, unknown>>(
      `SELECT w.*, e.title AS event_title FROM waiting_lists w
       JOIN events e ON e.id = w.event_id ${where} ORDER BY w.position`,
      ...params,
    );
  },

  waitingById(id: number) {
    return get<Record<string, unknown>>('SELECT * FROM waiting_lists WHERE id = ?', id);
  },

  waitingByToken(token: string) {
    return get<Record<string, unknown>>(
      'SELECT w.*, e.title AS event_title FROM waiting_lists w JOIN events e ON e.id = w.event_id WHERE w.redeem_token = ?',
      token,
    );
  },

  updateWaiting(id: number, fields: Partial<Record<string, unknown>>): void {
    const allowed = ['status', 'position', 'reserved_until', 'redeem_token'];
    const entries = Object.entries(fields).filter(([k]) => allowed.includes(k) && fields[k] !== undefined);
    if (!entries.length) return;
    const sets = entries.map(([k]) => `${k} = ?`).join(', ');
    run(`UPDATE waiting_lists SET ${sets}, updated_at = datetime('now') WHERE id = ?`, ...entries.map(([, v]) => v as never), id);
  },

  nextWaitingPosition(roundId: number | null): number {
    const row = get<{ m: number }>('SELECT COALESCE(MAX(position), 0) AS m FROM waiting_lists WHERE event_round_id = ?', roundId);
    return (row?.m ?? 0) + 1;
  },
};

type BookingRow = Record<string, unknown>;
function mapBooking(row: BookingRow) {
  return row as unknown as Booking & { user_email?: string | null; member_no?: string | null };
}
