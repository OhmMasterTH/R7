import 'express';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { migrate } from './database/db.js';
import { eventRepo } from './repositories/eventRepo.js';
import { bookingService } from './services/bookingService.js';
import routes from './routes/index.js';
import { notFoundHandler, errorHandler } from './middleware/error.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Ensure uploads dir
fs.mkdirSync(config.uploadsDir, { recursive: true });

const app = express();

app.set('trust proxy', 1);
app.use(cors({ origin: config.frontendUrl, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(config.nodeEnv === 'production' ? 'combined' : 'dev'));

// Static uploads
app.use('/uploads', express.static(config.uploadsDir));

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

// Health
app.get('/api/health', (_req, res) => res.json({ success: true, data: { status: 'ok' } }));

// API routes
app.use('/api', routes);

// 404 + error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Start
migrate();
eventRepo.ensurePermanentRounds();
const launched = config.nodeEnv !== 'test';
if (launched) {
  app.listen(config.port, () => {
    console.log(`[server] Museum API running at http://localhost:${config.port}/api`);
    console.log(`[server] Frontend allowed: ${config.frontendUrl}`);
  });

  // Auto-expire no-show QR: หมดอายุตั๋วที่ไม่มาเช็คอินภายใน 10 นาทีหลังรอบเริ่ม
  const expireNoShow = () => {
    try {
      const n = bookingService.expireNoShowTickets();
      if (n > 0) console.log(`[ticket] expired ${n} no-show ticket(s)`);
    } catch (err) {
      console.error('[ticket] expireNoShow error:', err);
    }
  };
  expireNoShow();
  setInterval(expireNoShow, 60_000);
}

export default app;