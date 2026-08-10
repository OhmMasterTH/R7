import { useTranslation } from 'react-i18next';
import { setLang, type Lang } from '@/i18n';

export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { i18n } = useTranslation();
  const current: Lang = i18n.language === 'en' ? 'en' : 'th';

  return (
    <div className={`flex items-center rounded-full border border-gray-200 bg-white/80 p-0.5 ${className}`} role="group" aria-label="Language switcher">
      {(['th', 'en'] as const).map((lang) => (
        <button
          key={lang}
          type="button"
          onClick={() => setLang(lang)}
          aria-pressed={current === lang}
          className={`rounded-full px-2.5 py-1 font-ui text-xs font-bold uppercase tracking-wide transition ${
            current === lang ? 'bg-primary-700 text-gold-200' : 'text-gray-500 hover:text-ink'
          }`}
        >
          {lang === 'th' ? 'ไทย' : 'EN'}
        </button>
      ))}
    </div>
  );
}
