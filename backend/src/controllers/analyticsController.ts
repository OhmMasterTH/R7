import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { analyticsRepo } from '../repositories/systemRepo.js';

export const analyticsController = {
  track: asyncHandler(async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as { events?: Array<Record<string, unknown>> };
    const list = Array.isArray(body.events) ? body.events : [];
    const sanitized = list
      .map((e) => ({
        visitor_id: typeof e.visitor_id === 'string' ? e.visitor_id.slice(0, 64) : null,
        user_id: typeof e.user_id === 'number' ? e.user_id : null,
        event: typeof e.event === 'string' ? e.event.slice(0, 100) : '',
        category: typeof e.category === 'string' ? e.category.slice(0, 100) : null,
        label: typeof e.label === 'string' ? e.label.slice(0, 255) : null,
        page: typeof e.page === 'string' ? e.page.slice(0, 255) : null,
        properties: typeof e.properties === 'object' && e.properties !== null ? e.properties : null,
        session_id: typeof e.session_id === 'string' ? e.session_id.slice(0, 64) : null,
      }))
      .filter((e) => e.event);
    if (!sanitized.length) {
      res.status(400).json({ success: false, error: { message: 'no events provided' } });
      return;
    }
    const count = analyticsRepo.track(sanitized);
    res.status(201).json({ success: true, data: { received: count } });
  }),

  summary: asyncHandler(async (_req: Request, res: Response) => {
    res.json({ success: true, data: analyticsRepo.summary() });
  }),

  recent: asyncHandler(async (req: Request, res: Response) => {
    const limit = Number(req.query.limit) || 100;
    res.json({ success: true, data: analyticsRepo.recent(Math.min(limit, 500)) });
  }),
};
