import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { OrderDesigns } from "@/components/OrderDesigns";
import { CustomerFields } from "@/components/CustomerFields";
import { customerOrdersOptions, customerProfileOptions } from "@/lib/customer-queries";
import {
  getCustomerProof,
  replaceCustomerProof,
  saveCustomerProfile,
} from "@/lib/customer.functions";
import { canReplaceProof, customerHead, historySchema, profileSchema } from "@/lib/customer";
import { ORDER_STATUS_LABELS, ORDER_STATUSES, parseOrderLines } from "@/lib/admin-orders";
import { formatPrice } from "@/lib/format";
import { formatOrderNumber } from "@/lib/order-number";
import { fillText, whatsappLink } from "@/lib/site-extras";
import { paymentMethodLabel, PROOF_MIME_TYPES } from "@/lib/payment-methods";
import { useSettings } from "@/hooks/useSettings";
import type { Database } from "@/integrations/supabase/types";
export const Route = createFileRoute("/_authenticated/mi-cuenta")({
  validateSearch: (s: Record<string, unknown>): { tab?: string; page?: number } => ({
    ...(typeof s["tab"] === "string" ? { tab: s["tab"] } : {}),
    ...(typeof s["page"] === "number" && Number.isFinite(s["page"])
      ? { page: Math.max(0, Math.floor(s["page"])) }
      : {}),
  }),
  loaderDeps: ({ search }) => ({ page: search.page ?? 0 }),
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(customerProfileOptions(context.user.id)),
      context.queryClient.ensureQueryData(customerOrdersOptions(context.user.id, deps.page)),
    ]);
  },
  head: () => customerHead("Mi cuenta", "Consulta tus pedidos, tu guía y tus datos de envío."),
  errorComponent: () => (
    <p role="alert" className="p-10">
      No pudimos cargar tu cuenta. Recarga la página para intentar de nuevo.
    </p>
  ),
  notFoundComponent: () => <p className="p-10">Página no encontrada.</p>,
  component: CustomerAccount,
});
const buttonClass =
  "inline-flex items-center justify-center rounded-full border border-foreground px-5 py-3 text-sm font-semibold disabled:opacity-50";
