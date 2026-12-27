import { z } from "zod";

export const PAYMENT_METHOD_IDS = ["pago_movil", "zelle", "transferencia"] as const;
export type PaymentMethodId = (typeof PAYMENT_METHOD_IDS)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodId, string> = {
  pago_movil: "Pago Móvil",
  zelle: "Zelle",
  transferencia: "Transferencia bancaria",
};

export interface PaymentMethod {
  id: PaymentMethodId;
  label: string;
  enabled: boolean;
  details: Array<{ label: string; value: string }>;
}

const storedMethodSchema = z.object({
  id: z.enum(PAYMENT_METHOD_IDS),
  enabled: z.boolean().default(true),
  details: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
});

/** Reads the payment methods saved in store settings; always returns the three methods. */
export function parsePaymentMethods(raw: unknown): PaymentMethod[] {
  const parsed = z.array(z.unknown()).safeParse(raw);
  const stored = (parsed.success ? parsed.data : [])
    .map((entry) => storedMethodSchema.safeParse(entry))
    .flatMap((r) => (r.success ? [r.data] : []));
  return PAYMENT_METHOD_IDS.map((id) => {
    const found = stored.find((m) => m.id === id);
    return {
      id,
      label: PAYMENT_METHOD_LABELS[id],
      enabled: found?.enabled ?? false,
      details: found?.details ?? [],
    };
  });
}

export function paymentMethodLabel(id: string): string {
  return (PAYMENT_METHOD_LABELS as Record<string, string | undefined>)[id] ?? id;
}

export const MAX_PROOF_BYTES = 5 * 1024 * 1024;
export const PROOF_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
