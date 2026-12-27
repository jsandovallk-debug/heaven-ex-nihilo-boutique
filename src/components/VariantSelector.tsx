import type { ProductVariant } from "@/lib/catalog";
import { colorKey, productColors, variantsForColor } from "@/lib/product-variants";

export function VariantSelector({ variants, color, selectedId, onColor, onVariant, compact = false }: {
  variants: ProductVariant[]; color: string; selectedId: string | null;
  onColor: (color: string) => void; onVariant: (id: string) => void; compact?: boolean;
}) {
  const colors = productColors(variants);
  const hasColors = variants.some((v) => colorKey(v.color));
  const sizes = variantsForColor(variants, color);
  return <div className={compact ? "mt-4 space-y-3" : "mt-8 space-y-5"}>
    {hasColors && <div>
      <p className="mb-2 text-xs uppercase tracking-widest text-muted-foreground">Color</p>
      <div role="group" aria-label="Color" className="flex flex-wrap gap-2">
        {colors.map((v) => {
          const key = colorKey(v.color);
          const hex = variants.find((other) => colorKey(other.color) === key && /^#[0-9a-f]{6}$/i.test(other.colorHex ?? ""))?.colorHex;
          const soldOut = variantsForColor(variants, v.color ?? "").every((other) => other.stock === 0);
          return <button key={key} type="button" aria-pressed={colorKey(color) === key} onClick={() => onColor(v.color ?? "")}
            className={`inline-flex min-h-10 items-center gap-2 border px-3 text-xs ${colorKey(color) === key ? "border-foreground bg-secondary" : "border-border"}`}>
            {hex && <span aria-hidden="true" className="size-4 shrink-0 rounded-full border border-border" style={{ backgroundColor: hex }} />}
            {v.color?.trim() || "Sin color"}{soldOut ? " · Agotado" : ""}
          </button>;
        })}
      </div>
    </div>}
    <div>
      <p className="mb-2 text-xs uppercase tracking-widest text-muted-foreground">Talla</p>
      <div role="group" aria-label="Talla" className="flex flex-wrap gap-2">
        {sizes.map((v) => <button key={v.id} type="button" aria-pressed={v.id === selectedId} disabled={v.stock === 0} onClick={() => onVariant(v.id)}
          className={`min-h-10 min-w-10 border px-3 text-sm disabled:line-through disabled:opacity-40 ${v.id === selectedId ? "border-foreground bg-primary text-primary-foreground" : "border-border"}`}>{v.size}</button>)}
      </div>
    </div>
  </div>;
}
