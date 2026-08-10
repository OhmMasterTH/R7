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
    <div className="flex min-h-screen bg-mist">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-white shadow-card transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center gap-2 border-b border-gray-100 px-5">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-default bg-primary-500 text-white">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                <path d="M12 3 2 8l10 5 10-5-10-5Z" fill="currentColor" />
              </svg>
            </span>
            <span className="font-bold text-ink">Museum Admin</span>
          </Link>
        </div>
        <nav className="scrollbar-thin overflow-y-auto p-3">
          {items.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/admin'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `mb-0.5 flex items-center gap-3 rounded-default px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-primary-500 text-white' : 'text-gray-600 hover:bg-primary-50 hover:text-primary-700'}`
              }
            >
              <span className="text-base">{n.icon}</span>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-gray-100 p-4">
          <button
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="w-full rounded-default px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
          >
            ออกจากระบบ
          </button>
        </div>
      </aside>

      {/* Backdrop for mobile */}
      {open && <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setOpen(false)} />}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-gray-100 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button onClick={() => setOpen(true)} className="flex h-9 w-9 items-center justify-center rounded-default text-ink hover:bg-gray-50 lg:hidden" aria-label="เปิดเมนู">
              ☰
            </button>
            <Link to="/" className="text-sm text-gray-400 hover:text-primary-600">
              ← กลับเว็บไซต์
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-gray-500 sm:block">{user?.full_name}</span>
            <span className="badge bg-primary-50 text-primary-700">{user?.role_name}</span>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}