import { describe, expect, it } from "vitest";
import {
  methodsForDelivery,
  availablePaymentMethod,
  parsePaymentMethods,
  validatePaymentMethods,
} from "@/lib/payment-methods";
const method = {
  id: "metodo_123",
  label: "Mi pago",
  enabled: true,
  details: [{ label: "ID", value: "123" }],
  proofRequired: true,
  pickupOnly: false,
};
describe("métodos editables", () => {
  it("conserva métodos añadidos y sus nombres editados sin reponer métodos eliminados", () => {
    expect(parsePaymentMethods([method])).toEqual([method]);
    expect(parsePaymentMethods([])).toEqual([]);
  });
  it("solo ofrece métodos activos guardados", () => {
    expect(availablePaymentMethod([method], method.id)?.label).toBe("Mi pago");
    expect(availablePaymentMethod([{ ...method, enabled: false }], method.id)).toBeUndefined();
    expect(availablePaymentMethod([method], "inventado")).toBeUndefined();
  });
  it("requiere al menos un método activo y nombres válidos", () => {
    expect(validatePaymentMethods([method])).toBeNull();
    expect(validatePaymentMethods([])).not.toBeNull();
    expect(validatePaymentMethods([{ ...method, label: " " }])).not.toBeNull();
  });
  it("no habilita datos incompletos de Binance", () => {
    const binance = {
      ...method,
      id: "binance",
      label: "Binance",
      details: [{ label: "Binance Pay ID", value: "" }],
    };
    expect(validatePaymentMethods([method, { ...binance, enabled: false }])).toBeNull();
    expect(validatePaymentMethods([binance])).not.toBeNull();
  });
  it("efectivo solo se ofrece con retiro en persona y no pide comprobante", () => {
    const cash = { ...method, id: "efectivo", label: "Efectivo", proofRequired: false, pickupOnly: true };
    expect(methodsForDelivery([method, cash], "office").map((m) => m.id)).toEqual([method.id]);
    expect(methodsForDelivery([method, cash], "home").map((m) => m.id)).toEqual([method.id]);
    expect(methodsForDelivery([method, cash], "pickup").map((m) => m.id)).toEqual([method.id, "efectivo"]);
    expect(parsePaymentMethods([{ id: "viejo", enabled: true }])[0]).toMatchObject({ proofRequired: true, pickupOnly: false });
    expect(validatePaymentMethods([cash])).not.toBeNull();
  });
});
