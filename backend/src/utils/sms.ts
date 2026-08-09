import { config } from '../config.js';

export interface SmsMessage {
  to: string;
  text: string;
}

export async function sendSms(message: SmsMessage): Promise<{ delivered: boolean; mode: string }> {
  if (config.sms.provider === 'console') {
    console.log(`[sms:dev] to=${message.to} text=${message.text}`);
    return { delivered: true, mode: 'console' };
  }
  // Integrate a real SMS provider here (e.g. Twilio / Thai SMS gateways)
  console.warn('[sms] no provider configured, message not sent');
  return { delivered: false, mode: 'none' };
}
