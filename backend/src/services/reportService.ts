import { all, get } from '../database/db.js';
import { bookingRepo, eventRepo } from '../repositories/index.js';
import { buildWorkbook } from '../utils/excel.js';

const today = () => new Date().toISOString().slice(0, 10);

export const reportService = {
  dashboard() {
    const todayStr = today();
    const todayVisitors = get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM checkins WHERE date(created_at) = date('now')`,
    )?.c ?? 0;
    const todayBookings = get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM bookings WHERE date(created_at) = date('now')`,
    )?.c ?? 0;
    const todaySales = get<{ s: number }>(
      `SELECT COALESCE(SUM(total), 0) AS s FROM orders WHERE date(created_at) = date('now') AND status IN ('paid','shipped','delivered')`,
    )?.s ?? 0;
    const pendingApproval = get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM bookings WHERE status = 'pending'`,
    )?.c ?? 0;
    const waitingCount = get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM waiting_lists WHERE status = 'waiting'`,
    )?.c ?? 0;
    const totalMembers = get<{ c: number }>(`SELECT COUNT(*) AS c FROM members`)?.c ?? 0;
    const totalRevenue = get<{ s: number }>(
      `SELECT COALESCE(SUM(total_amount), 0) AS s FROM bookings WHERE payment_status = 'paid'`,
    )?.s ?? 0;

    const revenueByDay = all<{ date: string; value: number }>(
      `SELECT date(created_at) AS date, SUM(total_amount) AS value FROM bookings
       WHERE payment_status = 'paid' AND created_at >= datetime('now', '-14 days')
       GROUP BY date(created_at) ORDER BY date`,
    );
    const bookingsByDay = all<{ date: string; value: number }>(
      `SELECT date(created_at) AS date, COUNT(*) AS value FROM bookings
       WHERE created_at >= datetime('now', '-14 days')
       GROUP BY date(created_at) ORDER BY date`,
    );
    const visitorsByDay = all<{ date: string; value: number }>(
      `SELECT date(created_at) AS date, COUNT(*) AS value FROM checkins
       WHERE created_at >= datetime('now', '-14 days')
       GROUP BY date(created_at) ORDER BY date`,
    );
    const monthlyRevenue = all<{ month: string; value: number }>(
      `SELECT strftime('%Y-%m', created_at) AS month, SUM(total_amount) AS value FROM bookings
       WHERE payment_status = 'paid'
       GROUP BY month ORDER BY month DESC LIMIT 12`,
    );

    const topExhibitions = all<{ title: string; value: number }>(
      `SELECT e.title AS title, COUNT(*) AS value FROM booking_items bi
       JOIN events e ON e.id = bi.event_id WHERE e.type = 'exhibition'
       GROUP BY e.id ORDER BY value DESC LIMIT 5`,
    );
    const topWorkshops = all<{ title: string; value: number }>(
      `SELECT e.title AS title, COUNT(*) AS value FROM booking_items bi
       JOIN events e ON e.id = bi.event_id WHERE e.type = 'workshop'
       GROUP BY e.id ORDER BY value DESC LIMIT 5`,
    );
    const topProducts = all<{ title: string; value: number }>(
      `SELECT product_name AS title, SUM(quantity) AS value FROM order_items
       GROUP BY product_name ORDER BY value DESC LIMIT 5`,
    );
    const salesByStatus = all<{ status: string; value: number }>(
      `SELECT status, COUNT(*) AS value FROM orders GROUP BY status`,
    );

    return {
      cards: {
        today_visitors: todayVisitors,
        today_bookings: todayBookings,
        today_sales: todaySales,
        pending_approval: pendingApproval,
        waiting_list: waitingCount,
        total_members: totalMembers,
        total_revenue: totalRevenue,
      },
      charts: {
        revenue_by_day: revenueByDay,
        bookings_by_day: bookingsByDay,
        visitors_by_day: visitorsByDay,
        monthly_revenue: monthlyRevenue,
        top_exhibitions: topExhibitions,
        top_workshops: topWorkshops,
        top_products: topProducts,
        sales_by_status: salesByStatus,
      },
    };
  },

  bookingsReport(options: { from?: string; to?: string; status?: string } = {}) {
    const rows = bookingRepo.list({ status: options.status, from: options.from, to: options.to, limit: 5000 });
    const data = rows.map((b) => ({
      booking_no: b.booking_no,
      type: b.booking_type,
      status: b.status,
      payment: b.payment_status,
      total: b.total_amount,
      visitors: b.visitor_count,
      contact: b.contact_name,
      email: b.contact_email,
      phone: b.contact_phone,
      created_at: b.created_at,
    }));
    return data;
  },

  checkinsReport(options: { from?: string; to?: string } = {}) {
    const conds: string[] = [];
    const params: string[] = [];
    if (options.from) { conds.push('date(c.created_at) >= date(?)'); params.push(options.from); }
    if (options.to) { conds.push('date(c.created_at) <= date(?)'); params.push(options.to); }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    return all(
      `SELECT c.*, t.ticket_no, b.booking_no, e.title AS event_title FROM checkins c
       JOIN tickets t ON t.id = c.ticket_id
       JOIN bookings b ON b.id = c.booking_id
       LEFT JOIN events e ON e.id = t.event_id
       ${where} ORDER BY c.created_at DESC`,
      ...params,
    );
  },

  salesReport(options: { from?: string; to?: string } = {}) {
    const conds: string[] = ['o.payment_status = ?'];
    const params: (string | number)[] = ['paid'];
    if (options.from) { conds.push('date(o.created_at) >= date(?)'); params.push(options.from); }
    if (options.to) { conds.push('date(o.created_at) <= date(?)'); params.push(options.to); }
    const where = conds.join(' AND ');
    return all(
      `SELECT o.order_no, o.total, o.status, o.created_at, u.email AS user_email FROM orders o
       LEFT JOIN users u ON u.id = o.user_id WHERE ${where} ORDER BY o.created_at DESC LIMIT 5000`,
      ...params,
    );
  },

  waitingReport() {
    return all(
      `SELECT w.*, e.title AS event_title FROM waiting_lists w JOIN events e ON e.id = w.event_id ORDER BY w.created_at DESC LIMIT 500`,
    );
  },

  pointsReport() {
    return all(
      `SELECT mp.*, m.member_no FROM member_points mp JOIN members m ON m.id = mp.member_id ORDER BY mp.created_at DESC LIMIT 500`,
    );
  },

  toExcel(rows: unknown[], name = 'report'): Buffer {
    return buildWorkbook(rows as Record<string, unknown>[]);
  },
};
