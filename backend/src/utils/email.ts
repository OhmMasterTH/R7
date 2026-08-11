import nodemailer, { type Transporter } from 'nodemailer';
import type { SmtpConfig } from '../services/settingsService.js';

let transporterCache: { key: string; transporter: Transporter } | null = null;

function getTransporter(smtp: SmtpConfig): Transporter {
  const key = JSON.stringify([smtp.host, smtp.port, smtp.user, smtp.insecure]);
  if (transporterCache?.key === key) return transporterCache.transporter;
  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.port === 465,
    auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined,
    tls: smtp.insecure ? { rejectUnauthorized: false } : undefined,
    pool: true,
    maxConnections: 5,
    maxMessages: 100,
  });
  transporterCache = { key, transporter };
  return transporter;
}

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
  attachments?: Array<{ filename: string; content: Buffer; contentType?: string }>;
}

export async function sendMail(message: MailMessage): Promise<{ delivered: boolean; mode: string }> {
  const { settingsService } = await import('../services/settingsService.js');
  const smtp = settingsService.getSmtpConfig();
  if (!smtp.enabled) {
    console.log(`[email:dev] to=${message.to} subject=${message.subject}`);
    console.log(message.text);
    if (message.attachments?.length) console.log(`[email:dev] attachments=${message.attachments.map((a) => a.filename).join(', ')}`);
    return { delivered: true, mode: 'console' };
  }
  await getTransporter(smtp).sendMail({
    from: smtp.from,
    to: message.to,
    subject: message.subject,
    text: message.text,
    html: message.html,
    attachments: message.attachments,
  });
  return { delivered: true, mode: 'smtp' };
}
