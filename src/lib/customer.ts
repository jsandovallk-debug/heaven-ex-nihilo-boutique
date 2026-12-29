import { z } from "zod";
import { MAX_PROOF_BYTES, PROOF_MIME_TYPES } from "./payment-methods";
const person = {
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(30),
  identity_document: z.string().trim().min(4).max(30),
};
export const profileSchema = z.object({
  ...person,
  shipping_address: z.string().trim().min(5).max(500),
  shipping_state: z.string().trim().min(2).max(100),
  shipping_city: z.string().trim().min(2).max(100),
  zoom_office: z.string().trim().max(200).default(""),
  delivery_mode: z.enum(["office", "home"]).default("office"),
  carrier_id: z.string().trim().max(80).default("zoom"),
  delivery_notes: z.string().trim().max(500).default(""),
}).superRefine((data, ctx) => {
  if (!data.carrier_id) ctx.addIssue({ code: "custom", path: ["carrier_id"], message: "Elige la empresa de envío." });
  if (data.delivery_mode === "office" && data.zoom_office.length < 2) ctx.addIssue({ code: "custom", path: ["zoom_office"], message: "Indica la oficina de retiro." });
}).transform((data) => data.delivery_mode === "home" ? { ...data, zoom_office: "" } : data);
// In-person pickup exists only on an order, never on the saved profile, and carries no address or company.
const pickupSchema = z.object({ ...person, delivery_mode: z.literal("pickup"), delivery_notes: z.string().trim().max(500).default("") })
  .transform((data) => ({ ...data, shipping_address: "", shipping_state: "", shipping_city: "", zoom_office: "", carrier_id: "" }));
export function parseOrderDelivery(raw: Record<string, unknown>) {
  return raw["delivery_mode"] === "pickup" ? pickupSchema.parse(raw) : profileSchema.parse(raw);
}
export function authDestination(value: unknown): "/pagar" | "/admin" | "/mi-cuenta" | "/taller" {
  return value === "/pagar" || value === "/admin" || value === "/taller" ? value : "/mi-cuenta";
}
export function canReplaceProof(status: string) {
  return status === "pendiente";
}
export function validateProof(proof: unknown): File {
  if (!(proof instanceof File) || proof.size === 0) throw new Error("Adjunta el comprobante.");
  if (proof.size > MAX_PROOF_BYTES) throw new Error("El comprobante supera los 5 MB.");
  if (!PROOF_MIME_TYPES.includes(proof.type)) throw new Error("Usa una imagen o un PDF.");
  return proof;
}
export const historySchema = z.array(z.object({ status: z.string(), at: z.string() }));
export const customerHead = (title: string, description: string) => ({
  meta: [
    { title: `${title} — Heaven Ex Nihilo` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} — Heaven Ex Nihilo` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ],
});
