import { DEFAULT_PRICE_STYLE, type PriceStyle } from "./site-extras";

export const CURRENCY = "USD";

// The way prices are written, chosen in Ajustes. The page frame sets it before anything else
// renders, so every price on the page follows it without passing it around.
let pageStyle: PriceStyle = DEFAULT_PRICE_STYLE;
export function setPriceStyle(style: PriceStyle): void {
  pageStyle = style;
}

export function formatPrice(amount: number, currency: string = CURRENCY, style: PriceStyle = pageStyle): string {
  const digits = style.decimals === "auto" && Number.isInteger(amount) ? 0 : 2;
  const fraction = { minimumFractionDigits: digits, maximumFractionDigits: digits };
  try {
    if (style.format === "intl")
      return new Intl.NumberFormat("es", { style: "currency", currency, ...fraction }).format(amount);
    const number = new Intl.NumberFormat("es-VE", fraction).format(amount);
    return style.format === "symbol" && currency === "USD" ? `$${number}` : `${currency} ${number}`;
  } catch {
    return `${currency} ${amount.toFixed(digits)}`;
  }
}

/** Converts a dollar amount to bolívares with the rate the owner set. */
export function toBolivares(usd: number, rate: number): number {
  return Math.round(usd * rate * 100) / 100;
}

export function formatBs(amount: number): string {
  return `Bs. ${new Intl.NumberFormat("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)}`;
}
