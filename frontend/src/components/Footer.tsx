import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { settingsApi } from '@/api';
import { Seal } from '@/pages/Home';
import { openCookieSettings } from '@/utils/cookieConsent';

export function Footer() {
  const { t } = useTranslation();
  const [p, setP] = useState<Record<string, unknown>>({});
  useEffect(() => {
    settingsApi.profile().then((r) => setP(r.data));
  }, []);

  const col1 = [
    { to: '/exhibitions', label: t('nav.exhibitions') },
    { to: '/workshops', label: t('nav.workshops') },
    { to: '/shop', label: t('nav.shop') },
  ];
  const col2 = [
    { to: '/news', label: t('nav.news') },
    { to: '/membership', label: t('footer.membership') },
    { to: '/contact', label: t('footer.contactUs') },
  ];

  return (
    <footer className="mt-16 border-t-2 border-gold-500/60 bg-primary-900">
      <div className="container-museam grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-3">
            <Seal className="h-8 w-8 text-gold-300" />
            <span className="font-serif text-base font-bold leading-snug text-white">{String(p.name ?? t('common.museumName'))}</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-primary-100">{String(p.tagline ?? '')}</p>
          {(() => {
            const links = (p.social_links ?? {}) as Record<string, string>;
            const items = Object.entries(links).filter(([, v]) => v);
            if (!items.length) return null;
            return (
              <div className="mt-4 flex flex-wrap gap-2">
                {items.map(([name, href]) => (
                  <a key={name} href={href} target="_blank" rel="noreferrer" className="rounded-full border border-gold-500/40 px-3 py-1 font-ui text-xs font-semibold text-gold-200 transition hover:bg-gold-500/20">
                    {name}
                  </a>
                ))}
              </div>
            );
          })()}
        </div>

        <div>
          <p className="mb-3 font-ui text-xs uppercase tracking-[0.25em] text-gold-300">{t('footer.explore')}</p>
          <ul className="space-y-2">
            {col1.map((c) => (
              <li key={c.to}>
                <Link to={c.to} className="text-sm text-primary-100 hover:text-gold-200">
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="mb-3 font-ui text-xs uppercase tracking-[0.25em] text-gold-300">{t('footer.info')}</p>
          <ul className="space-y-2">
            {col2.map((c) => (
              <li key={c.to}>
                <Link to={c.to} className="text-sm text-primary-100 hover:text-gold-200">
                  {c.label}
                </Link>
              </li>
            ))}
            <li>
              <button onClick={openCookieSettings} className="text-sm text-primary-100 hover:text-gold-200">
                {t('footer.cookie')}
              </button>
            </li>
          </ul>
        </div>

        <div>
          <p className="mb-3 font-ui text-xs uppercase tracking-[0.25em] text-gold-300">{t('footer.contact')}</p>
          <p className="text-sm text-primary-100">{String(p.address ?? '')}</p>
          <p className="mt-2 text-sm text-primary-100">
            {t('footer.phone')}: {String(p.phone ?? '')}
          </p>
          <p className="text-sm text-primary-100">
            {t('footer.email')}: {String(p.email ?? '')}
          </p>
          <p className="mt-3 text-xs text-gold-200/80">{t('footer.openingHours')}</p>
        </div>
      </div>
      <div className="border-t border-gold-500/20 py-5">
        <p className="container-museam text-center text-xs text-primary-200/70">
          © {new Date().getFullYear()} {String(p.name ?? t('common.museumName'))} {t('common.allRightsReserved')} · {t('common.institute')}
        </p>
      </div>
    </footer>
  );
}
