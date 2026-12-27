import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { HowToOrder, ShippingGuide } from "@/components/StoreGuide";
import { BrandLogo } from "@/components/BrandLogo";
import { pickHeroSlides } from "@/lib/site-content";
import { HeroSlideshow } from "@/components/HeroSlideshow";
import { ArrowUpRight } from "lucide-react";
import { WorkshopSection } from "@/components/WorkshopSection";
import { ProductGrid } from "@/components/ProductCard";
import { useSettings } from "@/hooks/useSettings";
import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/brand";
import { collectionsQueryOptions, productsQueryOptions, settingsQueryOptions } from "@/lib/catalog-queries";

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    const [, settings] = await Promise.all([
      context.queryClient.ensureQueryData(productsQueryOptions),
      context.queryClient.ensureQueryData(settingsQueryOptions),
      context.queryClient.ensureQueryData(collectionsQueryOptions),
    ]);
    return { brandName: settings.brandName, brandTagline: settings.brandTagline };
  },
  head: ({ loaderData }) => {
    const name = loaderData?.brandName ?? BRAND_NAME;
    const tagline = loaderData?.brandTagline ?? BRAND_TAGLINE;
    return {
      meta: [
        { title: `${name} — Colección y estilo propio` },
        {
          name: "description",
          content: `${name}. ${tagline} Descubre la colección y compra en línea.`,
        },
        { property: "og:title", content: `${name} — Colección y estilo propio` },
        {
          property: "og:description",
          content: `${tagline} Descubre la colección y compra en línea.`,
        },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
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
  const settings = useSettings();
  const { hero, catalog, workshop, howToOrder, shipping } = settings.site;
  const { data: collections } = useSuspenseQuery(collectionsQueryOptions);
  const slides = pickHeroSlides(products, hero);
  const shownCollections = collections.filter((c) => products.some((p) => p.collectionId === c.id));
  const activeMethods = settings.paymentMethods.filter((method) => method.enabled).length;
  const stats = [
    hero.stats[0],
    { ...hero.stats[1], value: hero.stats[1].value || settings.shippingCarrier },
    { ...hero.stats[2], value: hero.stats[2].value || `${activeMethods} métodos` },
  ].filter((stat) => stat.value || stat.label);
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-14 sm:px-8 sm:py-20 md:grid-cols-2">
        <div>
          <p className="mb-10 text-xs uppercase tracking-[0.18em] text-muted-foreground">
            {settings.homeEyebrow || `${settings.brandName} / Colección`}
          </p>
          <BrandLogo cover className={`mb-7 w-full ${hero.logoSize === "small" ? "max-w-[300px]" : hero.logoSize === "large" ? "max-w-[560px]" : "max-w-[460px]"}`} />
          <h1 className="whitespace-pre-line text-[clamp(2.7rem,5vw,4.6rem)] leading-[1.02]">
            {hero.headline}
          </h1>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-muted-foreground">
            {settings.brandTagline}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/catalogo"
              className="inline-flex items-center gap-5 rounded-full bg-primary px-6 py-4 text-sm font-semibold text-primary-foreground"
            >
              {hero.primaryLabel} <ArrowUpRight className="size-4" />
            </Link>
            <Link
              to="/taller"
              className="rounded-full border border-border px-6 py-4 text-sm font-semibold"
            >
              {hero.secondaryLabel}
            </Link>
          </div>
          {stats.length > 0 && (
            <dl className="mt-10 flex divide-x divide-border text-sm">
              {stats.map((stat, i) => (
                <div key={i} className="min-w-0 flex-1 px-4 first:pl-0 last:pr-0">
                  <dd className="text-lg font-bold">{stat.value}</dd>
                  <dt className="mt-2 text-[10px] uppercase tracking-widest text-muted-foreground">
                    {stat.label}
                  </dt>
                </div>
              ))}
            </dl>
          )}
        </div>
        <HeroSlideshow slides={slides} seconds={hero.slideSeconds} />
      </section>
      <section
        id="catalogo"
        className="store-section mx-auto max-w-6xl border-t border-border px-5 py-16 sm:px-8 sm:py-24"
      >
        <div className="mb-10 flex items-end justify-between gap-4">
          <div>
            {catalog.eyebrow && (
              <p className="mb-4 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                {catalog.eyebrow}
              </p>
            )}
            <h2 className="text-5xl leading-none sm:text-7xl">
              {catalog.title}
              <span className="ml-3 align-top text-sm tracking-normal">
                ({products.length.toString().padStart(2, "0")})
              </span>
            </h2>
          </div>
          <Link to="/catalogo" className="inline-flex items-center gap-2 text-xs font-semibold">
            Ver todo <ArrowUpRight className="size-4" />
          </Link>
        </div>
        {shownCollections.length > 0 && (
          <nav aria-label="Colecciones" className="mb-8 flex flex-wrap gap-2">
            {shownCollections.map((collection) => (
              <Link
                key={collection.id}
                to="/catalogo"
                search={{ coleccion: collection.handle }}
                className="inline-flex min-h-11 items-center rounded-full border border-border px-5 text-xs font-semibold hover:bg-foreground hover:text-background"
              >
                {collection.name}
              </Link>
            ))}
          </nav>
        )}
        <ProductGrid products={products} />
      </section>
      {workshop.enabled && <WorkshopSection />}
      {howToOrder.enabled && <HowToOrder />}
      {shipping.enabled && <ShippingGuide />}
      {settings.homeQuote && (
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <p className="max-w-3xl text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
            {settings.homeQuote}
          </p>
        </section>
      )}
    </>
  );
}
