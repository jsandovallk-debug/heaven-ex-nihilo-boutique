import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { placementSchemaFor, validateDesign } from "./workshop";
import { parseSiteContent } from "./site-content";
import { DEFAULT_WORKSHOP_RULES, type WorkshopRules } from "./site-extras";

// The request is first checked against the widest limits the store can ever allow; the limits
// saved in Ajustes are applied inside the handler, where the settings can be read.
const WIDEST: WorkshopRules = { ...DEFAULT_WORKSHOP_RULES, sizeMin: 5, sizeMax: 90, margin: 0 };
const placementSchema = placementSchemaFor(WIDEST);

export const saveWorkshopDesign = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => {
    if (!(data instanceof FormData)) throw new Error("Solicitud inválida.");
    const second = data.has("secondFile")
      ? {
          ...placementSchema.parse({
            variantId: data.get("variantId"),
            side: data.get("side") === "front" ? "back" : "front",
            x: Number(data.get("secondX")),
            y: Number(data.get("secondY")),
            width: Number(data.get("secondWidth")),
            notes: data.get("secondNotes"),
          }),
          file: validateDesign(data.get("secondFile")),
        }
      : null;
    return {
      second,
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
    const settings = await context.supabase.from("store_settings").select("site_content").maybeSingle();
    if (settings.error) throw new Error("No pudimos comprobar tu diseño. Intenta de nuevo.");
    const rules = parseSiteContent(settings.data?.site_content).workshopRules;
    const placement = placementSchemaFor(rules);
    for (const part of data.second ? [data, data.second] : [data]) {
      validateDesign(part.file, rules);
      if (!placement.safeParse({ ...part, variantId: data.variantId }).success)
        throw new Error("La posición o el tamaño del diseño no están permitidos. Ajústalo en el taller.");
    }
    const { data: variant, error } = await context.supabase
      .from("product_variants")
      .select(
        "id, stock, product_id, products!inner(is_published, price, customization_enabled, customization_price, customization_both_price)",
      )
      .eq("id", data.variantId)
      .single();
    if (
      error ||
      !variant ||
      !variant.products.is_published ||
      !variant.products.customization_enabled ||
      variant.stock < 1
    )
      throw new Error("Esta prenda no está disponible para personalizar.");
    const surcharge = data.second
      ? variant.products.customization_both_price
      : variant.products.customization_price;
    if (surcharge == null)
      throw new Error(
        data.second
          ? "Esta prenda aún no tiene precio para ambos lados. Usa solo un lado."
          : "Esta prenda aún no tiene precio de personalización.",
      );
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const id = crypto.randomUUID();
    const uploadedPaths: string[] = [];
    const uploadFile = async (file: File, suffix: string) => {
      const ext =
        file.type === "application/pdf"
          ? "pdf"
          : file.type === "image/png"
            ? "png"
            : file.type === "image/webp"
              ? "webp"
              : "jpg";
      const path = `${context.userId}/${id}${suffix}.${ext}`;
      const upload = await supabaseAdmin.storage
        .from("customization-designs")
        .upload(path, await file.arrayBuffer(), { contentType: file.type });
      if (upload.error) {
        if (uploadedPaths.length)
          await supabaseAdmin.storage.from("customization-designs").remove(uploadedPaths);
        throw new Error("No pudimos subir el diseño. Intenta de nuevo.");
      }
      uploadedPaths.push(path);
      return path;
    };
    const path = await uploadFile(data.file, "");
    const secondPath = data.second ? await uploadFile(data.second.file, "-second") : null;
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
      ...(data.second && secondPath
        ? {
            second_file_path: secondPath,
            second_file_name: data.second.file.name.slice(0, 200),
            second_x: data.second.x,
            second_y: data.second.y,
            second_width: data.second.width,
            second_notes: data.second.notes,
          }
        : {}),
    });
    if (saved.error) {
      await supabaseAdmin.storage.from("customization-designs").remove(uploadedPaths);
      throw new Error("No pudimos guardar tu diseño.");
    }
    return {
      id,
      variantId: variant.id,
      productId: variant.product_id,
      basePrice: Number(variant.products.price),
      side: data.second ? "both" : data.side,
      notes: data.notes,
      fileName: data.second
        ? `${data.file.name.slice(0, 200)} + ${data.second.file.name.slice(0, 200)}`
        : data.file.name.slice(0, 200),
      surcharge: Number(surcharge),
    };
  });

export const getWorkshopDesigns = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ orderId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const read = await context.supabase
      .from("customization_designs")
      .select(
        "id,file_name,side,x,y,width,notes,second_file_name,second_file_path,second_x,second_y,second_width,second_notes",
      )
      .eq("order_id", data.orderId)
      .order("id");
    if (read.error) throw new Error("No pudimos leer los diseños.");
    return read.data.flatMap((d) => [
      {
        id: d.id,
        file_name: d.file_name,
        side: d.side,
        x: d.x,
        y: d.y,
        width: d.width,
        notes: d.notes,
        second: false,
      },
      ...(d.second_file_path
        ? [
            {
              id: d.id,
              file_name: d.second_file_name ?? "Diseño",
              side: d.side === "front" ? "back" : "front",
              x: d.second_x ?? 50,
              y: d.second_y ?? 45,
              width: d.second_width ?? 25,
              notes: d.second_notes ?? "",
              second: true,
            },
          ]
        : []),
    ]);
  });

export const openWorkshopDesign = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({ id: z.string().uuid(), second: z.boolean().optional() }).parse(data),
  )
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const read = await context.supabase
      .from("customization_designs")
      .select("file_path,file_name,second_file_path,second_file_name")
      .eq("id", data.id)
      .single();
    if (read.error || !read.data) throw new Error("No puedes ver este diseño.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const path = data.second ? read.data.second_file_path : read.data.file_path;
    const name = data.second ? read.data.second_file_name : read.data.file_name;
    if (!path || !name) throw new Error("Esta cara no tiene diseño.");
    const signed = await supabaseAdmin.storage
      .from("customization-designs")
      .createSignedUrl(path, 300, { download: name });
    if (signed.error || !signed.data) throw new Error("No pudimos abrir el diseño.");
    return { url: signed.data.signedUrl };
  });
