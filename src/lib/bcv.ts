/** BCV uses Spanish decimal notation and identifies the US dollar by #dolar. */
export function parseBcvRate(html: string): { rate: number; valueDate: string } {
  const dollar = html.match(/\bid\s*=\s*["']dolar["'][\s\S]*?<strong\b[^>]*>([\s\S]*?)<\/strong>/i);
  const amount = dollar?.[1]?.replace(/<[^>]*>/g, "").replace(/&nbsp;|&#160;|\s/g, "");
  if (!amount || !/^\d{1,3}(?:\.\d{3})*,\d+$|^\d+,\d+$/.test(amount)) {
    throw new Error("BCV: no se encontró una tasa USD válida.");
  }
  const rate = Number(amount.replace(/\./g, "").replace(",", "."));
  const valueDate = html.match(/Fecha\s+Valor\s*:[\s\S]*?\bcontent=["'](\d{4}-\d{2}-\d{2})T/i)?.[1];
  if (!Number.isFinite(rate) || rate <= 0 || !valueDate || !Number.isFinite(Date.parse(`${valueDate}T00:00:00Z`)) || new Date(`${valueDate}T00:00:00Z`).toISOString().slice(0, 10) !== valueDate) {
    throw new Error("BCV: tasa o fecha valor inválida.");
  }
  return { rate, valueDate };
}

export function mayApplyBcvDate(nextDate: string, previousDate: string | null): boolean {
  return !previousDate || nextDate >= previousDate;
}