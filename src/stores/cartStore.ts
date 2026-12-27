import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export interface CartItem {
  variantId: string;
  handle: string;
  title: string;
  size: string;
  price: number;
  image: string | null;
  quantity: number;
  /** Units in stock when the garment was added; the cart never holds more. */
  maxQuantity: number;
}

interface CartStore {
  items: CartItem[];
  /** Returns false when the cart already holds every unit in stock. */
  addItem: (item: Omit<CartItem, "quantity">) => boolean;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (item) => {
        const existing = get().items.find((i) => i.variantId === item.variantId);
        const quantity = (existing?.quantity ?? 0) + 1;
        if (quantity > item.maxQuantity) return false;
        set({
          items: existing
            ? get().items.map((i) => (i.variantId === item.variantId ? { ...i, ...item, quantity } : i))
            : [...get().items, { ...item, quantity }],
        });
        return true;
      },

      updateQuantity: (variantId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(variantId);
          return;
        }
        set({
          items: get().items.map((i) =>
            i.variantId === variantId ? { ...i, quantity: Math.min(quantity, i.maxQuantity) } : i,
          ),
        });
      },

      removeItem: (variantId) => set({ items: get().items.filter((i) => i.variantId !== variantId) }),
      clearCart: () => set({ items: [] }),
    }),
    {
      name: "heaven-cart",
      storage: createJSONStorage(() => localStorage),
      // Loaded after mount by useCartSync, so the first render matches server-rendered HTML.
      skipHydration: true,
    },
  ),
);

export function cartTotal(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + Math.round(i.price * 100) * i.quantity, 0) / 100;
}
