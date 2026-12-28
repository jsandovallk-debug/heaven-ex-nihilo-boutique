import { z } from "zod";

export const customerSchema = z.object({
  id: z.string(),
  email: z.string(),
  registered_at: z.string(),
  full_name: z.string(),
  phone: z.string(),
  identity_document: z.string(),
  shipping_address: z.string(),
  shipping_city: z.string(),
  shipping_state: z.string(),
  zoom_office: z.string(),
  delivery_mode: z.string().default("office"),
  carrier_id: z.string().default("zoom"),
  delivery_notes: z.string().default(""),
  order_count: z.number(),
  active_orders: z.number(),
  pending_orders: z.number(),
  purchase_count: z.number(),
  purchased_totals: z.record(z.string(), z.number()),
  last_order_at: z.string().nullable(),
  design_count: z.number(),
});
export type AdminCustomer = z.infer<typeof customerSchema>;
export const directorySchema = z.object({
  rows: z.array(customerSchema),
  total: z.number(),
  summary: z.object({
    registered: z.number(),
    with_orders: z.number(),
    active: z.number(),
    pending: z.number(),
  }),
});
export const CUSTOMER_FILTERS = [
  ["todos", "Todos"],
  ["con-pedidos", "Con pedidos"],
  ["sin-pedidos", "Sin pedidos"],
  ["activos", "Con pedidos activos"],
  ["pendientes", "Con pagos por verificar"],
] as const;
export function customerFilter(value?: string) {
  return CUSTOMER_FILTERS.find(([key]) => key === value)?.[0] ?? "todos";
}
export function customerDate(value: string | null) {
  return value
    ? new Date(value).toLocaleDateString("es-VE", { timeZone: "America/Caracas" })
    : "Sin pedidos";
}
export function customerTotals(customer: AdminCustomer) {
  return (
    Object.entries(customer.purchased_totals)
      .map(([currency, amount]) =>
        new Intl.NumberFormat("es-VE", { style: "currency", currency }).format(amount),
      )
      .join(" · ") || "Sin compras verificadas"
  );
}
export function csvCell(value: string | number) {
  const text = String(value);
  const safe = /^[\s]*[=+@\-]/.test(text) || /^[\t\r\n]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}
export function customersCsv(rows: AdminCustomer[]) {
  const headers = [
    "Nombre",
    "Correo",
    "Teléfono",
    "Fecha de registro",
    "Ciudad",
    "Estado",
    "Pedidos",
    "Pedidos activos",
    "Pagos por verificar",
    "Compras verificadas",
    "Total comprado (verificado, enviado o entregado)",
    "Último pedido",
    "Diseños del taller",
  ];
  return (
    "\uFEFF" +
    [
      headers,
      ...rows.map((c) => [
        c.full_name,
        c.email,
        c.phone,
        customerDate(c.registered_at),
        c.shipping_city,
        c.shipping_state,
        c.order_count,
        c.active_orders,
        c.pending_orders,
        c.purchase_count,
        customerTotals(c),
        customerDate(c.last_order_at),
        c.design_count,
      ]),
    ]
      .map((row) => row.map(csvCell).join(";"))
      .join("\r\n")
  );
}

// Advance by the actual response length, never the configured Data API cap.
export async function collectCustomerExport(
  readPage: (offset: number) => Promise<{ rows: AdminCustomer[]; total: number }>,
) {
  const rows: AdminCustomer[] = [];
  let total = Infinity;
  while (rows.length < total) {
    const page = await readPage(rows.length);
    total = page.total;
    if (!page.rows.length) {
      if (rows.length < total)
        throw new Error("La lista cambió durante la descarga. Inténtalo de nuevo.");
      break;
    }
    rows.push(...page.rows);
  }
  if (new Set(rows.map((row) => row.id)).size !== rows.length)
    throw new Error("La lista cambió durante la descarga. Inténtalo de nuevo.");
  return rows;
}
