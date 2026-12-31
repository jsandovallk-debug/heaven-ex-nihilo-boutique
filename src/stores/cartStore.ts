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

/** Most units one cart line can hold; the order rules reject more. */
export const MAX_LINE_QUANTITY = 50;

/** How many more units of this size the cart can still take, given what it already holds. */
export function addableQuantity(
  items: CartItem[],
  item: Pick<CartItem, "variantId" | "designId">,
  stock: number,
): number {
  const sameSize = items.filter((i) => i.variantId === item.variantId);
  const held = sameSize.reduce((sum, i) => sum + i.quantity, 0);
  const line = sameSize.find((i) => cartItemKey(i) === cartItemKey(item))?.quantity ?? 0;
  return Math.max(0, Math.min(stock - held, MAX_LINE_QUANTITY - line));
}

interface CartStore {
  items: CartItem[];
  /** Adds the units asked for (one by default); false, adding nothing, when stock does not cover them. */
  addItem: (item: Omit<CartItem, "quantity">, units?: number) => boolean;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (item, units = 1) => {
        const existing = get().items.find((i) => cartItemKey(i) === cartItemKey(item));
        const totalForSize = get()
          .items.filter((i) => i.variantId === item.variantId)
          .reduce((sum, i) => sum + i.quantity, 0);
        const quantity = (existing?.quantity ?? 0) + units;
        if (
          !Number.isInteger(units) ||
          units < 1 ||
          totalForSize + units > item.maxQuantity ||
          quantity > MAX_LINE_QUANTITY
        )
          return false;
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
                    MAX_LINE_QUANTITY,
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
