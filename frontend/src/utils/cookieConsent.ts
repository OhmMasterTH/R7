export type CookieCategory = 'necessary' | 'analytics';

export interface CookieConsentState {
  categories: Record<CookieCategory, boolean>;
  version: number;
  updatedAt: string;
}

const STORAGE_KEY = 'museam-cookie-consent';
const CONSENT_VERSION = 1;

export const COOKIE_CATEGORIES: { id: CookieCategory; label: string; description: string; required?: boolean }[] = [
  {
    id: 'necessary',
    label: 'คุกกี้ที่จำเป็น',
    description: 'จำเป็นต่อการทำงานของเว็บไซต์ เช่น การเข้าสู่ระบบ ตะกร้าสินค้า และความปลอดภัย ไม่สามารถปิดได้',
    required: true,
  },
  {
    id: 'analytics',
    label: 'คุกกี้วิเคราะห์พฤติกรรม',
    description: 'ช่วยให้เราเข้าใจพฤติกรรมของผู้เข้าชม เพื่อปรับปรุงเว็บไซต์และนำเสนอเนื้อหาที่ตรงกับความสนใจ',
    required: false,
  },
];

export function getConsent(): CookieConsentState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CookieConsentState;
    if (parsed.version !== CONSENT_VERSION) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function hasConsent(category: CookieCategory): boolean {
  if (category === 'necessary') return true;
  const state = getConsent();
  return Boolean(state?.categories.analytics);
}

export function saveConsent(categories: Record<CookieCategory, boolean>): CookieConsentState {
  const state: CookieConsentState = {
    categories: { necessary: true, analytics: Boolean(categories.analytics) },
    version: CONSENT_VERSION,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  window.dispatchEvent(new CustomEvent('museam:cookie-consent', { detail: state }));
  return state;
}

export function openCookieSettings(): void {
  window.dispatchEvent(new CustomEvent('museam:cookie-settings-open'));
}
