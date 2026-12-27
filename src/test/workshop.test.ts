import { afterEach, describe, expect, it } from "vitest";
import { placementSchema, personalizedPrice, validateDesign } from "@/lib/workshop";
import { buildOrder } from "@/lib/order-total";
import { cartItemKey, cartTotal, useCartStore } from "@/stores/cartStore";
import { authDestination } from "@/lib/customer";
afterEach(() => useCartStore.getState().clearCart());
const base = {
  variantId: "v1",
  handle: "camiseta",
  title: "Camiseta",
  size: "M",
  price: 20,
  image: null,
  maxQuantity: 3,
};
const catalog = [
  {
    id: "v1",
    title: "M",
    productTitle: "Camiseta",
    amount: "20",
    currencyCode: "USD",
    stock: 3,
    customizationEnabled: true,
    customizationPrice: 7,
  },
];
describe("workshop", () => {
  it("charges the configured fixed surcharge for each personalized unit, not normal ones", () => {
    const order = buildOrder(
      [
        { variantId: "v1", quantity: 1 },
        { variantId: "v1", quantity: 2, designId: "d1" },
      ],
      catalog,
    );
    expect(order.total).toBe(74);
    expect(order.lines.map((l) => l.unitPrice)).toEqual([20, 27]);
    expect(order.lines[1]?.designId).toBe("d1");
  });
  it("does not offer an undefined or negative surcharge and permits an explicitly free one", () => {
    expect(() => personalizedPrice(20, null)).toThrow();
    expect(() => personalizedPrice(20, -1)).toThrow();
    expect(personalizedPrice(20, 0)).toBe(20);
  });
  it("rejects personalization when the owner disabled it", () => {
    expect(() =>
      buildOrder(
        [{ variantId: "v1", quantity: 1, designId: "d1" }],
        [{ ...catalog[0]!, customizationEnabled: false }],
      ),
    ).toThrow();
  });
  it("requires a design for a workshop-only base", () => {
    expect(() =>
      buildOrder([{ variantId: "v1", quantity: 1 }], [{ ...catalog[0]!, workshopOnly: true }]),
    ).toThrow();
  });
  it("shares stock between standard and personalized lines on the server", () => {
    expect(() =>
      buildOrder(
        [
          { variantId: "v1", quantity: 2 },
          { variantId: "v1", quantity: 2, designId: "d1" },
        ],
        catalog,
      ),
    ).toThrow();
  });
  it("keeps different designs and a standard garment separate while sharing stock", () => {
    const store = useCartStore.getState();
    store.clearCart();
    expect(store.addItem(base)).toBe(true);
    expect(store.addItem({ ...base, price: 27, designId: "d1" })).toBe(true);
    expect(store.addItem({ ...base, price: 27, designId: "d2" })).toBe(true);
    expect(store.addItem(base)).toBe(false);
    store.updateQuantity("v1:d1", 8);
    expect(useCartStore.getState().items.map((i) => i.quantity)).toEqual([1, 1, 1]);
    expect(cartTotal(useCartStore.getState().items)).toBe(74);
    store.removeItem("v1:d1");
    expect(useCartStore.getState().items.map(cartItemKey)).toEqual(["v1", "v1:d2"]);
  });
  it("accepts original image/PDF files up to 10 MB and rejects empty or unsupported files", () => {
    expect(validateDesign(new File(["png"], "logo.png", { type: "image/png" })).name).toBe(
      "logo.png",
    );
    expect(validateDesign(new File(["pdf"], "logo.pdf", { type: "application/pdf" })).name).toBe(
      "logo.pdf",
    );
    expect(() => validateDesign(new File([], "empty.png", { type: "image/png" }))).toThrow();
    expect(() =>
      validateDesign(
        new File([new Uint8Array(10 * 1024 * 1024 + 1)], "large.png", { type: "image/png" }),
      ),
    ).toThrow();
    expect(() =>
      validateDesign(new File(["svg"], "logo.svg", { type: "image/svg+xml" })),
    ).toThrow();
  });
  it("validates front/back placement within the preview limits", () => {
    const input = {
      variantId: "a0000000-0000-4000-8000-000000000001",
      side: "back",
      x: 50,
      y: 45,
      width: 25,
      notes: "Al centro",
    };
    expect(placementSchema.safeParse(input).success).toBe(true);
    expect(placementSchema.safeParse({ ...input, x: 200 }).success).toBe(false);
    expect(placementSchema.safeParse({ ...input, side: "other" }).success).toBe(false);
  });
  it("returns to the workshop after signing in without allowing external addresses", () => {
    expect(authDestination("/taller")).toBe("/taller");
    expect(authDestination("https://example.com/taller")).toBe("/mi-cuenta");
  });
});
