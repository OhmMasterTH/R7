import { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuthStore, isManager } from '@/stores/auth';

interface NavItem {
  to: string;
  label: string;
  icon: string;
  manager?: boolean;
}

const nav: NavItem[] = [
  { to: '/admin', label: 'แดชบอร์ด', icon: '▦' },
  { to: '/admin/bookings', label: 'การจอง', icon: '🗓' },
  { to: '/admin/events', label: 'นิทรรศการ / เวิร์กชอป', icon: '🏛' },
  { to: '/admin/waiting', label: 'รายการรอคิว', icon: '⏳' },
  { to: '/admin/checkin', label: 'เช็คอิน (QR)', icon: '✓' },
  { to: '/admin/attendance', label: 'ยอดผู้ชมรายรอบ', icon: '🧍' },
  { to: '/admin/products', label: 'สินค้า', icon: '🛍' },
  { to: '/admin/orders', label: 'คำสั่งซื้อ', icon: '📦' },
  { to: '/admin/members', label: 'สมาชิก', icon: '👥' },
  { to: '/admin/coupons', label: 'คูปอง', icon: '🎟' },
  { to: '/admin/news', label: 'ข่าวสาร', icon: '📰' },
  { to: '/admin/reports', label: 'รายงาน', icon: '📊' },
  { to: '/admin/analytics', label: 'พฤติกรรมผู้เข้าชม', icon: '📈' },
  { to: '/admin/users', label: 'ผู้ใช้งาน', icon: '🛠', manager: true },
  { to: '/admin/activity', label: 'บันทึกกิจกรรม', icon: '🕘', manager: true },
  { to: '/admin/settings', label: 'ตั้งค่า', icon: '⚙', manager: true },
];

export function AdminLayout() {
  const { user, logout } = useAuthStore();
  const manager = isManager();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const items = nav.filter((n) => !n.manager || manager);

  return (
    <div className="admin-theme flex min-h-screen bg-mist">
      {/* Sidebar — noir with gold key */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#17130e] shadow-lift transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="px-6 pb-4 pt-6">
          <Link to="/" className="block">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-500 text-[#1c160f] shadow-[0_0_18px_rgba(201,162,39,0.45)]">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                <path d="M12 3 2 8l10 5 10-5-10-5Z" fill="currentColor" />
              </svg>
            </span>
            <span className="mt-3 block font-serif text-lg font-bold leading-tight text-[#f2e7cc]">พิพิธภัณฑ์</span>
            <span className="block font-ui text-[10px] font-bold uppercase tracking-[0.34em] text-gold-500">Admin Console</span>
          </Link>
          <div className="meander-band mt-4" />
        </div>
        <nav className="scrollbar-thin flex-1 overflow-y-auto p-3">
          {items.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/admin'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `mb-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${isActive ? 'nav-active bg-white/[0.06] text-gold-400' : 'text-[#b6ab97] hover:bg-white/[0.04] hover:text-[#ece0c6]'}`
              }
            >
              <span className="text-base">{n.icon}</span>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-white/10 p-4">
          <button
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="w-full rounded-lg px-3 py-2 text-left text-sm text-[#d99f8b] hover:bg-white/[0.04]"
          >
            ออกจากระบบ
          </button>
        </div>
      </aside>

      {/* Backdrop for mobile */}
      {open && <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setOpen(false)} />}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-gold-200/70 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button onClick={() => setOpen(true)} className="flex h-9 w-9 items-center justify-center rounded-default text-ink hover:bg-gold-50 lg:hidden" aria-label="เปิดเมนู">
              ☰
            </button>
            <Link to="/" className="text-sm text-gray-400 transition hover:text-gold-600">
              ← กลับเว็บไซต์
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-medium text-ink sm:block">{user?.full_name}</span>
            <span className="rounded-full border border-gold-400/60 bg-gold-50 px-3 py-1 text-xs font-semibold text-gold-700">{user?.role_name}</span>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}