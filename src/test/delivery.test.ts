import { describe, expect, it } from "vitest";
import { DEFAULT_DELIVERY, deliveryAvailable, deliveryProblem, parseDelivery } from "@/lib/delivery";
import { parseOrderDelivery, profileSchema } from "@/lib/customer";
import { parseSiteContent } from "@/lib/site-content";
const profile = { full_name: "Cliente Heaven", phone: "04120000000", identity_document: "V12345678", shipping_state: "Miranda", shipping_city: "Caracas", shipping_address: "Casa frente a la farmacia", zoom_office: "", delivery_notes: "Piso 2" };
describe("Entrega configurable", () => {
  it("precarga solo las cuatro empresas confirmadas", () => {
    expect(parseSiteContent({}).delivery.carriers.map((c) => c.name)).toEqual(["ZOOM", "MRW", "Tealca", "Domesa"]);
    expect(DEFAULT_DELIVERY.carriers.filter((c) => c.trackingUrl).map((c) => c.name)).toEqual(["ZOOM"]);
  });
  it("domicilio no exige oficina, pero sí una empresa, y conserva la elegida", () => {
    expect(profileSchema.parse({ ...profile, delivery_mode: "home", carrier_id: "mrw", zoom_office: "Anterior" })).toMatchObject({ carrier_id: "mrw", zoom_office: "", delivery_notes: "Piso 2" });
    expect(profileSchema.safeParse({ ...profile, delivery_mode: "home", carrier_id: "" }).success).toBe(false);
  });
  it("domicilio solo acepta empresas habilitadas", () => {
    const settings = parseDelivery({ carriers: [DEFAULT_DELIVERY.carriers[0], { ...DEFAULT_DELIVERY.carriers[1], enabled: false }] });
    expect(deliveryAvailable(settings, { delivery_mode: "home", carrier_id: "zoom" })).toBe(true);
    expect(deliveryAvailable(settings, { delivery_mode: "home", carrier_id: "mrw" })).toBe(false);
    expect(deliveryAvailable(settings, { delivery_mode: "home", carrier_id: "tealca" })).toBe(false);
    expect(deliveryAvailable(settings, { delivery_mode: "home", carrier_id: "" })).toBe(false);
    expect(deliveryAvailable({ ...settings, homeEnabled: false }, { delivery_mode: "home", carrier_id: "zoom" })).toBe(false);
    expect(deliveryProblem(parseDelivery({ homeEnabled: true, carriers: [] }))).toMatch(/Habilita/);
  });
  it("retirar exige oficina y empresa", () => {
    expect(profileSchema.safeParse({ ...profile, delivery_mode: "office", carrier_id: "mrw" }).success).toBe(false);
    expect(profileSchema.safeParse({ ...profile, delivery_mode: "office", carrier_id: "", zoom_office: "Oficina" }).success).toBe(false);
    expect(profileSchema.parse({ ...profile, delivery_mode: "office", carrier_id: "mrw", zoom_office: "Oficina" }).carrier_id).toBe("mrw");
  });
  it("referencia es opcional pero no supera 500 caracteres", () => {
    expect(profileSchema.safeParse({ ...profile, delivery_mode: "home", carrier_id: "zoom", delivery_notes: "" }).success).toBe(true);
    expect(profileSchema.safeParse({ ...profile, delivery_mode: "home", carrier_id: "zoom", delivery_notes: "x".repeat(501) }).success).toBe(false);
  });
  it("conserva una lista vacía o renombrada sin reponer empresas eliminadas", () => {
    expect(parseDelivery({ carriers: [] }).carriers).toEqual([]);
    expect(parseDelivery({ carriers: [{ ...DEFAULT_DELIVERY.carriers[0], name: "Mi empresa" }] }).carriers[0]?.name).toBe("Mi empresa");
  });
  it("impide seleccionar empresas eliminadas o desactivadas y domicilio desactivado", () => {
    const settings = parseDelivery({ homeEnabled: false, carriers: [{ ...DEFAULT_DELIVERY.carriers[0], enabled: false }] });
    expect(deliveryAvailable(settings, { delivery_mode: "office", carrier_id: "zoom" })).toBe(false);
    expect(deliveryAvailable(settings, { delivery_mode: "office", carrier_id: "mrw" })).toBe(false);
    expect(deliveryAvailable(settings, { delivery_mode: "home", carrier_id: "" })).toBe(false);
    expect(deliveryProblem(settings)).toMatch(/Habilita/);
  });
  it("rechaza enlaces inseguros antes de guardar", () => {
    expect(deliveryProblem({ ...DEFAULT_DELIVERY, carriers: [{ ...DEFAULT_DELIVERY.carriers[0]!, trackingUrl: "javascript:alert(1)" }] })).toMatch(/https/);
    expect(parseDelivery({ carriers: [{ ...DEFAULT_DELIVERY.carriers[0], trackingUrl: "javascript:alert(1)" }] }).carriers[0]?.trackingUrl).toBe("");
  });
  it("retiro en persona se elige solo al pagar, sin empresa ni dirección", () => {
    expect(parseOrderDelivery({ full_name: "Cliente Heaven", phone: "04120000000", identity_document: "V12345678", delivery_mode: "pickup" })).toMatchObject({ delivery_mode: "pickup", carrier_id: "", shipping_address: "", zoom_office: "" });
    expect(profileSchema.safeParse({ ...profile, delivery_mode: "pickup", carrier_id: "zoom" }).success).toBe(false);
    expect(deliveryAvailable(DEFAULT_DELIVERY, { delivery_mode: "pickup", carrier_id: "" })).toBe(true);
    expect(deliveryAvailable({ ...DEFAULT_DELIVERY, pickupEnabled: false }, { delivery_mode: "pickup", carrier_id: "" })).toBe(false);
  });
});
