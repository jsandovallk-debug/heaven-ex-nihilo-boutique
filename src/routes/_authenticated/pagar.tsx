import { deliveryAvailable } from "@/lib/delivery";
import { methodsForDelivery } from "@/lib/payment-methods";
import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CustomerFields } from "@/components/CustomerFields";
import { customerProfileOptions } from "@/lib/customer-queries";
import { saveCustomerProfile } from "@/lib/customer.functions";
import { parseOrderDelivery, profileSchema } from "@/lib/customer";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { useQueryClient } from "@tanstack/react-query";
import { useSettings } from "@/hooks/useSettings";
import { BRAND_NAME } from "@/lib/brand";
import { formatBs, formatPrice, toBolivares } from "@/lib/format";
import { submitOrder } from "@/lib/orders.functions";
import { formatOrderNumber } from "@/lib/order-number";
import { MAX_PROOF_BYTES, PROOF_MIME_TYPES, type PaymentMethodId } from "@/lib/payment-methods";
import { cartItemKey, cartTotal, useCartStore } from "@/stores/cartStore";

export const Route = createFileRoute("/_authenticated/pagar")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(customerProfileOptions(context.user.id)),
  errorComponent: () => (
    <p role="alert" className="p-10">
      No pudimos cargar el pago. Recarga la página para intentar de nuevo.
    </p>
  ),
  notFoundComponent: () => <p className="p-10">Página no encontrada.</p>,
  head: () => ({
    meta: [
      { title: `Pagar — ${BRAND_NAME}` },
      {
        name: "description",
        content: `Completa tu pedido en ${BRAND_NAME} con los métodos de pago habilitados.`,
      },
      { property: "og:title", content: `Pagar — ${BRAND_NAME}` },
      {
        property: "og:description",
        content: "Completa tu pedido con los métodos de pago habilitados.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Pagar,
});

interface Confirmation {
  orderNumber: number | null;
  total: string;
  paidLater: boolean;
}

function Pagar() {
  const { user } = Route.useRouteContext();
  const { data: profile } = useSuspenseQuery(customerProfileOptions(user.id));
  const saveProfile = useServerFn(saveCustomerProfile);
  const items = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clearCart);
  const submit = useServerFn(submitOrder);
  const queryClient = useQueryClient();
  const settings = useSettings();
  const delivery = settings.site.delivery;
  const [deliveryMode, setDeliveryMode] = useState(
    profile.delivery_mode === "home" && delivery.homeEnabled ? "home" : "office",
  );
  const pickup = deliveryMode === "pickup";
  // Cash-style methods appear only once in-person pickup is chosen.
  const methods = methodsForDelivery(settings.paymentMethods, deliveryMode);
  const [chosenMethod, setMethod] = useState<PaymentMethodId | null>(null);
  const method = methods.find((m) => m.id === chosenMethod)?.id ?? methods[0]?.id;
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  const mutation = useMutation({
    mutationFn: async (formData: FormData) => {
      if (formData.get("save_profile") === "on" && formData.get("delivery_mode") !== "pickup")
        await saveProfile({ data: profileSchema.parse(Object.fromEntries(formData)) });
      return submit({ data: formData });
    },
    onSuccess: (result) => {
      if (result.ok) {
        setConfirmation({
          orderNumber: result.orderNumber,
          total: formatPrice(result.total, result.currency),
          paidLater: result.paidLater === true,
        });
        clearCart();
        void queryClient.invalidateQueries({ queryKey: ["catalog"] });
        void queryClient.invalidateQueries({ queryKey: ["customer", user.id] });
        window.scrollTo({ top: 0 });
      } else {
        setFormError(result.error);
      }
    },
    onError: () =>
      setFormError("No pudimos enviar tu pedido. Revisa los datos e intenta de nuevo."),
  });

  const total = cartTotal(items);
  const totalText =
    formatPrice(total) +
    (settings.bsRate ? ` (${formatBs(toBolivares(total, settings.bsRate))})` : "");
  const selectedMethod = methods.find((m) => m.id === method);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mutation.isPending || !method) return;
    setFormError(null);
    const formData = new FormData(event.currentTarget);
    let deliveryData: ReturnType<typeof parseOrderDelivery> | null = null;
    try {
      deliveryData = parseOrderDelivery(Object.fromEntries(formData));
    } catch {
      deliveryData = null;
    }
    if (!deliveryData || !deliveryAvailable(delivery, deliveryData)) {
      setFormError(
        pickup
          ? "Completa tu nombre, teléfono y cédula para el retiro en persona."
          : "Completa los datos de entrega y elige una modalidad y empresa disponibles.",
      );
      return;
    }
    if (selectedMethod?.proofRequired !== false) {
      const proof = formData.get("proof");
      if (!(proof instanceof File) || proof.size === 0) {
        setFormError("Adjunta el comprobante de pago.");
        return;
      }
      if (proof.size > MAX_PROOF_BYTES) {
        setFormError("El comprobante supera los 5 MB.");
        return;
      }
    } else {
      formData.delete("proof");
      formData.delete("reference");
    }
    formData.set("name", String(formData.get("full_name")));
    formData.set("address", String(formData.get("shipping_address") ?? ""));
    formData.set("email", user.email);
    formData.set("method", method);
    formData.set(
      "items",
      JSON.stringify(
        items.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
          ...(i.designId ? { designId: i.designId } : {}),
        })),
      ),
    );
    mutation.mutate(formData);
  };

  if (confirmation) {
    return (
      <section className="mx-auto max-w-xl px-5 py-24 text-center sm:px-8">
        <p className="text-xs uppercase tracking-[0.35em] text-muted-foreground">Pedido recibido</p>
        <h1 className="mt-5 font-display text-5xl">Gracias por tu compra</h1>
        <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
          {confirmation.paidLater
            ? `Recibimos tu pedido por ${confirmation.total}. Pagarás al retirarlo; te contactaremos para coordinar la entrega.`
            : `Recibimos tu pedido por ${confirmation.total} y tu comprobante. Vamos a verificar el pago.`}
        </p>
        <p className="mt-4 text-xs text-muted-foreground">
          Número de pedido: <span className="text-foreground">{formatOrderNumber(confirmation.orderNumber, settings.site.orders.prefix)}</span>
        </p>
        <Link
          to="/mi-cuenta"
          className="mt-6 inline-flex rounded-full border border-foreground px-6 py-3 text-sm font-semibold"
        >
          Ver mis pedidos
        </Link>
        <Link
          to="/catalogo"
          className="mt-10 inline-flex h-12 items-center justify-center bg-primary px-9 text-xs uppercase tracking-[0.25em] text-primary-foreground hover:bg-primary/85"
        >
          Seguir comprando
        </Link>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="mx-auto max-w-xl px-5 py-24 text-center sm:px-8">
        <h1 className="font-display text-5xl">Tu carrito está vacío</h1>
        <p className="mt-5 text-sm text-muted-foreground">
          Agrega prendas para continuar con el pago.
        </p>
        <Link
          to="/catalogo"
          className="mt-10 inline-flex h-12 items-center justify-center bg-primary px-9 text-xs uppercase tracking-[0.25em] text-primary-foreground hover:bg-primary/85"
        >
          Ver catálogo
        </Link>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-20">
      <h1 className="font-display text-5xl sm:text-6xl">Pagar</h1>
      <div className="mt-12 grid gap-14 lg:grid-cols-[minmax(0,1fr)_380px]">
        <form onSubmit={handleSubmit} className="space-y-12" noValidate={false}>
          <fieldset className="space-y-5">
            <legend className="mb-5 text-xs uppercase tracking-[0.25em] text-muted-foreground">
              1 · Tus datos
            </legend>
            <CustomerFields profile={profile} allowPickup onModeChange={setDeliveryMode} />
            <p className="text-sm text-muted-foreground">Correo de tu cuenta: {user.email}</p>
            {!pickup && (
              <label className="flex items-center gap-3 text-sm">
                <input type="checkbox" name="save_profile" defaultChecked /> Guardar estos datos para
                próximas compras
              </label>
            )}
            <div className="hidden" aria-hidden="true">
              <label>
                No llenar
                <input name="trap" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-5 text-xs uppercase tracking-[0.25em] text-muted-foreground">
              2 · Método de pago
            </legend>
            <RadioGroup
              value={method ?? ""}
              onValueChange={(value) => setMethod(value as PaymentMethodId)}
              className="grid gap-3 sm:grid-cols-3"
            >
              {methods.map((m) => (
                <Label
                  key={m.id}
                  htmlFor={`method-${m.id}`}
                  className={`flex cursor-pointer items-center gap-3 border px-4 py-4 text-sm font-normal transition-colors ${
                    method === m.id
                      ? "border-foreground"
                      : "border-border hover:border-foreground/50"
                  }`}
                >
                  <RadioGroupItem id={`method-${m.id}`} value={m.id} />
                  {m.label}
                </Label>
              ))}
            </RadioGroup>
            {methods.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Por ahora no hay métodos de pago disponibles. Escríbenos para completar tu compra.
              </p>
            )}
            {selectedMethod && (
              <div className="mt-5 bg-secondary p-6">
                <p className="text-sm">
                  {selectedMethod.proofRequired ? (
                    <>
                      Envía <span className="font-medium">{totalText}</span> por{" "}
                      {selectedMethod.label} a:
                    </>
                  ) : (
                    <>
                      Pagarás <span className="font-medium">{totalText}</span> con{" "}
                      {selectedMethod.label} al recibir tu pedido. No necesitas comprobante.
                    </>
                  )}
                </p>
                <dl className="mt-4 space-y-2 text-sm">
                  {selectedMethod.details.map((d) => (
                    <div key={d.label} className="grid grid-cols-[110px_minmax(0,1fr)] gap-3">
                      <dt className="text-muted-foreground">{d.label}</dt>
                      <dd className="break-words font-medium">{d.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </fieldset>

          {selectedMethod?.proofRequired !== false && (
          <fieldset className="space-y-5">
            <legend className="mb-5 text-xs uppercase tracking-[0.25em] text-muted-foreground">
              3 · Comprobante
            </legend>
            <div className="space-y-2">
              <Label htmlFor="reference">Número de referencia</Label>
              <Input id="reference" name="reference" required minLength={3} maxLength={60} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="proof">Captura o PDF del pago (máx. 5 MB)</Label>
              <Input
                id="proof"
                name="proof"
                type="file"
                required
                accept={PROOF_MIME_TYPES.join(",")}
              />
            </div>
          </fieldset>
          )}

          {formError && (
            <p role="alert" className="text-sm text-destructive">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={mutation.isPending || !method}
            className="inline-flex h-13 w-full items-center justify-center bg-primary text-xs uppercase tracking-[0.25em] text-primary-foreground transition-colors hover:bg-primary/85 disabled:opacity-50 sm:max-w-sm"
          >
            {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : "Enviar pedido"}
          </button>
        </form>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <h2 className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Tu pedido</h2>
          <ul className="mt-5 space-y-5">
            {items.map((item) => (
              <li
                key={cartItemKey(item)}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-4"
              >
                <div className="h-20 w-16 shrink-0 overflow-hidden bg-secondary">
                  {item.image && <img src={item.image} alt="" className="size-full object-cover" />}
                </div>
                <div className="min-w-0 text-sm">
                  <p className="truncate font-medium">{item.title}</p>
                  <p className="text-muted-foreground">
                    {item.color ? `${item.color} · ` : ""}Talla {item.size} · Cant. {item.quantity}
                  </p>
                  {item.designId && (
                    <p className="mt-1 break-words text-xs font-semibold">
                      Personalizada · {item.designName} ·{" "}
                      {item.designSide === "both"
                        ? "Frente + Espalda"
                        : item.designSide === "back"
                          ? "Espalda"
                          : "Frente"}
                    </p>
                  )}
                  {item.designNotes && (
                    <p className="mt-1 break-words text-xs text-muted-foreground">
                      {item.designNotes}
                    </p>
                  )}
                </div>
                <p className="shrink-0 text-sm">{formatPrice(item.price * item.quantity)}</p>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex items-center justify-between border-t pt-5">
            <span className="text-sm uppercase tracking-widest">Total</span>
            <span className="text-right text-lg">
              {formatPrice(total)}
              {settings.bsRate && (
                <span className="block text-sm text-muted-foreground">
                  {formatBs(toBolivares(total, settings.bsRate))}
                </span>
              )}
            </span>
          </div>
        </aside>
      </div>
    </section>
  );
}
