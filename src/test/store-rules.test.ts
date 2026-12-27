import { describe, expect, it } from "vitest";
import { toBolivares } from "@/lib/format";
import { parsePaymentMethods } from "@/lib/payment-methods";
import { useCartStore } from "@/stores/cartStore";

describe("bolívar total", () => {
  it("is the dollar total times the owner's rate", () => {
    expect(toBolivares(40, 36.5)).toBe(1460);
    expect(toBolivares(35, 36.57)).toBe(1279.95);
  });
});

describe("payment methods", () => {
  it("offers only the methods the owner left active", () => {
    const methods = parsePaymentMethods([
      { id: "zelle", enabled: true, details: [{ label: "Correo", value: "a@b.com" }] },
      { id: "pago_movil", enabled: false, details: [] },
    ]);
    expect(methods.filter((m) => m.enabled).map((m) => m.id)).toEqual(["zelle"]);
  });
});

describe("cart", () => {
  it("never holds more units than the stock of a size", () => {
    useCartStore.getState().clearCart();
    const item = { variantId: "v1", handle: "h", title: "Camisa", size: "M", price: 68, image: null, maxQuantity: 2 };
    expect(useCartStore.getState().addItem(item)).toBe(true);
    expect(useCartStore.getState().addItem(item)).toBe(true);
    expect(useCartStore.getState().addItem(item)).toBe(false);
    useCartStore.getState().updateQuantity("v1", 9);
    expect(useCartStore.getState().items[0]?.quantity).toBe(2);
  });
});
