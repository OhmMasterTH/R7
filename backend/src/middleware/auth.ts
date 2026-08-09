import type { NextFunction, Request, Response } from 'express';
import { verifyToken } from '../utils/jwt.js';
import { unauthorized } from '../utils/httpError.js';
import { userRepo } from '../repositories/userRepo.js';
import type { RoleCode } from '../types/index.js';

export interface AuthRequest extends Request {
  userId?: number;
  userRole?: RoleCode;
  userEmail?: string | null;
  userName?: string | null;
  memberId?: number | null;
}

export function auth(roles?: RoleCode[]) {
  return (req: AuthRequest, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw unauthorized('Missing access token', 'NO_TOKEN');
    const token = header.slice(7);
    let payload;
    try {
      payload = verifyToken(token);
    } catch {
      throw unauthorized('Invalid or expired token', 'BAD_TOKEN');
    }
    const user = userRepo.findWithRoleById(Number(payload.sub));
    if (!user) throw unauthorized('User no longer exists', 'NO_USER');
    if (!user.is_active) throw unauthorized('Account has been disabled', 'DISABLED');

    req.userId = user.id;
    req.userRole = user.role_code;
    req.userEmail = user.email;
    req.userName = user.full_name;
    req.memberId = payload.member_id ?? null;

    if (roles && !roles.includes(user.role_code)) {
      throw unauthorized('Insufficient permission for this action', 'FORBIDDEN');
    }
    next();
  };
}

export function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    try {
      const payload = verifyToken(header.slice(7));
      const user = userRepo.findWithRoleById(Number(payload.sub));
      if (user && user.is_active) {
        req.userId = user.id;
        req.userRole = user.role_code;
        req.userEmail = user.email;
        req.userName = user.full_name;
        req.memberId = payload.member_id ?? null;
      }
    } catch {
      // ignore invalid token for optional auth
    }
  }
  next();
}
