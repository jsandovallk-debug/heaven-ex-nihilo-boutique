import { colorKey } from "./product-variants";

export interface VariantDraft {
  key: string;
  id: string | null;
  size: string;
  color: string;
  colorHex: string;
  stock: string;
}

export function draftSizes(variants: VariantDraft[]): string[] {
  const seen = new Set<string>();
  return variants.filter((v) => {
    const key = colorKey(v.size);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map((v) => v.size);
}

export function draftColors(variants: VariantDraft[]): VariantDraft[] {
  const seen = new Set<string>();
  return variants.filter((v) => {
    const key = colorKey(v.color);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Only create missing combinations, never copy another color's stock or identity. */
export function addDraftColor(variants: VariantDraft[], color: string, makeKey: () => string): VariantDraft[] {
  if (draftColors(variants).some((v) => colorKey(v.color) === colorKey(color))) return variants;
  return [...variants, ...draftSizes(variants).map((size) => ({
    key: makeKey(), id: null, size, color: color.trim(), colorHex: "", stock: "0",
  }))];
}

export function addDraftSize(variants: VariantDraft[], size: string, makeKey: () => string): VariantDraft[] {
  if (!size.trim() || draftSizes(variants).some((s) => colorKey(s) === colorKey(size))) return variants;
  const colors = draftColors(variants);
  return [...variants, ...(colors.length ? colors : [{ color: "", colorHex: "" }]).map((v) => ({
    key: makeKey(), id: null, size: size.trim(), color: v.color, colorHex: v.colorHex, stock: "0",
  }))];
}

export function setDraftStock(variants: VariantDraft[], color: string, size: string, stock: string, makeKey: () => string): VariantDraft[] {
  const matches = (v: VariantDraft) => colorKey(v.color) === colorKey(color) && colorKey(v.size) === colorKey(size);
  if (variants.some(matches)) return variants.map((v) => matches(v) ? { ...v, stock } : v);
  const colorHex = variants.find((v) => colorKey(v.color) === colorKey(color))?.colorHex ?? "";
  return [...variants, { key: makeKey(), id: null, color, size, colorHex, stock }];
}