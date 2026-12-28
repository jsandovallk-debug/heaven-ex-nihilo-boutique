import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useMutation, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { adminCustomersQuery } from "@/lib/admin-customer-queries";
import {
  CUSTOMER_FILTERS,
  collectCustomerExport,
  customerDate,
  customerFilter,
  customerTotals,
  customersCsv,
  type AdminCustomer,
} from "@/lib/admin-customers";
import { getAdminCustomers, getAdminCustomerOrders } from "@/lib/admin-customers.functions";
import { ORDER_STATUS_LABELS, ORDER_STATUSES, parseOrderLines } from "@/lib/admin-orders";
import { formatPrice } from "@/lib/format";
import { formatOrderNumber } from "@/lib/order-number";
import { useSettings } from "@/hooks/useSettings";

export const Route = createFileRoute("/_authenticated/admin/clientes")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { q?: string; filtro?: string; desde?: number } => ({
    ...(typeof s["q"] === "string" && s["q"] ? { q: s["q"].slice(0, 200) } : {}),
    ...(typeof s["filtro"] === "string" ? { filtro: customerFilter(s["filtro"]) } : {}),
    ...(typeof s["desde"] === "number" && Number.isSafeInteger(s["desde"]) && s["desde"] > 0
      ? { desde: s["desde"] }
      : {}),
  }),
  loaderDeps: ({ search }) => ({
    q: search.q ?? "",
    filter: customerFilter(search.filtro),
    offset: search.desde ?? 0,
  }),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(adminCustomersQuery(deps.q, deps.filter, deps.offset)),
  pendingComponent: () => <p className="py-16 text-sm text-muted-foreground">Cargando clientes…</p>,
  errorComponent: () => <CustomersError />,
  notFoundComponent: () => <p>No se encontró esta lista de clientes.</p>,
  head: () => ({
    meta: [
      { title: "Clientes — Administración Heaven Ex Nihilo" },
      {
        name: "description",
        content: "Consulta privada de clientes, pedidos y descargas de Heaven Ex Nihilo.",
      },
      { property: "og:title", content: "Clientes — Heaven Ex Nihilo" },
      { property: "og:description", content: "Administración privada de clientes y pedidos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminCustomers,
});
const buttonClass =
  "border border-foreground px-4 py-2.5 text-xs uppercase tracking-[0.15em] hover:bg-foreground hover:text-background disabled:opacity-40 disabled:cursor-not-allowed";
function CustomersError() {
  const router = useRouter();
  return (
    <div role="alert" className="space-y-4 py-10">
      <p>No se pudieron cargar los clientes. Esta información es solo para administradores.</p>
      <button className={buttonClass} onClick={() => void router.invalidate()}>
        Reintentar
      </button>
    </div>
  );
}
function AdminCustomers() {
  const search = Route.useSearch();
  const q = search.q ?? "",
    filter = customerFilter(search.filtro),
    offset = search.desde ?? 0;
  const navigate = Route.useNavigate();
  const { data, isFetching, refetch } = useSuspenseQuery(adminCustomersQuery(q, filter, offset));
  const [selected, setSelected] = useState<AdminCustomer | null>(null);
  const readCustomers = useServerFn(getAdminCustomers);
  const download = useMutation({
    mutationFn: async (all: boolean) => {
      const rows = await collectCustomerExport((next) =>
        readCustomers({
          data: { q: all ? "" : q, filter: all ? "todos" : filter, offset: next, limit: 100 },
        }),
      );
      if (!rows.length) throw new Error("No hay clientes para descargar.");
      const url = URL.createObjectURL(
        new Blob([customersCsv(rows)], { type: "text/csv;charset=utf-8" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `heaven-clientes-${all ? "todos" : "filtrados"}-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      return rows.length;
    },
    onSuccess: (count) => toast.success(`Lista descargada: ${count} clientes.`),
    onError: (error) => toast.error(error.message),
  });
  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    void navigate({ search: { ...(value ? { q: value } : {}), filtro: filter } });
  };
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">Clientes</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Cuentas registradas, contacto e historial de tu tienda.
          </p>
        </div>
        <button onClick={() => void refetch()} disabled={isFetching} className={buttonClass}>
          Actualizar lista
        </button>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Registrados", data.summary.registered],
          ["Con pedidos", data.summary.with_orders],
          ["Con pedidos activos", data.summary.active],
          ["Con pagos por verificar", data.summary.pending],
        ].map(([label, count]) => (
          <div key={label} className="border border-border p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-3 font-display text-3xl">{count}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Resumen de toda la tienda. Activos: pendientes o verificados. El total comprado incluye solo
        pedidos verificados, enviados o entregados, separado por moneda.
      </p>
      <form key={q} onSubmit={submitSearch} className="mt-8 flex flex-wrap gap-3">
        <label className="min-w-0 flex-1 text-sm">
          Buscar clientes
          <input
            name="q"
            defaultValue={q}
            maxLength={200}
            placeholder="Nombre, correo, teléfono o ciudad"
            className="mt-2 block w-full border border-border bg-background px-3 py-3"
          />
        </label>
        <button className={`${buttonClass} self-end`}>Buscar</button>
      </form>
      <nav aria-label="Filtros de clientes" className="mt-5 flex flex-wrap gap-2">
        {CUSTOMER_FILTERS.map(([key, label]) => (
          <Link
            key={key}
            to="/admin/clientes"
            search={{ ...(q ? { q } : {}), filtro: key }}
            className={`border px-3 py-2 text-xs ${filter === key ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground"}`}
            aria-current={filter === key ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
        <Link to="/admin/clientes" className="px-3 py-2 text-xs underline underline-offset-4">
          Limpiar filtros
        </Link>
      </nav>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          {data.total} clientes encontrados
          {data.rows.length ? ` · ${offset + 1}–${offset + data.rows.length}` : ""}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            className={buttonClass}
            disabled={download.isPending || !data.summary.registered}
            onClick={() => download.mutate(true)}
          >
            Descargar todos (CSV)
          </button>
          <button
            className={buttonClass}
            disabled={download.isPending || !data.total}
            onClick={() => download.mutate(false)}
          >
            Descargar lista filtrada (CSV)
          </button>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        {download.isPending
          ? "Preparando la lista completa…"
          : "Compatible con Excel. Incluye contacto y resumen de compras; no incluye cédulas, direcciones ni comprobantes. Guarda el archivo de forma privada."}
      </p>
      {!data.rows.length && (
        <p className="py-14 text-center text-sm text-muted-foreground">
          {data.total
            ? "No hay clientes en esta página. Vuelve a la primera página."
            : "No hay clientes que coincidan con estos filtros."}
        </p>
      )}
      <ul className="mt-6 space-y-3">
        {data.rows.map((customer) => (
          <li
            key={customer.id}
            className="grid gap-4 border border-border p-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-center"
          >
            <div className="min-w-0">
              <p className="font-medium break-words">
                {customer.full_name || "Nombre no indicado"}
              </p>
              <p className="mt-1 break-words text-sm text-muted-foreground">
                {customer.email || "Correo no indicado"}
              </p>
              <p className="mt-1 text-sm">{customer.phone || "Teléfono no indicado"}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                Registro: {customerDate(customer.registered_at)}
              </p>
            </div>
            <div className="min-w-0 text-sm">
              <p>
                {customer.order_count} pedidos · {customer.pending_orders} por verificar
              </p>
              <p className="mt-1 break-words">{customerTotals(customer)}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                Último pedido: {customerDate(customer.last_order_at)}
              </p>
            </div>
            <button
              className={`${buttonClass} shrink-0`}
              onClick={() => setSelected(customer)}
              aria-label={`Ver cliente ${customer.email || customer.full_name}`}
            >
              Ver cliente
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap gap-3">
        {offset > 0 && (
          <Link
            to="/admin/clientes"
            search={{ ...search, desde: Math.max(0, offset - 25) }}
            className={buttonClass}
          >
            Anterior
          </Link>
        )}
        {offset + data.rows.length < data.total && data.rows.length > 0 && (
          <Link
            to="/admin/clientes"
            search={{ ...search, desde: offset + data.rows.length }}
            className={buttonClass}
          >
            Siguiente
          </Link>
        )}
        {offset > 0 && (
          <Link
            to="/admin/clientes"
            search={{ ...(q ? { q } : {}), filtro: filter }}
            className={buttonClass}
          >
            Primera página
          </Link>
        )}
      </div>
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent
          className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-none"
          closeLabel="Cerrar ficha"
        >
          {selected && <CustomerDetail key={selected.id} customer={selected} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
function CustomerDetail({ customer }: { customer: AdminCustomer }) {
  const { orders: { prefix }, delivery } = useSettings().site;
  const [offset, setOffset] = useState(0);
  const readOrders = useServerFn(getAdminCustomerOrders);
  const orders = useQuery({
    queryKey: ["admin", "customer-orders", customer.id, offset],
    queryFn: () => readOrders({ data: { id: customer.id, offset } }),
  });
  const phone = customer.phone.replace(/\D/g, "");
  return (
    <>
      <DialogTitle className="pr-6 font-display text-2xl break-words">
        {customer.full_name || "Ficha del cliente"}
      </DialogTitle>
      <DialogDescription className="break-words">
        {customer.email || "Correo no indicado"} · Registro: {customerDate(customer.registered_at)}
      </DialogDescription>
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        {[
          ["Teléfono", customer.phone],
          ["Cédula/RIF", customer.identity_document],
          [
            "Ciudad y estado",
            [customer.shipping_city, customer.shipping_state].filter(Boolean).join(" · "),
          ],
          ["Modalidad de entrega", customer.delivery_mode === "home" ? delivery.homeLabel : delivery.officeLabel],
          ["Empresa de envío", customer.delivery_mode === "home" ? "No aplica" : delivery.carriers.find((c) => c.id === customer.carrier_id)?.name ?? "Empresa ya no disponible"],
          ["Oficina / agencia", customer.zoom_office],
          [delivery.notesLabel, customer.delivery_notes],
          ["Dirección de envío", customer.shipping_address],
        ].map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 whitespace-pre-line break-words">{value || "No indicado"}</dd>
          </div>
        ))}
      </dl>
      {phone.length >= 10 && (
        <a
          href={`https://wa.me/${phone.startsWith("0") ? `58${phone.slice(1)}` : phone}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm underline underline-offset-4"
        >
          Contactar por WhatsApp
        </a>
      )}
      <div className="border-t border-border pt-4 text-sm">
        <p>
          {customer.order_count} pedidos · {customer.design_count} diseños del taller
        </p>
        <p className="mt-1">Total comprado: {customerTotals(customer)}</p>
      </div>
      <h2 className="font-display text-xl">Historial de pedidos</h2>
      {orders.isPending && <p className="text-sm">Cargando historial…</p>}
      {orders.isError && (
        <div role="alert">
          <p className="text-sm">No se pudo cargar el historial.</p>
          <button className={buttonClass} onClick={() => void orders.refetch()}>
            Reintentar historial
          </button>
        </div>
      )}
      {orders.data?.total === 0 && (
        <p className="text-sm text-muted-foreground">Este cliente todavía no ha hecho pedidos.</p>
      )}
      {orders.data?.rows.map((order) => {
        const status = ORDER_STATUSES.find((value) => value === order.status);
        return (
          <article key={order.id} className="border border-border p-3 text-sm">
            <p>
              {customerDate(order.created_at)} ·{" "}
              {status ? ORDER_STATUS_LABELS[status] : order.status}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{formatOrderNumber(order.order_number, prefix)}</p>
            {parseOrderLines(order.items).map((line, index) => (
              <p key={index} className="mt-2">
                {line.quantity} × {line.title}
                {line.variantTitle ? ` · ${line.variantTitle}` : ""}
              </p>
            ))}
            <p className="mt-2">{formatPrice(Number(order.total_amount), order.currency)}</p>
          </article>
        );
      })}
      <div className="flex flex-wrap gap-3">
        {offset > 0 && (
          <button className={buttonClass} onClick={() => setOffset(0)}>
            Primeros pedidos
          </button>
        )}
        {orders.data &&
          offset + orders.data.rows.length < orders.data.total &&
          orders.data.rows.length > 0 && (
            <button
              className={buttonClass}
              onClick={() => setOffset((value) => value + orders.data!.rows.length)}
            >
              Más pedidos del cliente
            </button>
          )}
      </div>
    </>
  );
}
