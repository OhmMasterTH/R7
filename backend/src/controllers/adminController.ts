import type { Request, Response } from 'express';
import { reportService } from '../services/reportService.js';
import { attendanceService } from '../services/attendanceService.js';
import { bookingService } from '../services/bookingService.js';
import { memberService } from '../services/memberService.js';
import { settingsService, notificationService } from '../services/settingsService.js';
import { memberRepo, userRepo, bookingRepo, newsRepo, activityRepo, eventRepo, apiEvent } from '../repositories/index.js';
import { productRepo } from '../repositories/shopRepo.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import type { AuthRequest } from '../middleware/auth.js';
import { buildWorkbook, parseWorkbook } from '../utils/excel.js';
import { notFound, badRequest } from '../utils/httpError.js';
import { slugify } from '../utils/slug.js';
import { waitingToken } from '../utils/ids.js';
import { qrDataUrl } from '../utils/qr.js';

function userId(req: Request): number {
  return (req as AuthRequest).userId!;
}

function exportExcel(res: Response, rows: unknown[], name: string) {
  const buffer = buildWorkbook(rows as Record<string, unknown>[]);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${name}.xlsx"`);
  res.send(buffer);
}

export const adminController = {
  dashboard: asyncHandler(async (_req: Request, res: Response) => {
    res.json({ success: true, data: reportService.dashboard() });
  }),

  attendance: asyncHandler(async (req: Request, res: Response) => {
    const { date, event_id, round_id } = req.query;
    res.json({
      success: true,
      data: attendanceService.summary({
        date: date ? String(date) : undefined,
        event_id: event_id ? Number(event_id) : undefined,
        round_id: round_id ? Number(round_id) : undefined,
      }),
    });
  }),

  // --- Bookings management ---
  bookings: asyncHandler(async (req: Request, res: Response) => {
    const { status, search } = req.query;
    res.json({ success: true, data: bookingRepo.list({ status: status as string | undefined, search: search as string | undefined }) });
  }),

  bookingsCalendar: asyncHandler(async (req: Request, res: Response) => {
    const { status, from, to } = req.query;
    res.json({ success: true, data: bookingRepo.calendar({ status: status as string | undefined, from: from as string | undefined, to: to as string | undefined }) });
  }),

  bookingDetail: asyncHandler(async (req: Request, res: Response) => {
    const data = await bookingService.detail(String(req.params.bookingNo));
    res.json({ success: true, data });
  }),

  approveBooking: asyncHandler(async (req: Request, res: Response) => {
    const data = bookingService.approve(Number(req.params.id), userId(req));
    res.json({ success: true, data });
  }),

  rejectBooking: asyncHandler(async (req: Request, res: Response) => {
    const { note } = req.body as { note?: string };
    const data = bookingService.reject(Number(req.params.id), userId(req), note);
    res.json({ success: true, data });
  }),

  cancelBooking: asyncHandler(async (req: Request, res: Response) => {
    const data = bookingService.cancel(String(req.params.bookingNo), userId(req));
    res.json({ success: true, data });
  }),

  refundBooking: asyncHandler(async (req: Request, res: Response) => {
    const data = bookingService.refund(Number(req.params.id), userId(req));
    res.json({ success: true, data });
  }),

  // --- Tickets / QR ---
  ticketDetail: asyncHandler(async (req: Request, res: Response) => {
    const ticket = bookingRepo.ticketById(Number(req.params.id));
    if (!ticket) throw notFound('ไม่พบตั๋ว');
    const qr = bookingRepo.qrForTicket(ticket.id as number);
    res.json({ success: true, data: { ...ticket, qr } });
  }),

  regenerateTicketQr: asyncHandler(async (req: Request, res: Response) => {
    const data = await bookingService.regenerateQr(Number(req.params.id), userId(req));
    res.json({ success: true, data });
  }),

  // --- Waiting list ---
  waiting: asyncHandler(async (req: Request, res: Response) => {
    const { eventId, status } = req.query;
    res.json({ success: true, data: bookingService.waitingList({ eventId: eventId ? Number(eventId) : undefined, status: status as string | undefined }) });
  }),

  waitingAction: asyncHandler(async (req: Request, res: Response) => {
    const { action } = req.body as { action?: 'notify' | 'reserve' | 'skip' | 'expire' };
    const id = Number(req.params.id);
    if (action === 'notify' || action === 'reserve') {
      const data = await notificationService.notifyWaiting(id, action);
      res.json({ success: true, data });
      return;
    }
    if (action === 'skip' || action === 'expire') {
      bookingRepo.updateWaiting(id, { status: action === 'skip' ? 'cancelled' : 'expired', reserved_until: null });
      res.json({ success: true, data: bookingRepo.waitingById(id) });
      return;
    }
    throw badRequest('ไม่รู้จัก action');
  }),

  joinWaitingAdmin: asyncHandler(async (req: Request, res: Response) => {
    const data = bookingService.joinWaiting({
      event_id: Number(req.body.event_id),
      event_round_id: req.body.event_round_id ? Number(req.body.event_round_id) : undefined,
      name: req.body.name,
      email: req.body.email,
      phone: req.body.phone,
      quantity: Number(req.body.quantity ?? 1),
    });
    res.status(201).json({ success: true, data });
  }),

  // ดู/สร้าง "บัตรการจอง" (QR) ให้รายชื่อในคิวที่แจ้งแล้ว — สำหรับพิมพ์หรือสแกนซ้ำ
  waitingCard: asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const entry = bookingRepo.waitingById(id);
    if (!entry) throw notFound('ไม่พบรายชื่อในคิว');
    const token = entry.redeem_token ? String(entry.redeem_token) : waitingToken();
    if (!entry.redeem_token) bookingRepo.updateWaiting(id, { redeem_token: token });
    const qr = await qrDataUrl(JSON.stringify({ t: 'waiting', token }));
    res.json({ success: true, data: { id, token, qr } });
  }),

  // รอบที่ว่างของนิทรรศการนี้ สำหรับให้ staff เลือกรอบถัดไปตอนสร้างการจอง
  waitingRounds: asyncHandler(async (req: Request, res: Response) => {
    res.json({ success: true, data: bookingService.waitingAvailableRounds(Number(req.params.id)) });
  }),

  // แลกบัตรการจอง → สร้างตั๋วจริงทันที ณ เคาน์เตอร์ (round_id: เลือกรอบถัดไปที่ว่างได้)
  waitingRedeem: asyncHandler(async (req: Request, res: Response) => {
    const roundId = req.body.round_id ? Number(req.body.round_id) : undefined;
    const data = await bookingService.redeemWaitingEntry(Number(req.params.id), userId(req), roundId ? { roundId } : undefined);
    res.json({ success: true, data });
  }),

  // --- Members management ---
  members: asyncHandler(async (req: Request, res: Response) => {
    const { search } = req.query;
    res.json({ success: true, data: memberRepo.list({ search: search as string | undefined }) });
  }),

  memberDetail: asyncHandler(async (req: Request, res: Response) => {
    const member = memberRepo.findById(Number(req.params.id));
    if (!member) throw notFound('ไม่พบสมาชิก');
    res.json({ success: true, data: memberService.profile(Number(req.params.id)) });
  }),

  updateMember: asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!memberRepo.findById(id)) throw notFound('ไม่พบสมาชิก');
    memberService.adminActions.updateMember(id, req.body);
    res.json({ success: true, data: memberRepo.findById(id) });
  }),

  setTier: asyncHandler(async (req: Request, res: Response) => {
    const data = memberService.adminActions.setTier(Number(req.params.id), Number(req.body.tier_id));
    res.json({ success: true, data });
  }),

  adjustPoints: asyncHandler(async (req: Request, res: Response) => {
    const delta = Number(req.body.delta ?? 0);
    const data = memberService.adminActions.adjustPoints(Number(req.params.id), delta, req.body.note);
    res.json({ success: true, data });
  }),

  resetPassword: asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const newPassword = String(req.body.new_password ?? '');
    const member = memberRepo.findById(id);
    if (!member?.user_id) throw badRequest('สมาชิกนี้ไม่มีบัญชีผู้ใช้');
    memberService.adminActions.resetPassword(userId(req), member.user_id, newPassword);
    res.json({ success: true });
  }),

  // --- Users / staff ---
  users: asyncHandler(async (_req: Request, res: Response) => {
    const { all } = await import('../database/db.js');
    res.json({ success: true, data: all('SELECT * FROM users ORDER BY created_at DESC') });
  }),

  roles: asyncHandler(async (_req: Request, res: Response) => {
    res.json({ success: true, data: userRepo.allRoles() });
  }),

  createUser: asyncHandler(async (req: Request, res: Response) => {
    const role = userRepo.roleByCode(req.body.role_code);
    if (!role) throw badRequest('บทบาทไม่ถูกต้อง');
    if (req.body.email && userRepo.findByEmail(req.body.email)) throw badRequest('อีเมลนี้ถูกใช้แล้ว');
    const id = userRepo.create({
      email: req.body.email ?? null,
      full_name: req.body.full_name,
      phone: req.body.phone ?? null,
      role_id: role.id,
      password_hash: req.body.password ? (await import('bcryptjs')).default.hashSync(req.body.password, 10) : null,
    });
    activityRepo.log({ user_id: userId(req), action: 'user.created', entity: 'users', entity_id: id });
    res.status(201).json({ success: true, data: userRepo.findById(id) });
  }),

  toggleUser: asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const user = userRepo.findById(id);
    if (!user) throw notFound('ไม่พบผู้ใช้');
    userRepo.update(id, { is_active: user.is_active ? 0 : 1 });
    res.json({ success: true, data: userRepo.findById(id) });
  }),

  // --- Products (admin list) ---
  products: asyncHandler(async (req: Request, res: Response) => {
    const { search } = req.query;
    res.json({ success: true, data: productRepo.list({ status: undefined, search: search as string | undefined }) });
  }),

  // --- News ---
  news: asyncHandler(async (req: Request, res: Response) => {
    const { page = '1', limit = '10' } = req.query;
    const data = newsRepo.list({ limit: Number(limit), offset: (Number(page) - 1) * Number(limit) });
    res.json({ success: true, data });
  }),

  createNews: asyncHandler(async (req: Request, res: Response) => {
    const body = req.body;
    if (!body.title) throw badRequest('ต้องระบุหัวข้อข่าว');
    const id = newsRepo.create({ ...body, slug: body.slug || slugify(body.title) });
    res.status(201).json({ success: true, data: newsRepo.findById(id) });
  }),

  updateNews: asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!newsRepo.findById(id)) throw notFound('ไม่พบข่าว');
    const patch = { ...req.body };
    if (patch.title) patch.slug = patch.slug || slugify(patch.title as string);
    newsRepo.update(id, patch);
    res.json({ success: true, data: newsRepo.findById(id) });
  }),

  removeNews: asyncHandler(async (req: Request, res: Response) => {
    newsRepo.remove(Number(req.params.id));
    res.json({ success: true });
  }),

  // --- Reports ---
  reportBookings: asyncHandler(async (req: Request, res: Response) => {
    const { from, to, status } = req.query;
    const rows = reportService.bookingsReport({ from: from as string, to: to as string, status: status as string });
    res.json({ success: true, data: rows });
  }),

  reportCheckins: asyncHandler(async (req: Request, res: Response) => {
    const { from, to } = req.query;
    res.json({ success: true, data: reportService.checkinsReport({ from: from as string, to: to as string }) });
  }),

  reportSales: asyncHandler(async (req: Request, res: Response) => {
    const { from, to } = req.query;
    res.json({ success: true, data: reportService.salesReport({ from: from as string, to: to as string }) });
  }),

  reportWaiting: asyncHandler(async (_req: Request, res: Response) => {
    res.json({ success: true, data: reportService.waitingReport() });
  }),

  reportPoints: asyncHandler(async (_req: Request, res: Response) => {
    res.json({ success: true, data: reportService.pointsReport() });
  }),

  exportReport: asyncHandler(async (req: Request, res: Response) => {
    const { name } = req.params;
    const { from, to } = req.query;
    let rows: unknown[] = [];
    switch (name) {
      case 'bookings': rows = reportService.bookingsReport({ from: from as string, to: to as string }); break;
      case 'checkins': rows = reportService.checkinsReport({ from: from as string, to: to as string }); break;
      case 'sales': rows = reportService.salesReport({ from: from as string, to: to as string }); break;
      case 'waiting': rows = reportService.waitingReport(); break;
      case 'points': rows = reportService.pointsReport(); break;
      default: throw badRequest('ไม่รู้จักรายงาน');
    }
    exportExcel(res, rows, name);
  }),

  // --- Settings ---
  settings: asyncHandler(async (_req: Request, res: Response) => {
    res.json({ success: true, data: settingsService.all() });
  }),

  updateSettings: asyncHandler(async (req: Request, res: Response) => {
    const data = settingsService.update(req.body, userId(req));
    res.json({ success: true, data });
  }),

  sendTestNotification: asyncHandler(async (req: Request, res: Response) => {
    const { channel = 'email', to } = req.body as { channel?: 'email' | 'sms'; to?: string };
    if (!to) throw badRequest('ต้องระบุผู้รับ');
    const data = await notificationService.sendTest(channel, to);
    res.json({ success: true, data });
  }),

  activityLogs: asyncHandler(async (_req: Request, res: Response) => {
    res.json({ success: true, data: activityRepo.recent(100) });
  }),

  // --- Group upload (visitor list via excel) ---
  uploadGroupVisitor: asyncHandler(async (req: Request, res: Response) => {
    const file = req.file;
    if (!file) throw badRequest('กรุณาอัปโหลดไฟล์ Excel');
    const buffer = await import('node:fs').then((fs) => fs.promises.readFile(file.path));
    const rows = parseWorkbook(buffer);
    res.json({ success: true, data: rows });
  }),

  tiers: asyncHandler(async (_req: Request, res: Response) => {
    res.json({ success: true, data: memberRepo.tiers() });
  }),

  // --- QR calendar view data ---
  eventsAdmin: asyncHandler(async (_req: Request, res: Response) => {
    const rows = eventRepo.list({ limit: 5000 });
    res.json({ success: true, data: rows.map((ev) => apiEvent({ ...ev, rounds: eventRepo.rounds(ev.id) })) });
  }),
};