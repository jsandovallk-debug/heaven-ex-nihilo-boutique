import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { customerFilter, directorySchema } from "./admin-customers";

export const getAdminCustomers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        q: z.string().max(200).default(""),
        filter: z.string().default("todos"),
        offset: z.number().int().min(0).default(0),
        limit: z.number().int().min(1).max(100).default(25),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const result = await context.supabase.rpc("admin_customer_directory", {
      p_search: data.q,
      p_filter: customerFilter(data.filter),
      p_offset: data.offset,
      p_limit: data.limit,
    });
    if (result.error)
      throw new Error("No se pudieron cargar los clientes. Necesitas acceso de administrador.");
    return directorySchema.parse(result.data);
  });

export const getAdminCustomerOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({ id: z.string().uuid(), offset: z.number().int().min(0).default(0) }).parse(data),
  )
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (role.error || role.data !== true)
      throw new Error("Solo administradores pueden consultar clientes.");
    const result = await context.supabase
      .from("orders")
      .select("id,order_number,created_at,status,total_amount,currency,items", { count: "exact" })
      .eq("user_id", data.id)
      .order("created_at", { ascending: false })
      .order("id")
      .range(data.offset, data.offset + 9);
    if (result.error) throw new Error("No se pudo cargar el historial.");
    return { rows: result.data, total: result.count ?? 0 };
  });
