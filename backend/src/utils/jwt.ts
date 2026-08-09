import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import type { RoleCode } from '../types/index.js';

export interface TokenPayload {
  sub: number;
  email?: string | null;
  name?: string | null;
  role: RoleCode;
  member_id?: number | null;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'] });
}

export function verifyToken(token: string): TokenPayload {
  return jwt.verify(token, config.jwtSecret) as unknown as TokenPayload;
}
