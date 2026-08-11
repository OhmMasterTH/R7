import { all, get } from '../database/db.js';

interface AttendanceOptions {
  date?: string;
  event_id?: number;
  round_id?: number;
}

interface RoundAttendanceRow {
  round_id: number;
  event_id: number;
  event_title: string;
  event_type: string;
  date: string;
  start_time: string | null;
  end_time: string | null;
  round_label: string | null;
  capacity: number;
  booked: number;
  round_status: string;
  checked_in: number;
  remaining: number;
  cancelled: number;
  expired: number;
  total_tickets: number;
}

/**
 * สรุปยอดผู้ชมรายรอบ/รายวัน สำหรับเตรียมความพร้อมเจ้าหน้าที่เช็คอิน
 * - checked_in: ผู้เข้าชมที่เช็คอินแล้ว (ตั๋วสถานะ used)
 * - remaining: ผู้ที่ชำระแล้วแต่ยังไม่มาเช็คอิน (ตั๋วสถานะ unused) + รายชื่อ (no_show)
 * - cancelled / expired: ยกเลิก / หมดอายุ
 */
export const attendanceService = {
  summary(options: AttendanceOptions = {}) {
    const conds: string[] = [];
    const params: (string | number)[] = [];
    if (options.date) { conds.push('r.date = ?'); params.push(options.date); }
    if (options.event_id) { conds.push('r.event_id = ?'); params.push(options.event_id); }
    if (options.round_id) { conds.push('r.id = ?'); params.push(options.round_id); }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';

    const rows = all<RoundAttendanceRow>(
      `SELECT r.id AS round_id, r.event_id, e.title AS event_title, e.type AS event_type,
              r.date, r.start_time, r.end_time, r.label AS round_label,
              r.capacity, r.booked, r.status AS round_status,
              COALESCE(SUM(CASE WHEN t.status = 'used' THEN 1 ELSE 0 END), 0) AS checked_in,
              COALESCE(SUM(CASE WHEN t.status = 'unused' THEN 1 ELSE 0 END), 0) AS remaining,
              COALESCE(SUM(CASE WHEN t.status = 'cancelled' THEN 1 ELSE 0 END), 0) AS cancelled,
              COALESCE(SUM(CASE WHEN t.status = 'expired' THEN 1 ELSE 0 END), 0) AS expired,
              COUNT(t.id) AS total_tickets
       FROM event_rounds r
       JOIN events e ON e.id = r.event_id
       LEFT JOIN tickets t ON t.event_round_id = r.id
       ${where}
       GROUP BY r.id
       ORDER BY r.date, r.start_time`,
      ...params,
    );

    const rounds: Array<RoundAttendanceRow & { no_show: Array<Record<string, unknown>>; no_show_count: number }> = rows.map((row) => {
      const noShow = all<Record<string, unknown>>(
        `SELECT t.ticket_no, t.visitor_name, t.visitor_email, b.booking_no, b.contact_phone
         FROM tickets t
         JOIN bookings b ON b.id = t.booking_id
         WHERE t.event_round_id = ? AND t.status = 'unused'
         ORDER BY b.created_at, t.id`,
        Number(row.round_id),
      );
      return {
        ...row,
        capacity: Number(row.capacity ?? 0),
        booked: Number(row.booked ?? 0),
        checked_in: Number(row.checked_in ?? 0),
        remaining: Number(row.remaining ?? 0),
        cancelled: Number(row.cancelled ?? 0),
        expired: Number(row.expired ?? 0),
        total_tickets: Number(row.total_tickets ?? 0),
        no_show: noShow,
        no_show_count: noShow.length,
      };
    });

    const byDateMap = new Map<string, Record<string, number | string>>();
    for (const r of rounds) {
      const key = String(r.date);
      const cur = byDateMap.get(key) ?? { date: key, rounds_count: 0, capacity: 0, booked: 0, checked_in: 0, remaining: 0, cancelled: 0, expired: 0 };
      cur.rounds_count = Number(cur.rounds_count) + 1;
      cur.capacity = Number(cur.capacity) + r.capacity;
      cur.booked = Number(cur.booked) + r.booked;
      cur.checked_in = Number(cur.checked_in) + r.checked_in;
      cur.remaining = Number(cur.remaining) + r.remaining;
      cur.cancelled = Number(cur.cancelled) + r.cancelled;
      cur.expired = Number(cur.expired) + r.expired;
      byDateMap.set(key, cur);
    }
    const by_date = [...byDateMap.values()].sort((a, b) => String(a.date).localeCompare(String(b.date)));

    const totals = rounds.reduce(
      (acc, r) => {
        acc.capacity += r.capacity;
        acc.booked += r.booked;
        acc.checked_in += r.checked_in;
        acc.remaining += r.remaining;
        acc.cancelled += r.cancelled;
        acc.expired += r.expired;
        return acc;
      },
      { capacity: 0, booked: 0, checked_in: 0, remaining: 0, cancelled: 0, expired: 0 },
    );

    return { rounds, by_date, totals };
  },
};
