import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useAuthStore, isStaff } from '@/stores/auth';
import { useCartStore } from '@/stores/cart';
import { settingsApi } from '@/api';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

export function Navbar() {
  const { t } = useTranslation();
  const nav = [
    { to: '/', label: t('nav.home') },
    { to: '/exhibitions', label: t('nav.exhibitions') },
    { to: '/workshops', label: t('nav.workshops') },
    { to: '/shop', label: t('nav.shop') },
    { to: '/news', label: t('nav.news') },
    { to: '/contact', label: t('nav.contact') },
  ];
  const [profile, setProfile] = useState<{ name?: string; logo?: string }>({});
  const [open, setOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const { user, logout } = useAuthStore();
  const count = useCartStore((s) => s.count());
  const navigate = useNavigate();

  useEffect(() => {
    settingsApi.profile().then((r) => setProfile(r.data));
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 border-b-2 border-gold-400 bg-mist/95 backdrop-blur">
      <div className="h-1.5 bg-gradient-to-r from-primary-800 via-primary-600 to-primary-800" />
      <div className="container-museam flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-default bg-primary-700 text-gold-300 shadow-soft">
            <LogoMark />
          </span>
          <span className="hidden text-sm font-bold leading-tight text-ink sm:block">
            <span className="block max-w-[220px] truncate font-display text-[15px] text-primary-800">{profile.name ?? t('common.museumName')}</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/'}
              className={({ isActive }) =>
                `rounded-default px-3.5 py-2 font-serif text-[15px] font-semibold tracking-wide transition ${isActive ? 'bg-gold-100 text-primary-700' : 'text-gray-600 hover:bg-gold-50 hover:text-ink'}`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/cart"
            className="relative flex h-10 w-10 items-center justify-center rounded-default text-gray-600 hover:bg-gray-50"
            aria-label={t('common.cart')}
          >
            <CartIcon />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-500 px-1 text-xs font-bold text-white">
                {count}
              </span>
            )}
          </Link>

          {user ? (
            <div className="relative">
              <button
                onClick={() => setUserMenu((v) => !v)}
                className="flex items-center gap-2 rounded-default px-2 py-1.5 hover:bg-gray-50"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-sm font-bold text-primary-700">
                  {user.full_name.charAt(0)}
                </span>
                <span className="hidden max-w-[120px] truncate text-sm font-medium text-ink md:block">{user.full_name}</span>
              </button>
              <AnimatePresence>
                {userMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="absolute right-0 mt-2 w-56 overflow-hidden rounded-default border border-gray-100 bg-white p-1 shadow-lift"
                  >
                    <Link to="/my-booking" onClick={() => setUserMenu(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-gray-50">
                      {t('common.myBooking')}
                    </Link>
                    <Link to="/my-orders" onClick={() => setUserMenu(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-gray-50">
                      {t('common.myOrders')}
                    </Link>
                    <Link to="/member" onClick={() => setUserMenu(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-gray-50">
                      {t('common.myAccount')}
                    </Link>
                    {isStaff() && (
                      <Link to="/admin" onClick={() => setUserMenu(false)} className="block rounded-lg px-3 py-2 text-sm text-primary-600 hover:bg-primary-50">
                        {t('common.admin')}
                      </Link>
                    )}
                    <button onClick={handleLogout} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50">
                      {t('common.logout')}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="btn-ghost">
                {t('common.login')}
              </Link>
              <Link to="/register" className="btn-primary">
                {t('common.register')}
              </Link>
            </div>
          )}

          <LanguageSwitcher className="hidden md:flex" />

          <button onClick={() => setOpen((v) => !v)} className="ml-1 flex h-10 w-10 items-center justify-center rounded-default text-ink hover:bg-gray-50 lg:hidden" aria-label={t('common.menu')}>
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-gray-100 bg-white lg:hidden">
            <nav className="container-museam flex flex-col gap-1 py-3">
              {nav.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.to === '/'}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) => `rounded-lg px-3 py-2.5 font-serif text-[15px] font-semibold ${isActive ? 'bg-primary-50 text-primary-700' : 'text-gray-700'}`}
                >
                  {n.label}
                </NavLink>
              ))}
              {!user && (
                <div className="mt-2 flex gap-2 px-3">
                  <Link to="/login" className="btn-outline flex-1">
                    {t('common.login')}
                  </Link>
                  <Link to="/register" className="btn-primary flex-1">
                    {t('common.register')}
                  </Link>
                </div>
              )}
              <div className="flex justify-start px-3 pt-1">
                <LanguageSwitcher />
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

function LogoMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M8 16 5 8l3.4 1.9L12 5.2l3.6 4.7L19 8l-3 8Z" fill="currentColor" />
      <path d="M7 16h10v2.4H7z" fill="currentColor" />
    </svg>
  );
}

function CartIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="9" cy="21" r="1.5" />
      <circle cx="19" cy="21" r="1.5" />
      <path d="M2.5 3h2l2.6 12.5h11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 12h12l1.5-6H5" strokeLinecap="round" />
    </svg>
  );
}
function MenuIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}
function CloseIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}