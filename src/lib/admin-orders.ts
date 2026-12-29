import { z } from "zod";

export const ORDER_STATUSES = [
  "pendiente",
  "verificado",
  "enviado",
  "entregado",
  "cancelado",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pendiente: "Pendiente",
  verificado: "Pago verificado",
  enviado: "Enviado",
  entregado: "Entregado",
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

/** Etapas por las que avanza un pedido, en orden. Cancelado queda fuera del recorrido. */
export const ORDER_STEPS = ["pendiente", "verificado", "enviado", "entregado"] as const;

export const ORDER_ADVANCE_LABELS: Partial<Record<OrderStatus, string>> = {
  verificado: "Verificar pago",
  enviado: "Marcar como enviado",
  entregado: "Marcar como entregado",
};

function stepIndex(status: OrderStatus) {
  return ORDER_STEPS.findIndex((s) => s === status);
}

/** Etapa siguiente; ninguna si el pedido ya está entregado o cancelado. */
export function nextOrderStatus(current: OrderStatus): OrderStatus | undefined {
  const i = stepIndex(current);
  return i < 0 ? undefined : ORDER_STEPS[i + 1];
}

/** Etapa anterior para corregir un error; un pedido entregado o cancelado no vuelve atrás. */
export function previousOrderStatus(current: OrderStatus): OrderStatus | undefined {
  const i = stepIndex(current);
  return i <= 0 || current === "entregado" ? undefined : ORDER_STEPS[i - 1];
}

export function canCancelOrder(current: OrderStatus) {
  return current !== "cancelado" && current !== "entregado";
}

/** Solo los pedidos cancelados se pueden eliminar definitivamente. */
export function canDeleteOrder(current: OrderStatus) {
  return current === "cancelado";
}

/** Se exige una guía guardada (no solo escrita en el formulario) antes de enviar. */
export function requiresOrderTracking(next: OrderStatus | undefined, tracking: string | null | undefined, deliveryMode = "office") {
  // An order picked up in person never gets a shipping guide.
  return next === "enviado" && deliveryMode !== "pickup" && !tracking?.trim();
}

export function canChangeOrderStatus(current: OrderStatus, next: OrderStatus) {
  if (current === next) return true;
  if (next === "cancelado") return canCancelOrder(current);
  return nextOrderStatus(current) === next || previousOrderStatus(current) === next;
}
