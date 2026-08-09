import { orderRepo, productRepo, couponRepo } from '../repositories/shopRepo.js';
import { memberRepo } from '../repositories/memberRepo.js';
import { activityRepo } from '../repositories/systemRepo.js';
import { orderNo, paymentNo } from '../utils/ids.js';
import { computePrice } from './bookingService.js';
import { badRequest, conflict, notFound } from '../utils/httpError.js';
import { transaction } from '../database/db.js';

export interface CartItemInput {
  product_id: number;
  quantity: number;
}

export interface CheckoutInput {
  items: CartItemInput[];
  recipient: string;
  phone: string;
  address: string;
  coupon_code?: string;
}

export const shopService = {
  cartSummary(user: { member_id?: number | null }, items: CartItemInput[]) {
    if (!items?.length) throw badRequest('กรุณาเลือกสินค้าอย่างน้อย 1 รายการ');
    let memberDiscountPercent = 0;
    if (user.member_id) {
      const member = memberRepo.findById(user.member_id);
      memberDiscountPercent = Number(member?.discount_percent ?? 0);
    }
    const details = items.map((item) => {
      const product = productRepo.findById(item.product_id);
      if (!product) throw notFound('ไม่พบสินค้า');
      if (item.quantity > product.stock) throw conflict('สินค้ามีจำนวนไม่เพียงพอ', 'OUT_OF_STOCK');
      return { ...product, quantity: item.quantity, line_total: product.price * item.quantity };
    });
    const subtotal = details.reduce((s, d) => s + d.line_total, 0);
    const member_discount = Math.round((subtotal * memberDiscountPercent) / 100);
    return { subtotal, member_discount, member_discount_percent: memberDiscountPercent, details };
  },

  applyCoupon(input: { subtotal: number; coupon_code?: string; scope: 'shop' | 'booking' }) {
    let coupon_applied: Record<string, unknown> | null = null;
    let coupon_discount = 0;
    if (input.coupon_code) {
      const coupon = couponRepo.findByCode(input.coupon_code);
      const now = new Date().toISOString();
      if (coupon) {
        const scopeOk = !coupon.scope || coupon.scope === 'both' || coupon.scope === input.scope;
        const notExpired = !coupon.expires_at || coupon.expires_at >= now;
        const notOverUsed = Number(coupon.max_use) === 0 || Number(coupon.used_count) < Number(coupon.max_use);
        if (scopeOk && notExpired && notOverUsed && Number(coupon.min_order) <= input.subtotal) {
          coupon_discount = coupon.type === 'percent'
            ? Math.round((input.subtotal * Number(coupon.value)) / 100)
            : Number(coupon.value);
          coupon_discount = Math.min(coupon_discount, input.subtotal);
          coupon_applied = coupon;
        }
      }
    }
    return { coupon_applied, coupon_discount };
  },

  checkout(user: { user_id?: number; member_id?: number | null }, input: CheckoutInput) {
    if (!input.items?.length) throw badRequest('ตะกร้าสินค้าว่างเปล่า');
    const items: Array<{ product_id: number; name: string; unit_price: number; quantity: number; line_total: number }> = [];
    let subtotal = 0;
    for (const item of input.items) {
      const product = productRepo.findById(item.product_id);
      if (!product) throw notFound('ไม่พบสินค้า');
      if (product.stock < item.quantity) throw conflict('สินค้าไม่เพียงพอ', 'OUT_OF_STOCK');
      items.push({ product_id: product.id, name: product.name, unit_price: product.price, quantity: item.quantity, line_total: product.price * item.quantity });
      subtotal += product.price * item.quantity;
    }

    let memberDiscountPercent = 0;
    if (user.member_id) {
      const member = memberRepo.findById(user.member_id);
      memberDiscountPercent = Number(member?.discount_percent ?? 0);
    }
    const member_discount = Math.round((subtotal * memberDiscountPercent) / 100);
    const { coupon_applied, coupon_discount } = this.applyCoupon({ subtotal: subtotal - member_discount, coupon_code: input.coupon_code, scope: 'shop' });

    const shipping = subtotal - member_discount - coupon_discount >= 500 ? 0 : 50;
    const total = Math.max(0, subtotal - member_discount - coupon_discount + shipping);

    return transaction(() => {
      const orderId = orderRepo.create({
        order_no: orderNo(),
        member_id: user.member_id ?? null,
        user_id: user.user_id ?? null,
        status: 'pending',
        subtotal,
        discount: member_discount + coupon_discount,
        shipping,
        total,
        coupon_code: input.coupon_code ?? null,
        recipient: input.recipient,
        phone: input.phone,
        address: input.address,
      });
      for (const it of items) {
        orderRepo.addItem(orderId, { product_id: it.product_id, product_name: it.name, unit_price: it.unit_price, quantity: it.quantity, line_total: it.line_total });
        productRepo.adjustStock(it.product_id, -it.quantity);
      }
      if (coupon_applied) couponRepo.incrementUse(Number(coupon_applied.id));
      activityRepo.log({ user_id: user.user_id, action: 'order.created', entity: 'order', entity_id: orderId });
      return orderRepo.findById(orderId);
    });
  },

  myOrders(userId: number) {
    return orderRepo.list({ userId });
  },

  orderDetail(orderNo: string) {
    const order = orderRepo.findByNo(orderNo);
    if (!order) throw notFound('ไม่พบคำสั่งซื้อ');
    return { ...order, items: orderRepo.items(order.id) };
  },

  confirmPaid(orderNo: string, input: { method: string; ref?: string }) {
    const order = orderRepo.findByNo(orderNo);
    if (!order) throw notFound('ไม่พบคำสั่งซื้อ');
    if (order.status !== 'pending') throw conflict('คำสั่งซื้อนี้ไม่พร้อมชำระเงิน', 'BAD_STATUS');
    transaction(() => {
      orderRepo.update(order.id, { status: 'paid', payment_status: 'paid', paid_at: new Date().toISOString() });
      activityRepo.log({ user_id: order.user_id, action: 'order.paid', entity: 'order', entity_id: order.id });
    });
    // Award points: 1 point per 20 THB
    if (order.member_id) {
      const points = Math.floor(Number(order.total) / 20);
      if (points > 0) {
        memberRepo.addPoints(order.member_id, points);
        memberRepo.pointsLog(order.member_id, { amount: points, source: 'purchase', reference_type: 'order', reference_id: order.id, note: 'คะแนนจากการซื้อสินค้า' });
      }
      const member = memberRepo.findById(order.member_id);
      if (member) {
        const tier = memberRepo.tierByPoints(Number(member.total_points));
        if (tier && Number(member.tier_id) !== tier.id) {
          memberRepo.setTier(order.member_id, tier.id);
          memberRepo.pointsLog(order.member_id, { amount: 0, source: 'tier_upgrade', note: `เลื่อนระดับเป็น ${tier.name}` });
        }
      }
    }
    return orderRepo.findById(order.id);
  },

  updateStatus(orderId: number, fields: Partial<Record<string, unknown>>, adminUserId: number) {
    const allowed = ['status', 'tracking_no', 'carrier'];
    const patch: Record<string, unknown> = {};
    for (const k of allowed) if (fields[k] !== undefined) patch[k] = fields[k];
    if (Object.keys(patch).length) {
      orderRepo.update(orderId, patch);
      activityRepo.log({ user_id: adminUserId, action: 'order.updated', entity: 'order', entity_id: orderId, meta: patch });
    }
    return orderRepo.findById(orderId);
  },
};