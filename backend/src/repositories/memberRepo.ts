import { all, get, run } from './base.js';
import type { Member, MemberTier, Booking, Ticket } from '../types/index.js';

const MEMBER_SELECT = `SELECT m.*, t.code AS tier_code, t.name AS tier_name, t.discount_percent, t.color AS tier_color
  FROM members m LEFT JOIN member_tiers t ON t.id = m.tier_id`;

export const memberRepo = {
  tiers(): MemberTier[] {
    return all<MemberTier>('SELECT * FROM member_tiers ORDER BY min_points');
  },

  tierById(id: number): MemberTier | undefined {
    return get<MemberTier>('SELECT * FROM member_tiers WHERE id = ?', id);
  },

  tierByPoints(points: number): MemberTier | undefined {
    return get<MemberTier>(
      'SELECT * FROM member_tiers WHERE min_points <= ? ORDER BY min_points DESC LIMIT 1',
      points,
    );
  },

  findByUserId(userId: number) {
    return get<ReturnType<typeof rowToMember>>(`${MEMBER_SELECT} WHERE m.user_id = ?`, userId);
  },

  findByMemberNo(memberNo: string) {
    return get<ReturnType<typeof rowToMember>>(`${MEMBER_SELECT} WHERE m.member_no = ?`, memberNo);
  },

  findById(id: number) {
    return get<ReturnType<typeof rowToMember>>(`${MEMBER_SELECT} WHERE m.id = ?`, id);
  },

  create(data: { user_id: number | null; member_no: string; tier_id?: number | null }): number {
    const result = run(
      `INSERT INTO members (user_id, member_no, tier_id) VALUES (?, ?, ?)`,
      data.user_id,
      data.member_no,
      data.tier_id ?? null,
    );
    return result.lastInsertRowid;
  },

  update(id: number, fields: Partial<Record<string, unknown>>): void {
    const allowed = ['first_name', 'last_name', 'phone', 'address', 'birth_date'];
    const entries = Object.entries(fields).filter(([k]) => allowed.includes(k) && fields[k] !== undefined);
    if (!entries.length) return;
    const sets = entries.map(([k]) => `${k} = ?`).join(', ');
    run(`UPDATE members SET ${sets}, updated_at = datetime('now') WHERE id = ?`, ...entries.map(([, v]) => v as never), id);
  },

  setTier(id: number, tierId: number | null): void {
    run(`UPDATE members SET tier_id = ?, updated_at = datetime('now') WHERE id = ?`, tierId, id);
  },

  setPoints(id: number, points: number): void {
    run(`UPDATE members SET total_points = ?, updated_at = datetime('now') WHERE id = ?`, points, id);
  },

  addPoints(id: number, points: number): void {
    run(`UPDATE members SET total_points = total_points + ?, updated_at = datetime('now') WHERE id = ?`, points, id);
  },

  setQrToken(id: number, token: string): void {
    run(`UPDATE members SET qr_token = ? WHERE id = ?`, token, id);
  },

  pointsLog(memberId: number, data: { amount: number; source: string; reference_type?: string | null; reference_id?: number | null; note?: string | null }): void {
    run(
      `INSERT INTO member_points (member_id, amount, source, reference_type, reference_id, note) VALUES (?, ?, ?, ?, ?, ?)`,
      memberId,
      data.amount,
      data.source,
      data.reference_type ?? null,
      data.reference_id ?? null,
      data.note ?? null,
    );
  },

  pointsHistory(memberId: number, limit = 50): unknown[] {
    return all('SELECT * FROM member_points WHERE member_id = ? ORDER BY created_at DESC LIMIT ?', memberId, limit);
  },

  list(options: { search?: string; limit?: number; offset?: number } = {}) {
    const conds: string[] = [];
    const params: (string | number)[] = [];
    if (options.search) {
      conds.push('(m.member_no LIKE ? OR m.first_name LIKE ? OR m.last_name LIKE ? OR m.phone LIKE ? OR u.email LIKE ?)');
      const s = `%${options.search}%`;
      params.push(s, s, s, s, s);
    }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const rows = all<ReturnType<typeof rowToMember>>(
      `${MEMBER_SELECT} LEFT JOIN users u ON u.id = m.user_id ${where} ORDER BY m.created_at DESC LIMIT ? OFFSET ?`,
      ...params,
      options.limit ?? 30,
      options.offset ?? 0,
    );
    return rows;
  },

  bookingHistory(memberId: number, limit = 50): Booking[] {
    return all<Booking>(
      'SELECT * FROM bookings WHERE member_id = ? ORDER BY created_at DESC LIMIT ?',
      memberId,
      limit,
    );
  },
};

type MemberRow = Record<string, unknown>;
function rowToMember(row: MemberRow) {
  return row as unknown as Member & {
    tier_code?: string;
    tier_name?: string;
    discount_percent?: number;
    tier_color?: string;
  };
}

export { rowToMember };
