export const PAYMENT_METHOD_IDS = ["pago_movil", "zelle", "transferencia"] as const;
export type PaymentMethodId = (typeof PAYMENT_METHOD_IDS)[number];

export interface PaymentMethod {
  id: PaymentMethodId;
  label: string;
  details: Array<{ label: string; value: string }>;
}

// Datos de relleno: reemplazar por los datos reales del negocio.
export const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: "pago_movil",
    label: "Pago Móvil",
    details: [
      { label: "Banco", value: "(banco por definir)" },
      { label: "Teléfono", value: "0000-0000000" },
      { label: "Cédula / RIF", value: "V-00000000" },
    ],
  },
  {
    id: "zelle",
    label: "Zelle",
    details: [
      { label: "Correo", value: "correo@ejemplo.com" },
      { label: "Titular", value: "(titular por definir)" },
    ],
  },
  {
    id: "transferencia",
    label: "Transferencia bancaria",
    details: [
      { label: "Banco", value: "(banco por definir)" },
      { label: "Cuenta", value: "0000-0000-00-0000000000" },
      { label: "Titular", value: "(titular por definir)" },
      { label: "Cédula / RIF", value: "J-00000000-0" },
    ],
  },
];

export function paymentMethodLabel(id: string): string {
  return PAYMENT_METHODS.find((m) => m.id === id)?.label ?? id;
}

export const MAX_PROOF_BYTES = 5 * 1024 * 1024;
export const PROOF_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
