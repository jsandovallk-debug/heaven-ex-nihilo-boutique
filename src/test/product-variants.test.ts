import { describe, expect, it } from "vitest";
import { imagesForColor, validateVariantOptions, variantLabel, variantsForColor } from "@/lib/product-variants";
import { buildOrder } from "@/lib/order-total";
import { useCartStore } from "@/stores/cartStore";

const variants = [
  { id: "black-m", size: "M", color: "Negro", colorHex: "#000000", stock: 2 },
  { id: "white-m", size: "M", color: "Blanco", colorHex: "#ffffff", stock: 1 },
  { id: "black-l", size: "L", color: "Negro", colorHex: "#000000", stock: 0 },
];
const images = [
  { path: "white.jpg", alt: "Blanco", color: "Blanco" },
  { path: "general.jpg", alt: "General", color: "" },
  { path: "black-front.jpg", alt: "Negro frente", color: "Negro" },
  { path: "black-back.jpg", alt: "Negro espalda", color: "Negro" },
];
describe("color variants", () => {
  it("allows the same size in different colors, but rejects a repeated combination", () => {
    expect(validateVariantOptions(variants)).toBeNull();
    expect(validateVariantOptions([...variants, { ...variants[0]!, color: " negro ", size: " m " }])).toBe("Hay combinaciones de color y talla repetidas.");
  });
  it("rejects invalid or inconsistent color samples", () => {
    expect(validateVariantOptions([{ ...variants[0]!, colorHex: "red" }])).toBe("Revisa el nombre y la muestra de cada color.");
    expect(validateVariantOptions([variants[0]!, { ...variants[2]!, colorHex: "#333333" }])).toBe("Usa la misma muestra para las tallas de un mismo color.");
  });
  it("keeps available and sold-out sizes separate for each color", () => {
    expect(variantsForColor(variants, "NEGRO").map((v) => [v.id, v.stock])).toEqual([["black-m", 2], ["black-l", 0]]);
    expect(variantsForColor(variants, "Blanco").map((v) => v.id)).toEqual(["white-m"]);
  });
  it("shows matching photos first and general photos last, never another color", () => {
    expect(imagesForColor(images, " negro ").map((i) => i.path)).toEqual(["black-front.jpg", "black-back.jpg", "general.jpg"]);
    expect(imagesForColor(images, "Blanco")[0]?.path).toBe("white.jpg");
    expect(imagesForColor(images, "Rojo").map((i) => i.path)).toEqual(["general.jpg"]);
  });
  it("preserves garments with no color and general photos", () => {
    expect(variantLabel({ size: "M" })).toBe("M");
    expect(imagesForColor([{ path: "original.jpg", alt: "Prenda" }], "")).toHaveLength(1);
    expect(variantsForColor([{ id: "m", size: "M", stock: 1 }], "")).toHaveLength(1);
  });
  it("uses the server catalog color and counts stock by combination", () => {
    const catalog = variants.map((v) => ({ id: v.id, title: variantLabel(v), productTitle: "Prenda", amount: "10", currencyCode: "USD", stock: v.stock }));
    const order = buildOrder([{ variantId: "black-m", quantity: 2 }, { variantId: "white-m", quantity: 1 }], catalog);
    expect(order.total).toBe(30);
    expect(order.lines.map((l) => l.variantTitle)).toEqual(["Negro · M", "Blanco · M"]);
    expect(() => buildOrder([{ variantId: "white-m", quantity: 2 }], catalog)).toThrow("Solo quedan 1");
  });
  it("keeps cart quantities and photos independent for equal sizes in different colors", () => {
    useCartStore.setState({ items: [] });
    for (const v of variants.slice(0, 2)) {
      expect(useCartStore.getState().addItem({ variantId: v.id, size: v.size, color: v.color, title: "Prenda", handle: "prenda", price: 10, image: imagesForColor(images, v.color)[0]!.path, maxQuantity: v.stock })).toBe(true);
    }
    expect(useCartStore.getState().items.map((i) => [i.color, i.image, i.quantity])).toEqual([["Negro", "black-front.jpg", 1], ["Blanco", "white.jpg", 1]]);
    expect(useCartStore.getState().addItem({ variantId: "white-m", size: "M", color: "Blanco", title: "Prenda", handle: "prenda", price: 10, image: "white.jpg", maxQuantity: 1 })).toBe(false);
    useCartStore.setState({ items: [] });
  });
});
