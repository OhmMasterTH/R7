import type { Request, Response } from 'express';
import { eventRepo, apiEvent } from '../repositories/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound, badRequest } from '../utils/httpError.js';
import { activityRepo } from '../repositories/systemRepo.js';
import { slugify } from '../utils/slug.js';
import type { RoundTemplateSlot } from '../types/index.js';

function assertExhibitionKind(body: Record<string, unknown>): void {
  if (body.type !== 'exhibition' || !body.exhibition_kind) return;
  if (body.exhibition_kind !== 'permanent' && body.exhibition_kind !== 'special') {
    throw badRequest('ประเภทนิทรรศการต้องเป็น ถาวร หรือ พิเศษ');
  }
  if (body.exhibition_kind === 'special') {
    if (!body.start_date || !body.end_date) throw badRequest('นิทรรศการพิเศษต้องระบุวันเริ่มและวันปิด');
    if (String(body.end_date) < String(body.start_date)) throw badRequest('วันปิดต้องไม่ก่อนวันเริ่ม');
  }
}

function toTemplate(body: Record<string, unknown>): RoundTemplateSlot[] | null {
  if (!Array.isArray(body.round_template)) return null;
  return body.round_template
    .filter((s) => s && (s as Record<string, unknown>).start_time)
    .map((s) => {
      const slot = s as Record<string, unknown>;
      return {
        label: String(slot.label ?? ''),
        start_time: String(slot.start_time),
        end_time: slot.end_time ? String(slot.end_time) : null,
        price: Number(slot.price ?? body.price ?? 0),
        capacity: Number(slot.capacity ?? body.capacity ?? 0),
      };
    });
}

export const eventController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const { type, category, search, featured, exhibition_kind, page = '1', limit = '12' } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    const kind = exhibition_kind === 'special' ? 'special' : exhibition_kind === 'permanent' ? 'permanent' : undefined;
    const rows = eventRepo.list({
      type: type as string | undefined,
      category: category as string | undefined,
      search: search as string | undefined,
      featured: featured === 'true',
      exhibition_kind: kind,
      limit: Number(limit),
      offset,
    });
    const total = eventRepo.count({ type: type as string | undefined, category: category as string | undefined, search: search as string | undefined, exhibition_kind: kind });
    res.json({ success: true, data: rows.map(apiEvent), meta: { total, page: Number(page), limit: Number(limit) } });
  }),

  detail: asyncHandler(async (req: Request, res: Response) => {
    const slug = String(req.params.slug);
    const byId = Number.isInteger(Number(slug)) ? eventRepo.findById(Number(slug)) : undefined;
    const event = eventRepo.findBySlug(slug) ?? byId;
    if (!event) throw notFound('ไม่พบกิจกรรม');
    const rounds = eventRepo.rounds(event.id);
    res.json({ success: true, data: apiEvent({ ...event, rounds }) });
  }),


  publicList: asyncHandler(async (req: Request, res: Response) => {
    const { type } = req.query;
    const rows = eventRepo.list({ type: (type as string) || undefined, status: 'published', limit: 50 });
    res.json({ success: true, data: rows });
  }),

  // Admin CRUD
  create: asyncHandler(async (req: Request, res: Response) => {
    const body = req.body;
    assertExhibitionKind(body);
    const template = body.type === 'exhibition' && body.exhibition_kind === 'permanent' ? toTemplate(body) : null;
    const id = eventRepo.create({
      type: body.type ?? 'event',
      exhibition_kind: body.exhibition_kind ?? null,
      round_template: template && template.length ? JSON.stringify(template) : null,
      title: body.title,
      slug: body.slug || slugify(body.title || 'untitled'),
      subtitle: body.subtitle,
      description: body.description,
      category: body.category,
      image: body.image,
      banner: body.banner,
      status: body.status ?? 'draft',
      start_date: body.exhibition_kind === 'permanent' ? null : body.start_date,
      end_date: body.exhibition_kind === 'permanent' ? null : body.end_date,
      instructor: body.instructor,
      price: Number(body.price ?? 0),
      capacity: Number(body.capacity ?? 0),
      venue: body.venue,
      is_featured: body.is_featured ? 1 : 0,
    });
    if (template && template.length) {
      eventRepo.setPermanentTemplate(id, template);
    } else if (Array.isArray(body.rounds)) {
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
    const body = req.body;
    assertExhibitionKind(body);

    const target = eventRepo.findById(id)!;
    const isPermanent = target.type === 'exhibition' && target.exhibition_kind === 'permanent';
    const willBePermanent = body.type ? body.type === 'exhibition' && body.exhibition_kind === 'permanent' : isPermanent;
    const template = willBePermanent ? toTemplate(body) : null;

    eventRepo.update(id, {
      ...body,
      exhibition_kind: body.exhibition_kind ?? target.exhibition_kind,
      start_date: willBePermanent ? null : (body.start_date ?? target.start_date),
      end_date: willBePermanent ? null : (body.end_date ?? target.end_date),
    });

    if (template && template.length) {
      eventRepo.setPermanentTemplate(id, template);
    } else if (Array.isArray(body.rounds)) {
      // replace rounds
      const existing = eventRepo.rounds(id).map((r) => r.id);
      for (const rid of existing) eventRepo.removeRoundWithDeps(rid);
      for (const r of body.rounds) {
        eventRepo.createRound({ event_id: id, date: r.date, start_time: r.start_time, end_time: r.end_time, label: r.label, price: Number(r.price ?? body.price ?? 0), capacity: Number(r.capacity ?? body.capacity ?? 0) });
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
    const event = eventRepo.findById(id);
    if (!event) throw notFound('ไม่พบกิจกรรม');
    if (event.type === 'exhibition' && event.exhibition_kind === 'permanent') {
      throw badRequest('นิทรรศการถาวรสร้างรอบอัตโนมัติทุกวันทำการ (อังคาร–อาทิตย์) ไม่สามารถเพิ่มรอบได้');
    }
    if (!req.body.date) throw badRequest('ต้องระบุวันที่');
    if (event.type === 'exhibition' && event.exhibition_kind === 'special') {
      if (event.start_date && String(req.body.date) < String(event.start_date)) throw badRequest('วันที่ต้องอยู่ภายในช่วงจัดแสดง');
      if (event.end_date && String(req.body.date) > String(event.end_date)) throw badRequest('วันที่ต้องอยู่ภายในช่วงจัดแสดง');
    }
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