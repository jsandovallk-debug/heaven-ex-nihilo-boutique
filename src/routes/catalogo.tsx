import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ProductGrid } from "@/components/ProductCard";
import { BRAND_NAME } from "@/lib/brand";
import { productsQueryOptions, settingsQueryOptions } from "@/lib/catalog-queries";

export const Route = createFileRoute("/catalogo")({
  loader: async ({ context }) => {
    const [, settings] = await Promise.all([
      context.queryClient.ensureQueryData(productsQueryOptions),
      context.queryClient.ensureQueryData(settingsQueryOptions),
    ]);
    return { brandName: settings.brandName };
  },
  head: ({ loaderData }) => {
    const name = loaderData?.brandName ?? BRAND_NAME;
    return {
      meta: [
        { title: `Catálogo — ${name}` },
        { name: "description", content: `Explora todas las prendas de ${name} y compra en línea.` },
        { property: "og:title", content: `Catálogo — ${name}` },
        { property: "og:description", content: `Explora todas las prendas de ${name} y compra en línea.` },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: Catalogo,
  errorComponent: () => (
    <p className="py-32 text-center text-sm text-muted-foreground">
      No pudimos cargar el catálogo. Intenta de nuevo en un momento.
    </p>
  ),
  notFoundComponent: () => (
    <p className="py-32 text-center text-sm text-muted-foreground">Página no encontrada.</p>
  ),
});

function Catalogo() {
  const { data: products } = useSuspenseQuery(productsQueryOptions);

  return (
    <section className="mx-auto max-w-[1440px] px-5 py-12 sm:px-10 sm:py-20">
      <header className="mb-10 border-b border-foreground pb-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Colección</p>
        <h1 className="mt-4 font-display text-6xl font-bold uppercase leading-none sm:text-8xl">Catálogo</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          {products.length} {products.length === 1 ? "prenda" : "prendas"}
        </p>
      </header>
      <ProductGrid products={products} />
    </section>
  );
}
