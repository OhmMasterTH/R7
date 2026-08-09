import { settingsRepo, notificationRepo, activityRepo } from '../repositories/systemRepo.js';
import { userRepo } from '../repositories/userRepo.js';
import { sendMail } from '../utils/email.js';
import { sendSms } from '../utils/sms.js';
import { badRequest } from '../utils/httpError.js';
import { config } from '../config.js';

export const settingsService = {
  all() {
    const rows = settingsRepo.all();
    const grouped: Record<string, Record<string, string>> = {};
    for (const row of rows) {
      const group = row.group_name ?? 'general';
      grouped[group] = grouped[group] ?? {};
      grouped[group][row.key] = row.value ?? '';
    }
    return grouped;
  },

  update(changes: Record<string, string>, adminUserId: number) {
    for (const [key, value] of Object.entries(changes)) {
      if (value === undefined) continue;
      settingsRepo.set(key, String(value), key.split('.')[0] ?? 'general');
    }
    activityRepo.log({ user_id: adminUserId, action: 'settings.updated', entity: 'settings', meta: Object.keys(changes) });
    return this.all();
  },

  getGoogleConfig(): { clientId: string; clientSecret: string } {
    const clientId = settingsRepo.get('social.google_client_id') || config.googleLogin.clientId || '';
    const clientSecret = settingsRepo.get('social.google_client_secret') || config.googleLogin.clientSecret || '';
    return { clientId, clientSecret };
  },

  profile() {
    const get = (k: string) => settingsRepo.get(k) ?? '';
    return {
      name: get('museum.name'),
      tagline: get('museum.tagline'),
      logo: get('museum.logo'),
      banner: get('museum.banner'),
      description: get('museum.description'),
      address: get('museum.address'),
      phone: get('museum.phone'),
      email: get('museum.email'),
      opening_hours: settingsRepo.getJson('museum.opening_hours', { mon_fri: '09:00-17:00', sat_sun: '09:00-18:00', closed: [] }),
      social: {
        google: settingsRepo.getJson('social.google_login', { enabled: false }),
        facebook: settingsRepo.getJson('social.facebook_login', { enabled: false }),
        line: settingsRepo.getJson('social.line_login', { enabled: false }),
      },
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
      bookingRepo.updateWaiting(waitingId, { status: 'notified' });
      if (entry.email) {
        void sendMail({ to: entry.email as string, subject: 'มีที่ว่างแล้ว', text: `มีที่นั่งว่างสำหรับ ${entry.event_id} แล้ว กรุณายืนยันภายใน 30 นาที` });
      }
      if (entry.phone) void sendSms({ to: String(entry.phone), text: 'มีที่ว่างแล้ว กรุณายืนยันการจอง' });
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