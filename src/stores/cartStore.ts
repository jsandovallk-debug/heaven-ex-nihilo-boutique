import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export interface CartItem {
  variantId: string;
  handle: string;
  title: string;
  size: string;
  color?: string;
  price: number;
  image: string | null;
  quantity: number;
  /** Units in stock when the garment was added; the cart never holds more. */
  maxQuantity: number;
  designId?: string;
  designName?: string;
  designSide?: string;
  designNotes?: string;
}

export function cartItemKey(item: Pick<CartItem, "variantId" | "designId">): string {
  return item.designId ? `${item.variantId}:${item.designId}` : item.variantId;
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
        const existing = get().items.find((i) => cartItemKey(i) === cartItemKey(item));
        const totalForSize = get()
          .items.filter((i) => i.variantId === item.variantId)
          .reduce((sum, i) => sum + i.quantity, 0);
        const quantity = (existing?.quantity ?? 0) + 1;
        if (totalForSize + 1 > item.maxQuantity) return false;
        set({
          items: existing
            ? get().items.map((i) =>
                cartItemKey(i) === cartItemKey(item) ? { ...i, ...item, quantity } : i,
              )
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
            cartItemKey(i) === variantId
              ? {
                  ...i,
                  quantity: Math.min(
                    quantity,
                    Math.max(
                      1,
                      i.maxQuantity -
                        get()
                          .items.filter(
                            (other) =>
                              other.variantId === i.variantId && cartItemKey(other) !== variantId,
                          )
                          .reduce((sum, other) => sum + other.quantity, 0),
                    ),
                  ),
                }
              : i,
          ),
        });
      },

      removeItem: (variantId) =>
        set({ items: get().items.filter((i) => cartItemKey(i) !== variantId) }),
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
