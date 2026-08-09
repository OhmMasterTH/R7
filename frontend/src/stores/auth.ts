import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types';

interface AuthState {
  token: string | null;
  user: User | null;
  memberId: number | null;
  setAuth: (token: string, user: User, memberId?: number | null) => void;
  setUser: (user: User) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      memberId: null,
      setAuth: (token, user, memberId) => set({ token, user, memberId: memberId ?? null }),
      setUser: (user) => set({ user }),
      logout: () => set({ token: null, user: null, memberId: null }),
    }),
    { name: 'museam-auth' },
  ),
);

export function isStaff(): boolean {
  const role = useAuthStore.getState().user?.role;
  return !!role && ['super_admin', 'admin', 'staff', 'cashier', 'checker'].includes(role);
}

export function isManager(): boolean {
  const role = useAuthStore.getState().user?.role;
  return role === 'super_admin' || role === 'admin';
}