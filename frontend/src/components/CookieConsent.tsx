import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { COOKIE_CATEGORIES, getConsent, saveConsent, type CookieCategory } from '@/utils/cookieConsent';

export function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [analytics, setAnalytics] = useState(true);

  useEffect(() => {
    const sync = () => setVisible(!getConsent());
    sync();
    window.addEventListener('museam:cookie-consent', sync);
    const open = () => {
      const state = getConsent();
      if (state) setAnalytics(Boolean(state.categories.analytics));
      setVisible(true);
    };
    window.addEventListener('museam:cookie-settings-open', open);
    return () => {
      window.removeEventListener('museam:cookie-consent', sync);
      window.removeEventListener('museam:cookie-settings-open', open);
    };
  }, []);

  const acceptAll = () => {
    saveConsent({ necessary: true, analytics: true });
    setVisible(false);
  };
  const rejectAll = () => {
    saveConsent({ necessary: true, analytics: false });
    setVisible(false);
  };
  const savePrefs = () => {
    saveConsent({ necessary: true, analytics });
    setVisible(false);
  };

  const categories: Record<CookieCategory, boolean> = { necessary: true, analytics };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="dialog"
          aria-label="การตั้งค่าคุกกี้"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="fixed inset-x-0 bottom-0 z-[80] p-3 sm:p-5"
        >
          <div className="mx-auto w-full max-w-3xl overflow-hidden rounded-xl border border-gold-500/25 bg-[#241014] shadow-[0_-8px_40px_rgba(0,0,0,0.35)]">
            <div className="px-5 py-4 sm:px-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-serif text-lg font-bold text-white">เราใช้คุกกี้เพื่อมอบประสบการณ์ที่ดีขึ้น</p>
                  <p className="mt-1 text-sm leading-relaxed text-white/65">
                    คุกกี้ช่วยให้เว็บไซต์ทำงานได้อย่างถูกต้อง และช่วยให้เราเข้าใจพฤติกรรมของผู้เข้าชมเพื่อปรับปรุงเว็บไซต์ให้ดียิ่งขึ้น
                  </p>
                </div>
                <button
                  onClick={() => setVisible(false)}
                  className="flex h-8 w-8 flex-none items-center justify-center rounded-full text-white/40 transition hover:bg-white/10 hover:text-white"
                  aria-label="ปิด"
                >
                  ✕
                </button>
              </div>

              <AnimatePresence initial={false}>
                {expanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 space-y-3">
                      {COOKIE_CATEGORIES.map((c) => (
                        <label
                          key={c.id}
                          className={`flex cursor-pointer items-start justify-between gap-4 rounded-lg border px-4 py-3 transition ${
                            c.required ? 'cursor-default border-white/10 bg-white/[0.04]' : 'border-white/10 bg-white/[0.02] hover:border-gold-500/30'
                          }`}
                        >
                          <span>
                            <span className="block text-sm font-semibold text-white">{c.label}</span>
                            <span className="mt-0.5 block text-xs leading-relaxed text-white/50">{c.description}</span>
                          </span>
                          <input
                            type="checkbox"
                            checked={c.required ? true : analytics}
                            disabled={c.required}
                            onChange={(e) => setAnalytics(e.target.checked)}
                            className="mt-1 h-4 w-4 flex-none accent-[#c9a227]"
                          />
                        </label>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button onClick={acceptAll} className="btn-gold flex-1 whitespace-nowrap px-5 py-2.5 text-sm sm:flex-none">
                  ยอมรับทั้งหมด
                </button>
                <button onClick={savePrefs} className="btn flex-1 whitespace-nowrap border border-white/30 px-5 py-2.5 text-sm text-white hover:bg-white/10 sm:flex-none">
                  บันทึกการตั้งค่า
                </button>
                <button onClick={rejectAll} className="btn flex-1 whitespace-nowrap px-4 py-2.5 text-sm text-white/55 hover:text-white sm:flex-none">
                  ยอมรับเฉพาะที่จำเป็น
                </button>
                <button
                  onClick={() => setExpanded((v) => !v)}
                  className="btn flex-none px-3 py-2.5 text-sm text-gold-300 hover:text-gold-200"
                  aria-expanded={expanded}
                >
                  {expanded ? 'ซ่อนรายละเอียด ▲' : 'จัดการคุกกี้ ▼'}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
