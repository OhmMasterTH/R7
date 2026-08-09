import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../utils/httpError.js';
import { config } from '../config.js';

export function notFoundHandler(_req: Request, _res: Response, next: NextFunction) {
  next(new HttpError(404, 'Route not found', 'NOT_FOUND'));
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  let status = 500;
  let message = 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ กรุณาลองใหม่อีกครั้ง';
  let code = 'INTERNAL_ERROR';
  let details: unknown;

  if (err instanceof HttpError) {
    status = err.status;
    message = err.message;
    code = err.code;
    details = err.details;
  } else if (err instanceof Error) {
    message = config.nodeEnv === 'production' ? 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ กรุณาลองใหม่อีกครั้ง' : err.message;
  }

  if (config.nodeEnv !== 'production') {
    console.error('[error]', req.method, req.originalUrl, err);
  }

  res.status(status).json({
    success: false,
    error: { code, message, details },
    path: req.originalUrl,
  });
}
