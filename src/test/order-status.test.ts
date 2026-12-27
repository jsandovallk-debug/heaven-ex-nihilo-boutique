import { describe, expect, it } from "vitest";
import {
  canCancelOrder,
  canChangeOrderStatus,
  canDeleteOrder,
  nextOrderStatus,
  ORDER_ADVANCE_LABELS,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  previousOrderStatus,
  requiresOrderTracking,
} from "@/lib/admin-orders";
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
describe("Avance del pedido por etapas", () => {
  it("exige una guía guardada y no vacía antes de enviar", () => {
    for (const tracking of [undefined, null, "", "   ", "\t\n"])
      expect(requiresOrderTracking("enviado", tracking)).toBe(true);
    expect(requiresOrderTracking("enviado", " 123456789 ")).toBe(false);
    for (const status of ORDER_STATUSES.filter((s) => s !== "enviado"))
      expect(requiresOrderTracking(status, "")).toBe(false);
  });
  it("avanza una etapa cada vez con su botón", () => {
    expect(nextOrderStatus("pendiente")).toBe("verificado");
    expect(nextOrderStatus("verificado")).toBe("enviado");
    expect(nextOrderStatus("enviado")).toBe("entregado");
    expect(ORDER_ADVANCE_LABELS.verificado).toBe("Verificar pago");
    expect(ORDER_ADVANCE_LABELS.enviado).toBe("Marcar como enviado");
    expect(ORDER_ADVANCE_LABELS.entregado).toBe("Marcar como entregado");
    expect(canChangeOrderStatus("pendiente", "enviado")).toBe(false);
  });
  it("deja los pedidos entregados y cancelados sin botón de avance", () => {
    expect(nextOrderStatus("entregado")).toBeUndefined();
    expect(nextOrderStatus("cancelado")).toBeUndefined();
  });
  it("permite volver solo a la etapa anterior", () => {
    expect(previousOrderStatus("verificado")).toBe("pendiente");
    expect(previousOrderStatus("enviado")).toBe("verificado");
    expect(previousOrderStatus("pendiente")).toBeUndefined();
    expect(previousOrderStatus("entregado")).toBeUndefined();
    expect(previousOrderStatus("cancelado")).toBeUndefined();
    expect(canChangeOrderStatus("enviado", "pendiente")).toBe(false);
  });
  it("permite cancelar antes de la entrega", () => {
    expect(canCancelOrder("pendiente")).toBe(true);
    expect(canCancelOrder("verificado")).toBe(true);
    expect(canCancelOrder("enviado")).toBe(true);
    expect(canCancelOrder("entregado")).toBe(false);
    expect(canCancelOrder("cancelado")).toBe(false);
  });
  it("permite eliminar solo pedidos cancelados", () => {
    for (const status of ORDER_STATUSES)
      expect(canDeleteOrder(status)).toBe(status === "cancelado");
  });
});
