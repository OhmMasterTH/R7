import bcrypt from 'bcryptjs';
import { userRepo } from '../repositories/userRepo.js';
import { memberRepo } from '../repositories/memberRepo.js';
import { signToken } from '../utils/jwt.js';
import { badRequest, conflict, unauthorized } from '../utils/httpError.js';
import { memberNo, uuid } from '../utils/ids.js';
import type { RoleCode } from '../types/index.js';

export interface RegisterInput {
  full_name: string;
  email: string;
  password: string;
  phone?: string;
}

export interface SocialProfile {
  provider: 'google' | 'facebook' | 'line';
  providerId: string;
  email?: string | null;
  name: string;
  avatar?: string | null;
}

function tierForNewMember(): number {
  const tiers = memberRepo.tiers();
  return tiers[0]?.id ?? 1;
}

export function buildTokenForUser(userId: number) {
  const user = userRepo.requireById(userId);
  const member = memberRepo.findByUserId(userId);
  const token = signToken({
    sub: user.id,
    email: user.email,
    name: user.full_name,
    role: user.role_code,
    member_id: member?.id ?? null,
  });
  return { token, user: toPublic(user), member };
}

export function toPublic(user: ReturnType<typeof userRepo.requireById>) {
  return {
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    phone: user.phone,
    avatar: user.avatar,
    provider: user.provider,
    role: user.role_code,
    role_name: user.role_name,
  };
}

export const authService = {
  register(input: RegisterInput) {
    if (!input.email || !input.password || !input.full_name) {
      throw badRequest('กรุณากรอกข้อมูลให้ครบถ้วน');
    }
    if (input.password.length < 6) {
      throw badRequest('รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
    }
    userRepo.throwExists(input.email);

    const memberRole = userRepo.roleByCode('member');
    if (!memberRole) throw new Error('member role missing');

    const userId = userRepo.create({
      email: input.email,
      password_hash: bcrypt.hashSync(input.password, 10),
      full_name: input.full_name,
      phone: input.phone ?? null,
      role_id: memberRole.id,
    });

    const memberId = memberRepo.create({ user_id: userId, member_no: memberNo(), tier_id: tierForNewMember() });
    memberRepo.setQrToken(memberId, uuid());
    memberRepo.pointsLog(memberId, { amount: 50, source: 'signup', note: 'โบนัสสมัครสมาชิกใหม่' });

    return buildTokenForUser(userId);
  },

  login(email: string, password: string) {
    if (!email || !password) throw badRequest('กรุณากรอกอีเมลและรหัสผ่าน');
    const user = userRepo.findByEmail(email);
    if (!user || !user.password_hash) throw unauthorized('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
    const ok = bcrypt.compareSync(password, user.password_hash);
    if (!ok) throw unauthorized('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
    if (!user.is_active) throw unauthorized('บัญชีนี้ถูกระงับการใช้งาน');

    // create member profile if missing
    const member = memberRepo.findByUserId(user.id);
    if (!member && user.role_code === 'member') {
      const mid = memberRepo.create({ user_id: user.id, member_no: memberNo(), tier_id: tierForNewMember() });
      memberRepo.setQrToken(mid, uuid());
      return buildTokenForUser(user.id);
    }
    return buildTokenForUser(user.id);
  },

  socialLogin(profile: SocialProfile) {
    if (!profile.providerId) throw badRequest('ข้อมูลบัญชีไม่ถูกต้อง');
    let user = userRepo.findByProvider(profile.provider, profile.providerId);
    if (user) {
      return buildTokenForUser(user.id);
    }
    // Try matching by email
    if (profile.email) {
      user = userRepo.findByEmail(profile.email);
      if (user) {
        userRepo.update(user.id, { avatar: profile.avatar ?? null });
        return buildTokenForUser(user.id);
      }
    }
    const memberRole = userRepo.roleByCode('member');
    if (!memberRole) throw new Error('member role missing');
    const userId = userRepo.create({
      email: profile.email,
      full_name: profile.name,
      role_id: memberRole.id,
      provider: profile.provider,
      provider_id: profile.providerId,
    });
    const memberId = memberRepo.create({ user_id: userId, member_no: memberNo(), tier_id: tierForNewMember() });
    memberRepo.setQrToken(memberId, uuid());
    memberRepo.pointsLog(memberId, { amount: 50, source: 'signup', note: 'โบนัสสมัครสมาชิกใหม่' });
    return buildTokenForUser(userId);
  },
};