function CustomerAccount() {
  const { user } = Route.useRouteContext();
  const { tab, page = 0 } = Route.useSearch();
  const navigate = Route.useNavigate();
  const client = useQueryClient();
  const { data: profile } = useSuspenseQuery(customerProfileOptions(user.id));
  const { data: orders } = useSuspenseQuery(customerOrdersOptions(user.id, page));
  const save = useServerFn(saveCustomerProfile);
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["customer", user.id, "profile"] });
      toast.success("Datos guardados");
    },
    onError: () => toast.error("Revisa tus datos e intenta de nuevo."),
  });
  const saveData = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const result = profileSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!result.success) {
      toast.error("Completa los datos de envío.");
      return;
    }
    mutation.mutate({ data: result.data });
  };
  const signOut = async () => {
    await client.cancelQueries();
    client.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };
  return (
    <section className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-20">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">
            Tu espacio Heaven
          </p>
          <h1 className="mt-3 text-5xl sm:text-6xl">Mi cuenta</h1>
          <p className="mt-3 break-all text-sm text-muted-foreground">{user.email}</p>
        </div>
        <button onClick={() => void signOut()} className={buttonClass}>
          Cerrar sesión
        </button>
      </div>
      <nav aria-label="Secciones de Mi cuenta" className="mt-8 flex flex-wrap gap-3 border-b pb-5">
        <Link
          to="/mi-cuenta"
          className={`${buttonClass} ${tab !== "datos" ? "bg-primary text-primary-foreground" : ""}`}
        >
          Mis pedidos
        </Link>
        <Link
          to="/mi-cuenta"
          search={{ tab: "datos" }}
          className={`${buttonClass} ${tab === "datos" ? "bg-primary text-primary-foreground" : ""}`}
        >
          Datos de envío
        </Link>
      </nav>
      {tab === "datos" ? (
        <div className="mt-8 max-w-2xl">
          <h2 className="text-2xl font-bold">Datos de envío</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Solo tú puedes ver y editar estos datos. Se usarán para rellenar próximas compras.
          </p>
          <form key={profile.updated_at} onSubmit={saveData} className="mt-6 space-y-6">
            <CustomerFields profile={profile} />
            <button
              disabled={mutation.isPending}
              className={`${buttonClass} bg-primary text-primary-foreground`}
            >
              {mutation.isPending ? "Guardando…" : "Guardar datos"}
            </button>
          </form>
        </div>
      ) : (
        <div className="mt-8">
          <h2 className="text-2xl font-bold">Mis pedidos</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {orders.count} pedidos · Los pedidos anteriores sin cuenta no se vinculan
            automáticamente.
          </p>
          {orders.rows.length === 0 && (
            <div className="mt-6 rounded-2xl border p-8">
              <p>Aún no tienes pedidos en esta página.</p>
              <Link to="/catalogo" className={`${buttonClass} mt-5`}>
                Explorar catálogo
              </Link>
            </div>
          )}
          <div className="mt-6 space-y-6">
            {orders.rows.map((order) => (
              <CustomerOrder key={order.id} order={order} userId={user.id} />
            ))}
          </div>
          <nav aria-label="Páginas de pedidos" className="mt-8 flex gap-3">
            {page > 0 && (
              <Link to="/mi-cuenta" search={{ page: page - 1 }} className={buttonClass}>
                Anterior
              </Link>
            )}
            {(page + 1) * 10 < orders.count && (
              <Link to="/mi-cuenta" search={{ page: page + 1 }} className={buttonClass}>
                Siguiente
              </Link>
            )}
          </nav>
        </div>
      )}
    </section>
  );
}
function CustomerOrder({
  order,
  userId,
}: {
  order: Database["public"]["Tables"]["orders"]["Row"];
  userId: string;
}) {
  const client = useQueryClient();
  const { whatsappNumber, site } = useSettings();
  const orderNumber = formatOrderNumber(order.order_number, site.orders.prefix);
  const [proofUrl, setProofUrl] = useState("");
  const open = useServerFn(getCustomerProof);
  const replace = useServerFn(replaceCustomerProof);
  const view = useMutation({
    mutationFn: open,
    onSuccess: (data) => setProofUrl(data.url),
    onError: () => toast.error("No pudimos abrir el comprobante."),
  });
  const update = useMutation({
    mutationFn: replace,
    onSuccess: async () => {
      setProofUrl("");
      await client.invalidateQueries({ queryKey: ["customer", userId, "orders"] });
      await client.invalidateQueries({ queryKey: ["admin", "orders"] });
      toast.success("Comprobante actualizado");
    },
    onError: (error) => toast.error(error.message),
  });
  const history = historySchema.safeParse(order.status_history);
  const current = ORDER_STATUSES.find((s) => s === order.status) ?? "pendiente";
  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    data.set("id", order.id);
    update.mutate({ data });
  };
  return (
    <article className="rounded-2xl border border-border p-5 sm:p-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
        <div className="min-w-0">
          <h3 className="text-base font-bold">Pedido {orderNumber}</h3>
          <p className="mt-2 text-xs text-muted-foreground">
            {new Date(order.created_at).toLocaleString("es-VE")}
          </p>
        </div>
        <span className="self-start rounded-full bg-secondary px-4 py-2 text-sm font-semibold">
          {ORDER_STATUS_LABELS[current]}
        </span>
      </div>
      <ol aria-label="Historial del pedido" className="my-6 flex flex-wrap gap-3">
        {history.success &&
          history.data.map((item, i) => (
            <li key={i} className="rounded-xl border p-3 text-sm">
              <p className="font-semibold">
                {ORDER_STATUS_LABELS[ORDER_STATUSES.find((s) => s === item.status) ?? "pendiente"]}
              </p>
              <time dateTime={item.at} className="text-xs text-muted-foreground">
                {new Date(item.at).toLocaleString("es-VE")}
              </time>
            </li>
          ))}
      </ol>
      <div className="grid gap-6 text-sm md:grid-cols-2">
        <div>
          <h4 className="font-bold">Prendas y pago</h4>
          {parseOrderLines(order.items).map((line, i) => (
            <p key={i} className="mt-2">
              {line.quantity} × {line.title} · {line.variantTitle} · {formatPrice(line.unitPrice)}
            </p>
          ))}
          <p className="mt-3 font-bold">
            Total: {formatPrice(Number(order.total_amount), order.currency)}
          </p>
          <p className="mt-2">
            {order.payment_method_label || paymentMethodLabel(order.payment_method)}
            {order.proof_path ? ` · Ref. ${order.payment_reference}` : " · Pagas al recibir tu pedido"}
          </p>
        </div>
        <div>
          <h4 className="font-bold">{order.delivery_mode === "pickup" ? site.delivery.pickupLabel : order.delivery_mode === "home" ? [site.delivery.homeLabel, order.carrier_name].filter(Boolean).join(" · ") : `Envío ${order.carrier_name}`}</h4>
          {order.delivery_mode === "pickup" && <p className="mt-2 whitespace-pre-line">{site.delivery.pickupAdvice || "Coordinaremos contigo el lugar y la hora de entrega."}</p>}
          {order.delivery_mode !== "pickup" && <p className="mt-2">
            {order.shipping_state} · {order.shipping_city}
          </p>}
          {order.delivery_mode === "office" && <p className="mt-2">Oficina: {order.zoom_office || "No indicada"}</p>}
          {order.delivery_notes && <p className="mt-2 whitespace-pre-line">{site.delivery.notesLabel}: {order.delivery_notes}</p>}
          {order.delivery_mode !== "pickup" && <p className="mt-2 whitespace-pre-line">{order.shipping_address}</p>}
          {order.delivery_mode !== "pickup" && <p className="mt-3 font-semibold">
            {order.tracking_number
              ? `Guía${order.carrier_name ? ` ${order.carrier_name}` : ""}: ${order.tracking_number}`
              : "Guía pendiente de asignación"}
          </p>}
          {order.tracking_number?.trim() && order.carrier_tracking_url && (
            <a
              href={order.carrier_tracking_url}
              target="_blank"
              rel="noopener noreferrer"
              className={`${buttonClass} mt-3`}
            >
              {order.carrier_tracking_label} ↗
            </a>
          )}
        </div>
      </div>
      {parseOrderLines(order.items).some((l) => l.designId) && <OrderDesigns orderId={order.id} />}
      <div className="mt-6 flex flex-wrap gap-3">
        {order.proof_path && (
          <button
            className={buttonClass}
            disabled={view.isPending}
            onClick={() => view.mutate({ data: { id: order.id } })}
          >
            {view.isPending ? "Preparando…" : "Ver comprobante"}
          </button>
        )}
        {proofUrl && (
          <a href={proofUrl} target="_blank" rel="noopener noreferrer" className={buttonClass}>
            Abrir comprobante (5 min) ↗
          </a>
        )}
        {whatsappNumber && (
          <a
            className={buttonClass}
            href={whatsappLink(whatsappNumber, fillText(site.whatsapp.orderMessage, { pedido: orderNumber }))}
            target="_blank"
            rel="noopener noreferrer"
          >
            Consultar pedido por WhatsApp ↗
          </a>
        )}
      </div>
      {canReplaceProof(order.status) && order.proof_path && (
        <details className="mt-6 rounded-xl bg-secondary p-4">
          <summary className="cursor-pointer text-sm font-semibold">Reenviar comprobante</summary>
          <p className="mt-3 text-xs text-muted-foreground">
            Reemplaza el archivo si te equivocaste. Solo disponible mientras el pago está pendiente.
          </p>
          <form onSubmit={send} className="mt-4 grid gap-4">
            <label className="text-sm">
              Número de referencia
              <input
                name="reference"
                defaultValue={order.payment_reference}
                required
                minLength={3}
                maxLength={60}
                className="mt-2 block w-full rounded-lg border bg-background px-3 py-2"
              />
            </label>
            <label className="text-sm">
              Nuevo comprobante (máx. 5 MB)
              <input
                name="proof"
                type="file"
                accept={PROOF_MIME_TYPES.join(",")}
                required
                className="mt-2 block w-full text-sm"
              />
            </label>
            <button disabled={update.isPending} className={`${buttonClass} justify-self-start`}>
              {update.isPending ? "Enviando…" : "Actualizar comprobante"}
            </button>
          </form>
        </details>
      )}
    </article>
  );
}
