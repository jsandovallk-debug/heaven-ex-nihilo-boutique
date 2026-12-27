import type { ProductImage, ProductVariant } from "./catalog";

export function colorKey(color: string | undefined): string {
  return (color ?? "").trim().toLocaleLowerCase("es");
}
export function variantLabel(variant: { size: string; color?: string }): string {
  return variant.color?.trim() ? `${variant.color.trim()} · ${variant.size}` : variant.size;
}
export function productColors(variants: ProductVariant[]): ProductVariant[] {
  const seen = new Set<string>();
  return variants.filter((v) => {
    const key = colorKey(v.color);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
/** Matching photos first, then general photos; never substitute a different color. */
export function imagesForColor(images: ProductImage[], color: string): ProductImage[] {
  const key = colorKey(color);
  if (!key) return images.filter((i) => !colorKey(i.color));
  return [...images.filter((i) => colorKey(i.color) === key), ...images.filter((i) => !colorKey(i.color))];
}
export function variantsForColor(variants: ProductVariant[], color: string): ProductVariant[] {
  return variants.filter((v) => colorKey(v.color) === colorKey(color));
}
export function validateVariantOptions(variants: Array<{ size: string; color: string; colorHex: string }>): string | null {
  if (variants.some((v) => !v.size.trim())) return "Cada talla necesita un nombre.";
  const keys = variants.map((v) => JSON.stringify([colorKey(v.color), colorKey(v.size)]));
  if (new Set(keys).size !== keys.length) return "Hay combinaciones de color y talla repetidas.";
  if (variants.some((v) => v.color.length > 40 || (v.colorHex !== "" && !/^#[0-9a-f]{6}$/i.test(v.colorHex)))) return "Revisa el nombre y la muestra de cada color.";
  const swatches = new Map<string, string>();
  for (const v of variants) {
    const key = colorKey(v.color);
    if (!key || !v.colorHex) continue;
    const hex = v.colorHex.toLowerCase();
    if (swatches.has(key) && swatches.get(key) !== hex) return "Usa la misma muestra para las tallas de un mismo color.";
    swatches.set(key, hex);
  }
  return null;
}
