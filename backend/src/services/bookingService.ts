import { eventRepo } from '../repositories/eventRepo.js';
import { bookingRepo } from '../repositories/bookingRepo.js';
import { memberRepo } from '../repositories/memberRepo.js';
import { couponRepo } from '../repositories/shopRepo.js';
import { notificationRepo, activityRepo } from '../repositories/systemRepo.js';
import { all, transaction, run } from '../database/db.js';
import { bookingNo, ticketNo, paymentNo, uuid } from '../utils/ids.js';
import { qrDataUrl } from '../utils/qr.js';
import { generateTicketPdf } from '../utils/pdf.js';
import { sendMail } from '../utils/email.js';
import { sendSms } from '../utils/sms.js';
import { badRequest, conflict, notFound, unauthorized } from '../utils/httpError.js';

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
    transaction(() => {
      // release seats
      const items = bookingRepo.items(booking.id);
      for (const item of items) {
        reserveSeats(Number(item.event_round_id), -(Number(item.quantity)));
      }
      bookingRepo.update(booking.id, { status: 'cancelled' });
      const tickets = bookingRepo.ticketsForBooking(booking.id);
      for (const t of tickets) bookingRepo.updateTicket(t.id, { status: 'cancelled' });
      activityRepo.log({ user_id: userId, action: 'booking.cancelled', entity: 'booking', entity_id: booking.id });
    });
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

    return transaction(() => {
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

      const email = booking.contact_email;
      if (email) {
        const lines = tickets.map((t) => `Ticket: ${t.ticket_no} (${t.visitor_name})`).join('\n');
        void sendMail({
          to: email,
          subject: `ยืนยันการจอง ${booking.booking_no}`,
          text: `การจองของคุณได้รับการยืนยันแล้ว\n${lines}\nนำ QR Code ไปแสดงที่ทางเข้าพิพิธภัณฑ์เพื่อเช็คอิน`,
        });
      }
      if (booking.contact_phone) {
        void sendSms({ to: booking.contact_phone, text: `ยืนยันการจอง ${booking.booking_no} แล้ว ขอบคุณครับ` });
      }

      notificationRepo.create({ member_id: booking.member_id, channel: 'email', type: 'booking', title: 'ยืนยันการจอง', body: `การจอง ${booking.booking_no} ได้รับการยืนยันแล้ว` });
      activityRepo.log({ user_id: booking.user_id, action: 'booking.paid', entity: 'booking', entity_id: booking.id });

      return { ...bookingRepo.findById(booking.id), tickets };
    });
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
  joinWaiting(input: { event_id: number; event_round_id?: number; member_id?: number | null; name?: string; email?: string; phone?: string; quantity?: number }) {
    const event = eventRepo.findById(input.event_id);
    if (!event) throw notFound('ไม่พบกิจกรรม');
    const roundId = input.event_round_id ?? null;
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
      if (typeof obj.booking === 'string' && obj.t === 'booking') bookingNo = obj.booking;
      else if (obj.t === 'ticket' && typeof obj.uuid === 'string') ticket = bookingRepo.ticketByUuid(obj.uuid);
      else throw badRequest('QR Code ไม่ถูกต้อง', 'INVALID_QR');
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
    const payload = JSON.stringify({ t: 'booking', booking: ticket.booking_no });
    return generateTicketPdf({
      ticket_no: String(ticket.ticket_no),
      qrPayload: payload,
      event_title: ticket.event_title ? String(ticket.event_title) : 'Museum Event',
      date: ticket.date ? String(ticket.date) : '',
      time: (ticket.round_label ? String(ticket.round_label) : '') || (ticket.start_time ? String(ticket.start_time) : ''),
      visitor_name: ticket.visitor_name ? String(ticket.visitor_name) : 'Visitor',
      booking_no: String(ticket.booking_no),
      venue: ticket.venue ? String(ticket.venue) : null,
    });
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
