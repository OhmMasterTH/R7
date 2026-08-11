import { settingsRepo, notificationRepo, activityRepo } from '../repositories/systemRepo.js';
import { userRepo } from '../repositories/userRepo.js';
import { sendMail } from '../utils/email.js';
import { sendSms } from '../utils/sms.js';
import { badRequest } from '../utils/httpError.js';
import { config } from '../config.js';

export const SECRET_SENTINEL = '********';
const SECRET_KEYS = new Set([
  'smtp.pass',
  'sms.api_key',
  'social.google_client_secret',
  'social.facebook_app_secret',
  'social.line_channel_secret',
]);

export interface SmtpConfig {
  enabled: boolean;
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
  insecure: boolean;
}

export interface SmsConfig {
  provider: string;
  apiKey: string;
  from: string;
}

export interface PaymentConfig {
  promptpayId: string;
  bankName: string;
  bankAccount: string;
  bankHolder: string;
}

export const settingsService = {
  all() {
    const rows = settingsRepo.all();
    const grouped: Record<string, Record<string, string>> = {};
    for (const row of rows) {
      const group = row.group_name ?? 'general';
      grouped[group] = grouped[group] ?? {};
      grouped[group][row.key] = row.value ?? '';
    }
    const merge = (group: string, kv: Record<string, string>) => {
      grouped[group] = { ...(grouped[group] ?? {}), ...kv };
    };

    const smtp = this.getSmtpConfig();
    merge('smtp', { 'smtp.enabled': String(smtp.enabled), 'smtp.host': smtp.host, 'smtp.port': String(smtp.port), 'smtp.user': smtp.user, 'smtp.pass': smtp.pass ? SECRET_SENTINEL : '', 'smtp.from': smtp.from, 'smtp.insecure': String(smtp.insecure) });

    const sms = this.getSmsConfig();
    merge('sms', { 'sms.provider': sms.provider, 'sms.api_key': sms.apiKey ? SECRET_SENTINEL : '', 'sms.from': sms.from });

    const pay = this.getPaymentConfig();
    merge('payment', { 'payment.promptpay_id': pay.promptpayId, 'payment.bank_name': pay.bankName, 'payment.bank_account': pay.bankAccount, 'payment.bank_holder': pay.bankHolder });

    const links = this.getSocialLinksConfig();
    merge('social', Object.fromEntries(Object.entries(links).map(([k, v]) => [`social.links.${k}`, v ?? ''])));

    const login = this.getSocialLoginConfig();
    merge('social', {
      'social.google_client_id': login.google.clientId,
      'social.google_client_secret': login.google.clientSecret ? SECRET_SENTINEL : '',
      'social.facebook_app_id': login.facebook.appId,
      'social.facebook_app_secret': login.facebook.appSecret ? SECRET_SENTINEL : '',
      'social.line_channel_id': login.line.channelId,
      'social.line_channel_secret': login.line.channelSecret ? SECRET_SENTINEL : '',
    });

    const oh = this.openingHours();
    merge('museum', { 'museum.open_mon_fri': oh.mon_fri, 'museum.open_sat_sun': oh.sat_sun, 'museum.closed_days': (oh.closed ?? []).join(', ') });
    return grouped;
  },

  update(changes: Record<string, string>, adminUserId: number) {
    for (const [key, value] of Object.entries(changes)) {
      if (value === undefined) continue;
      if (SECRET_KEYS.has(key) && value === SECRET_SENTINEL) continue;
      settingsRepo.set(key, String(value), key.split('.')[0] ?? 'general');
    }
    activityRepo.log({ user_id: adminUserId, action: 'settings.updated', entity: 'settings', meta: Object.keys(changes) });
    return this.all();
  },

  getSmtpConfig(): SmtpConfig {
    const get = (k: string) => settingsRepo.get(k);
    const port = get('smtp.port');
    return {
      enabled: get('smtp.enabled') !== null ? get('smtp.enabled') === 'true' : Boolean(config.smtp.user),
      host: get('smtp.host') || config.smtp.host,
      port: port ? Number(port) || config.smtp.port : config.smtp.port,
      user: get('smtp.user') !== null ? get('smtp.user')! : config.smtp.user,
      pass: get('smtp.pass') !== null ? get('smtp.pass')! : config.smtp.pass,
      from: get('smtp.from') || config.smtp.from,
      insecure: get('smtp.insecure') !== null ? get('smtp.insecure') === 'true' : config.smtp.insecure,
    };
  },

  getSmsConfig(): SmsConfig {
    const get = (k: string) => settingsRepo.get(k);
    return {
      provider: get('sms.provider') || config.sms.provider,
      apiKey: get('sms.api_key') !== null ? get('sms.api_key')! : config.sms.apiKey,
      from: get('sms.from') || config.sms.from,
    };
  },

  getPaymentConfig(): PaymentConfig {
    const get = (k: string) => settingsRepo.get(k);
    return {
      promptpayId: get('payment.promptpay_id') || config.payment.promptpayId,
      bankName: get('payment.bank_name') || config.payment.bankName,
      bankAccount: get('payment.bank_account') || config.payment.bankAccount,
      bankHolder: get('payment.bank_holder') || config.payment.bankHolder,
    };
  },

  getSocialLinksConfig(): Record<string, string> {
    const defaults = config.socialLinks as Record<string, string>;
    const out: Record<string, string> = {};
    for (const key of Object.keys(defaults)) {
      out[key] = settingsRepo.get(`social.links.${key}`) ?? defaults[key] ?? '';
    }
    return out;
  },

  getSocialLoginConfig() {
    const get = (k: string) => settingsRepo.get(k);
    return {
      google: {
        clientId: get('social.google_client_id') !== null ? get('social.google_client_id')! : config.googleLogin.clientId,
        clientSecret: get('social.google_client_secret') !== null ? get('social.google_client_secret')! : config.googleLogin.clientSecret,
      },
      facebook: {
        appId: get('social.facebook_app_id') !== null ? get('social.facebook_app_id')! : config.facebookLogin.appId,
        appSecret: get('social.facebook_app_secret') !== null ? get('social.facebook_app_secret')! : config.facebookLogin.appSecret,
      },
      line: {
        channelId: get('social.line_channel_id') !== null ? get('social.line_channel_id')! : config.lineLogin.channelId,
        channelSecret: get('social.line_channel_secret') !== null ? get('social.line_channel_secret')! : config.lineLogin.channelSecret,
      },
    };
  },

  getGoogleConfig(): { clientId: string; clientSecret: string } {
    const { google } = this.getSocialLoginConfig();
    return { clientId: google.clientId, clientSecret: google.clientSecret };
  },

  getLineConfig(): { channelId: string; channelSecret: string } {
    const { line } = this.getSocialLoginConfig();
    return { channelId: line.channelId, channelSecret: line.channelSecret };
  },

  openingHours() {
    const get = (k: string) => settingsRepo.get(k);
    const mf = get('museum.open_mon_fri');
    const ss = get('museum.open_sat_sun');
    if (mf || ss) {
      const cd = get('museum.closed_days');
      return {
        mon_fri: mf || '09:00-17:00',
        sat_sun: ss || '09:00-18:00',
        closed: cd ? cd.split(',').map((s) => s.trim()).filter(Boolean) : [],
      };
    }
    return settingsRepo.getJson('museum.opening_hours', { mon_fri: '09:00-17:00', sat_sun: '09:00-18:00', closed: [] });
  },

  profile() {
    const get = (k: string) => settingsRepo.get(k) ?? '';
    const login = this.getSocialLoginConfig();
    return {
      name: get('museum.name'),
      tagline: get('museum.tagline'),
      logo: get('museum.logo'),
      banner: get('museum.banner'),
      description: get('museum.description'),
      address: get('museum.address'),
      phone: get('museum.phone'),
      email: get('museum.email'),
      opening_hours: this.openingHours(),
      map_embed: get('contact.map_embed'),
      social: {
        google: { enabled: Boolean(login.google.clientId) },
        facebook: { enabled: Boolean(login.facebook.appId) },
        line: { enabled: Boolean(login.line.channelId) },
      },
      social_links: this.getSocialLinksConfig(),
      payment: this.getPaymentConfig(),
    };
  },
};

