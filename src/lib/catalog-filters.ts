import type { Collection, Product, ProductVariant } from "./catalog";
import { colorKey } from "./product-variants";

/** Catalog filters as they live in the page address; a missing key means "no filter". */
export interface CatalogSearch {
  q?: string;
  coleccion?: string;
  categoria?: string;
  talla?: string;
  color?: string;
  disponibles?: boolean;
  min?: number;
  max?: number;
  orden?: string;
}

export const SORT_OPTIONS = [
  { value: "colecciones", label: "Por colección" },
  { value: "recientes", label: "Más recientes" },
  { value: "precio-menor", label: "Precio: menor a mayor" },
  { value: "precio-mayor", label: "Precio: mayor a menor" },
] as const;
export const DEFAULT_SORT = "colecciones";

const plain = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLocaleLowerCase("es");

/** Reads the address safely: unknown or empty values are dropped, never thrown. */
export function parseCatalogSearch(raw: Record<string, unknown>): CatalogSearch {
  const out: CatalogSearch = {};
  // The address turns "38" into a number, so sizes and names accept both.
  const word = (key: string) => {
    const v = raw[key];
    const s = typeof v === "string" ? v.trim() : typeof v === "number" && Number.isFinite(v) ? String(v) : "";
    return s.slice(0, 80);
  };
  const amount = (key: string) => {
    const v = raw[key];
    const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
    return Number.isFinite(n) && n >= 0 ? n : undefined;
  };
  const q = word("q");
  if (q) out.q = q;
  const coleccion = word("coleccion");
  if (coleccion) out.coleccion = coleccion;
  const categoria = word("categoria");
  if (categoria) out.categoria = categoria;
  const talla = word("talla");
  if (talla) out.talla = talla;
  const color = word("color");
  if (color) out.color = color;
  if (raw["disponibles"] === true || raw["disponibles"] === "true") out.disponibles = true;
  const min = amount("min");
  if (min !== undefined && min > 0) out.min = min;
  const max = amount("max");
  if (max !== undefined) out.max = max;
  const orden = word("orden");
  // The order the owner set as usual is dropped by the page itself, which knows it.
  if (SORT_OPTIONS.some((o) => o.value === orden)) out.orden = orden;
  return out;
}

/** How many filters narrow the list (the order does not count). */
export function activeFilterCount(search: CatalogSearch): number {
  return Object.keys(search).filter((key) => key !== "orden").length;
}

export interface FilterOptions {
  categories: string[];
  sizes: string[];
  colors: Array<{ name: string; hex: string }>;
}

/** The choices offered in each filter, taken from the garments themselves. */
export function filterOptions(products: Product[]): FilterOptions {
  const categories = new Map<string, string>();
  const sizes = new Map<string, string>();
  const colors = new Map<string, { name: string; hex: string }>();
  for (const product of products) {
    const category = product.category.trim();
    if (category && !categories.has(colorKey(category))) categories.set(colorKey(category), category);
    for (const v of product.variants) {
      const size = v.size.trim();
      if (size && !sizes.has(colorKey(size))) sizes.set(colorKey(size), size);
      const color = (v.color ?? "").trim();
      if (!color) continue;
      const known = colors.get(colorKey(color));
      if (!known) colors.set(colorKey(color), { name: color, hex: v.colorHex ?? "" });
      else if (!known.hex && v.colorHex) known.hex = v.colorHex;
    }
  }
  return {
    categories: [...categories.values()].sort((a, b) => a.localeCompare(b, "es")),
    sizes: [...sizes.values()],
    colors: [...colors.values()],
  };
}

function variantMatches(v: ProductVariant, search: CatalogSearch): boolean {
  if (search.talla && colorKey(v.size) !== colorKey(search.talla)) return false;
  if (search.color && colorKey(v.color) !== colorKey(search.color)) return false;
  if (search.disponibles && v.stock <= 0) return false;
  return true;
}

/**
 * Size, color and "only available" must hold for one same combination: asking for M in black
 * with stock never matches a garment that only has M in white or black M sold out.
 */
export function filterProducts(products: Product[], search: CatalogSearch, collections: Collection[]): Product[] {
  const collection = search.coleccion ? collections.find((c) => c.handle === search.coleccion) : undefined;
  const q = search.q ? plain(search.q) : "";
  const needsVariant = Boolean(search.talla || search.color || search.disponibles);
  return products.filter((p) => {
    if (search.coleccion && (!collection || p.collectionId !== collection.id)) return false;
    if (search.categoria && colorKey(p.category) !== colorKey(search.categoria)) return false;
    if (search.min !== undefined && p.price < search.min) return false;
    if (search.max !== undefined && p.price > search.max) return false;
    if (q && !plain(`${p.title} ${p.category}`).includes(q)) return false;
    if (needsVariant && !p.variants.some((v) => variantMatches(v, search))) return false;
    return true;
  });
}

/** "Por colección" keeps the order the owner gave the catalog. */
export function sortProducts(products: Product[], orden: string | undefined): Product[] {
  const list = [...products];
  if (orden === "precio-menor") return list.sort((a, b) => a.price - b.price);
  if (orden === "precio-mayor") return list.sort((a, b) => b.price - a.price);
  if (orden === "recientes") return list.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
  return list;
}

export interface CollectionGroup {
  collection: Collection | null;
  products: Product[];
}

/** One block per collection in the owner's order, then the garments without a visible collection. */
export function groupByCollection(products: Product[], collections: Collection[]): CollectionGroup[] {
  const groups: CollectionGroup[] = collections
    .map((collection) => ({ collection, products: products.filter((p) => p.collectionId === collection.id) }))
    .filter((group) => group.products.length > 0);
  const ids = new Set(collections.map((c) => c.id));
  const rest = products.filter((p) => !p.collectionId || !ids.has(p.collectionId));
  if (rest.length > 0) groups.push({ collection: null, products: rest });
  return groups;
}
