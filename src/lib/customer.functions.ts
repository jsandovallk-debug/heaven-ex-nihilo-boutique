import { mapSettings } from "./catalog";
import { deliveryAvailable } from "./delivery";
import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canReplaceProof, profileSchema, validateProof } from "./customer";
export const getCustomerProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { data, error } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .single();
    if (error) throw new Error("No pudimos cargar tus datos.");
    return data;
  });
export const saveCustomerProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => profileSchema.parse(data))
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const settings = await context.supabase.from("store_settings").select("*").maybeSingle();
    if (settings.error || !deliveryAvailable(mapSettings(settings.data).site.delivery, data)) throw new Error("Esa opción de entrega ya no está disponible. Elige otra.");
    const { error } = await context.supabase
      .from("profiles")
      .upsert({ ...data, id: context.userId, updated_at: new Date().toISOString() });
    if (error) throw new Error("No pudimos guardar tus datos.");
    return { ok: true };
  });
export const getCustomerOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ page: z.number().int().min(0) }).parse(data))
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const {
      data: rows,
      error,
      count,
    } = await context.supabase
      .from("orders")
      .select("*", { count: "exact" })
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .order("id")
      .range(data.page * 10, data.page * 10 + 9);
    if (error) throw new Error("No pudimos cargar tus pedidos.");
    return { rows, count: count ?? 0 };
  });
export const getCustomerProof = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { data: order, error } = await context.supabase
      .from("orders")
      .select("proof_path")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .single();
    if (error || !order) throw new Error("No puedes ver este comprobante.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const signed = await supabaseAdmin.storage
      .from("payment-proofs")
      .createSignedUrl(order.proof_path, 300);
    if (signed.error || !signed.data) throw new Error("No pudimos abrir el comprobante.");
    return { url: signed.data.signedUrl };
  });
export const replaceCustomerProof = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => {
    if (!(data instanceof FormData)) throw new Error("Solicitud inválida.");
    return {
      ...z
        .object({ id: z.string().uuid(), reference: z.string().trim().min(3).max(60) })
        .parse({ id: data.get("id"), reference: data.get("reference") }),
      proof: validateProof(data.get("proof")),
    };
  })
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { data: order, error } = await context.supabase
      .from("orders")
      .select("status")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .single();
    if (error || !order || !canReplaceProof(order.status))
      throw new Error("Solo puedes reenviar el comprobante de un pedido tuyo pendiente.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const ext =
      data.proof.type === "application/pdf"
        ? "pdf"
        : data.proof.type === "image/png"
          ? "png"
          : "jpg";
    const path = `${data.id}/${crypto.randomUUID()}.${ext}`;
    const upload = await supabaseAdmin.storage
      .from("payment-proofs")
      .upload(path, await data.proof.arrayBuffer(), { contentType: data.proof.type });
    if (upload.error) throw new Error("No pudimos subir el comprobante.");
    const updated = await supabaseAdmin.rpc("replace_order_proof", {
      p_order_id: data.id,
      p_user_id: context.userId,
      p_path: path,
      p_reference: data.reference,
    });
    if (updated.error) {
      await supabaseAdmin.storage.from("payment-proofs").remove([path]);
      throw new Error("El pedido ya no está pendiente. No se cambió el comprobante.");
    }
    if (updated.data) await supabaseAdmin.storage.from("payment-proofs").remove([updated.data]);
    return { ok: true };
  });
