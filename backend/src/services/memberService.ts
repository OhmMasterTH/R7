import bcrypt from 'bcryptjs';
import { userRepo } from '../repositories/userRepo.js';
import { memberRepo } from '../repositories/memberRepo.js';
import { bookingRepo } from '../repositories/bookingRepo.js';
import { orderRepo } from '../repositories/shopRepo.js';
import { qrDataUrl } from '../utils/qr.js';
import { badRequest, notFound } from '../utils/httpError.js';
import { uuid } from '../utils/ids.js';

export const memberService = {
  profile(memberId: number) {
    const member = memberRepo.findById(memberId);
    if (!member) throw notFound('ไม่พบข้อมูลสมาชิก');
    let user = null;
    if (member.user_id) {
      const u = userRepo.findById(member.user_id);
      user = u
        ? { id: u.id, email: u.email, full_name: u.full_name, phone: u.phone, avatar: u.avatar, provider: u.provider }
        : null;
    }
    const pointsHistory = memberRepo.pointsHistory(memberId, 20);
    const tiers = memberRepo.tiers();
    const nextTier = tiers.find((t) => t.min_points > Number(member.total_points)) ?? null;
    return {
      ...member,
      user,
      tier: member.tier_id
        ? memberRepo.tierById(Number(member.tier_id)) ?? null
        : null,
      next_tier: nextTier,
      points_history: pointsHistory,
      tiers,
    };
  },

  updateProfile(memberId: number, fields: { first_name?: string; last_name?: string; phone?: string; address?: string; birth_date?: string }) {
    const member = memberRepo.findById(memberId);
    if (!member) throw notFound('ไม่พบข้อมูลสมาชิก');
    memberRepo.update(memberId, fields);
    if (member.user_id) {
      const userFields: Partial<{ full_name: string; phone: string }> = {};
      if (fields.phone) userFields.phone = fields.phone;
      if (fields.first_name !== undefined || fields.last_name !== undefined) {
        const fn = (fields.first_name ?? member.first_name ?? '').trim();
        const ln = (fields.last_name ?? member.last_name ?? '').trim();
        userFields.full_name = [fn, ln].filter(Boolean).join(' ').trim() || 'สมาชิก';
      }
      if (Object.keys(userFields).length) userRepo.update(member.user_id, userFields);
    }
    return memberRepo.findById(memberId);
  },

  changePassword(userId: number, oldPassword: string, newPassword: string) {
    if (!newPassword || newPassword.length < 6) throw badRequest('รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
    const user = userRepo.findById(userId);
    if (!user) throw notFound('ไม่พบผู้ใช้');
    if (user.provider !== 'email' || !user.password_hash) {
      throw badRequest('บัญชีนี้เข้าสู่ระบบด้วยบัญชีสังคม ไม่สามารถเปลี่ยนรหัสผ่านได้');
    }
    const ok = bcrypt.compareSync(oldPassword, user.password_hash);
    if (!ok) throw badRequest('รหัสผ่านเดิมไม่ถูกต้อง');
    userRepo.updatePassword(userId, bcrypt.hashSync(newPassword, 10));
    return { success: true };
  },

  resetPassword(adminUserId: number, userId: number, newPassword: string) {
    if (!newPassword || newPassword.length < 6) throw badRequest('รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
    userRepo.updatePassword(userId, bcrypt.hashSync(newPassword, 10));
    void adminUserId;
    return { success: true };
  },

  setTier(memberId: number, tierId: number) {
    const tier = memberRepo.tierById(tierId);
    if (!tier) throw notFound('ไม่พบระดับสมาชิก');
    memberRepo.setTier(memberId, tierId);
    return memberRepo.findById(memberId);
  },

  adjustPoints(memberId: number, delta: number, note?: string) {
    const member = memberRepo.findById(memberId);
    if (!member) throw notFound('ไม่พบข้อมูลสมาชิก');
    memberRepo.addPoints(memberId, delta);
    memberRepo.pointsLog(memberId, {
      amount: delta,
      source: 'admin',
      note: note ?? 'ปรับคะแนนโดยเจ้าหน้าที่',
    });
    // re-evaluate tier
    const updated = memberRepo.findById(memberId)!;
    const tier = memberRepo.tierByPoints(Number(updated.total_points));
    if (tier && Number(updated.tier_id) !== tier.id) {
      memberRepo.setTier(memberId, tier.id);
      memberRepo.pointsLog(memberId, { amount: 0, source: 'tier_upgrade', note: `เลื่อนระดับเป็น ${tier.name}` });
    }
    return memberRepo.findById(memberId);
  },

  qrCard(memberId: number) {
    const member = memberRepo.findById(memberId);
    if (!member) throw notFound('ไม่พบข้อมูลสมาชิก');
    let token = member.qr_token;
    if (!token) {
      token = uuid();
      memberRepo.setQrToken(memberId, token);
    }
    return {
      member_no: member.member_no,
      name: [member.first_name, member.last_name].filter(Boolean).join(' '),
      points: member.total_points,
      tier: member.tier_id ? memberRepo.tierById(Number(member.tier_id)) ?? null : null,
      qr_image: null as string | null,
      payload: JSON.stringify({ t: 'member', uuid: token }),
    };
  },

  async memberQrDataUrl(memberId: number): Promise<{ image: string; payload: string }> {
    const card = this.qrCard(memberId);
    const image = await qrDataUrl(card.payload);
    return { image, payload: card.payload };
  },

  bookings(memberId: number, status?: string) {
    return bookingRepo.list({ memberId, status });
  },

  orders(memberId: number) {
    return orderRepo.list({ memberId });
  },

  listAdmins(options: { search?: string; limit?: number; offset?: number } = {}) {
    return memberRepo.list(options);
  },

  adminActions: {
    updateMember(memberId: number, fields: Partial<Record<string, unknown>>): void {
      memberRepo.update(memberId, fields);
    },
    setTier(memberId: number, tierId: number) {
      return memberService.setTier(memberId, tierId);
    },
    adjustPoints(memberId: number, delta: number, note?: string) {
      return memberService.adjustPoints(memberId, delta, note);
    },
    resetPassword(adminUserId: number, userId: number, newPassword: string) {
      return memberService.resetPassword(adminUserId, userId, newPassword);
    },
  },
};
