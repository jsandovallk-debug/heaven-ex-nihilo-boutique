import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import heroImage from "@/assets/hero.jpg";
import { ProductGrid } from "@/components/ProductCard";
import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/brand";
import { productsQueryOptions } from "@/lib/shopify";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQueryOptions),
  head: () => ({
    meta: [
      { title: `${BRAND_NAME} — Ropa minimalista y elegante` },
      { name: "description", content: `${BRAND_NAME}. ${BRAND_TAGLINE} Descubre la colección y compra en línea.` },
      { property: "og:title", content: `${BRAND_NAME} — Ropa minimalista y elegante` },
      { property: "og:description", content: `${BRAND_TAGLINE} Descubre la colección y compra en línea.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
  errorComponent: () => (
    <p className="py-32 text-center text-sm text-muted-foreground">
      No pudimos cargar la tienda. Intenta de nuevo en un momento.
    </p>
  ),
  notFoundComponent: () => (
    <p className="py-32 text-center text-sm text-muted-foreground">Página no encontrada.</p>
  ),
});

function Index() {
  const { data: products } = useSuspenseQuery(productsQueryOptions);
  const featured = products.slice(0, 3);

  return (
    <>
      <section className="relative isolate flex min-h-[78vh] items-end overflow-hidden sm:items-center">
        <img
          src={heroImage}
          alt="Dos modelos con prendas en tonos neutros en un estudio luminoso"
          fetchPriority="high"
          width={1792}
          height={1008}
          className="absolute inset-0 -z-10 size-full object-cover object-[72%_center]"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-background/85 via-background/20 to-transparent sm:bg-linear-to-r sm:from-background/70 sm:via-background/10" />
        <div className="mx-auto w-full max-w-7xl px-5 pb-14 sm:px-8 sm:pb-0">
          <p className="text-xs uppercase tracking-[0.35em] text-muted-foreground">Nueva colección</p>
          <h1 className="mt-5 max-w-xl font-display text-5xl leading-[1.02] sm:text-7xl">
            {BRAND_NAME}
          </h1>
          <p className="mt-6 max-w-sm text-base text-foreground/80">{BRAND_TAGLINE}</p>
          <Link
            to="/catalogo"
            className="mt-9 inline-flex h-12 items-center justify-center bg-primary px-9 text-xs uppercase tracking-[0.25em] text-primary-foreground transition-colors hover:bg-primary/85"
          >
            Ver catálogo
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
        <div className="mb-12 flex items-end justify-between gap-6">
          <h2 className="font-display text-3xl sm:text-4xl">Destacados</h2>
          <Link
            to="/catalogo"
            className="shrink-0 border-b border-foreground pb-1 text-xs uppercase tracking-[0.2em]"
          >
            Ver todo
          </Link>
        </div>
        <ProductGrid products={featured} />
      </section>

      <section className="bg-secondary">
        <div className="mx-auto max-w-3xl px-5 py-24 text-center sm:px-8">
          <p className="text-xs uppercase tracking-[0.35em] text-muted-foreground">Ex nihilo</p>
          <p className="mt-6 font-display text-3xl leading-snug sm:text-4xl">
            Menos ruido, mejores prendas. Líneas limpias, materiales nobles y colores que acompañan
            todos los días.
          </p>
        </div>
      </section>
    </>
  );
}