export const notificationService = {
  list(userId?: number) {
    return notificationRepo.list(userId ?? undefined, 100);
  },

  async sendTest(channel: 'email' | 'sms', to: string) {
    if (channel === 'email') {
      const result = await sendMail({ to, subject: 'ทดสอบการแจ้งเตือนจากพิพิธภัณฑ์', text: 'ข้อความทดสอบจากระบบแจ้งเตือนของพิพิธภัณฑ์' });
      notificationRepo.create({ channel: 'email', type: 'test', title: 'ทดสอบอีเมล', body: `ส่งถึง ${to}` });
      return result;
    }
    if (channel === 'sms') {
      const result = await sendSms({ to, text: 'ข้อความทดสอบจากระบบแจ้งเตือนของพิพิธภัณฑ์' });
      notificationRepo.create({ channel: 'sms', type: 'test', title: 'ทดสอบ SMS', body: `ส่งถึง ${to}` });
      return result;
    }
    throw badRequest('ไม่รู้จักช่องทางแจ้งเตือน');
  },

  async notifyWaiting(waitingId: number, action: 'notify' | 'reserve') {
    const { bookingRepo } = await import('../repositories/index.js');
    const entry = bookingRepo.waitingById(waitingId);
    if (!entry) throw badRequest('ไม่พบรายชื่อในคิว');
    if (action === 'notify') {
      const { sendWaitingAvailableNotice } = await import('./bookingService.js');
      const roundId = Number(entry.event_round_id);
      const sent = sendWaitingAvailableNotice(entry, { roundId, via: 'manual' });
      if (sent) bookingRepo.updateWaiting(waitingId, { status: 'notified', redeem_token: null });
      return bookingRepo.waitingById(waitingId);
    }
    if (action === 'reserve') {
      const until = new Date(Date.now() + 30 * 60 * 1000).toISOString();
      bookingRepo.updateWaiting(waitingId, { status: 'reserved', reserved_until: until });
      return bookingRepo.waitingById(waitingId);
    }
    return entry;
  },

  userNotifications(userId: number) {
    return notificationRepo.list(userId, 100);
  },
};

export function sendBookingEmail(userId: number, subject: string, body: string): void {
  const user = userRepo.findById(userId);
  if (!user?.email) return;
  void sendMail({ to: user.email, subject, text: body });
}