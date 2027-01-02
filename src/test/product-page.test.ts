import { beforeEach, describe, expect, it } from "vitest";
import type { Product } from "@/lib/catalog";
import { relatedProducts } from "@/lib/related";
import { DEFAULT_SITE_CONTENT, parseSiteContent } from "@/lib/site-content";
import { addableQuantity, useCartStore } from "@/stores/cartStore";

const garment = (id: string, extra: Partial<Product> = {}, stock = 5): Product => ({
  id, handle: id, title: id, description: "", category: "Camisetas", price: 20, isPublished: true,
  collectionId: null, images: [], variants: [{ id: `${id}-m`, size: "M", stock }], ...extra,
} as Product);

const line = { variantId: "v1", handle: "p", title: "Prenda", size: "M", price: 20, image: null, maxQuantity: 5 };

describe("quantity on the product page", () => {
  beforeEach(() => useCartStore.setState({ items: [] }));

  it("adds several units at once and never more than the stock", () => {
    const store = useCartStore.getState();
    expect(store.addItem(line, 3)).toBe(true);
    expect(useCartStore.getState().items[0]?.quantity).toBe(3);
    expect(store.addItem(line, 3)).toBe(false);
    expect(useCartStore.getState().items[0]?.quantity).toBe(3);
    expect(store.addItem(line, 2)).toBe(true);
    expect(useCartStore.getState().items[0]?.quantity).toBe(5);
  });

  it("offers only the units the cart can still take", () => {
    useCartStore.getState().addItem(line, 2);
    useCartStore.getState().addItem({ ...line, designId: "d1" }, 1);
    const { items } = useCartStore.getState();
    expect(addableQuantity(items, { variantId: "v1" }, 5)).toBe(2);
    expect(addableQuantity(items, { variantId: "otra" }, 4)).toBe(4);
    expect(addableQuantity([], { variantId: "v1" }, 80)).toBe(50);
  });
});

describe("quantity inside the cart", () => {
  beforeEach(() => useCartStore.setState({ items: [] }));

  it("stops the plus button when another line of the same size holds the remaining stock", () => {
    useCartStore.getState().addItem(line, 2);
    useCartStore.getState().addItem({ ...line, designId: "d1" }, 3);
    const plain = useCartStore.getState().items[0]!;
    expect(addableQuantity(useCartStore.getState().items, plain, plain.maxQuantity)).toBe(0);
    useCartStore.getState().updateQuantity("v1", 3);
    expect(useCartStore.getState().items[0]?.quantity).toBe(2);
  });

  it("never lets one line pass 50 units, even with more stock", () => {
    const big = { ...line, maxQuantity: 80 };
    expect(useCartStore.getState().addItem(big, 50)).toBe(true);
    expect(useCartStore.getState().addItem(big, 1)).toBe(false);
    useCartStore.getState().updateQuantity("v1", 60);
    const held = useCartStore.getState().items[0]!;
    expect(held.quantity).toBe(50);
    expect(addableQuantity(useCartStore.getState().items, held, held.maxQuantity)).toBe(0);
  });
});

describe("suggested garments", () => {
  const current = garment("actual", { collectionId: "c1" });
  const all = [
    current,
    garment("otra-categoria", { category: "Gorras" }),
    garment("misma-categoria"),
    garment("coleccion-agotada", { collectionId: "c1" }, 0),
    garment("misma-coleccion", { collectionId: "c1", category: "Gorras" }),
    garment("solo-taller", { collectionId: "c1", workshopOnly: true }),
  ];

  it("puts the same collection first, then the same category, and leaves out the garment itself", () => {
    expect(relatedProducts(current, all, 4).map((p) => p.id)).toEqual([
      "coleccion-agotada", "misma-coleccion", "misma-categoria", "otra-categoria",
    ]);
  });

  it("respects the number chosen in Ajustes", () => {
    expect(relatedProducts(current, all, 2)).toHaveLength(2);
  });
});

describe("editable product page settings", () => {
  it("keeps saved values and falls back safely on bad ones", () => {
    const saved = parseSiteContent({ productPage: { quantity: false, careTitle: "Lavado", careBody: "A mano", relatedCount: 3 } }).productPage;
    expect(saved).toMatchObject({ quantity: false, careTitle: "Lavado", careBody: "A mano", relatedCount: 3, relatedEnabled: true });
    expect(parseSiteContent({ productPage: { relatedCount: 99, careTitle: "" } }).productPage).toMatchObject({ relatedCount: 4, careTitle: DEFAULT_SITE_CONTENT.productPage.careTitle });
  });
});

describe("size guide", () => {
  const fallback = DEFAULT_SITE_CONTENT.productPage.sizeTable;

  it("keeps the saved chart, dropping untitled columns and unnamed sizes", () => {
    const saved = parseSiteContent({
      productPage: { sizeTable: { columns: ["Talla", "", "Largo"], rows: [["S", "x", 70], ["", "y", "72"], ["M"]] } },
    }).productPage.sizeTable;
    expect(saved).toEqual({ columns: ["Talla", "Largo"], rows: [["S", "70"], ["M", ""]] });
  });

  it("falls back to the default chart when the saved one is unusable", () => {
    expect(parseSiteContent({ productPage: { sizeTable: { columns: ["Talla"], rows: [["S"]] } } }).productPage.sizeTable).toEqual(fallback);
    expect(parseSiteContent({ productPage: { sizeTable: "mal" } }).productPage.sizeTable).toEqual(fallback);
  });

  it("lets the owner leave the chart without sizes, which hides the guide", () => {
    expect(parseSiteContent({ productPage: { sizeTable: { columns: ["Talla", "Pecho"], rows: [] } } }).productPage.sizeTable.rows).toEqual([]);
  });
});
