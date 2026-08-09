import type { Request, Response } from 'express';
import { productRepo, categoryRepo, couponRepo, orderRepo } from '../repositories/index.js';
import { shopService } from '../services/shopService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import type { AuthRequest } from '../middleware/auth.js';
import { activityRepo } from '../repositories/systemRepo.js';
import { notFound, badRequest } from '../utils/httpError.js';
import { slugify } from '../utils/slug.js';
import { buildWorkbook } from '../utils/excel.js';

function authInfo(req: Request) {
  const ar = req as AuthRequest;
  return { user_id: ar.userId, member_id: ar.memberId };
}

export const shopController = {
  // Public
  products: asyncHandler(async (req: Request, res: Response) => {
    const { category, search, page = '1', limit = '12' } = req.query;
    const data = productRepo.list({
      category: category as string | number | undefined,
      search: search as string | undefined,
      status: 'active',
      limit: Number(limit),
      offset: (Number(page) - 1) * Number(limit),
    });
    const total = productRepo.count({ category: category as string | number | undefined, search: search as string | undefined });
    res.json({ success: true, data, meta: { total, page: Number(page), limit: Number(limit) } });
  }),

  product: asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const product = productRepo.findById(id);
    if (!product) throw notFound('ไม่พบสินค้า');
    res.json({ success: true, data: product });
  }),

  categories: asyncHandler(async (_req: Request, res: Response) => {
    res.json({ success: true, data: categoryRepo.list() });
  }),

  cartSummary: asyncHandler(async (req: Request, res: Response) => {
    const data = shopService.cartSummary(authInfo(req), req.body.items ?? []);
    res.json({ success: true, data });
  }),

  checkout: asyncHandler(async (req: Request, res: Response) => {
    const order = shopService.checkout(authInfo(req), req.body);
    res.status(201).json({ success: true, data: order });
  }),

  orders: asyncHandler(async (req: Request, res: Response) => {
    const ar = req as AuthRequest;
    const data = orderRepo.list({ userId: ar.userId });
    res.json({ success: true, data });
  }),

  orderDetail: asyncHandler(async (req: Request, res: Response) => {
    const data = shopService.orderDetail(String(req.params.orderNo));
    res.json({ success: true, data });
  }),

  confirmPay: asyncHandler(async (req: Request, res: Response) => {
    const { method = 'promptpay', ref } = req.body as { method?: string; ref?: string };
    const data = shopService.confirmPaid(String(req.params.orderNo), { method, ref });
    res.json({ success: true, data });
  }),

  couponsPublic: asyncHandler(async (req: Request, res: Response) => {
    const now = new Date().toISOString();
    const all = couponRepo.list() as Array<{
      id: number;
      code: string;
      type: string;
      value: number;
      min_order?: number;
      max_use?: number;
      starts_at?: string | null;
      expires_at?: string | null;
    }>;
    const active = all.filter(
      (c) => (!c.expires_at || String(c.expires_at) >= now) && (!c.starts_at || String(c.starts_at) <= now),
    );
    res.json({ success: true, data: active });
  }),

  // Admin
  createProduct: asyncHandler(async (req: Request, res: Response) => {
    const body = req.body;
    const id = productRepo.create({
      name: body.name,
      slug: body.slug || slugify(body.name || 'product'),
      description: body.description,
      category_id: body.category_id ? Number(body.category_id) : null,
      price: Number(body.price ?? 0),
      compare_price: body.compare_price ? Number(body.compare_price) : null,
      image: body.image,
      stock: Number(body.stock ?? 0),
      status: body.status ?? 'active',
      is_featured: body.is_featured ? 1 : 0,
    });
    activityRepo.log({ user_id: (req as AuthRequest).userId, action: 'product.created', entity: 'products', entity_id: id });
    res.status(201).json({ success: true, data: productRepo.findById(id) });
  }),

  updateProduct: asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!productRepo.findById(id)) throw notFound('ไม่พบสินค้า');
    const patch = { ...req.body };
    if (patch.category_id) patch.category_id = Number(patch.category_id);
    if (patch.price !== undefined) patch.price = Number(patch.price);
    productRepo.update(id, patch);
    activityRepo.log({ user_id: (req as AuthRequest).userId, action: 'product.updated', entity: 'products', entity_id: id });
    res.json({ success: true, data: productRepo.findById(id) });
  }),

  removeProduct: asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!productRepo.findById(id)) throw notFound('ไม่พบสินค้า');
    productRepo.remove(id);
    res.json({ success: true });
  }),

  createCategory: asyncHandler(async (req: Request, res: Response) => {
    const { name } = req.body as { name?: string };
    if (!name) throw badRequest('ต้องระบุชื่อหมวดหมู่');
    const id = categoryRepo.create(name, slugify(name));
    res.status(201).json({ success: true, data: { id, name } });
  }),

  updateCategory: asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const { name } = req.body as { name?: string };
    if (!name) throw badRequest('ต้องระบุชื่อหมวดหมู่');
    categoryRepo.update(id, { name, slug: slugify(name) });
    res.json({ success: true });
  }),

  removeCategory: asyncHandler(async (req: Request, res: Response) => {
    categoryRepo.remove(Number(req.params.id));
    res.json({ success: true });
  }),

  coupons: asyncHandler(async (_req: Request, res: Response) => {
    res.json({ success: true, data: couponRepo.list() });
  }),

  createCoupon: asyncHandler(async (req: Request, res: Response) => {
    const body = req.body;
    if (!body.code) throw badRequest('ต้องระบุรหัสคูปอง');
    const id = couponRepo.create({ ...body, value: Number(body.value ?? 0) });
    res.status(201).json({ success: true, data: couponRepo.findByCode(String(body.code)) ?? { id } });
  }),

  updateCoupon: asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const patch = { ...req.body };
    if (patch.value !== undefined) patch.value = Number(patch.value);
    couponRepo.update(id, patch);
    res.json({ success: true });
  }),

  removeCoupon: asyncHandler(async (req: Request, res: Response) => {
    couponRepo.remove(Number(req.params.id));
    res.json({ success: true });
  }),

  // Orders admin
  allOrders: asyncHandler(async (req: Request, res: Response) => {
    const { status, search } = req.query;
    res.json({ success: true, data: orderRepo.list({ status: status as string | undefined, search: search as string | undefined }) });
  }),

  updateOrder: asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const order = orderRepo.findById(id);
    if (!order) throw notFound('ไม่พบคำสั่งซื้อ');
    const data = shopService.updateStatus(id, req.body, (req as AuthRequest).userId!);
    res.json({ success: true, data });
  }),

  exportOrders: asyncHandler(async (_req: Request, res: Response) => {
    const rows = orderRepo.list({ limit: 5000 }).map((o) => ({
      order_no: o.order_no,
      status: o.status,
      total: o.total,
      recipient: o.recipient,
      phone: o.phone,
      created_at: o.created_at,
    }));
    const buffer = buildWorkbook(rows);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="orders.xlsx"');
    res.send(buffer);
  }),
};