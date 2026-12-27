import { describe, expect, it } from "vitest";
import { canChangeOrderStatus, ORDER_STATUSES, ORDER_STATUS_LABELS } from "@/lib/admin-orders";
import { canReplaceProof } from "@/lib/customer";
describe("Entregado", () => {
  it("permite entregar solo después de enviado", () => {
    expect(canChangeOrderStatus("enviado", "entregado")).toBe(true);
    expect(canChangeOrderStatus("pendiente", "entregado")).toBe(false);
    expect(canChangeOrderStatus("verificado", "entregado")).toBe(false);
    expect(ORDER_STATUS_LABELS.entregado).toBe("Entregado");
  });
  it("mantiene Entregado final sin cancelación ni reapertura", () => {
    for (const next of ORDER_STATUSES)
      expect(canChangeOrderStatus("entregado", next)).toBe(next === "entregado");
    expect(canReplaceProof("entregado")).toBe(false);
  });
  it("conserva cancelado final", () => {
    for (const next of ORDER_STATUSES)
      expect(canChangeOrderStatus("cancelado", next)).toBe(next === "cancelado");
  });
});
