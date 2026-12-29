import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import {
  canCancelOrder,
  canDeleteOrder,
  nextOrderStatus,
  ORDER_ADVANCE_LABELS,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  ORDER_STEPS,
  parseOrderLines,
  previousOrderStatus,
  requiresOrderTracking,
  type OrderStatus,
} from "@/lib/admin-orders";
import { deleteCancelledOrder } from "@/lib/admin-orders.functions";
import { OrderDesigns } from "@/components/OrderDesigns";
import { formatPrice } from "@/lib/format";
import { paymentMethodLabel } from "@/lib/payment-methods";
import { deliveryLabel } from "@/lib/delivery";
import { customerHead } from "@/lib/customer";
import { formatOrderNumber } from "@/lib/order-number";
import { useSettings } from "@/hooks/useSettings";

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
  const { orders: { prefix }, delivery } = useSettings().site;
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
    onError: (error) => toast.error(
      error.message.includes("TRACKING_REQUIRED")
        ? "Agrega y guarda el número de guía antes de marcar el pedido como enviado."
        : "No se pudo actualizar el pedido.",
    ),
  });

  const removeOrder = useServerFn(deleteCancelledOrder);
  const remove = useMutation({
    mutationFn: (id: string) => removeOrder({ data: { id } }),
    onSuccess: async () => {
      toast.success("Pedido eliminado");
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      await queryClient.invalidateQueries({ queryKey: ["customer"] });
    },
    onError: (error) => toast.error(error.message),
  });
  const [confirm, setConfirm] = useState<{ id: string; action: "cancelar" | "eliminar" } | null>(
    null,
  );
  const busy = setStatus.isPending || remove.isPending;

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
                    <span>{formatOrderNumber(order.order_number, prefix)}</span>
                  </p>
                  <p className="mt-1 text-lg">{order.customer_name}</p>
                </div>
                {current === "cancelado" && (
                  <span className="shrink-0 self-start border border-border px-3 py-1.5 text-xs uppercase tracking-[0.15em] text-muted-foreground">
                    Cancelado
                  </span>
                )}
              </div>

              <OrderProgress
                current={current}
                tracking={order.tracking_number}
                deliveryMode={order.delivery_mode}
                busy={busy}
                onMove={(next) => setStatus.mutate({ id: order.id, status: next })}
                onCancel={() => setConfirm({ id: order.id, action: "cancelar" })}
                onDelete={() => setConfirm({ id: order.id, action: "eliminar" })}
              />

              <div className="mt-5 grid gap-6 text-sm md:grid-cols-3">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                    Cliente
                  </p>
                  <p>{order.customer_phone}</p>
                  <p className="break-words">{order.customer_email}</p>
                  <p>Cédula/RIF: {order.identity_document || "No indicada"}</p>
                  {order.delivery_mode !== "pickup" && (
                    <p>
                      {order.shipping_state} · {order.shipping_city}
                    </p>
                  )}
                  <p>Entrega: {[deliveryLabel(delivery, order.delivery_mode), order.carrier_name].filter(Boolean).join(" · ")}</p>
                  {order.delivery_mode === "office" && <p>Oficina: {order.zoom_office || "No indicada"}</p>}
                  {order.delivery_notes && <p className="whitespace-pre-line">{delivery.notesLabel}: {order.delivery_notes}</p>}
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
                  {order.proof_path ? (
                    <>
                      <p className="break-words">Ref. {order.payment_reference}</p>
                      <button
                        type="button"
                        onClick={() => void openProof(order.proof_path)}
                        className="underline underline-offset-4 hover:text-muted-foreground"
                      >
                        Ver comprobante
                      </button>
                    </>
                  ) : (
                    <p className="text-muted-foreground">Sin comprobante: se cobra al entregar.</p>
                  )}
                </div>
              </div>
              {lines.some((l) => l.designId) && <OrderDesigns orderId={order.id} />}
              {order.delivery_mode !== "pickup" && (
                <TrackingEditor id={order.id} tracking={order.tracking_number} carrier={order.carrier_name} />
              )}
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

      <AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent className="rounded-none">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm?.action === "eliminar" ? "¿Eliminar este pedido?" : "¿Cancelar este pedido?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.action === "eliminar"
                ? "Se borra para siempre junto con su comprobante y sus diseños personalizados. Deja de aparecer en el historial del cliente y no se puede recuperar."
                : "Las prendas vuelven al inventario y el pedido no se puede reabrir."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-none">Volver</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-none"
              onClick={() => {
                if (!confirm) return;
                if (confirm.action === "eliminar") remove.mutate(confirm.id);
                else setStatus.mutate({ id: confirm.id, status: "cancelado" });
              }}
            >
              {confirm?.action === "eliminar" ? "Eliminar pedido" : "Cancelar pedido"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function OrderProgress({
  current,
  tracking,
  deliveryMode,
  busy,
  onMove,
  onCancel,
  onDelete,
}: {
  current: OrderStatus;
  tracking: string;
  deliveryMode: string;
  busy: boolean;
  onMove: (next: OrderStatus) => void;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const next = nextOrderStatus(current);
  const missingTracking = requiresOrderTracking(next, tracking, deliveryMode);
  const previous = previousOrderStatus(current);
  const advanceLabel = next ? ORDER_ADVANCE_LABELS[next] : undefined;
  const reached = ORDER_STEPS.findIndex((s) => s === current);
  const quiet =
    "text-xs underline underline-offset-4 hover:text-muted-foreground disabled:opacity-50";
  return (
    <div className="mt-5 border-y border-border py-4">
      {current !== "cancelado" && (
        <ol aria-label="Progreso del pedido" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {ORDER_STEPS.map((step, i) => (
            <li
              key={step}
              aria-current={step === current ? "step" : undefined}
              className={`border-t-2 pt-2 text-xs uppercase tracking-[0.15em] ${
                i <= reached
                  ? "border-foreground text-foreground"
                  : "border-border text-muted-foreground"
              } ${step === current ? "font-semibold" : ""}`}
            >
              {i + 1}. {ORDER_STATUS_LABELS[step]}
            </li>
          ))}
        </ol>
      )}
      <div
        className={`flex flex-wrap items-center gap-x-5 gap-y-3 ${current === "cancelado" ? "" : "mt-4"}`}
      >
        {next && advanceLabel && (
          <button
            type="button"
            disabled={busy || missingTracking}
            onClick={() => onMove(next)}
            className="bg-foreground px-5 py-3 text-xs uppercase tracking-[0.2em] text-background hover:opacity-80 disabled:opacity-50"
          >
            {advanceLabel}
          </button>
        )}
        {missingTracking && (
          <p className="text-sm text-muted-foreground">
            Agrega y guarda el número de guía antes de marcar el pedido como enviado.
          </p>
        )}
        {current === "entregado" && (
          <p className="text-sm text-muted-foreground">Pedido entregado y cerrado.</p>
        )}
        {current === "cancelado" && (
          <p className="text-sm text-muted-foreground">
            Pedido cancelado; sus prendas volvieron al inventario.
          </p>
        )}
        {previous && (
          <button type="button" disabled={busy} onClick={() => onMove(previous)} className={quiet}>
            Volver a {ORDER_STATUS_LABELS[previous]}
          </button>
        )}
        {canCancelOrder(current) && (
          <button type="button" disabled={busy} onClick={onCancel} className={quiet}>
            Cancelar pedido
          </button>
        )}
        {canDeleteOrder(current) && (
          <button
            type="button"
            disabled={busy}
            onClick={onDelete}
            className="border border-destructive px-4 py-2 text-xs uppercase tracking-[0.2em] text-destructive hover:bg-destructive hover:text-destructive-foreground disabled:opacity-50"
          >
            Eliminar pedido
          </button>
        )}
      </div>
    </div>
  );
}

function TrackingEditor({ id, tracking, carrier }: { id: string; tracking: string; carrier: string }) {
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
        Guía {carrier}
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
