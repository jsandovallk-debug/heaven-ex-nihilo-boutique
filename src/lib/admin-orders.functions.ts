import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const deletedSchema = z.object({
  proof_path: z.string().nullable(),
  design_paths: z.array(z.string()),
});

/** Elimina un pedido cancelado; la base de datos comprueba que quien llama es administrador. */
export const deleteCancelledOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const removed = await context.supabase.rpc("delete_cancelled_order", {
      p_order_id: data.id,
    });
    if (removed.error) {
      if (removed.error.message.includes("ORDER_NOT_CANCELLED"))
        throw new Error("Solo se pueden eliminar pedidos cancelados.");
      throw new Error("No se pudo eliminar el pedido.");
    }
    // El pedido ya no existe: sus archivos privados se borran después con la clave del servidor.
    const files = deletedSchema.parse(removed.data);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (files.proof_path) {
      const proof = await supabaseAdmin.storage.from("payment-proofs").remove([files.proof_path]);
      if (proof.error) console.error("No se pudo borrar el comprobante del pedido eliminado");
    }
    if (files.design_paths.length) {
      const designs = await supabaseAdmin.storage
        .from("customization-designs")
        .remove(files.design_paths);
      if (designs.error) console.error("No se pudieron borrar los diseños del pedido eliminado");
    }
    return { ok: true };
  });
