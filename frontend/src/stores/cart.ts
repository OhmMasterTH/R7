import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartLine {
  product_id: number;
  quantity: number;
}

interface CartState {
  lines: CartLine[];
  add: (productId: number, quantity: number) => void;
  setQuantity: (productId: number, quantity: number) => void;
  remove: (productId: number) => void;
  clear: () => void;
  count: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      add: (productId, quantity) => {
        const existing = get().lines.find((l) => l.product_id === productId);
        if (existing) {
          set({ lines: get().lines.map((l) => (l.product_id === productId ? { ...l, quantity: l.quantity + quantity } : l)) });
        } else {
          set({ lines: [...get().lines, { product_id: productId, quantity }] });
        }
      },
      setQuantity: (productId, quantity) => {
        set({ lines: get().lines.map((l) => (l.product_id === productId ? { ...l, quantity } : l)).filter((l) => l.quantity > 0) });
      },
      remove: (productId) => set({ lines: get().lines.filter((l) => l.product_id !== productId) }),
      clear: () => set({ lines: [] }),
      count: () => get().lines.reduce((s, l) => s + l.quantity, 0),
    }),
    { name: 'museam-cart' },
  ),
);