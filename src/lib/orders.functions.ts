import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { parseOrderDelivery } from "./customer";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createOrder } from "./orders.server";
import { MAX_PROOF_BYTES, paymentMethodIdSchema, PROOF_MIME_TYPES } from "./payment-methods";

const orderSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(30),
  email: z.string().trim().email().max(200),
  address: z.string().trim().max(500),
  method: paymentMethodIdSchema,
  // Whether a reference and proof are needed depends on the saved method, checked when the order is created.
  reference: z.string().trim().max(60),
  trap: z.string().max(200),
  items: z
    .array(
      z.object({
        variantId: z.string().uuid(),
        quantity: z.number().int().min(1).max(50),
        designId: z.string().uuid().optional(),
      }),
    )
    .min(1)
    .max(50),
});

export const submitOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => {
    if (!(data instanceof FormData)) throw new Error("Solicitud inválida.");
    const text = (key: string) => {
      const value = data.get(key);
      return typeof value === "string" ? value : "";
    };
    let items: unknown = [];
    try {
      items = JSON.parse(text("items"));
    } catch {
      throw new Error("Carrito inválido.");
    }
    const fields = orderSchema.parse({
      name: text("name"),
      phone: text("phone"),
      email: text("email"),
      address: text("address"),
      method: text("method"),
      reference: text("reference"),
      trap: text("trap"),
      items,
    });
    const shipping = parseOrderDelivery(
      Object.fromEntries(
        [
          "full_name",
          "phone",
          "identity_document",
          "shipping_address",
          "shipping_state",
          "shipping_city",
          "zoom_office",
          "delivery_mode",
          "carrier_id",
          "delivery_notes",
        ].map((key) => [key, data.has(key) ? text(key) : undefined]),
      ),
    );
    const file = data.get("proof");
    const proof = file instanceof File && file.size > 0 ? file : null;
    if (proof && proof.size > MAX_PROOF_BYTES) throw new Error("El comprobante supera los 5 MB.");
    if (proof && !PROOF_MIME_TYPES.includes(proof.type))
      throw new Error("El comprobante debe ser una imagen o un PDF.");
    return { ...fields, ...shipping, address: shipping.shipping_address, proof };
  })
  .handler(async ({ data, context }) => {
    const email = context.claims["email"];
    if (typeof email !== "string") throw new Error("Tu cuenta necesita un correo verificado.");
    return createOrder({ ...data, email, userId: context.userId });
  });
