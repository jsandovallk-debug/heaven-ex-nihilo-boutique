import { describe, expect, it } from "vitest";
import {
  collectCustomerExport,
  csvCell,
  customersCsv,
  customerSchema,
} from "@/lib/admin-customers";
const customer = customerSchema.parse({
  id: "one",
  email: "cliente@example.test",
  registered_at: "2026-12-27T08:00:00Z",
  full_name: "Heaven",
  phone: "+584120000000",
  identity_document: "private-id",
  shipping_address: "private-address",
  shipping_city: "",
  shipping_state: "",
  zoom_office: "",
  order_count: 0,
  active_orders: 0,
  pending_orders: 0,
  purchase_count: 0,
  purchased_totals: {},
  last_order_at: null,
  design_count: 0,
});
describe("Descargas de clientes", () => {
  it("descarga todas las filas aunque una página sea más corta que el límite", async () => {
    const offsets: number[] = [];
    const rows = await collectCustomerExport(async (offset) => {
      offsets.push(offset);
      return { rows: [{ ...customer, id: String(offset) }], total: 3 };
    });
    expect(rows).toHaveLength(3);
    expect(offsets).toEqual([0, 1, 2]);
  });
  it("no entrega una descarga incompleta si falla una página", async () => {
    await expect(
      collectCustomerExport(async (offset) => {
        if (offset) throw new Error("fallo");
        return { rows: [customer], total: 2 };
      }),
    ).rejects.toThrow("fallo");
  });
  it("rechaza una página vacía antes de terminar", async () => {
    await expect(collectCustomerExport(async () => ({ rows: [], total: 2 }))).rejects.toThrow(
      "La lista cambió",
    );
  });
  it("incluye contacto y compras sin exportar cédulas ni direcciones", () => {
    const csv = customersCsv([customer]);
    expect(csv).toContain("cliente@example.test");
    expect(csv).not.toContain("private-id");
    expect(csv).not.toContain("private-address");
    expect(csv.startsWith("\uFEFF")).toBe(true);
  });
  it("trata las fórmulas como texto en Excel", () => {
    expect(csvCell('=HYPERLINK("evil")')).toBe('"\'=HYPERLINK(""evil"")"');
    expect(csvCell(" +100")).toBe('"\' +100"');
    expect(csvCell('Heaven "Ex"')).toBe('"Heaven ""Ex"""');
  });
});
