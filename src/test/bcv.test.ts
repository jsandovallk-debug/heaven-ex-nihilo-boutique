import { describe, expect, it } from "vitest";
import { isBcvDateEffective, mayApplyBcvDate, parseBcvRate } from "@/lib/bcv";

const page = (rate: string) => `<div id="euro"><strong>1.012,83000642</strong></div><div id="dolar"><span>USD</span><strong class="strong-tb"> ${rate}</strong></div>Fecha Valor: <span content="2026-12-28T00:00:00-04:00">Lunes</span>`;
describe("tasa oficial BCV", () => {
  it("selecciona USD, no EUR, y conserva los decimales y la fecha valor", () => {
    expect(parseBcvRate(page("949,22260000"))).toEqual({ rate: 949.2226, valueDate: "2026-12-28" });
    expect(parseBcvRate(page("1.234,56789000")).rate).toBe(1234.56789);
  });
  it("rechaza tasas ausentes, cero o no numéricas y fechas ausentes", () => {
    for (const html of [page("0,00"), page("NaN"), page("-3,5"), "Access denied", page("949,22").replace("Fecha Valor:", "Sin fecha:")]) expect(() => parseBcvRate(html)).toThrow();
  });
  it("no sustituye una tasa por otra con fecha anterior", () => {
    expect(mayApplyBcvDate("2026-12-28", "2026-12-29")).toBe(false);
    expect(mayApplyBcvDate("2026-12-28", "2026-12-28")).toBe(true);
    expect(mayApplyBcvDate("2026-12-28", null)).toBe(true);
  });
  it("no aplica una tasa antes de su fecha valor en Venezuela", () => {
    expect(isBcvDateEffective("2026-12-28", new Date("2026-12-27T05:10:00Z"))).toBe(false);
    expect(isBcvDateEffective("2026-12-28", new Date("2026-12-28T03:59:00Z"))).toBe(false);
    expect(isBcvDateEffective("2026-12-28", new Date("2026-12-28T04:00:00Z"))).toBe(true);
  });
});
