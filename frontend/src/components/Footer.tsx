import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { settingsApi } from '@/api';
import { Seal } from '@/pages/Home';
import { openCookieSettings } from '@/utils/cookieConsent';

export function Footer() {
  const [p, setP] = useState<Record<string, unknown>>({});
  useEffect(() => {
    settingsApi.profile().then((r) => setP(r.data));
  }, []);

  const col1 = [
    { to: '/exhibitions', label: 'นิทรรศการ' },
    { to: '/workshops', label: 'เวิร์กชอป' },
    { to: '/shop', label: 'ร้านของที่ระลึก' },
  ];
  const col2 = [
    { to: '/news', label: 'ข่าวสาร' },
    { to: '/membership', label: 'สมาชิกและสิทธิพิเศษ' },
    { to: '/contact', label: 'ติดต่อเรา' },
  ];

  return (
    <footer className="mt-16 border-t-2 border-gold-500/60 bg-primary-900">
      <div className="container-museam grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-3">
            <Seal className="h-8 w-8 text-gold-300" />
            <span className="font-serif text-base font-bold leading-snug text-white">{String(p.name ?? 'พิพิธภัณฑ์พระบาทสมเด็จพระปกเกล้าเจ้าอยู่หัว')}</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-primary-100">{String(p.tagline ?? '')}</p>
        </div>

        <div>
          <p className="mb-3 font-ui text-xs uppercase tracking-[0.25em] text-gold-300">สำรวจ</p>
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
          <p className="mb-3 font-ui text-xs uppercase tracking-[0.25em] text-gold-300">ข้อมูล</p>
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
                การตั้งค่าคุกกี้
              </button>
            </li>
          </ul>
        </div>

        <div>
          <p className="mb-3 font-ui text-xs uppercase tracking-[0.25em] text-gold-300">ติดต่อ</p>
          <p className="text-sm text-primary-100">{String(p.address ?? '')}</p>
          <p className="mt-2 text-sm text-primary-100">โทร: {String(p.phone ?? '')}</p>
          <p className="text-sm text-primary-100">อีเมล: {String(p.email ?? '')}</p>
          <p className="mt-3 text-xs text-gold-200/80">เปิดให้บริการ อังคาร - อาทิตย์ เวลา 09:00 - 17:00</p>
        </div>
      </div>
      <div className="border-t border-gold-500/20 py-5">
        <p className="container-museam text-center text-xs text-primary-200/70">
          © {new Date().getFullYear()} {String(p.name ?? 'พิพิธภัณฑ์พระบาทสมเด็จพระปกเกล้าเจ้าอยู่หัว')} สงวนลิขสิทธิ์ · สถาบันพระปกเกล้า
        </p>
      </div>
    </footer>
  );
}
