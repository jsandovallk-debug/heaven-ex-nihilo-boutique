import { personalizedPrice } from "./workshop";

export interface RequestedLine {
  variantId: string;
  quantity: number;
  designId?: string | undefined;
}

export interface CatalogVariant {
  id: string;
  title: string;
  productTitle: string;
  amount: string;
  currencyCode: string;
  /** Units left; when given, an order cannot ask for more. */
  stock?: number;
  customizationEnabled?: boolean;
  customizationPrice?: number | null;
  customizationBothPrice?: number | null;
  workshopOnly?: boolean;
}

export interface OrderLine {
  variantId: string;
  title: string;
  variantTitle: string;
  quantity: number;
  unitPrice: number;
  designId?: string | undefined;
}

export interface OrderSummary {
  lines: OrderLine[];
  total: number;
  currency: string;
}

/** Prices always come from the store catalog, never from what the browser sent. */
export function buildOrder(
  requested: RequestedLine[],
  catalog: CatalogVariant[],
  bothSideDesignIds: ReadonlySet<string> = new Set(),
): OrderSummary {
  if (requested.length === 0) throw new Error("El pedido está vacío.");
  const byId = new Map(catalog.map((v) => [v.id, v]));
  const lines: OrderLine[] = [];
  let currency: string | undefined;
  let totalCents = 0;
  const totals = new Map<string, number>();
  for (const line of requested)
    totals.set(line.variantId, (totals.get(line.variantId) ?? 0) + line.quantity);
  for (const line of requested) {
    const variant = byId.get(line.variantId);
    if (!variant) throw new Error("Una de las prendas ya no está disponible.");
    if (variant.stock !== undefined && (totals.get(line.variantId) ?? 0) > variant.stock) {
      throw new Error(
        variant.stock === 0
          ? `${variant.productTitle} (${variant.title}) está agotado.`
          : `Solo quedan ${variant.stock} de ${variant.productTitle} (${variant.title}).`,
      );
    }
    if (!line.designId && variant.workshopOnly)
      throw new Error("Esta prenda requiere un diseño del taller.");
    if (line.designId && !variant.customizationEnabled)
      throw new Error("Esta prenda no admite personalización.");
    const base = Number.parseFloat(variant.amount);
    const unitCents = Math.round(
      (line.designId
        ? personalizedPrice(
            base,
            bothSideDesignIds.has(line.designId)
              ? variant.customizationBothPrice
              : variant.customizationPrice,
          )
        : base) * 100,
    );
    if (currency && currency !== variant.currencyCode)
      throw new Error("Monedas distintas en el pedido.");
    currency = variant.currencyCode;
    totalCents += unitCents * line.quantity;
    lines.push({
      variantId: variant.id,
      title: variant.productTitle,
      variantTitle: variant.title,
      quantity: line.quantity,
      unitPrice: unitCents / 100,
      ...(line.designId ? { designId: line.designId } : {}),
    });
  }
  return { lines, total: totalCents / 100, currency: currency ?? "USD" };
}
