import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { mapProduct, PRODUCT_SELECT } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
export const Route = createFileRoute("/_authenticated/admin/taller")({
  head: () => ({
    meta: [
      { title: "Taller · Administración — Heaven Ex Nihilo" },
      {
        name: "description",
        content: "Gestiona las prendas y los recargos de personalización del taller.",
      },
      { property: "og:title", content: "Taller · Administración — Heaven Ex Nihilo" },
      { property: "og:description", content: "Gestiona tus prendas del taller." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminWorkshop,
});
function AdminWorkshop() {
  const products = useQuery({
    queryKey: ["admin", "workshop"],
    queryFn: async () => {
      const read = await supabase
        .from("products")
        .select(PRODUCT_SELECT)
        .eq("customization_enabled", true)
        .order("position")
        .order("id")
        .limit(500);
      if (read.error) throw read.error;
      return read.data.map(mapProduct);
    },
  });
  return (
    <div>
      <h1 className="text-4xl">Taller</h1>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        Usa las mismas prendas e inventario de la tienda. Habilita una pieza de la colección o crea
        una prenda en blanco exclusiva del taller; define sus recargos para uno o ambos lados y sube
        fotos de frente y espalda.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          to="/admin/prendas/$id"
          params={{ id: "nueva" }}
          className="rounded-full bg-primary px-5 py-3 text-sm text-primary-foreground"
        >
          Crear prenda base
        </Link>
        <Link to="/admin/prendas" className="rounded-full border px-5 py-3 text-sm">
          Habilitar prendas del catálogo
        </Link>
        <Link to="/taller" className="rounded-full border px-5 py-3 text-sm">
          Ver taller
        </Link>
      </div>
      {products.isPending && <p className="mt-8">Cargando prendas…</p>}
      {products.isError && (
        <p role="alert" className="mt-8">
          No pudimos cargar las prendas del taller.
        </p>
      )}
      {products.data?.length === 0 && (
        <p className="mt-8 rounded-2xl border p-6 text-sm">
          Aún no has habilitado prendas. Entra en una prenda, marca «Permitir personalización» y
          define el recargo.
        </p>
      )}
      <ul className="mt-8 divide-y border-y">
        {products.data?.map((p) => (
          <li key={p.id}>
            <Link
              to="/admin/prendas/$id"
              params={{ id: p.id }}
              className="flex flex-col justify-between gap-3 py-5 sm:flex-row"
            >
              <div>
                <strong>{p.title}</strong>
                <p className="mt-2 text-xs text-muted-foreground">
                  {p.workshopOnly ? "Base exclusiva del taller" : "Prenda del catálogo"} ·{" "}
                  {p.isPublished ? "Visible" : "Oculta"}
                </p>
              </div>
              <p className="text-sm">
                Prenda: {formatPrice(p.price)} · Un lado:{" "}
                {p.customizationPrice == null ? "Por definir" : formatPrice(p.customizationPrice)}
                {" · Ambos lados: "}
                {p.customizationBothPrice == null
                  ? "No habilitado"
                  : formatPrice(p.customizationBothPrice)}
              </p>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-muted-foreground">
        Los diseños comprados y sus indicaciones aparecen dentro de cada pedido.
      </p>
    </div>
  );
}
