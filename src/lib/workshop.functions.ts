import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { placementSchema, validateDesign } from "./workshop";

export const saveWorkshopDesign = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => {
    if (!(data instanceof FormData)) throw new Error("Solicitud inválida.");
    return {
      ...placementSchema.parse({
        variantId: data.get("variantId"),
        side: data.get("side"),
        x: Number(data.get("x")),
        y: Number(data.get("y")),
        width: Number(data.get("width")),
        notes: data.get("notes"),
      }),
      file: validateDesign(data.get("file")),
    };
  })
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { data: variant, error } = await context.supabase
      .from("product_variants")
      .select(
        "id, stock, product_id, products!inner(is_published, price, customization_enabled, customization_price)",
      )
      .eq("id", data.variantId)
      .single();
    if (
      error ||
      !variant ||
      !variant.products.is_published ||
      !variant.products.customization_enabled ||
      variant.products.customization_price == null ||
      variant.stock < 1
    )
      throw new Error("Esta prenda no está disponible para personalizar.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const id = crypto.randomUUID();
    const ext =
      data.file.type === "application/pdf"
        ? "pdf"
        : data.file.type === "image/png"
          ? "png"
          : data.file.type === "image/webp"
            ? "webp"
            : "jpg";
    const path = `${context.userId}/${id}.${ext}`;
    const upload = await supabaseAdmin.storage
      .from("customization-designs")
      .upload(path, await data.file.arrayBuffer(), { contentType: data.file.type });
    if (upload.error) throw new Error("No pudimos subir el diseño. Intenta de nuevo.");
    const saved = await supabaseAdmin.from("customization_designs").insert({
      id,
      user_id: context.userId,
      product_id: variant.product_id,
      variant_id: variant.id,
      file_path: path,
      file_name: data.file.name.slice(0, 200),
      side: data.side,
      x: data.x,
      y: data.y,
      width: data.width,
      notes: data.notes,
    });
    if (saved.error) {
      await supabaseAdmin.storage.from("customization-designs").remove([path]);
      throw new Error("No pudimos guardar tu diseño.");
    }
    return {
      id,
      variantId: variant.id,
      productId: variant.product_id,
      basePrice: Number(variant.products.price),
      side: data.side,
      notes: data.notes,
      fileName: data.file.name.slice(0, 200),
      surcharge: Number(variant.products.customization_price),
    };
  });

export const getWorkshopDesigns = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ orderId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const read = await context.supabase
      .from("customization_designs")
      .select("id,file_name,side,x,y,width,notes")
      .eq("order_id", data.orderId)
      .order("id");
    if (read.error) throw new Error("No pudimos leer los diseños.");
    return read.data;
  });

export const openWorkshopDesign = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const read = await context.supabase
      .from("customization_designs")
      .select("file_path,file_name")
      .eq("id", data.id)
      .single();
    if (read.error || !read.data) throw new Error("No puedes ver este diseño.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const signed = await supabaseAdmin.storage
      .from("customization-designs")
      .createSignedUrl(read.data.file_path, 300, { download: read.data.file_name });
    if (signed.error || !signed.data) throw new Error("No pudimos abrir el diseño.");
    return { url: signed.data.signedUrl };
  });
