export interface RequestedLine {
  variantId: string;
  quantity: number;
}

export interface CatalogVariant {
  id: string;
  title: string;
  productTitle: string;
  amount: string;
  currencyCode: string;
  /** Units left; when given, an order cannot ask for more. */
  stock?: number;
}

export interface OrderLine {
  variantId: string;
  title: string;
  variantTitle: string;
  quantity: number;
  unitPrice: number;
}

export interface OrderSummary {
  lines: OrderLine[];
  total: number;
  currency: string;
}

/** Prices always come from the store catalog, never from what the browser sent. */
export function buildOrder(requested: RequestedLine[], catalog: CatalogVariant[]): OrderSummary {
  if (requested.length === 0) throw new Error("El pedido está vacío.");
  const byId = new Map(catalog.map((v) => [v.id, v]));
  const lines: OrderLine[] = [];
  let currency: string | undefined;
  let totalCents = 0;
  for (const line of requested) {
    const variant = byId.get(line.variantId);
    if (!variant) throw new Error("Una de las prendas ya no está disponible.");
    if (variant.stock !== undefined && line.quantity > variant.stock) {
      throw new Error(
        variant.stock === 0
          ? `${variant.productTitle} (${variant.title}) está agotado.`
          : `Solo quedan ${variant.stock} de ${variant.productTitle} (${variant.title}).`,
      );
    }
    const unitCents = Math.round(Number.parseFloat(variant.amount) * 100);
    if (currency && currency !== variant.currencyCode) throw new Error("Monedas distintas en el pedido.");
    currency = variant.currencyCode;
    totalCents += unitCents * line.quantity;
    lines.push({
      variantId: variant.id,
      title: variant.productTitle,
      variantTitle: variant.title,
      quantity: line.quantity,
      unitPrice: unitCents / 100,
    });
  }
  return { lines, total: totalCents / 100, currency: currency ?? "USD" };
}
