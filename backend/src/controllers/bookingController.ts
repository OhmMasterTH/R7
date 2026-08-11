import type { Request, Response } from 'express';
import fs from 'node:fs';
import { bookingService } from '../services/bookingService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import type { AuthRequest } from '../middleware/auth.js';
import { notFound, badRequest } from '../utils/httpError.js';
import { buildGroupTemplate, parseGroupVisitors, parseWorkbook } from '../utils/excel.js';

function authInfo(req: Request) {
  const ar = req as AuthRequest;
  return { user_id: ar.userId, member_id: ar.memberId };
}

export const bookingController = {
  preview: asyncHandler(async (req: Request, res: Response) => {
    const result = bookingService.preview(authInfo(req), req.body);
    res.json({ success: true, data: result });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const result = bookingService.create(authInfo(req), req.body);
    res.status(201).json({ success: true, data: result });
  }),

  my: asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as AuthRequest).userId!;
    const status = req.query.status as string | undefined;
    const rows = bookingService.myBookings(userId, status);
    res.json({ success: true, data: rows });
  }),

  detail: asyncHandler(async (req: Request, res: Response) => {
    const data = await bookingService.detail(String(req.params.bookingNo));
    res.json({ success: true, data });
  }),

  cancel: asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as AuthRequest).userId!;
    const data = bookingService.cancel(String(req.params.bookingNo), userId);
    res.json({ success: true, data });
  }),

  pay: asyncHandler(async (req: Request, res: Response) => {
    const { method = 'promptpay', ref } = req.body as { method?: string; ref?: string };
    const data = await bookingService.markPaid(String(req.params.bookingNo), { method, ref });
    res.json({ success: true, data });
  }),

  downloadTicket: asyncHandler(async (req: Request, res: Response) => {
    const ticketId = Number(req.params.ticketId);
    const pdf = await bookingService.ticketPdf(ticketId);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="ticket-${ticketId}.pdf"`);
    res.send(pdf);
  }),

  // Group booking excel template / visitor list upload
  groupTemplate: asyncHandler(async (_req: Request, res: Response) => {
    const buffer = buildGroupTemplate();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="template-visitors.xlsx"');
    res.send(buffer);
  }),

  groupUpload: asyncHandler(async (req: Request, res: Response) => {
    const file = req.file;
    if (!file) throw badRequest('กรุณาเลือกไฟล์ Excel (.xlsx / .xls)');
    const buffer = await fs.promises.readFile(file.path);
    fs.promises.unlink(file.path).catch(() => {});
    const rows = parseGroupVisitors(parseWorkbook(buffer));
    if (!rows.length) throw badRequest('ไม่พบข้อมูลรายชื่อในไฟล์ กรุณากรอกตาม template แล้วลองอีกครั้ง');
    res.json({ success: true, data: rows });
  }),

  // Waiting list
  joinWaiting: asyncHandler(async (req: Request, res: Response) => {
    const ar = req as AuthRequest;
    const email = String(req.body.email ?? ar.userEmail ?? '').trim();
    const phone = String(req.body.phone ?? '').trim();
    if (!email) throw badRequest('กรุณากรอกอีเมลเพื่อรับการแจ้งเตือน');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw badRequest('อีเมลไม่ถูกต้อง');
    if (!phone) throw badRequest('กรุณากรอกเบอร์โทรศัพท์เพื่อการติดต่อกลับ');
    const body = {
      event_id: Number(req.body.event_id),
      event_round_id: req.body.event_round_id ? Number(req.body.event_round_id) : undefined,
      member_id: ar.memberId,
      name: req.body.name ?? ar.userName,
      email,
      phone,
      quantity: Number(req.body.quantity ?? 1),
    };
    const data = bookingService.joinWaiting(body, { requireFull: true });
    res.status(201).json({ success: true, data });
  }),

  waitingStatus: asyncHandler(async (req: Request, res: Response) => {
    const ar = req as AuthRequest;
    const rows = bookingService.waitingList({});
    const mine = rows.filter((r) => Number(r.member_id) === (ar.memberId ?? -1));
    res.json({ success: true, data: mine });
  }),
};

export function parseBookingId(req: Request): number {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) throw notFound('ไม่พบรายการจอง');
  return id;
}