import { isSafeLink } from "./site-extras";
export interface ShippingCompany {
  id: string;
  name: string;
  enabled: boolean;
  officesUrl: string;
  trackingUrl: string;
  trackingLabel: string;
}
export interface DeliverySettings {
  homeEnabled: boolean;
  pickupEnabled: boolean;
  pickupLabel: string;
  pickupAdvice: string;
  officeLabel: string;
  homeLabel: string;
  notesLabel: string;
  advice: string;
  carriers: ShippingCompany[];
}
export const DEFAULT_DELIVERY: DeliverySettings = {
  homeEnabled: true,
  pickupEnabled: true,
  pickupLabel: "Retiro en persona",
  // The meeting point is the owner's to write; nothing is invented here.
  pickupAdvice: "",
  officeLabel: "Retiro en oficina / agencia",
  homeLabel: "Entrega a domicilio / dirección particular",
  notesLabel: "Punto de referencia o notas",
  advice: "La selección es manual. Confirma costo y disponibilidad con la tienda antes de pagar.",
  carriers: ["ZOOM", "MRW", "Tealca", "Domesa"].map((name) => ({
    id: name.toLowerCase(), name, enabled: true,
    officesUrl: name === "ZOOM" ? "https://zoom.red/consulta-de-oficinas-personas/" : "",
    trackingUrl: name === "ZOOM" ? "https://zoom.red/tracking-de-envios-personas/" : "",
    trackingLabel: `Rastrear envío ${name}`,
  })),
};
const bag = (v: unknown): Record<string, unknown> => v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {};
const text = (v: unknown, fallback: string, max: number) => typeof v === "string" ? v.trim().slice(0, max) : fallback;
const url = (v: unknown) => typeof v === "string" && /^https:\/\//i.test(v) && isSafeLink(v) ? v.trim().slice(0, 300) : "";
export function parseDelivery(raw: unknown): DeliverySettings {
  const v = bag(raw);
  const carriers = Array.isArray(v["carriers"]) ? v["carriers"].flatMap((entry: unknown) => {
    const c = bag(entry);
    const id = text(c["id"], "", 80), name = text(c["name"], "", 80);
    return /^[a-z0-9_-]+$/i.test(id) && name ? [{ id, name, enabled: c["enabled"] !== false, officesUrl: url(c["officesUrl"]), trackingUrl: url(c["trackingUrl"]), trackingLabel: text(c["trackingLabel"], `Rastrear envío ${name}`, 80) || `Rastrear envío ${name}` }] : [];
  }).filter((c, i, all) => all.findIndex((other) => other.id === c.id) === i) : DEFAULT_DELIVERY.carriers;
  return {
    homeEnabled: v["homeEnabled"] !== false,
    pickupEnabled: v["pickupEnabled"] !== false,
    pickupLabel: text(v["pickupLabel"], DEFAULT_DELIVERY.pickupLabel, 100) || DEFAULT_DELIVERY.pickupLabel,
    pickupAdvice: text(v["pickupAdvice"], DEFAULT_DELIVERY.pickupAdvice, 500),
    officeLabel: text(v["officeLabel"], DEFAULT_DELIVERY.officeLabel, 100) || DEFAULT_DELIVERY.officeLabel,
    homeLabel: text(v["homeLabel"], DEFAULT_DELIVERY.homeLabel, 100) || DEFAULT_DELIVERY.homeLabel,
    notesLabel: text(v["notesLabel"], DEFAULT_DELIVERY.notesLabel, 100) || DEFAULT_DELIVERY.notesLabel,
    advice: text(v["advice"], DEFAULT_DELIVERY.advice, 500), carriers,
  };
}
export function deliveryProblem(settings: DeliverySettings): string | null {
  // Both modalities ship through a company, so the list can never be left without an active one.
  if (!settings.carriers.some((c) => c.enabled)) return "Habilita al menos una empresa de envío.";
  const ids = new Set<string>();
  for (const c of settings.carriers) {
    if (!c.name.trim()) return "Escribe el nombre de cada empresa o elimínala.";
    if (ids.has(c.id)) return "Las empresas deben tener identificadores distintos.";
    ids.add(c.id);
    for (const value of [c.officesUrl, c.trackingUrl]) if (value.trim() && !url(value)) return `El enlace de ${c.name} debe empezar con https://`;
  }
  return null;
}
export function deliveryAvailable(settings: DeliverySettings, data: { delivery_mode: string; carrier_id: string }): boolean {
  // In-person pickup involves no shipping company.
  if (data.delivery_mode === "pickup") return settings.pickupEnabled;
  const modeOpen = data.delivery_mode === "home" ? settings.homeEnabled : data.delivery_mode === "office";
  return modeOpen && settings.carriers.some((c) => c.id === data.carrier_id && c.enabled);
}
export type DeliveryMode = "office" | "home" | "pickup";
export function deliveryLabel(settings: DeliverySettings, mode: string): string {
  return mode === "pickup" ? settings.pickupLabel : mode === "home" ? settings.homeLabel : settings.officeLabel;
}
