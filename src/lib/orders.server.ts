import { notifyOwner } from "@lovable.dev/email-js";
import { buildOrder, type CatalogVariant, type RequestedLine } from "./order-total";
import { paymentMethodLabel, type PaymentMethodId } from "./payment-methods";
import { storefrontApiRequest } from "./shopify";

const VARIANTS_QUERY = `
  query Variants($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on ProductVariant {
        id
        title
        price { amount currencyCode }
        product { title }
      }
    }
  }
`;

export interface NewOrderInput {
  name: string;
  phone: string;
  email: string;
  address: string;
  method: PaymentMethodId;
  reference: string;
  items: RequestedLine[];
  proof: File;
  trap: string;
}

export type NewOrderResult =
  | { ok: true; orderId: string; total: number; currency: string }
  | { ok: false; error: string };

async function fetchCatalogVariants(ids: string[]): Promise<CatalogVariant[]> {
  const data = await storefrontApiRequest(VARIANTS_QUERY, { ids });
  const nodes = (data?.data?.nodes ?? []) as Array<{
    id?: string;
    title?: string;
    price?: { amount: string; currencyCode: string };
    product?: { title: string };
  } | null>;
  const variants: CatalogVariant[] = [];
  for (const node of nodes) {
    if (node?.id && node.price && node.product) {
      variants.push({
        id: node.id,
        title: node.title ?? "",
        productTitle: node.product.title,
        amount: node.price.amount,
        currencyCode: node.price.currencyCode,
      });
    }
  }
  return variants;
}

export async function createOrder(input: NewOrderInput): Promise<NewOrderResult> {
  let order;
  try {
    const catalog = await fetchCatalogVariants(input.items.map((i) => i.variantId));
    order = buildOrder(input.items, catalog);
  } catch (error) {
    console.error("Order pricing failed:", error);
    return { ok: false, error: "No pudimos confirmar las prendas del pedido. Revisa tu carrito e intenta de nuevo." };
  }

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const id = crypto.randomUUID();
  const extension = input.proof.name.includes(".") ? input.proof.name.split(".").pop() : undefined;
  const safeExtension = (extension ?? "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "bin";
  const proofPath = `${id}/comprobante.${safeExtension}`;

  const upload = await supabaseAdmin.storage
    .from("payment-proofs")
    .upload(proofPath, await input.proof.arrayBuffer(), { contentType: input.proof.type });
  if (upload.error) {
    console.error("Proof upload failed:", upload.error.message);
    return { ok: false, error: "No pudimos subir el comprobante. Intenta de nuevo." };
  }

  const { error } = await supabaseAdmin.from("orders").insert({
    id,
    customer_name: input.name,
    customer_phone: input.phone,
    customer_email: input.email,
    shipping_address: input.address,
    payment_method: input.method,
    payment_reference: input.reference,
    items: order.lines.map((l) => ({ ...l })),
    total_amount: order.total,
    currency: order.currency,
    proof_path: proofPath,
  });
  if (error) {
    console.error("Order insert failed:", error.message);
    return { ok: false, error: "No pudimos registrar tu pedido. Intenta de nuevo." };
  }

  if (!input.trap) {
    const signed = await supabaseAdmin.storage.from("payment-proofs").createSignedUrl(proofPath, 60 * 60 * 24 * 7);
    const itemsText = order.lines
      .map(
        (l) =>
          `- ${l.quantity} × ${l.title}${l.variantTitle && l.variantTitle !== "Default Title" ? ` (${l.variantTitle})` : ""} — ${l.unitPrice.toFixed(2)} ${order.currency}`,
      )
      .join("\n");
    await notifyOwner(
      {
        subject: "Nuevo pedido con pago local",
        text: [
          `Pedido: ${id}`,
          `Total: ${order.total.toFixed(2)} ${order.currency}`,
          `Método: ${paymentMethodLabel(input.method)}`,
          `Referencia: ${input.reference}`,
          "",
          itemsText,
          "",
          `Cliente: ${input.name}`,
          `Teléfono: ${input.phone}`,
          `Correo: ${input.email}`,
          `Dirección: ${input.address}`,
          "",
          signed.data?.signedUrl
            ? `Comprobante (enlace válido por 7 días): ${signed.data.signedUrl}`
            : `Comprobante guardado en: payment-proofs/${proofPath}`,
        ].join("\n"),
        replyTo: input.email,
      },
      { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `order-${id}` },
    );
  }

  return { ok: true, orderId: id, total: order.total, currency: order.currency };
}
