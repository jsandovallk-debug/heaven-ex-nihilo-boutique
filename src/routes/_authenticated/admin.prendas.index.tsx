import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { mapProduct, PRODUCT_SELECT, totalStock } from "@/lib/catalog";
import { variantLabel } from "@/lib/product-variants";
import { AdminImage } from "@/components/AdminImage";
import { formatPrice } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/prendas/")({
  component: AdminProducts,
});

function AdminProducts() {
  const products = useQuery({
    queryKey: ["admin", "products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(PRODUCT_SELECT)
        .order("position")
        .order("created_at")
        .limit(500);
      if (error) throw error;
      return data.map(mapProduct);
    },
  });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-4xl">Prendas</h1>
        <Link
          to="/admin/prendas/$id"
          params={{ id: "nueva" }}
          className="inline-flex h-11 items-center justify-center bg-primary px-6 text-xs uppercase tracking-[0.2em] text-primary-foreground hover:bg-primary/85"
        >
          Nueva prenda
        </Link>
      </div>

      {products.isPending && <p className="py-16 text-center text-sm text-muted-foreground">Cargando prendas…</p>}
      {products.isError && (
        <p role="alert" className="py-16 text-center text-sm text-destructive">
          No se pudieron cargar las prendas.
        </p>
      )}
      {products.data?.length === 0 && (
        <p className="py-16 text-center text-sm text-muted-foreground">Aún no hay prendas. Crea la primera.</p>
      )}

      <ul className="mt-8 divide-y divide-border border-y border-border">
        {products.data?.map((product) => {
          const image = product.images[0];
          const stock = totalStock(product);
          return (
            <li key={product.id}>
              <Link
                to="/admin/prendas/$id"
                params={{ id: product.id }}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 py-4 transition-colors hover:bg-secondary/60 sm:px-3"
              >
                <div className="h-20 w-16 shrink-0 overflow-hidden bg-secondary">
                  {image && <AdminImage path={image.path} alt="" className="size-full object-cover" />}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium">{product.title}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {product.variants.map((v) => `${variantLabel(v)}: ${v.stock}`).join(" · ") || "Sin tallas"}
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-[0.15em] text-muted-foreground">
                    {product.isPublished ? "Visible" : "Oculta"}
                    {stock === 0 ? " · Agotada" : ""}
                  </p>
                </div>
                <div className="shrink-0 text-right text-sm">
                  <p>{formatPrice(product.price)}</p>
                  <p className="text-muted-foreground">{stock} uds.</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
