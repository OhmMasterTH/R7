import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore, isStaff } from '@/stores/auth';

export function RequireAuth({ children }: { children?: React.ReactNode }) {
  const token = useAuthStore((s) => s.token);
  const location = useLocation();
  if (!token) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return <>{children ?? <Outlet />}</>;
}

export function RequireStaff({ children }: { children?: React.ReactNode }) {
  const token = useAuthStore((s) => s.token);
  const location = useLocation();
  if (!token) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (!isStaff()) return <Navigate to="/" replace />;
  return <>{children ?? <Outlet />}</>;
}