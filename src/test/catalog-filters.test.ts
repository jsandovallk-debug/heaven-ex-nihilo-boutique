import { describe, expect, it } from "vitest";
import type { Collection, Product } from "@/lib/catalog";
import {
  activeFilterCount,
  filterOptions,
  filterProducts,
  groupByCollection,
  parseCatalogSearch,
  sortProducts,
} from "@/lib/catalog-filters";
import { parseSiteContent, pickHeroSlides } from "@/lib/site-content";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "33333333-3333-4333-8333-333333333333";

function garment(id: string, extra: Partial<Product>): Product {
  return {
    id, handle: id, title: id, description: "", category: "", price: 10, isPublished: true,
    collectionId: null, createdAt: "2026-01-01", variants: [], images: [{ path: `${id}.jpg`, alt: "" }], ...extra,
  };
}
const collections: Collection[] = [
  { id: "c1", handle: "genesis", name: "Génesis", description: "" },
  { id: "c2", handle: "altar", name: "Altar", description: "" },
];
const products = [
  garment(A, { title: "Camiseta Adoración", category: "Camisetas", price: 20, collectionId: "c2", createdAt: "2026-03-01",
    variants: [
      { id: "a1", size: "M", color: "Negro", colorHex: "#000000", stock: 0 },
      { id: "a2", size: "M", color: "Blanco", stock: 4 },
      { id: "a3", size: "L", color: "Negro", stock: 2 },
    ] }),
  garment(B, { title: "Abrigo Éxodo", category: "Abrigos", price: 220, collectionId: "c1", createdAt: "2026-02-01",
    variants: [{ id: "b1", size: "M", stock: 0 }] }),
  garment(C, { title: "Gorra", category: "accesorios", price: 40, collectionId: "oculta", createdAt: "2026-04-01",
    variants: [{ id: "c1", size: "Única", stock: 3 }] }),
];
const ids = (list: Product[]) => list.map((p) => p.id);

describe("catalog filters", () => {
  it("shows every garment when nothing is filtered", () => {
    expect(ids(filterProducts(products, {}, collections))).toEqual([A, B, C]);
  });

  it("filters by collection, category, price and name", () => {
    expect(ids(filterProducts(products, { coleccion: "genesis" }, collections))).toEqual([B]);
    expect(ids(filterProducts(products, { coleccion: "no-existe" }, collections))).toEqual([]);
    expect(ids(filterProducts(products, { categoria: "ACCESORIOS" }, collections))).toEqual([C]);
    expect(ids(filterProducts(products, { min: 30, max: 100 }, collections))).toEqual([C]);
    expect(ids(filterProducts(products, { q: "exodo" }, collections))).toEqual([B]);
  });

  it("requires size, color and stock in one same combination", () => {
    expect(ids(filterProducts(products, { talla: "m" }, collections))).toEqual([A, B]);
    expect(ids(filterProducts(products, { talla: "M", disponibles: true }, collections))).toEqual([A]);
    // Black M is sold out, even though black L and white M have stock.
    expect(ids(filterProducts(products, { talla: "M", color: "negro", disponibles: true }, collections))).toEqual([]);
    expect(ids(filterProducts(products, { talla: "L", color: "negro", disponibles: true }, collections))).toEqual([A]);
    expect(ids(filterProducts(products, { disponibles: true }, collections))).toEqual([A, C]);
  });

  it("orders by price and by newest, and keeps the owner's order otherwise", () => {
    expect(ids(sortProducts(products, "precio-menor"))).toEqual([A, C, B]);
    expect(ids(sortProducts(products, "precio-mayor"))).toEqual([B, C, A]);
    expect(ids(sortProducts(products, "recientes"))).toEqual([C, A, B]);
    expect(ids(sortProducts(products, undefined))).toEqual([A, B, C]);
  });

  it("groups by collection in the owner's order and leaves the rest at the end", () => {
    const groups = groupByCollection(products, collections);
    expect(groups.map((g) => [g.collection?.name ?? null, ids(g.products)])).toEqual([
      ["Génesis", [B]],
      ["Altar", [A]],
      [null, [C]],
    ]);
  });

  it("offers the choices that exist in the garments", () => {
    const options = filterOptions(products);
    expect(options.categories).toEqual(["Abrigos", "accesorios", "Camisetas"]);
    expect(options.sizes).toEqual(["M", "L", "Única"]);
    expect(options.colors).toEqual([{ name: "Negro", hex: "#000000" }, { name: "Blanco", hex: "" }]);
  });

  it("reads the page address safely", () => {
    expect(parseCatalogSearch({ talla: 38, disponibles: true, min: "20", max: -4, orden: "raro", q: "  " })).toEqual({
      talla: "38", disponibles: true, min: 20,
    });
    expect(parseCatalogSearch({ orden: "precio-mayor", disponibles: "no" })).toEqual({ orden: "precio-mayor" });
    expect(activeFilterCount({ talla: "M", orden: "recientes" })).toBe(1);
  });
});

describe("cover photos that take turns", () => {
  it("shows the chosen garments in order, skipping missing ones and those without photo", () => {
    const list = [...products, garment("sin-foto", { images: [] })];
    expect(ids(pickHeroSlides(list, { slides: [C, "borrada", "sin-foto", A], featuredProductId: B }))).toEqual([C, A]);
  });

  it("falls back to the featured garment when none is chosen", () => {
    expect(ids(pickHeroSlides(products, { slides: [], featuredProductId: B }))).toEqual([B]);
    expect(ids(pickHeroSlides(products, { slides: [], featuredProductId: null }))).toEqual([A]);
    expect(pickHeroSlides([], { slides: [A], featuredProductId: null })).toEqual([]);
  });

  it("keeps at most ten valid garments and a sensible speed", () => {
    const many = Array.from({ length: 12 }, (_, i) => `${i}${A.slice(1)}`);
    const site = parseSiteContent({ hero: { slides: [...many, many[0], "x", 3], slideSeconds: 0.2 } });
    expect(site.hero.slides).toEqual(many.slice(0, 10));
    expect(site.hero.slideSeconds).toBe(3);
    expect(parseSiteContent({ hero: { slideSeconds: 99 } }).hero.slideSeconds).toBe(15);
    expect(parseSiteContent({}).hero).toMatchObject({ slides: [], slideSeconds: 5 });
  });
});
