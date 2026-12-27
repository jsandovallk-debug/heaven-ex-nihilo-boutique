import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import {
  canChangeOrderStatus,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  parseOrderLines,
  type OrderStatus,
} from "@/lib/admin-orders";
import { OrderDesigns } from "@/components/OrderDesigns";
import { formatPrice } from "@/lib/format";
import { paymentMethodLabel } from "@/lib/payment-methods";
import { customerHead } from "@/lib/customer";

export const Route = createFileRoute("/_authenticated/admin/")({
  validateSearch: (s: Record<string, unknown>): { estado?: string } => {
    const estado = s["estado"];
    return typeof estado === "string" ? { estado } : {};
  },
  head: () =>
    customerHead(
      "Pedidos — Administración",
      "Gestiona pagos, envíos y entregas de Heaven Ex Nihilo.",
    ),
  component: AdminOrders,
});

const PAGE = 50;

function AdminOrders() {
  const { estado } = Route.useSearch();
  const status = ORDER_STATUSES.find((s) => s === estado);
  const [limit, setLimit] = useState(PAGE);
  const queryClient = useQueryClient();

  const orders = useQuery({
    queryKey: ["admin", "orders", status ?? "todos", limit],
    queryFn: async () => {
      let query = supabase
        .from("orders")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .order("id")
        .limit(limit);
      if (status) query = query.eq("status", status);
      const { data, error, count } = await query;
      if (error) throw error;
      return { rows: data, count: count ?? data.length };
    },
  });

  const setStatus = useMutation({
    mutationFn: async (input: { id: string; status: OrderStatus }) => {
      const { error } = await supabase.rpc("set_order_status", {
        p_order_id: input.id,
        p_status: input.status,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Pedido actualizado");
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      await queryClient.invalidateQueries({ queryKey: ["catalog"] });
      await queryClient.invalidateQueries({ queryKey: ["customer"] });
    },
    onError: (error) =>
      toast.error(
        error.message.includes("OWN_ORDER")
          ? "No puedes aprobar un pedido hecho con tu propia cuenta. Debe hacerlo otro administrador."
          : "No se pudo actualizar el pedido.",
      ),
  });

  const openProof = async (path: string) => {
    const tab = window.open("", "_blank");
    const { data, error } = await supabase.storage
      .from("payment-proofs")
      .createSignedUrl(path, 300);
    if (error || !data) {
      tab?.close();
      toast.error("No se pudo abrir el comprobante.");
      return;
    }
    if (tab) tab.location.href = data.signedUrl;
    else window.location.href = data.signedUrl;
  };

  const changeStatus = (id: string, next: OrderStatus) => {
    if (
      next === "cancelado" &&
      !window.confirm(
        "¿Cancelar este pedido? Las prendas vuelven al inventario y el pedido no se puede reabrir.",
      )
    ) {
      return;
    }
    setStatus.mutate({ id, status: next });
  };

  const filterClass = "border px-3 py-1.5 text-xs uppercase tracking-[0.15em] transition-colors";

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-4xl">Pedidos</h1>
        <p className="text-sm text-muted-foreground">
          {orders.data
            ? `${orders.data.count} ${orders.data.count === 1 ? "pedido" : "pedidos"}`
            : ""}
        </p>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link
          to="/admin"
          className={`${filterClass} ${!status ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground"}`}
        >
          Todos
        </Link>
        {ORDER_STATUSES.map((s) => (
          <Link
            key={s}
            to="/admin"
            search={{ estado: s }}
            className={`${filterClass} ${status === s ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground"}`}
          >
            {ORDER_STATUS_LABELS[s]}
          </Link>
        ))}
      </div>

      {orders.isPending && (
        <p className="py-16 text-center text-sm text-muted-foreground">Cargando pedidos…</p>
      )}
      {orders.isError && (
        <p role="alert" className="py-16 text-center text-sm text-destructive">
          No se pudieron cargar los pedidos.
        </p>
      )}
      {orders.data?.rows.length === 0 && (
        <p className="py-16 text-center text-sm text-muted-foreground">Aún no hay pedidos aquí.</p>
      )}

      <ul className="mt-8 space-y-5">
        {orders.data?.rows.map((order) => {
          const lines = parseOrderLines(order.items);
          const current = ORDER_STATUSES.find((s) => s === order.status) ?? "pendiente";
          return (
            <li key={order.id} className="border border-border p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">
                    {new Date(order.created_at).toLocaleString("es-VE", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                    {" · "}
                    <span className="break-all">{order.id}</span>
                  </p>
                  <p className="mt-1 text-lg">{order.customer_name}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <Select
                    value={current}
                    disabled={
                      current === "cancelado" || current === "entregado" || setStatus.isPending
                    }
                    onValueChange={(value) => {
                      const next = ORDER_STATUSES.find((s) => s === value);
                      if (next) changeStatus(order.id, next);
                    }}
                  >
                    <SelectTrigger className="w-44 rounded-none" aria-label="Estado del pedido">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ORDER_STATUSES.map((s) => (
                        <SelectItem key={s} value={s} disabled={!canChangeOrderStatus(current, s)}>
                          {ORDER_STATUS_LABELS[s]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="mt-5 grid gap-6 text-sm md:grid-cols-3">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                    Cliente
                  </p>
                  <p>{order.customer_phone}</p>
                  <p className="break-words">{order.customer_email}</p>
                  <p>Cédula/RIF: {order.identity_document || "No indicada"}</p>
                  <p>
                    {order.shipping_state} · {order.shipping_city}
                  </p>
                  <p>Oficina ZOOM: {order.zoom_office || "No indicada"}</p>
                  <p className="whitespace-pre-line break-words text-muted-foreground">
                    {order.shipping_address}
                  </p>
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                    Prendas
                  </p>
                  {lines.map((line, i) => (
                    <p key={i}>
                      {line.quantity} × {line.title}
                      {line.variantTitle ? ` (${line.variantTitle})` : ""}
                      {line.designId ? " · Personalizada" : ""}
                    </p>
                  ))}
                  <p className="pt-1 font-medium">
                    Total: {formatPrice(Number(order.total_amount), order.currency)}
                  </p>
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Pago</p>
                  <p>{order.payment_method_label || paymentMethodLabel(order.payment_method)}</p>
                  <p className="break-words">Ref. {order.payment_reference}</p>
                  <button
                    type="button"
                    onClick={() => void openProof(order.proof_path)}
                    className="underline underline-offset-4 hover:text-muted-foreground"
                  >
                    Ver comprobante
                  </button>
                </div>
              </div>
              {lines.some((l) => l.designId) && <OrderDesigns orderId={order.id} />}
              <TrackingEditor id={order.id} tracking={order.tracking_number} />
            </li>
          );
        })}
      </ul>

      {orders.data && orders.data.rows.length < orders.data.count && (
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => setLimit((n) => n + PAGE)}
            className="border border-foreground px-6 py-3 text-xs uppercase tracking-[0.2em] hover:bg-foreground hover:text-background"
          >
            Ver más pedidos
          </button>
        </div>
      )}
    </div>
  );
}

function TrackingEditor({ id, tracking }: { id: string; tracking: string }) {
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: async (value: string) => {
      const { error } = await supabase.rpc("set_order_tracking", {
        p_order_id: id,
        p_tracking: value,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["admin", "orders"] });
      await client.invalidateQueries({ queryKey: ["customer"] });
      toast.success("Guía guardada");
    },
    onError: () => toast.error("No se pudo guardar la guía."),
  });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    save.mutate(String(new FormData(e.currentTarget).get("tracking")));
  };
  return (
    <form
      key={tracking}
      onSubmit={submit}
      className="mt-6 flex flex-wrap items-end gap-3 border-t pt-5"
    >
      <label className="text-sm">
        Guía ZOOM
        <input
          name="tracking"
          defaultValue={tracking}
          maxLength={100}
          className="mt-2 block rounded-lg border bg-background px-3 py-2"
        />
      </label>
      <button
        disabled={save.isPending}
        className="rounded-full border border-foreground px-4 py-2 text-sm"
      >
        Guardar guía
      </button>
    </form>
  );
}
