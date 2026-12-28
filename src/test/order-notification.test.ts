import { DEFAULT_DELIVERY } from "@/lib/delivery";
import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ notify: vi.fn(), from: vi.fn(), rpc: vi.fn() }));
const settingsMock = vi.hoisted(() => ({ prefix: "HVN", subject: "Nuevo pedido {pedido} con pago local" }));
vi.mock("@lovable.dev/email-js", () => ({ notifyOwner: mocks.notify }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: mocks.from,
    rpc: mocks.rpc,
    storage: { from: () => ({ upload: async () => ({ error: null }) }) },
  },
}));
vi.mock("@/lib/catalog", () => ({
  mapSettings: () => ({
    paymentMethods: [{ id: "pago_movil", label: "Pago Móvil", enabled: true, details: [] }],
    bsRate: null,
    brandName: "Heaven Ex Nihilo",
    site: { delivery: DEFAULT_DELIVERY, orders: { prefix: settingsMock.prefix, notifySubject: settingsMock.subject } },
  }),
}));
vi.mock("@/lib/order-total", () => ({
  buildOrder: () => ({ lines: [], total: 25, currency: "USD" }),
}));
import { createOrder, type NewOrderInput } from "@/lib/orders.server";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.from.mockImplementation((table: string) => ({
    select: () => table === "store_settings"
      ? { maybeSingle: async () => ({ data: {}, error: null }) }
      : table === "product_variants"
        ? { in: async () => ({ data: [], error: null }) }
        : { eq: () => ({ single: async () => ({ data: { order_number: 42 }, error: null }) }) },
  }));
  mocks.rpc.mockResolvedValue({ error: null });
  mocks.notify.mockResolvedValue(undefined);
});

it("returns the stored number for checkout and includes HVN-0042, not the UUID, in the notification", async () => {
  const input: NewOrderInput = {
    userId: "00000000-0000-4000-8000-000000000001",
    full_name: "Cliente de prueba", identity_document: "V12345678",
    shipping_address: "Oficina de prueba", shipping_state: "Miranda",
    shipping_city: "Caracas", zoom_office: "Oficina de prueba",
    delivery_mode: "office", carrier_id: "zoom", delivery_notes: "Frente a farmacia",
    name: "Cliente de prueba", phone: "04120000000", email: "test@example.com",
    address: "Oficina de prueba", method: "pago_movil", reference: "123456",
    items: [], proof: Object.assign(new File(["test"], "proof.png", { type: "image/png" }), {
      // jsdom's File lacks the arrayBuffer method available in the server runtime.
      arrayBuffer: async () => new ArrayBuffer(4),
    }), trap: "",
  };
  const result = await createOrder(input);
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error("Expected a stored order");
  expect(result.orderNumber).toBe(42);
  expect(mocks.rpc).toHaveBeenCalledWith("place_order", { p_order: expect.objectContaining({ delivery_mode: "office", carrier_id: "zoom", delivery_notes: "Frente a farmacia" }) });
  expect(mocks.notify).toHaveBeenCalledWith(
    expect.objectContaining({
      subject: "Nuevo pedido HVN-0042 con pago local",
      text: expect.stringContaining("Pedido: HVN-0042"),
    }),
    expect.anything(),
  );
  const message = mocks.notify.mock.calls[0]?.[0] as { text: string };
  expect(message.text).not.toContain(result.orderId);
});
it("uses the order prefix and email subject saved in Ajustes", async () => {
  settingsMock.prefix = "HEX";
  settingsMock.subject = "Venta {pedido} en {marca}";
  try {
    const { createOrder: create } = await import("@/lib/orders.server");
    const base = { delivery_mode: "office" as const, carrier_id: "zoom", delivery_notes: "", userId: "00000000-0000-4000-8000-000000000001", full_name: "C", identity_document: "V1", shipping_address: "A", shipping_state: "M", shipping_city: "C", zoom_office: "O", name: "C", phone: "0412", email: "t@example.com", address: "A", method: "pago_movil", reference: "1", items: [], trap: "" };
    await create({ ...base, proof: Object.assign(new File(["t"], "p.png", { type: "image/png" }), { arrayBuffer: async () => new ArrayBuffer(4) }) });
    expect(mocks.notify).toHaveBeenCalledWith(
      expect.objectContaining({ subject: "Venta HEX-0042 en Heaven Ex Nihilo", text: expect.stringContaining("Pedido: HEX-0042") }),
      expect.anything(),
    );
  } finally {
    settingsMock.prefix = "HVN";
    settingsMock.subject = "Nuevo pedido {pedido} con pago local";
  }
});
