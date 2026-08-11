import dotenv from 'dotenv';
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

function loadGoogleOAuth(): GoogleOAuthConfig {
  const credsFile = process.env.GOOGLE_CREDENTIALS_FILE || '';
  const fallback: GoogleOAuthConfig = {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    redirectUri: process.env.GOOGLE_REDIRECT_URI || `${process.env.FRONTEND_URL || 'http://localhost:5173'}/auth/callback`,
  };
  if (credsFile && existsSync(credsFile)) {
    try {
      const raw = JSON.parse(readFileSync(credsFile, 'utf-8')) as {
        web?: { client_id?: string; client_secret?: string; redirect_uris?: string[] };
      };
      const web = raw.web ?? {};
      return {
        clientId: web.client_id || fallback.clientId,
        clientSecret: web.client_secret || fallback.clientSecret,
        redirectUri: web.redirect_uris?.[0] || fallback.redirectUri,
      };
    } catch {
      // ignore malformed file, fall back to env vars
    }
  }
  return fallback;
}

export const config = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'museam-dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  dbFile: process.env.DB_FILE || path.resolve(__dirname, '../data/museam.db'),
  uploadsDir: process.env.UPLOADS_DIR || path.resolve(__dirname, '../uploads'),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.example.com',
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'Museum <no-reply@museum.local>',
    insecure: process.env.SMTP_INSECURE === 'true',
  },
  sms: {
    provider: process.env.SMS_PROVIDER || 'console',
    apiKey: process.env.SMS_API_KEY || '',
    from: process.env.SMS_FROM || 'MUSEUM',
  },
  payment: {
    promptpayId: process.env.PROMPTPAY_ID || '0000000000000',
    bankName: process.env.BANK_NAME || 'Bank of Museum',
    bankAccount: process.env.BANK_ACCOUNT || '123-4-56789-0',
    bankHolder: process.env.BANK_HOLDER || 'Museum Co., Ltd.',
  },
  googleLogin: loadGoogleOAuth(),
  facebookLogin: {
    appId: process.env.FACEBOOK_APP_ID || '',
    appSecret: process.env.FACEBOOK_APP_SECRET || '',
  },
  lineLogin: {
    channelId: process.env.LINE_CHANNEL_ID || '',
    channelSecret: process.env.LINE_CHANNEL_SECRET || '',
    redirectUri: process.env.LINE_REDIRECT_URI || `${process.env.FRONTEND_URL || 'http://localhost:5173'}/`,
  },
  socialLinks: {
    facebook: process.env.SOCIAL_FACEBOOK || '',
    instagram: process.env.SOCIAL_INSTAGRAM || '',
    line: process.env.SOCIAL_LINE || '',
    tiktok: process.env.SOCIAL_TIKTOK || '',
    youtube: process.env.SOCIAL_YOUTUBE || '',
    x: process.env.SOCIAL_X || '',
  },
};
