import { eventRepo } from '../repositories/eventRepo.js';
import { bookingRepo } from '../repositories/bookingRepo.js';
import { memberRepo } from '../repositories/memberRepo.js';
import { couponRepo } from '../repositories/shopRepo.js';
import { notificationRepo, activityRepo } from '../repositories/systemRepo.js';
import { all, transaction, run } from '../database/db.js';
import { bookingNo, ticketNo, paymentNo, uuid } from '../utils/ids.js';
import { qrDataUrl } from '../utils/qr.js';
import { generateTicketPdf, type TicketPdfData } from '../utils/pdf.js';
import { sendMail } from '../utils/email.js';
import { sendSms } from '../utils/sms.js';
import { badRequest, conflict, notFound, unauthorized } from '../utils/httpError.js';
import { config } from '../config.js';

export interface BookingItemInput {
  event_id: number;
  event_round_id: number;
  quantity: number;
}

export interface BookingInput {
  booking_type: 'individual' | 'family' | 'group';
  group_type?: string;
  group_name?: string;
  items: BookingItemInput[];
  contact_name?: string;
  contact_email?: string;
  contact_phone?: string;
  special_request?: string;
  coupon_code?: string;
  use_points?: boolean;
  visitors?: Array<{ name?: string; email?: string; phone?: string }>;
  // group via excel
  group_visitors?: Array<{ name: string; email?: string; phone?: string }>;
}

interface PriceResult {
  subtotal: number;
  member_discount: number;
  coupon_discount: number;
  points_used: number;
  points_discount: number;
  total: number;
  coupon_applied?: Record<string, unknown> | null;
}

function isRoundDateAvailable(round: { date: string }): boolean {
  const today = new Date().toISOString().slice(0, 10);
  return round.date >= today;
}

function loadRoundChecked(eventId: number, roundId: number) {
  const round = eventRepo.roundById(roundId);
  if (!round || round.event_id !== eventId) throw badRequest('รอบการเข้าชมที่เลือกไม่ถูกต้อง', 'ROUND_NOT_FOUND');
  if (round.status !== 'open') throw conflict('รอบนี้ปิดรับจองแล้ว', 'ROUND_CLOSED');
  if (!isRoundDateAvailable(round)) throw badRequest('ไม่สามารถจองย้อนหลังได้', 'ROUND_PAST');
  return round;
}

function reserveSeats(roundId: number, delta: number): void {
  const round = eventRepo.roundById(roundId);
  if (!round) throw notFound('Round not found');
  const after = round.booked + delta;
  if (after > round.capacity) throw conflict('จำนวนที่นั่งไม่เพียงพอ', 'CAPACITY_FULL');
  run('UPDATE event_rounds SET booked = ? WHERE id = ?', after, roundId);
}

function waitingBookingUrl(eventId: number | null | undefined, roundId: number | null | undefined): string {
  const p = new URLSearchParams();
  if (eventId) p.set('event', String(eventId));
  if (roundId) p.set('round', String(roundId));
  return `${config.frontendUrl}/book${p.toString() ? `?${p.toString()}` : ''}`;
}

function waitingEventUrl(slug: string | null | undefined): string {
  return slug ? `${config.frontendUrl}/events/${slug}` : '';
}

