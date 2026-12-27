export const CURRENCY = "USD";

export function formatPrice(amount: number, currency: string = CURRENCY): string {
  try {
    return new Intl.NumberFormat("es", { style: "currency", currency }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

/** Converts a dollar amount to bolívares with the rate the owner set. */
export function toBolivares(usd: number, rate: number): number {
  return Math.round(usd * rate * 100) / 100;
}

export function formatBs(amount: number): string {
  return `Bs. ${new Intl.NumberFormat("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)}`;
}
