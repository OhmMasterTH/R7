import type { Request, Response } from 'express';
import { bookingService } from '../services/bookingService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import type { AuthRequest } from '../middleware/auth.js';

export const checkinController = {
  scan: asyncHandler(async (req: Request, res: Response) => {
    const checker = (req as AuthRequest).userId!;
    const { payload, location } = req.body as { payload?: string; location?: string };
    const result = await bookingService.checkin(payload ?? '', checker, location);
    res.json({ success: true, data: result });
  }),

  logs: asyncHandler(async (req: Request, res: Response) => {
    const limit = Number(req.query.limit ?? 100);
    res.json({ success: true, data: bookingService.checkinLogs(limit) });
  }),
};