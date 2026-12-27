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

  it("rejects more units than the store has in stock", () => {
    const stocked: CatalogVariant[] = [{ ...catalog[0]!, stock: 2 }];
    expect(() => buildOrder([{ variantId: "v1", quantity: 3 }], stocked)).toThrow();
    expect(buildOrder([{ variantId: "v1", quantity: 2 }], stocked).total).toBe(190);
  });

  it("rejects a sold-out garment", () => {
    const stocked: CatalogVariant[] = [{ ...catalog[0]!, stock: 0 }];
    expect(() => buildOrder([{ variantId: "v1", quantity: 1 }], stocked)).toThrow();
  });
});
