import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { toPublicUrl } from '../middleware/upload.js';

export const uploadController = {
  image: asyncHandler(async (req: Request, res: Response) => {
    if (!req.file) {
      res.status(400).json({ success: false, error: { message: 'กรุณาเลือกไฟล์ภาพ' } });
      return;
    }
    res.status(201).json({ success: true, data: { filename: req.file.filename, url: toPublicUrl(req.file.filename) } });
  }),

  file: asyncHandler(async (req: Request, res: Response) => {
    if (!req.file) {
      res.status(400).json({ success: false, error: { message: 'กรุณาเลือกไฟล์' } });
      return;
    }
    res.status(201).json({ success: true, data: { filename: req.file.filename, url: toPublicUrl(req.file.filename), original: req.file.originalname } });
  }),
};