import { describe, expect, it } from "vitest";
import { buildOrder, type CatalogVariant } from "@/lib/order-total";

const catalog: CatalogVariant[] = [
  { id: "v1", title: "M", productTitle: "Suéter Merino", amount: "95.00", currencyCode: "USD" },
  { id: "v2", title: "Default Title", productTitle: "Bolso Tote", amount: "40.00", currencyCode: "USD" },
];

describe("order total", () => {
  it("is computed from the store's prices and quantities", () => {
    const order = buildOrder(
      [
        { variantId: "v1", quantity: 2 },
        { variantId: "v2", quantity: 1 },
      ],
      catalog,
    );
    expect(order.total).toBe(230);
    expect(order.currency).toBe("USD");
  });

  it("rejects a garment the store does not sell", () => {
    expect(() => buildOrder([{ variantId: "nope", quantity: 1 }], catalog)).toThrow();
  });

  it("rejects an empty order", () => {
    expect(() => buildOrder([], catalog)).toThrow();
  });
});
