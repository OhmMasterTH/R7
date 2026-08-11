import type { Request, Response } from 'express';
import { authService } from '../services/authService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { config } from '../config.js';
import { settingsService } from '../services/settingsService.js';
import { badRequest, unauthorized } from '../utils/httpError.js';
import { userRepo } from '../repositories/index.js';
import { toPublic } from '../services/authService.js';

function sendAuth(res: Response, result: { token: string; user: unknown; member: unknown }) {
  res.json({ success: true, token: result.token, user: result.user, member: result.member });
}

export const authController = {
  register: asyncHandler(async (req: Request, res: Response) => {
    const result = authService.register(req.body);
    sendAuth(res, result);
  }),

  login: asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;
    const result = authService.login(email, password);
    sendAuth(res, result);
  }),

  social: asyncHandler(async (req: Request, res: Response) => {
    const { provider, access_token } = req.body as { provider?: string; access_token?: string };
    if (!provider || !access_token) throw badRequest('ต้องระบุ provider และ access_token');
    if (provider === 'google') {
      // In production: verify token with Google's tokeninfo endpoint
      const profile = {
        provider: 'google' as const,
        providerId: `${provider}-${access_token.slice(0, 16)}`,
        email: (req.body.email as string) || null,
        name: (req.body.name as string) || 'Google User',
        avatar: (req.body.picture as string) || null,
      };
      const result = authService.socialLogin(profile);
      sendAuth(res, result);
    } else if (provider === 'facebook' || provider === 'line') {
      const isLine = provider === 'line';
      const profile = {
        provider: provider as 'facebook' | 'line',
        // Line: ใช้ Line userId เก็บในช่อง provider_id และ email คงว่าง (Line ไม่ได้ให้อีเมลเสมอไป)
        providerId: isLine ? String(req.body.id || req.body.user_id || access_token) : `${provider}-${access_token.slice(0, 16)}`,
        email: (req.body.email as string) || null,
        name: (req.body.name as string) || `${provider} User`,
        avatar: (req.body.picture as string) || null,
      };
      const result = authService.socialLogin(profile);
      sendAuth(res, result);
    } else {
      throw badRequest('ไม่รองรับ provider นี้');
    }
  }),

  me: asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as Request & { userId?: number }).userId;
    const user = userRepo.requireById(userId!);
    res.json({ success: true, user: toPublic(user) });
  }),

  socialLinks: asyncHandler(async (_req: Request, res: Response) => {
    const { google, facebook, line } = settingsService.getSocialLoginConfig();
    const common = 'https://accounts.google.com/o/oauth2/v2/auth';
    res.json({
      success: true,
      data: {
        google: {
          enabled: Boolean(google.clientId),
          authorize_url: `${common}?client_id=${encodeURIComponent(google.clientId)}&redirect_uri=${encodeURIComponent(config.googleLogin.redirectUri)}&response_type=code&scope=openid email profile&prompt=select_account`,
        },
        facebook: { enabled: Boolean(facebook.appId) },
        line: {
          enabled: Boolean(line.channelId),
          authorize_url: line.channelId
            ? `https://access.line.me/oauth2/v2.1/authorize?response_type=code&client_id=${encodeURIComponent(line.channelId)}&redirect_uri=${encodeURIComponent(config.lineLogin.redirectUri)}&scope=openid%20profile&prompt=consent`
            : '',
        },
      },
    });
  }),

  // Flow: root?code=... → POST /auth/line { code } → แลก code กับ LINE → ดึง profile → สร้าง/ผูกบัญชี
  lineCallback: asyncHandler(async (req: Request, res: Response) => {
    const { code } = req.body as { code?: string };
    if (!code) throw badRequest('ไม่พบรหัสยืนยันจาก LINE');
    const { channelId, channelSecret } = settingsService.getLineConfig();
    if (!channelId || !channelSecret) {
      throw badRequest('ยังไม่ได้ตั้งค่า LINE Login (Channel ID / Channel Secret) — ตั้งได้ที่หน้า การตั้งค่าระบบ');
    }

    const tokenRes = await fetch('https://api.line.me/oauth2/v2.1/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: config.lineLogin.redirectUri,
        client_id: channelId,
        client_secret: channelSecret,
      }),
    });
    const tokens = (await tokenRes.json()) as { access_token?: string; id_token?: string; error?: string };
    if (!tokens.access_token) throw unauthorized('การยืนยันตัวตนกับ LINE ล้มเหลว');

    const profileRes = await fetch('https://api.line.me/v2/profile', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const profile = (await profileRes.json()) as { userId?: string; displayName?: string; pictureUrl?: string; statusMessage?: string };
    if (!profile.userId) throw unauthorized('ไม่สามารถดึงข้อมูล LINE profile ได้');

    const email = extractLineEmail(tokens.id_token);
    const result = authService.socialLogin({
      provider: 'line',
      providerId: String(profile.userId),
      email,
      name: profile.displayName || 'LINE User',
      avatar: profile.pictureUrl ?? null,
    });
    sendAuth(res, result);
  }),

  // Flow: root?code=... → POST /auth/google { code } → แลก code กับ Google → สร้าง/ผูกบัญชี
  googleCallback: asyncHandler(async (req: Request, res: Response) => {
    const { code } = req.body as { code?: string };
    if (!code) throw badRequest('ไม่พบรหัสยืนยันจาก Google');
    const { clientId, clientSecret } = settingsService.getGoogleConfig();
    if (!clientId || !clientSecret) {
      throw badRequest('ยังไม่ได้ตั้งค่า Google Login (Client ID / Client Secret) — ตั้งได้ที่หน้า การตั้งค่าระบบ');
    }

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: config.googleLogin.redirectUri,
        grant_type: 'authorization_code',
      }),
    });
    const tokens = (await tokenRes.json()) as { id_token?: string; error?: string };
    if (!tokens.id_token) throw unauthorized('การยืนยันตัวตนกับ Google ล้มเหลว');

    // ให้ Google ตรวจสอบลายเซ็น id_token ให้ แล้วคืนข้อมูลผู้ใช้
    const infoRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(tokens.id_token)}`);
    const info = (await infoRes.json()) as { sub?: string; aud?: string; email?: string; name?: string; picture?: string; error_description?: string };
    if (info.error_description || !info.sub || info.aud !== clientId) {
      throw unauthorized('ไม่สามารถตรวจสอบบัญชี Google ได้');
    }

    const result = authService.socialLogin({
      provider: 'google',
      providerId: String(info.sub),
      email: info.email ?? null,
      name: info.name || 'Google User',
      avatar: info.picture ?? null,
    });
    sendAuth(res, result);
  }),
};

function extractLineEmail(idToken?: string): string | null {
  if (!idToken) return null;
  const parts = idToken.split('.');
  if (parts.length < 2) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf-8')) as { email?: string };
    return payload.email ?? null;
  } catch {
    return null;
  }
}
