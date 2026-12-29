import { deliveryAvailable, deliveryLabel, type DeliveryMode } from "./delivery";
import { sendOwnerNotice } from "./owner-notice.server";
import { formatOrderNumber } from "./order-number";
import type { Json } from "@/integrations/supabase/types";
import { variantLabel } from "./product-variants";
import { mapSettings } from "./catalog";
import { fillText } from "./site-extras";
import { CURRENCY, formatBs, toBolivares } from "./format";
import {
  buildOrder,
  type CatalogVariant,
  type OrderSummary,
  type RequestedLine,
} from "./order-total";
import { availablePaymentMethod, type PaymentMethodId } from "./payment-methods";

export interface NewOrderInput {
  userId: string;
  full_name: string;
  identity_document: string;
  shipping_address: string;
  shipping_state: string;
  shipping_city: string;
  zoom_office: string;
  delivery_mode: DeliveryMode;
  carrier_id: string;
  delivery_notes: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  method: PaymentMethodId;
  reference: string;
  items: RequestedLine[];
  proof: File | null;
  trap: string;
}

export type NewOrderResult =
  { ok: true; orderId: string; orderNumber: number | null; total: number; currency: string; paidLater?: boolean } | { ok: false; error: string };

export async function createOrder(input: NewOrderInput): Promise<NewOrderResult> {
  const id = crypto.randomUUID();
  // Filled only by bots: pretend it worked and store nothing.
  if (input.trap) return { ok: true, orderId: id, orderNumber: null, total: 0, currency: CURRENCY };

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const settingsRead = await supabaseAdmin.from("store_settings").select("*").maybeSingle();
  const settings = mapSettings(settingsRead.data);
  const method = availablePaymentMethod(settings.paymentMethods, input.method);
  if (settingsRead.error || !method) {
    return { ok: false, error: "Ese método de pago no está disponible. Elige otro." };
  }

  const pickup = input.delivery_mode === "pickup";
  if (method.pickupOnly && !pickup)
    return { ok: false, error: `${method.label} solo está disponible con ${settings.site.delivery.pickupLabel.toLowerCase()}. Elige otro método.` };
  const proof = method.proofRequired ? input.proof : null;
  if (method.proofRequired && (!proof || input.reference.trim().length < 3))
    return { ok: false, error: "Adjunta el comprobante y escribe el número de referencia." };

  if (!deliveryAvailable(settings.site.delivery, input)) return { ok: false, error: "La opción de entrega ya no está disponible. Elige otra." };

  const variantsRead = await supabaseAdmin
    .from("product_variants")
    .select(
      "id, size, color, stock, products!inner(title, price, is_published, customization_enabled, customization_price, customization_both_price, workshop_only)",
    )
    .in(
      "id",
      input.items.map((i) => i.variantId),
    );
  if (variantsRead.error) {
    console.error("Order catalog read failed:", variantsRead.error.message);
    return { ok: false, error: "No pudimos confirmar las prendas del pedido. Intenta de nuevo." };
  }
  const catalog: CatalogVariant[] = variantsRead.data
    .filter((v) => v.products.is_published)
    .map((v) => ({
      id: v.id,
      title: variantLabel(v),
      productTitle: v.products.title,
      amount: String(v.products.price),
      currencyCode: CURRENCY,
      stock: v.stock,
      customizationEnabled: v.products.customization_enabled,
      customizationPrice: v.products.customization_price,
      customizationBothPrice: v.products.customization_both_price,
      workshopOnly: v.products.workshop_only,
    }));

  const bothSideDesignIds = new Set<string>();
  const designIds = input.items.flatMap((i) => (i.designId ? [i.designId] : []));
  if (designIds.length) {
    const read = await supabaseAdmin
      .from("customization_designs")
      .select("id,variant_id,user_id,order_id,second_file_path")
      .in("id", designIds)
      .eq("user_id", input.userId)
      .is("order_id", null);
    if (
      read.error ||
      new Set(designIds).size !== designIds.length ||
      input.items.some(
        (i) =>
          i.designId &&
          !read.data?.some((d) => d.id === i.designId && d.variant_id === i.variantId),
      )
    ) {
      return { ok: false, error: "Un diseño no está disponible para tu cuenta. Vuelve al taller." };
    }
    for (const design of read.data ?? []) {
      if (design.second_file_path) bothSideDesignIds.add(design.id);
    }
  }
  let order: OrderSummary;
  try {
    order = buildOrder(input.items, catalog, bothSideDesignIds);
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Revisa tu carrito e intenta de nuevo.",
    };
  }

  const extension = proof?.name.includes(".") ? proof.name.split(".").pop() : undefined;
  const safeExtension =
    (extension ?? "bin")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 5) || "bin";
  const proofPath = proof ? `${id}/comprobante.${safeExtension}` : "";

  if (proof) {
    const upload = await supabaseAdmin.storage
      .from("payment-proofs")
      .upload(proofPath, await proof.arrayBuffer(), { contentType: proof.type });
    if (upload.error) {
      console.error("Proof upload failed:", upload.error.message);
      return { ok: false, error: "No pudimos subir el comprobante. Intenta de nuevo." };
    }
  }

  // Stores the order and takes the units out of stock in one step.
  const placed = await supabaseAdmin.rpc("place_order", {
    p_order: {
      id,
      user_id: input.userId,
      identity_document: input.identity_document,
      shipping_state: input.shipping_state,
      shipping_city: input.shipping_city,
      zoom_office: input.zoom_office,
      delivery_mode: input.delivery_mode,
      carrier_id: input.carrier_id,
      delivery_notes: input.delivery_notes,
      customer_name: input.name,
      customer_phone: input.phone,
      customer_email: input.email,
      shipping_address: input.address,
      payment_method: input.method,
      payment_reference: proof ? input.reference : "",
      items: order.lines.map((l) => ({ ...l })),
      total_amount: order.total,
      currency: order.currency,
      proof_path: proofPath,
    } as unknown as Json,
  });
  if (placed.error) {
    if (proofPath) await supabaseAdmin.storage.from("payment-proofs").remove([proofPath]);
    if (placed.error.message.includes("PAYMENT_PICKUP_ONLY") || placed.error.message.includes("PROOF_REQUIRED"))
      return { ok: false, error: "El método de pago cambió. Revísalo e intenta de nuevo." };
    if (placed.error.message.includes("DELIVERY_")) return { ok: false, error: "La opción de entrega cambió. Revisa tus datos de envío." };
    if (placed.error.message.includes("OUT_OF_STOCK")) {
      return { ok: false, error: "Una de las prendas se acaba de agotar. Revisa tu carrito." };
    }
    if (placed.error.message.includes("PRICE_CHANGED"))
      return { ok: false, error: "El precio cambió. Revisa el pedido antes de pagar de nuevo." };
    if (placed.error.message.includes("DESIGN_"))
      return { ok: false, error: "Tu diseño ya no está disponible. Vuelve al taller." };
    console.error("Order insert failed:", placed.error.message);
    return { ok: false, error: "No pudimos registrar tu pedido. Intenta de nuevo." };
  }

  const saved = await supabaseAdmin.from("orders").select("order_number").eq("id", id).single();
  const orderNumber = saved.data?.order_number ?? null;
  if (saved.error) console.error("Order number read failed:", saved.error.message);

  const shownNumber = formatOrderNumber(orderNumber, settings.site.orders.prefix);
  const itemsText = order.lines
    .map(
      (l) =>
        `- ${l.quantity} × ${l.title} (${l.variantTitle}) — ${l.unitPrice.toFixed(2)} ${order.currency}`,
    )
    .join("\n");
  const totalText =
    `${order.total.toFixed(2)} ${order.currency}` +
    (settings.bsRate ? ` (${formatBs(toBolivares(order.total, settings.bsRate))})` : "");
  try {
    await sendOwnerNotice(
      {
        subject: fillText(settings.site.orders.notifySubject, { pedido: shownNumber, marca: settings.brandName }),
        text: [
          `Pedido: ${shownNumber}`,
          `Total: ${totalText}`,
          `Método: ${method.label}`,
          ...(proof ? [`Referencia: ${input.reference}`] : ["Sin comprobante: se cobra al entregar."]),
          "",
          itemsText,
          "",
          `Cliente: ${input.name}`,
          `Teléfono: ${input.phone}`,
          `Correo: ${input.email}`,
          `Entrega: ${deliveryLabel(settings.site.delivery, input.delivery_mode)}`,
          ...(pickup ? [] : [
            `Empresa: ${settings.site.delivery.carriers.find((c) => c.id === input.carrier_id)?.name ?? ""}`,
            ...(input.delivery_mode === "office" ? [`Oficina: ${input.zoom_office}`] : []),
            `Dirección: ${input.address}`,
          ]),
          `Referencia: ${input.delivery_notes}`,
          "",
          // No file link travels by email: the proof opens only for a signed-in admin.
          proof ? "Revisa el comprobante en Administración → Pedidos." : "Revisa el pedido en Administración → Pedidos.",
        ].join("\n"),
        replyTo: input.email,
      },
      `order-${id}`,
    );
  } catch {
    console.error("Order saved but owner notification failed");
  }

  return { ok: true, orderId: id, orderNumber, total: order.total, currency: order.currency, paidLater: !proof };
}
