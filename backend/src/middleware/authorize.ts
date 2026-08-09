import type { NextFunction, Response } from 'express';
import type { AuthRequest } from './auth.js';
import { forbidden } from '../utils/httpError.js';
import type { RoleCode } from '../types/index.js';

export function requireRole(...roles: RoleCode[]) {
  return (req: AuthRequest, _res: Response, next: NextFunction) => {
    if (!req.userRole || !roles.includes(req.userRole)) {
      throw forbidden('You do not have permission to perform this action');
    }
    next();
  };
}
