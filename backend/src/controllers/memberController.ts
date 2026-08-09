import type { Request, Response } from 'express';
import { memberService } from '../services/memberService.js';
import { bookingService } from '../services/bookingService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import type { AuthRequest } from '../middleware/auth.js';
import { notFound, badRequest } from '../utils/httpError.js';

function memberId(req: Request): number {
  const ar = req as AuthRequest;
  if (!ar.memberId) throw notFound('กรุณาเข้าสู่ระบบด้วยบัญชีสมาชิก');
  return ar.memberId;
}

export const memberController = {
  profile: asyncHandler(async (req: Request, res: Response) => {
    const data = memberService.profile(memberId(req));
    res.json({ success: true, data });
  }),

  updateProfile: asyncHandler(async (req: Request, res: Response) => {
    const data = memberService.updateProfile(memberId(req), req.body);
    res.json({ success: true, data });
  }),

  changePassword: asyncHandler(async (req: Request, res: Response) => {
    const ar = req as AuthRequest;
    const { old_password, new_password } = req.body as { old_password?: string; new_password?: string };
    if (!old_password || !new_password) throw badRequest('กรุณากรอกข้อมูลให้ครบ');
    const data = memberService.changePassword(ar.userId!, old_password, new_password);
    res.json({ success: true, data });
  }),

  points: asyncHandler(async (req: Request, res: Response) => {
    const data = memberService.profile(memberId(req));
    res.json({ success: true, data: { total_points: data.total_points, history: data.points_history, tier: data.tier, next_tier: data.next_tier, tiers: data.tiers } });
  }),

  bookings: asyncHandler(async (req: Request, res: Response) => {
    const ar = req as AuthRequest;
    const status = req.query.status as string | undefined;
    // สมาชิก: ดูตาม member_id, ผู้ใช้ทั่วไป (ไม่มีบัตรสมาชิก): ดูตามบัญชี user_id ตรงๆ
    const data = ar.memberId ? memberService.bookings(ar.memberId, status) : bookingService.myBookings(ar.userId!, status);
    res.json({ success: true, data });
  }),

  orders: asyncHandler(async (req: Request, res: Response) => {
    res.json({ success: true, data: memberService.orders(memberId(req)) });
  }),

  qrCard: asyncHandler(async (req: Request, res: Response) => {
    const mid = memberId(req);
    const { image, payload } = await memberService.memberQrDataUrl(mid);
    const card = memberService.qrCard(mid);
    res.json({ success: true, data: { ...card, qr_image: image, payload } });
  }),

  notifications: asyncHandler(async (req: Request, res: Response) => {
    const { notificationService } = await import('../services/settingsService.js');
    const ar = req as AuthRequest;
    res.json({ success: true, data: notificationService.userNotifications(ar.userId!) });
  }),
};