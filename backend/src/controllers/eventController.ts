import type { Request, Response } from 'express';
import { eventRepo } from '../repositories/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound, badRequest } from '../utils/httpError.js';
import { activityRepo } from '../repositories/systemRepo.js';
import { slugify } from '../utils/slug.js';

export const eventController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const { type, category, search, featured, page = '1', limit = '12' } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    const rows = eventRepo.list({
      type: type as string | undefined,
      category: category as string | undefined,
      search: search as string | undefined,
      featured: featured === 'true',
      limit: Number(limit),
      offset,
    });
    const total = eventRepo.count({ type: type as string | undefined, category: category as string | undefined, search: search as string | undefined });
    res.json({ success: true, data: rows, meta: { total, page: Number(page), limit: Number(limit) } });
  }),

  detail: asyncHandler(async (req: Request, res: Response) => {
    const slug = String(req.params.slug);
    const byId = Number.isInteger(Number(slug)) ? eventRepo.findById(Number(slug)) : undefined;
    const event = eventRepo.findBySlug(slug) ?? byId;
    if (!event) throw notFound('ไม่พบกิจกรรม');
    const rounds = eventRepo.rounds(event.id);
    res.json({ success: true, data: { ...event, rounds } });
  }),


  publicList: asyncHandler(async (req: Request, res: Response) => {
    const { type } = req.query;
    const rows = eventRepo.list({ type: (type as string) || undefined, status: 'published', limit: 50 });
    res.json({ success: true, data: rows });
  }),

  // Admin CRUD
  create: asyncHandler(async (req: Request, res: Response) => {
    const body = req.body;
    const id = eventRepo.create({
      type: body.type ?? 'event',
      title: body.title,
      slug: body.slug || slugify(body.title || 'untitled'),
      subtitle: body.subtitle,
      description: body.description,
      category: body.category,
      image: body.image,
      banner: body.banner,
      status: body.status ?? 'draft',
      start_date: body.start_date,
      end_date: body.end_date,
      instructor: body.instructor,
      price: Number(body.price ?? 0),
      capacity: Number(body.capacity ?? 0),
      venue: body.venue,
      is_featured: body.is_featured ? 1 : 0,
    });
    if (Array.isArray(body.rounds)) {
      for (const r of body.rounds) {
        eventRepo.createRound({ event_id: id, date: r.date, start_time: r.start_time, end_time: r.end_time, label: r.label, price: Number(r.price ?? body.price ?? 0), capacity: Number(r.capacity ?? body.capacity ?? 0) });
      }
    }
    activityRepo.log({ user_id: (req as Request & { userId?: number }).userId, action: 'event.created', entity: 'events', entity_id: id });
    res.status(201).json({ success: true, data: eventRepo.findById(id) });
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!eventRepo.findById(id)) throw notFound('ไม่พบกิจกรรม');
    eventRepo.update(id, req.body);
    if (Array.isArray(req.body.rounds)) {
      // replace rounds
      const existing = eventRepo.rounds(id).map((r) => r.id);
      for (const rid of existing) eventRepo.removeRoundWithDeps(rid);
      for (const r of req.body.rounds) {
        eventRepo.createRound({ event_id: id, date: r.date, start_time: r.start_time, end_time: r.end_time, label: r.label, price: Number(r.price ?? req.body.price ?? 0), capacity: Number(r.capacity ?? req.body.capacity ?? 0) });
      }
    }
    activityRepo.log({ user_id: (req as Request & { userId?: number }).userId, action: 'event.updated', entity: 'events', entity_id: id });
    res.json({ success: true, data: eventRepo.findById(id) });
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!eventRepo.findById(id)) throw notFound('ไม่พบกิจกรรม');
    eventRepo.removeEventWithDeps(id);
    activityRepo.log({ user_id: (req as Request & { userId?: number }).userId, action: 'event.deleted', entity: 'events', entity_id: id });
    res.json({ success: true });
  }),

  addRound: asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!eventRepo.findById(id)) throw notFound('ไม่พบกิจกรรม');
    if (!req.body.date) throw badRequest('ต้องระบุวันที่');
    const roundId = eventRepo.createRound({ event_id: id, ...req.body });
    res.status(201).json({ success: true, data: eventRepo.roundById(roundId) });
  }),

  updateRound: asyncHandler(async (req: Request, res: Response) => {
    const rid = Number(req.params.rid);
    if (!eventRepo.roundById(rid)) throw notFound('ไม่พบรอบ');
    eventRepo.updateRound(rid, req.body);
    res.json({ success: true, data: eventRepo.roundById(rid) });
  }),

  removeRound: asyncHandler(async (req: Request, res: Response) => {
    const rid = Number(req.params.rid);
    if (!eventRepo.roundById(rid)) throw notFound('ไม่พบรอบ');
    eventRepo.removeRoundWithDeps(rid);
    res.json({ success: true });
  }),

  categories: asyncHandler(async (_req: Request, res: Response) => {
    const rows = eventRepo.list({ limit: 5000 });
    const cats = new Set<string>();
    for (const r of rows) if (r.category) cats.add(r.category);
    res.json({ success: true, data: Array.from(cats).sort() });
  }),
};