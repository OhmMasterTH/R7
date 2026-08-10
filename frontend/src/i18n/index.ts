import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { th, en } from './translations';

export type Lang = 'th' | 'en';

export const STORAGE_KEY = 'museam.lang';

export function getStoredLang(): Lang {
  if (typeof window === 'undefined') return 'th';
  const saved = window.localStorage.getItem(STORAGE_KEY);
  return saved === 'en' ? 'en' : 'th';
}

i18n.use(initReactI18next).init({
  resources: {
    th: { translation: th },
    en: { translation: en },
  },
  lng: getStoredLang(),
  fallbackLng: 'th',
  interpolation: { escapeValue: false },
});

i18n.on('languageChanged', (lng) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, lng);
    document.documentElement.lang = lng;
  } catch {
    /* ignore */
  }
});

export function setLang(lng: Lang): void {
  if (i18n.language === lng) return;
  void i18n.changeLanguage(lng);
}

export default i18n;
