import { z } from "zod";

export type PaymentMethodId = string;
export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  pago_movil: "Pago Móvil",
  binance: "Binance",
  zelle: "Zelle",
  transferencia: "Transferencia bancaria",
};
export const paymentMethodIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9_-]+$/);
export interface PaymentMethod {
  id: PaymentMethodId;
  label: string;
  enabled: boolean;
  details: Array<{ label: string; value: string }>;
  /** False for methods paid on hand-over, such as cash: no proof or reference is asked. */
  proofRequired: boolean;
  /** Offered only when the customer picks up the order in person. */
  pickupOnly: boolean;
}
const storedMethodSchema = z.object({
  id: paymentMethodIdSchema,
  label: z.string().trim().max(80).optional(),
  enabled: z.boolean().default(true),
  details: z
    .array(z.object({ label: z.string().max(100), value: z.string().max(500) }))
    .max(20)
    .default([]),
  proofRequired: z.boolean().default(true),
  pickupOnly: z.boolean().default(false),
});
export function parsePaymentMethods(raw: unknown): PaymentMethod[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  return raw.flatMap((entry) => {
    const parsed = storedMethodSchema.safeParse(entry);
    if (!parsed.success || seen.has(parsed.data.id)) return [];
    seen.add(parsed.data.id);
    return [{ ...parsed.data, label: parsed.data.label || paymentMethodLabel(parsed.data.id) }];
  });
}
export function paymentMethodLabel(id: string): string {
  return PAYMENT_METHOD_LABELS[id] ?? id;
}
export function availablePaymentMethod(methods: PaymentMethod[], id: string) {
  return methods.find((method) => method.id === id && method.enabled);
}
/** Methods a customer may choose for the delivery they picked. */
export function methodsForDelivery(methods: PaymentMethod[], mode: string): PaymentMethod[] {
  return methods.filter((m) => m.enabled && (!m.pickupOnly || mode === "pickup"));
}
export function validatePaymentMethods(methods: PaymentMethod[]): string | null {
  if (!methods.some((m) => m.enabled)) return "Deja activo al menos un método de pago.";
  if (!methods.some((m) => m.enabled && !m.pickupOnly))
    return "Deja activo al menos un método de pago que sirva para envíos.";
  if (new Set(methods.map((m) => m.id)).size !== methods.length) return "Hay métodos repetidos.";
  for (const method of methods) {
    if (!method.label.trim() || method.label.trim().length > 80)
      return "Escribe un nombre de hasta 80 caracteres para cada método.";
    if (method.enabled && method.details.some((d) => !d.label.trim() || !d.value.trim()))
      return `Completa todos los datos de ${method.label} o quita los que estén vacíos.`;
  }
  return null;
}
export const MAX_PROOF_BYTES = 5 * 1024 * 1024;
export const PROOF_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