function todayKey(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** นิทรรศการหมดอายุแล้วหรือยัง (จบรอบจัดแสดงแล้ว → ไม่ส่งเมลแจ้ง) */
function eventExpired(event: { end_date?: string | null; status?: string | null } | null | undefined): boolean {
  if (!event) return true;
  if (event.status && event.status !== 'published') return true;
  if (!event.end_date) return false;
  return String(event.end_date) < todayKey();
}

/** ระยะผ่อนผันหลังเวลาเริ่มรอบ ก่อนถือว่าตั๋วหมดอายุ (ไม่มาเช็คอิน) */
const NO_SHOW_GRACE_MS = 10 * 60 * 1000;

/** รอบได้เริ่มแล้วเกิน 10 นาทีหรือยัง (ใช้ตัดสินหมดอายุ QR ของผู้ที่ไม่มาเช็คอิน) */
function roundPastGrace(round: { date?: string | null; start_time?: string | null } | null | undefined): boolean {
  if (!round || !round.date || !round.start_time) return false;
  const start = new Date(`${String(round.date)}T${String(round.start_time)}`);
  if (Number.isNaN(start.getTime())) return false;
  return Date.now() - start.getTime() > NO_SHOW_GRACE_MS;
}

function waitingRoundLabel(round: { date?: string; start_time?: string | null; label?: string | null }, event: { title?: string } | null | undefined): string {
  const parts = [String(event?.title ?? 'กิจกรรม'), String(round.date ?? '')];
  if (round.start_time) parts.push(round.start_time);
  if (round.label && round.label !== round.start_time) parts.push(round.label);
  return parts.filter(Boolean).join(' · ');
}

/** ส่งอีเมล/SMS แจ้งว่ามีที่นั่งว่าง และให้ผู้ใช้มาจองรอบเองบนเว็บไซต์ (self-service)
 *  คืนค่า true เมื่อส่งจริง, false เมื่อนิทรรศการหมดอายุ/ปิดแล้ว (ไม่ส่ง) */
export function sendWaitingAvailableNotice(
  entry: Record<string, unknown>,
  opts: { roundId: number; via: 'auto' | 'manual' },
): boolean {
  const round = eventRepo.roundById(opts.roundId);
  const event = round ? eventRepo.findById(Number(round.event_id)) : null;
  if (eventExpired(event)) return false;
  const label = waitingRoundLabel(round ?? {}, event);
  const url = waitingBookingUrl(event?.id, opts.roundId);
  const eventUrl = waitingEventUrl(event?.slug);
  const availableSeats = round ? Math.max(0, Number(round.capacity ?? 0) - Number(round.booked ?? 0)) : 1;
  const subject = 'มีรอบว่างแล้ว — จองได้ด้วยตัวเองบนเว็บไซต์';
  const text = [
    'มีผู้ยกเลิกการจอง ทำให้รอบที่คุณลงชื่อสำรองไว้มีที่นั่งว่างแล้ว',
    '',
    label,
    eventUrl ? `นิทรรศการ: ${event?.title ?? ''} (${eventUrl})` : '',
    '',
    `ตอนนี้มีที่นั่งว่าง ${availableSeats} ที่ ตามความจุที่คุณต้องการ — ดำเนินการจองรอบของท่านได้ด้วยตัวเองบนเว็บไซต์`,
    `ลิงก์จอง: ${url}`,
    '',
    'หมายเหตุ: ที่นั่งว่างนี้เปิดให้ทุกคนจองได้ (มาก่อนได้ก่อน) หากช้ากว่าคนอื่น รอบอาจเต็มอีกครั้ง',
  ].filter(Boolean).join('\n');
  const html = `
    <p>มีผู้ยกเลิกการจอง ทำให้รอบที่คุณลงชื่อสำรองไว้<b>มีที่นั่งว่างแล้ว</b></p>
    <p style="font-weight:bold">${label}</p>
    ${eventUrl ? `<p>นิทรรศการ: <a href="${eventUrl}">${event?.title ?? ''}</a></p>` : ''}
    <p>ตอนนี้มีที่นั่งว่าง <b>${availableSeats} ที่</b> ตามความจุที่คุณต้องการ — ดำเนินการจองรอบของท่านได้<b>ด้วยตัวเองบนเว็บไซต์</b></p>
    <p><a href="${url}" style="display:inline-block;background:#7a1f2b;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">ไปที่หน้าจอง</a></p>
    <p style="font-size:12px;color:#888">หรือเปิดลิงก์: <a href="${url}">${url}</a></p>
    <p style="font-size:12px;color:#888">หมายเหตุ: ที่นั่งว่างนี้เปิดให้ทุกคนจองได้ (มาก่อนได้ก่อน) หากช้าเกินไปรอบอาจเต็มอีกครั้ง</p>`;

  if (entry.email) {
    void sendMail({ to: String(entry.email), subject, text, html });
  }
  if (entry.phone) {
    void sendSms({ to: String(entry.phone), text: `มีรอบว่างแล้วในรอบที่คุณสำรองไว้ (${label}) — จองเองได้ที่ ${url}${eventUrl ? ` | ${eventUrl}` : ''}` });
  }
  if (entry.member_id) {
    notificationRepo.create({
      member_id: Number(entry.member_id),
      channel: 'email',
      type: 'waiting',
      title: 'มีรอบว่างแล้ว — จองได้ด้วยตัวเอง',
      body: `${label}\nมีที่นั่งว่าง ${availableSeats} ที่ ตามความจุที่ต้องการ เข้าจองเองได้ที่ ${url}${eventUrl ? `\nนิทรรศการ: ${eventUrl}` : ''}`,
    });
  }
  return true;
}

/** เมื่อมีที่นั่งว่าง (เช่นมีผู้ยกเลิก) ให้แจ้งคนถัดไปในคิวของรอบนั้นโดยอัตโนมัติ ให้มาจองเองบนเว็บไซต์ */
async function autoNotifyWaiting(roundId: number, freedSeats: number): Promise<number> {
  if (freedSeats <= 0) return 0;
  const round = eventRepo.roundById(roundId);
  const event = round ? eventRepo.findById(Number(round.event_id)) : null;
  if (eventExpired(event)) return 0;
  const queue = bookingRepo.waitingList({ roundId, status: 'waiting' });
  let remaining = freedSeats;
  let notified = 0;
  for (const entry of queue) {
    if (remaining <= 0) break;
    const qty = Math.max(1, Number(entry.quantity ?? 1));
    if (qty > remaining) continue;
    if (!sendWaitingAvailableNotice(entry, { roundId, via: 'auto' })) break;
    remaining -= qty;
    notified++;
    bookingRepo.updateWaiting(Number(entry.id), { status: 'notified', redeem_token: null });
    activityRepo.log({ user_id: undefined, action: 'waiting.autonotify', entity: 'waiting_lists', entity_id: Number(entry.id) });
  }
  return notified;
}

interface WaitingBookingData {
  entry: Record<string, unknown>;
  round: NonNullable<ReturnType<typeof eventRepo.roundById>>;
  event: NonNullable<ReturnType<typeof eventRepo.findById>> | null;
  qty: number;
  price: PriceResult;
  bookingNo: string;
  bookingPayload: string;
  bookingQrImage: string;
}

async function prepareWaitingBooking(entry: Record<string, unknown>, opts?: { roundId?: number }): Promise<WaitingBookingData> {
  const roundId = opts?.roundId ?? Number(entry.event_round_id);
  const round = roundId ? eventRepo.roundById(roundId) : undefined;
  if (!round) throw badRequest('ไม่พบรอบการเข้าชม', 'ROUND_NOT_FOUND');
  if (round.event_id !== Number(entry.event_id)) throw badRequest('รอบนี้ไม่ใช่นิทรรศการของรายการนี้', 'ROUND_MISMATCH');
  if (round.status !== 'open') throw conflict('รอบนี้ปิดรับจองแล้ว', 'ROUND_CLOSED');
  const qty = Math.max(1, Number(entry.quantity ?? 1));
  if (Number(round.booked ?? 0) + qty > Number(round.capacity ?? 0)) {
    throw conflict('ที่นั่งไม่เพียงพอสำหรับการจองนี้', 'CAPACITY_FULL');
  }
  const event = eventRepo.findById(Number(entry.event_id));

  let discountPercent = 0;
  if (entry.member_id) {
    const member = memberRepo.findById(Number(entry.member_id));
    if (member) discountPercent = Number(member.discount_percent ?? 0);
  }
  const price = computePrice({
    items: [{ event_id: Number(entry.event_id), event_round_id: roundId, quantity: qty }],
    memberDiscountPercent: discountPercent,
    scope: 'booking',
  });

  const newBookingNo = bookingNo();
  const bookingPayload = JSON.stringify({ t: 'booking', booking: newBookingNo });
  const bookingQrImage = await qrDataUrl(bookingPayload);
  return { entry, round, event: event ?? null, qty, price, bookingNo: newBookingNo, bookingPayload, bookingQrImage };
}

function persistWaitingBooking(data: WaitingBookingData, checkerUserId: number | undefined, opts: { paid: boolean; paymentRef: string }) {
  const { entry, round, event, qty, price } = data;
  return transaction(() => {
    reserveSeats(Number(round.id), qty);
    const id = bookingRepo.create({
      booking_no: data.bookingNo,
      member_id: entry.member_id ? Number(entry.member_id) : null,
      user_id: null,
      booking_type: 'individual',
      title: String(event?.title ?? 'การจองจากคิว').slice(0, 200),
      status: 'confirmed',
      payment_status: opts.paid ? 'paid' : 'counter',
      total_amount: price.total,
      discount: price.member_discount,
      visitor_count: qty,
      contact_name: entry.name ? String(entry.name) : null,
      contact_email: entry.email ? String(entry.email) : null,
      contact_phone: entry.phone ? String(entry.phone) : null,
      special_request: opts.paid ? 'สร้างจากบัตรการจอง (walk-in)' : 'สร้างอัตโนมัติจากคิว (ชำระที่เคาน์เตอร์)',
      expires_at: null,
    });
    bookingRepo.addItem(id, {
      event_id: Number(entry.event_id),
      event_round_id: Number(round.id),
      quantity: qty,
      unit_price: Number(round.price),
      line_total: Number(round.price) * qty,
    });
    const paymentId = bookingRepo.createPayment({ payment_no: paymentNo(), booking_id: id, amount: price.total, method: 'counter', status: opts.paid ? 'success' : 'pending', ref: opts.paymentRef });
    if (opts.paid) bookingRepo.updatePayment(paymentId, { paid_at: new Date().toISOString() });

    const tickets: Array<Record<string, unknown>> = [];
    for (let i = 0; i < qty; i++) {
      const ticketId = bookingRepo.createTicket({
        ticket_no: ticketNo(),
        booking_id: id,
        event_id: Number(entry.event_id),
        event_round_id: Number(round.id),
        visitor_name: entry.name ? String(entry.name) : null,
        visitor_email: entry.email ? String(entry.email) : null,
        status: 'unused',
        qr_uuid: uuid(),
      });
      bookingRepo.saveQr(ticketId, data.bookingPayload, data.bookingQrImage);
      tickets.push({ ...bookingRepo.ticketById(ticketId), qr_image: data.bookingQrImage, qr_payload: data.bookingPayload });
    }

    bookingRepo.updateWaiting(Number(entry.id), { status: 'redeemed', reserved_until: null });
    activityRepo.log({ user_id: checkerUserId, action: 'waiting.redeemed', entity: 'waiting_lists', entity_id: Number(entry.id) });
    activityRepo.log({ user_id: checkerUserId, action: 'booking.created', entity: 'booking', entity_id: id });
    return { ...bookingRepo.findById(id), tickets };
  });
}

function notifyWaitingBooking(booking: Record<string, unknown>, data: WaitingBookingData) {
  const { entry } = data;
  const email = entry.email ? String(entry.email) : null;
  if (email) {
    const lines = (booking.tickets as Array<Record<string, unknown>>)
      .map((t) => `Ticket: ${String(t.ticket_no)} (${String(t.visitor_name ?? '-')})`)
      .join('\n');
    const intro = 'การจองของคุณได้รับการยืนยันแล้ว (แลกรับจากบัตรการจอง)';
    void sendMail({
      to: email,
      subject: `ยืนยันการจอง ${String(booking.booking_no)}`,
      text: `${intro}\n${lines}\nนำ QR Code ไปแสดงที่ทางเข้าพิพิธภัณฑ์เพื่อเช็คอิน`,
      html: `<p>${intro}</p>
             <p>${lines.split('\n').join('<br/>')}</p>
             <p style="text-align:center"><img src="${data.bookingQrImage}" alt="QR ตั๋ว" width="200" height="200"/></p>
             <p>นำ QR Code ไปแสดงที่ทางเข้าพิพิธภัณฑ์เพื่อเช็คอิน</p>`,
    });
  }
  if (entry.phone) void sendSms({ to: String(entry.phone), text: `ยืนยันการจอง ${String(booking.booking_no)} แล้ว นำ QR Code ไปแสดงที่ทางเข้า ขอบคุณครับ` });
  if (entry.member_id) {
    notificationRepo.create({ member_id: Number(entry.member_id), channel: 'email', type: 'booking', title: 'ยืนยันการจอง', body: `การจอง ${String(booking.booking_no)} ได้รับการยืนยันแล้ว (แลกรับจากบัตรการจอง)` });
  }
}

/** payload สำหรับ QR "บัตรการจอง" */
export function waitingCardPayload(token: string): string {
  return JSON.stringify({ t: 'waiting', token });
}

/** แลก "บัตรการจอง" (waiting_lists ที่ถูกแจ้งแล้ว) ให้เป็นตั๋วจริงทันที ณ เคาน์เตอร์
 *  opts.roundId: ระบุรอบที่ต้องการสร้างการจอง (เช่น รอบถัดไปที่ว่าง) แทนรอบเดิมที่เต็ม */
export async function redeemWaitingEntry(waitingId: number, checkerUserId: number, opts?: { roundId?: number }) {
  const entry = bookingRepo.waitingById(waitingId);
  if (!entry) throw notFound('ไม่พบรายชื่อในคิว');
  if (!['notified', 'reserved'].includes(String(entry.status ?? ''))) {
    throw conflict(`รายการนี้ยังไม่พร้อมสร้างการจอง (สถานะ ${String(entry.status ?? '-')})`, 'NOT_REDEEMABLE');
  }
  const data = await prepareWaitingBooking(entry, opts);
  const booking = persistWaitingBooking(data, checkerUserId, { paid: true, paymentRef: 'บัตรการจอง' });
  notifyWaitingBooking(booking, data);
  return { ...booking, waiting: entry, round: data.round, event: data.event };
}

export async function redeemWaitingToken(token: string, checkerUserId: number) {
  const trimmed = String(token ?? '').trim();
  if (!trimmed) throw badRequest('ไม่พบบัตรการจองนี้', 'INVALID_CARD');
  const entry = bookingRepo.waitingByToken(trimmed);
  if (!entry) throw badRequest('ไม่พบบัตรการจองนี้', 'INVALID_CARD');
  return redeemWaitingEntry(Number(entry.id), checkerUserId);
}

export function computePrice(input: {
  items: BookingItemInput[];
  memberDiscountPercent: number;
  coupon_code?: string;
  scope: 'booking' | 'shop';
  usePoints?: boolean;
  memberPoints?: number;
}): PriceResult {
  let subtotal = 0;
  for (const item of input.items) {
    const round = eventRepo.roundById(item.event_round_id);
    if (!round) continue;
    subtotal += round.price * item.quantity;
  }

  let member_discount = 0;
  if (input.memberDiscountPercent > 0) {
    member_discount = Math.round(subtotal * (input.memberDiscountPercent / 100));
  }

  let coupon_applied: Record<string, unknown> | null = null;
  let coupon_discount = 0;
  if (input.coupon_code) {
    const coupon = couponRepo.findByCode(input.coupon_code) as
      | { id: number; type: string; value: number; min_order: number; max_use: number; used_count: number; starts_at: string | null; expires_at: string | null }
      | undefined;
    const now = new Date().toISOString();
    if (coupon) {
      const expired = coupon.expires_at && coupon.expires_at < now;
      const notStarted = coupon.starts_at && coupon.starts_at > now;
      const overUsed = coupon.max_use > 0 && coupon.used_count >= coupon.max_use;
      if (!expired && !notStarted && !overUsed && coupon.min_order <= subtotal) {
        const base = subtotal - member_discount;
        coupon_discount = coupon.type === 'percent' ? Math.round(base * (coupon.value / 100)) : coupon.value;
        coupon_discount = Math.min(coupon_discount, base);
        coupon_applied = coupon;
      }
    }
  }

  let points_used = 0;
  let points_discount = 0;
  if (input.usePoints && input.memberPoints && input.memberPoints > 0) {
    const base = subtotal - member_discount - coupon_discount;
    // 100 points = 10 THB
    const maxPointsForBase = Math.min(input.memberPoints, base * 10);
    points_used = Math.floor(maxPointsForBase / 10) * 10;
    points_discount = Math.floor(points_used / 10);
  }

  const total = Math.max(0, subtotal - member_discount - coupon_discount - points_discount);
  return { subtotal, member_discount, coupon_discount, points_used, points_discount, total, coupon_applied };
}

export const bookingService = {
  preview(user: { member_id?: number | null; user_id?: number }, input: BookingInput) {
    if (!input.items?.length) throw badRequest('กรุณาเลือกกิจกรรมอย่างน้อย 1 รายการ');
    for (const item of input.items) loadRoundChecked(item.event_id, item.event_round_id);

    let discountPercent = 0;
    let points = 0;
    if (user.member_id) {
      const member = memberRepo.findById(user.member_id);
      if (member) {
        discountPercent = Number(member.discount_percent ?? 0);
        points = Number(member.total_points ?? 0);
      }
    }
    const price = computePrice({
      items: input.items,
      memberDiscountPercent: discountPercent,
      coupon_code: input.coupon_code,
      scope: 'booking',
      usePoints: input.use_points,
      memberPoints: points,
    });
    const details = input.items.map((item) => {
      const round = eventRepo.roundById(item.event_round_id);
      const event = eventRepo.findById(item.event_id);
      return {
        event_id: item.event_id,
        event_round_id: item.event_round_id,
        event_title: event?.title ?? '',
        event_type: event?.type ?? 'event',
        date: round?.date,
        time: round?.label,
        unit_price: round?.price ?? 0,
        quantity: item.quantity,
        line_total: (round?.price ?? 0) * item.quantity,
        remaining: round ? Math.max(0, round.capacity - round.booked) : 0,
      };
    });
    return { ...price, details, items_count: input.items.length };
  },

  create(user: { member_id?: number | null; user_id?: number }, input: BookingInput) {
    if (!input.items?.length) throw badRequest('กรุณาเลือกกิจกรรมอย่างน้อย 1 รายการ');

    let discountPercent = 0;
    let memberPoints = 0;
    if (user.member_id) {
      const member = memberRepo.findById(user.member_id);
      if (member) {
        discountPercent = Number(member.discount_percent ?? 0);
        memberPoints = Number(member.total_points ?? 0);
      }
    }

    const price = computePrice({
      items: input.items,
      memberDiscountPercent: discountPercent,
      coupon_code: input.coupon_code,
      scope: 'booking',
      usePoints: input.use_points,
      memberPoints,
    });

    return transaction(() => {
      // Check + reserve seats
      for (const item of input.items) {
        loadRoundChecked(item.event_id, item.event_round_id);
        reserveSeats(item.event_round_id, item.quantity);
      }

      const visitors = input.group_type ? (input.group_visitors ?? input.visitors ?? []) : (input.visitors ?? []);
      const visitorCount = input.group_type ? visitors.length : input.items.reduce((s, i) => s + i.quantity, 0);

      const title = input.items
        .map((it) => eventRepo.findById(it.event_id)?.title)
        .filter(Boolean)
        .join(', ');

      const needsApproval = input.booking_type === 'group';

      const id = bookingRepo.create({
        booking_no: bookingNo(),
        member_id: user.member_id ?? null,
        user_id: user.user_id ?? null,
        booking_type: input.booking_type,
        group_type: input.group_type ?? null,
        group_name: input.group_name ?? null,
        title: title.slice(0, 200),
        status: needsApproval ? 'pending' : 'pending_payment',
        total_amount: price.total,
        discount: price.member_discount + price.coupon_discount + price.points_discount,
        coupon_code: input.coupon_code ?? null,
        visitor_count: visitorCount,
        contact_name: input.contact_name ?? null,
        contact_email: input.contact_email ?? null,
        contact_phone: input.contact_phone ?? null,
        special_request: input.special_request ?? null,
        expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      });

      for (const item of input.items) {
        const round = eventRepo.roundById(item.event_round_id);
        bookingRepo.addItem(id, {
          event_id: item.event_id,
          event_round_id: item.event_round_id,
          quantity: item.quantity,
          unit_price: round?.price ?? 0,
          line_total: (round?.price ?? 0) * item.quantity,
        });
      }

      for (const v of visitors.slice(0, 500)) {
        bookingRepo.addVisitor(id, { name: v.name ?? null, email: v.email ?? null, phone: v.phone ?? null });
      }

      if (input.coupon_code && price.coupon_applied) {
        couponRepo.incrementUse(Number(price.coupon_applied.id));
      }

      if (user.member_id && price.points_used > 0) {
        memberRepo.setPoints(user.member_id, memberPoints - price.points_used);
        memberRepo.pointsLog(user.member_id, {
          amount: -price.points_used,
          source: 'redeem',
          reference_type: 'booking',
          reference_id: id,
          note: 'ใช้คะแนนลดราคาค่าบัตรเข้าชม',
        });
      }

      activityRepo.log({ user_id: user.user_id, action: 'booking.created', entity: 'booking', entity_id: id });

      const booking = bookingRepo.findById(id)!;
      return { ...booking, price };
    });
  },

  myBookings(userId: number, status?: string) {
    return bookingRepo.list({ userId, status });
  },

  async detail(bookingNo: string) {
    const booking = bookingRepo.findByNo(bookingNo);
    if (!booking) throw notFound('ไม่พบรายการจอง');
    const tickets = bookingRepo.ticketsForBooking(booking.id);
    const payload = JSON.stringify({ t: 'booking', booking: booking.booking_no });
    // คืน QR ระดับการจอง (ทุกตั๋วใช้ QR เดียวกัน) เพื่อโชว์บนจอ/เข้าเช็คอิน
    const qr_image = tickets.length ? await qrDataUrl(payload) : null;
    return {
      ...booking,
      items: bookingRepo.items(booking.id),
      visitors: bookingRepo.visitors(booking.id),
      tickets,
      payments: bookingRepo.paymentsForBooking(booking.id),
      qr: qr_image ? { payload, image: qr_image } : null,
    };
  },

  cancel(bookingNo: string, userId: number) {
    const booking = bookingRepo.findByNo(bookingNo);
    if (!booking) throw notFound('ไม่พบรายการจอง');
    if (booking.user_id !== userId) throw unauthorized('คุณไม่มีสิทธิ์ยกเลิกรายการนี้');
    if (['cancelled', 'completed', 'refunded'].includes(booking.status)) {
      throw conflict('รายการนี้ไม่สามารถยกเลิกได้แล้ว');
    }
    const freed: Array<{ roundId: number; seats: number }> = [];
    transaction(() => {
      // release seats
      const items = bookingRepo.items(booking.id);
      for (const item of items) {
        const qty = Number(item.quantity);
        reserveSeats(Number(item.event_round_id), -qty);
        freed.push({ roundId: Number(item.event_round_id), seats: qty });
      }
      bookingRepo.update(booking.id, { status: 'cancelled' });
      const tickets = bookingRepo.ticketsForBooking(booking.id);
      for (const t of tickets) bookingRepo.updateTicket(t.id, { status: 'cancelled' });
      activityRepo.log({ user_id: userId, action: 'booking.cancelled', entity: 'booking', entity_id: booking.id });
    });
    // ส่งอีเมลแจ้งคนถัดไปในคิวอัตโนมัติตามจำนวนที่นั่งที่ว่าง (หลัง transaction commit)
    for (const f of freed) void autoNotifyWaiting(f.roundId, f.seats);
    return bookingRepo.findByNo(bookingNo);
  },

  async markPaid(bookingNo: string, input: { method: string; ref?: string }) {
    const booking = bookingRepo.findByNo(bookingNo);
    if (!booking) throw notFound('ไม่พบรายการจอง');
    if (booking.booking_type === 'group' && booking.status === 'pending') {
      throw conflict('รายการกลุ่มต้องรอการอนุมัติจากเจ้าหน้าที่ก่อนชำระเงิน', 'AWAIT_APPROVAL');
    }
    if (!['pending_payment', 'approved'].includes(booking.status)) {
      throw conflict('สถานะของรายการไม่พร้อมชำระเงิน', 'BAD_STATUS');
    }

    // Pre-generate QR images (async) before opening the DB transaction
    // QR ฝังแค่ข้อมูล booking อย่างเดียว ที่เหลือดึงจาก DB ตอนเช็คอิน
    const items = bookingRepo.items(booking.id);
    const visitors = bookingRepo.visitors(booking.id);
    const bookingPayload = JSON.stringify({ t: 'booking', booking: booking.booking_no });
    const bookingQrImage = await qrDataUrl(bookingPayload);
    const generated: Array<{ payload: string; image: string; qrUuid: string; visitor?: { name?: string; email?: string } }> = [];
    let visitorIndex = 0;
    for (const item of items) {
      for (let i = 0; i < Number(item.quantity); i++) {
        const visitor = visitors[visitorIndex] as { name?: string; email?: string } | undefined;
        visitorIndex++;
        generated.push({ payload: bookingPayload, image: bookingQrImage, qrUuid: uuid(), visitor });
      }
    }

    const result = transaction(() => {
      const paymentId = bookingRepo.createPayment({
        payment_no: paymentNo(),
        booking_id: booking.id,
        amount: booking.total_amount,
        method: input.method,
        status: 'success',
        ref: input.ref ?? null,
      });
      bookingRepo.updatePayment(paymentId, { paid_at: new Date().toISOString() });
      bookingRepo.update(booking.id, {
        status: 'confirmed',
        payment_status: 'paid',
        paid_at: new Date().toISOString(),
      });

      const tickets: Array<Record<string, unknown>> = [];
      for (const g of generated) {
        const ticketId = bookingRepo.createTicket({
          ticket_no: ticketNo(),
          booking_id: booking.id,
          event_id: items[0] ? Number(items[0].event_id) : null,
          event_round_id: items[0] ? Number(items[0].event_round_id) : null,
          visitor_name: g.visitor?.name ?? booking.contact_name ?? null,
          visitor_email: g.visitor?.email ?? booking.contact_email ?? null,
          status: 'unused',
          qr_uuid: g.qrUuid,
        });
        bookingRepo.saveQr(ticketId, g.payload, g.image);
        tickets.push({ ...bookingRepo.ticketById(ticketId), qr_image: g.image, qr_payload: g.payload });
      }

      notificationRepo.create({ member_id: booking.member_id, channel: 'email', type: 'booking', title: 'ยืนยันการจอง', body: `การจอง ${booking.booking_no} ได้รับการยืนยันแล้ว` });
      activityRepo.log({ user_id: booking.user_id, action: 'booking.paid', entity: 'booking', entity_id: booking.id });

      return { ...bookingRepo.findById(booking.id), tickets };
    });

    // ส่งอีเมลยืนยันพร้อมแนบ PDF ตั๋ว QR (ตัวเดียวกับที่ดาวน์โหลดบนเว็บ) หลัง transaction commit
    const email = result.contact_email;
    if (email) {
      const lines = result.tickets.map((t) => `Ticket: ${t.ticket_no} (${t.visitor_name})`).join('\n');
      let attachments: Array<{ filename: string; content: Buffer; contentType?: string }> | undefined;
      try {
        attachments = [];
        for (const t of result.tickets) {
          attachments.push({ filename: `${t.ticket_no}.pdf`, content: await generateTicketPdf(this.ticketPdfData(t)), contentType: 'application/pdf' });
        }
      } catch (err) {
        console.error('[ticket-pdf] เกิดข้อผิดพลาดในการสร้าง PDF ระหว่างส่งอีเมล', err);
        attachments = undefined;
      }
      void sendMail({
        to: email,
        subject: `ยืนยันการจอง ${result.booking_no} — แนบตั๋ว PDF`,
        text: `การจองของคุณได้รับการยืนยันแล้ว\n${lines}\nแนบตั๋ว PDF (QR Code) มาในอีเมลนี้ ใช้แสดงที่ทางเข้าพิพิธภัณฑ์เพื่อเช็คอิน\nหากยกเลิกการจอง QR Code จะหมดอายุทันที`,
        html: `<p>การจองของคุณได้รับการยืนยันแล้ว</p>
               <p>${lines.split('\n').join('<br/>')}</p>
               <p>แนบตั๋ว PDF (QR Code) มาในอีเมลนี้ ใช้แสดงที่ทางเข้าพิพิธภัณฑ์เพื่อเช็คอิน</p>
               <p style="font-size:12px;color:#888">หมายเหตุ: หากมีการยกเลิกการจอง QR Code จะหมดอายุทันที</p>`,
        attachments,
      });
    }
    if (result.contact_phone) {
      void sendSms({ to: result.contact_phone, text: `ยืนยันการจอง ${result.booking_no} แล้ว ขอบคุณครับ` });
    }

    return result;
  },

  // --- Group approval ---
  approve(bookingId: number, adminUserId: number) {
    const booking = bookingRepo.findById(bookingId);
    if (!booking) throw notFound('ไม่พบรายการจอง');
    if (booking.booking_type !== 'group') throw badRequest('รายการนี้ไม่ใช่การจองแบบกลุ่ม');
    transaction(() => {
      bookingRepo.update(bookingId, { status: 'approved', admin_note: `อนุมัติโดยผู้ดูแล #${adminUserId}` });
      activityRepo.log({ user_id: adminUserId, action: 'booking.approved', entity: 'booking', entity_id: bookingId });
    });
    return bookingRepo.findById(bookingId);
  },

  reject(bookingId: number, adminUserId: number, note?: string) {
    const booking = bookingRepo.findById(bookingId);
    if (!booking) throw notFound('ไม่พบรายการจอง');
    transaction(() => {
      const items = bookingRepo.items(bookingId);
      for (const item of items) reserveSeats(Number(item.event_round_id), -(Number(item.quantity)));
      bookingRepo.update(bookingId, { status: 'rejected', admin_note: note ?? null });
      activityRepo.log({ user_id: adminUserId, action: 'booking.rejected', entity: 'booking', entity_id: bookingId });
    });
    return bookingRepo.findById(bookingId);
  },

  refund(bookingId: number, adminUserId: number) {
    const booking = bookingRepo.findById(bookingId);
    if (!booking) throw notFound('ไม่พบรายการจอง');
    transaction(() => {
      bookingRepo.update(bookingId, { status: 'refunded', payment_status: 'refunded' });
      activityRepo.log({ user_id: adminUserId, action: 'booking.refunded', entity: 'booking', entity_id: bookingId });
    });
    return bookingRepo.findById(bookingId);
  },

  // --- Waiting list ---
  joinWaiting(input: { event_id: number; event_round_id?: number; member_id?: number | null; name?: string; email?: string; phone?: string; quantity?: number }, opts?: { requireFull?: boolean }) {
    const event = eventRepo.findById(input.event_id);
    if (!event) throw notFound('ไม่พบกิจกรรม');
    const roundId = input.event_round_id ?? null;
    if (roundId != null) {
      const round = eventRepo.roundById(roundId);
      if (!round || round.event_id !== input.event_id) throw badRequest('ไม่พบรอบของกิจกรรมนี้');
      if (opts?.requireFull && (round.booked ?? 0) < (round.capacity ?? 0)) {
        throw badRequest('รอบนี้ยังมีที่นั่งว่าง ไม่จำเป็นต้องลงชื่อสำรอง');
      }
    }
    const position = bookingRepo.nextWaitingPosition(roundId);
    const id = bookingRepo.addWaiting({
      event_id: input.event_id,
      event_round_id: roundId,
      member_id: input.member_id ?? null,
      name: input.name ?? null,
      email: input.email ?? null,
      phone: input.phone ?? null,
      quantity: input.quantity ?? 1,
      position,
    });
    activityRepo.log({ user_id: undefined, action: 'waiting.joined', entity: 'waiting_lists', entity_id: id });
    return bookingRepo.waitingById(id);
  },

  waitingList(options?: { eventId?: number; roundId?: number; status?: string }) {
    return bookingRepo.waitingList(options);
  },

  redeemWaitingEntry(waitingId: number, checkerUserId: number, opts?: { roundId?: number }) {
    return redeemWaitingEntry(waitingId, checkerUserId, opts);
  },

  redeemWaitingToken(token: string, checkerUserId: number) {
    return redeemWaitingToken(token, checkerUserId);
  },

  /** รอบที่ว่าง (มีที่นั่งเหลือพอสำหรับจำนวนคนในคิว) ของนิทรรศการที่คนนี้ลงชื่อไว้ — ใช้ให้ staff เลือกรอบถัดไปได้ */
  waitingAvailableRounds(waitingId: number) {
    const entry = bookingRepo.waitingById(waitingId);
    if (!entry) throw notFound('ไม่พบรายชื่อในคิว');
    const qty = Math.max(1, Number(entry.quantity ?? 1));
    const today = new Date().toISOString().slice(0, 10);
    return eventRepo
      .rounds(Number(entry.event_id))
      .filter((r) => r.status === 'open')
      .filter((r) => String(r.date) >= today)
      .map((r) => ({ ...r, remaining: Math.max(0, Number(r.capacity ?? 0) - Number(r.booked ?? 0)) }))
      .filter((r) => r.remaining >= qty)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.start_time ?? '').localeCompare(String(b.start_time ?? '')));
  },

  // --- Check-in ---
  async checkin(qrPayload: string, checkerUserId: number, location?: string) {
    const trimmed = String(qrPayload ?? '').trim();
    if (!trimmed) throw badRequest('QR Code ว่างเปล่า', 'INVALID_QR');

    let bookingNo: string | null = null;
    let ticket: Record<string, unknown> | undefined;

    if (trimmed.startsWith('{')) {
      let obj: Record<string, unknown>;
      try {
        obj = JSON.parse(trimmed);
      } catch {
        throw badRequest('QR Code ไม่ถูกต้อง', 'INVALID_QR');
      }
      if (obj.t === 'waiting' && typeof obj.token === 'string') {
        const redeemed = await redeemWaitingToken(obj.token, checkerUserId);
        return {
          kind: 'redeemed',
          booking_no: redeemed.booking_no,
          tickets: redeemed.tickets.map((t) => ({ ticket: t, status: 'created' })),
          already_used: [],
          points_earned: 0,
          checked_in: 0,
        };
      }
      if (typeof obj.booking === 'string' && obj.t === 'booking') bookingNo = obj.booking;
      else if (obj.t === 'ticket' && typeof obj.uuid === 'string') ticket = bookingRepo.ticketByUuid(obj.uuid);
      else throw badRequest('QR Code ไม่ถูกต้อง', 'INVALID_QR');
    } else if (trimmed.startsWith('WL-')) {
      const redeemed = await redeemWaitingToken(trimmed, checkerUserId);
      return {
        kind: 'redeemed',
        booking_no: redeemed.booking_no,
        tickets: redeemed.tickets.map((t) => ({ ticket: t, status: 'created' })),
        already_used: [],
        points_earned: 0,
        checked_in: 0,
      };
    } else if (trimmed.startsWith('BK-')) {
      bookingNo = trimmed;
    } else if (trimmed.startsWith('TK-')) {
      ticket = bookingRepo.ticketByNo(trimmed);
    } else {
      ticket = bookingRepo.ticketByUuid(trimmed);
    }

    const markTicketUsed = (t: Record<string, unknown>, bookingId: number | null, memberId: number | null) => {
      bookingRepo.updateTicket(Number(t.id), { status: 'used', used_at: new Date().toISOString() });
      const checkinId = bookingRepo.addCheckin({
        ticket_id: Number(t.id),
        booking_id: bookingId,
        member_id: memberId,
        checkin_by: checkerUserId,
        status: 'used',
        location: location ?? null,
      });
      return checkinId;
    };

    const awardPoints = (memberId: number, amount: number, checkinId: number) => {
      memberRepo.addPoints(memberId, amount);
      memberRepo.pointsLog(memberId, {
        amount,
        source: 'visit',
        reference_type: 'checkin',
        reference_id: checkinId,
        note: 'คะแนนจากการเข้าชมพิพิธภัณฑ์',
      });
      const member = memberRepo.findById(memberId);
      if (member) {
        const tier = memberRepo.tierByPoints(Number(member.total_points));
        if (tier && Number(member.tier_id) !== tier.id) {
          memberRepo.setTier(memberId, tier.id);
          memberRepo.pointsLog(memberId, { amount: 0, source: 'tier_upgrade', note: `เลื่อนระดับเป็น ${tier.name}` });
        }
      }
    };

    // เช็คอินแบบตั๋วใบเดียว (QR เก่า / กรอกหมายเลขตั๋ว)
    if (ticket && !bookingNo) {
      // ตั๋วที่ยังไม่ได้ใช้ แต่เลยเวลาเริ่มรอบเกิน 10 นาที → หมดอายุทันที
      if (ticket.status === 'unused') {
        const round = eventRepo.roundById(Number(ticket.event_round_id));
        if (roundPastGrace(round)) {
          bookingRepo.updateTicket(Number(ticket.id), { status: 'expired' });
          activityRepo.log({ user_id: checkerUserId, action: 'ticket.expired', entity: 'ticket', entity_id: Number(ticket.id) });
          ticket.status = 'expired';
        }
      }
      let status = 'available';
      if (ticket.status === 'used') status = 'used';
      else if (ticket.status === 'cancelled') status = 'cancelled';
      else if (ticket.status === 'expired') status = 'expired';

      if (status !== 'available') {
        const b = bookingRepo.findById(Number(ticket.booking_id));
        return {
          tickets: [{ ticket: bookingRepo.ticketById(Number(ticket.id)), status }],
          already_used: [],
          points_earned: 0,
          checked_in: 0,
          booking_no: b?.booking_no ?? null,
        };
      }

      const booking = bookingRepo.findById(Number(ticket.booking_id));
      return transaction(() => {
        const checkinId = markTicketUsed(ticket, booking?.id ?? null, booking?.member_id ?? null);
        let pointsEarned = 0;
        if (booking?.member_id) {
          pointsEarned = 10;
          awardPoints(booking.member_id, pointsEarned, checkinId);
        }
        activityRepo.log({ user_id: checkerUserId, action: 'checkin', entity: 'ticket', entity_id: Number(ticket.id) });
        return {
          tickets: [{ ticket: bookingRepo.ticketById(Number(ticket.id)), status: 'checked_in' }],
          already_used: [],
          points_earned: pointsEarned,
          checked_in: 1,
          booking_no: booking?.booking_no ?? null,
        };
      });
    }

    // เช็คอินแบบ booking — เช็คอินทุกตั๋วในการจองพร้อมกัน
    const booking = bookingNo ? bookingRepo.findByNo(bookingNo) : undefined;
    if (!booking) throw badRequest('ไม่พบการจองนี้ในระบบ', 'BOOKING_NOT_FOUND');
    const bookingTickets = bookingRepo.ticketsForBooking(booking.id);
    if (!bookingTickets.length) throw badRequest('ไม่พบตั๋วในการจองนี้', 'NO_TICKETS');

    return transaction(() => {
      const results: Array<Record<string, unknown>> = [];
      const alreadyUsed: Array<Record<string, unknown>> = [];
      let pointsEarned = 0;
      let checkedIn = 0;
      let lastCheckinId: number | null = null;

      for (const t of bookingTickets) {
        if (t.status === 'unused') {
          const round = eventRepo.roundById(Number(t.event_round_id));
          if (roundPastGrace(round)) {
            bookingRepo.updateTicket(Number(t.id), { status: 'expired' });
            activityRepo.log({ user_id: checkerUserId, action: 'ticket.expired', entity: 'ticket', entity_id: Number(t.id) });
            t.status = 'expired';
          }
        }
        if (t.status === 'used' || t.status === 'cancelled' || t.status === 'expired') {
          alreadyUsed.push({ ticket: bookingRepo.ticketById(Number(t.id)), status: t.status });
          continue;
        }
        const checkinId = markTicketUsed(t, booking.id, booking.member_id ?? null);
        lastCheckinId = checkinId;
        checkedIn++;
        results.push({ ticket: bookingRepo.ticketById(Number(t.id)), status: 'checked_in' });
      }

      if (booking.member_id && checkedIn > 0) {
        pointsEarned = 10 * checkedIn;
        awardPoints(booking.member_id, pointsEarned, lastCheckinId ?? 0);
      }

      activityRepo.log({ user_id: checkerUserId, action: 'checkin', entity: 'booking', entity_id: booking.id });
      return { tickets: results, already_used: alreadyUsed, points_earned: pointsEarned, checked_in: checkedIn, booking_no: booking.booking_no };
    });
  },

  // --- Ticket helpers ---
  /** หมดอายุ QR ตั๋วทุกใบที่เลยเวลาเริ่มรอบเกิน 10 นาทีแล้วแต่ยังไม่มาเช็คอิน (ไม่มาโชว์) */
  expireNoShowTickets(): number {
    const rows = all<{ id: number; date: string; start_time: string | null }>(
      `SELECT DISTINCT r.id, r.date, r.start_time
       FROM event_rounds r
       INNER JOIN tickets t ON t.event_round_id = r.id AND t.status = 'unused'
       WHERE r.start_time IS NOT NULL AND r.start_time != ''`,
    );
    let total = 0;
    for (const row of rows) {
      if (!roundPastGrace(row)) continue;
      const affected = all<{ id: number; ticket_no: string }>(
        `UPDATE tickets SET status = 'expired'
         WHERE event_round_id = ? AND status = 'unused'
         RETURNING id, ticket_no`,
        row.id,
      );
      for (const t of affected) {
        activityRepo.log({ user_id: undefined, action: 'ticket.expired', entity: 'ticket', entity_id: t.id });
      }
      total += affected.length;
    }
    return total;
  },

  /** ข้อมูลตั๋วสำหรับ PDF (ใช้ร่วมกันทั้งดาวน์โหลดบนเว็บและแนบอีเมล) */
  ticketPdfData(ticket: Record<string, unknown>): TicketPdfData {
    const payload = JSON.stringify({ t: 'booking', booking: ticket.booking_no });
    return {
      ticket_no: String(ticket.ticket_no),
      qrPayload: payload,
      event_title: ticket.event_title ? String(ticket.event_title) : 'Museum Event',
      date: ticket.date ? String(ticket.date) : '',
      time: (ticket.round_label ? String(ticket.round_label) : '') || (ticket.start_time ? String(ticket.start_time) : ''),
      visitor_name: ticket.visitor_name ? String(ticket.visitor_name) : 'Visitor',
      booking_no: String(ticket.booking_no),
      venue: ticket.venue ? String(ticket.venue) : null,
    };
  },

  async regenerateQr(ticketId: number, adminUserId: number) {
    const ticket = bookingRepo.ticketById(ticketId);
    if (!ticket) throw notFound('ไม่พบตั๋ว');
    const newUuid = uuid();
    const payload = JSON.stringify({ t: 'booking', booking: ticket.booking_no });
    const image = await qrDataUrl(payload);
    bookingRepo.updateTicket(ticketId, { qr_uuid: newUuid });
    bookingRepo.saveQr(ticketId, payload, image);
    activityRepo.log({ user_id: adminUserId, action: 'ticket.regenerated', entity: 'ticket', entity_id: ticketId });
    return { ...bookingRepo.ticketById(ticketId), qr_image: image, qr_payload: payload };
  },

  async ticketPdf(ticketId: number) {
    const ticket = bookingRepo.ticketById(ticketId);
    if (!ticket) throw notFound('ไม่พบตั๋ว');
    return generateTicketPdf(this.ticketPdfData(ticket));
  },

  checkinLogs(limit = 100) {
    return all<Record<string, unknown>>(
      `SELECT ci.*, t.ticket_no, b.booking_no, e.title AS event_title,
              r.date, r.label AS round_label, r.start_time,
              COALESCE(v.name, t.visitor_name, b.contact_name, m.first_name || ' ' || m.last_name) AS visitor_name,
              COALESCE(t.visitor_email, v.email, b.contact_email) AS visitor_email
       FROM checkins ci
       LEFT JOIN tickets t ON t.id = ci.ticket_id
       LEFT JOIN booking_visitors v ON v.ticket_id = t.id
       LEFT JOIN bookings b ON b.id = ci.booking_id
       LEFT JOIN members m ON m.id = ci.member_id
       LEFT JOIN events e ON e.id = t.event_id
       LEFT JOIN event_rounds r ON r.id = t.event_round_id
       ORDER BY ci.created_at DESC
       LIMIT ?`,
      limit,
    );
  },
};

export { loadRoundChecked, reserveSeats };
