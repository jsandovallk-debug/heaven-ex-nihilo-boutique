import { z } from "zod";

export const ORDER_STATUSES = ["pendiente", "verificado", "enviado", "cancelado"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pendiente: "Pendiente",
  verificado: "Pago verificado",
  enviado: "Enviado",
  cancelado: "Cancelado",
};

const lineSchema = z.object({
  title: z.string(),
  variantTitle: z.string().default(""),
  quantity: z.number(),
  unitPrice: z.number(),
  designId: z.string().optional(),
});
export type StoredOrderLine = z.infer<typeof lineSchema>;

export function parseOrderLines(raw: unknown): StoredOrderLine[] {
  const parsed = z.array(lineSchema).safeParse(raw);
  return parsed.success ? parsed.data : [];
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
