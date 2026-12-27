import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import heroImage from "@/assets/hero.jpg";
import logo from "@/assets/heaven-logo.png.asset.json";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { ProductGrid } from "@/components/ProductCard";
import { useSettings } from "@/hooks/useSettings";
import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/brand";
import { productsQueryOptions, settingsQueryOptions } from "@/lib/catalog-queries";

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    const [, settings] = await Promise.all([
      context.queryClient.ensureQueryData(productsQueryOptions),
      context.queryClient.ensureQueryData(settingsQueryOptions),
    ]);
    return { brandName: settings.brandName, brandTagline: settings.brandTagline };
  },
  head: ({ loaderData }) => {
    const name = loaderData?.brandName ?? BRAND_NAME;
    const tagline = loaderData?.brandTagline ?? BRAND_TAGLINE;
    return {
      meta: [
        { title: `${name} — Colección y estilo propio` },
        { name: "description", content: `${name}. ${tagline} Descubre la colección y compra en línea.` },
        { property: "og:title", content: `${name} — Colección y estilo propio` },
        { property: "og:description", content: `${tagline} Descubre la colección y compra en línea.` },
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
  const featured = products.slice(0, 3);

  return (
    <>
      <section className="mx-auto grid max-w-[1440px] border-b border-foreground md:grid-cols-2">
        <div className="flex min-w-0 flex-col justify-between px-5 py-10 sm:px-10 sm:py-14 lg:py-16">
          <div className="flex items-center justify-between gap-4 text-[10px] font-semibold uppercase tracking-[0.16em]">
            <span>{settings.homeEyebrow || "Heaven Ex Nihilo"}</span>
            <span className="text-muted-foreground">Colección / En línea</span>
          </div>
          <div className="py-12 lg:py-20">
            <img src={logo.url} alt={settings.brandName} width={526} height={166} className="brand-logo mb-8 w-full max-w-[430px]" />
            <h1 className="font-display text-[clamp(3.2rem,6.5vw,6.5rem)] leading-[0.9] uppercase">Desde<br />cero.</h1>
            <p className="mt-7 max-w-xs text-sm leading-relaxed text-muted-foreground">{settings.brandTagline}</p>
            <Link to="/catalogo" className="mt-8 inline-flex h-14 items-center justify-between gap-12 bg-primary px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground transition-colors hover:bg-primary/85">
              Ver catálogo <ArrowUpRight className="size-5" />
            </Link>
          </div>
          <div className="flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground"><ArrowDown className="size-4" />Explora. Elige. Hazlo tuyo.</div>
        </div>
        <div className="relative min-h-[440px] overflow-hidden border-t border-foreground md:min-h-[680px] md:border-l md:border-t-0">
          <img src={heroImage} alt="Dos modelos con prendas en tonos neutros en un estudio luminoso" fetchPriority="high" width={1792} height={1008} className="absolute inset-0 size-full object-cover object-[72%_center] grayscale" />
          <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between border border-foreground bg-background px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.12em]">
            <span>{settings.brandName}</span><span>✦</span><span>Tu estilo. Tu forma.</span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-5 py-14 sm:px-10 sm:py-20">
        <div className="mb-8 flex items-end justify-between gap-4 border-b border-foreground pb-6">
          <div><p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Selección / Heaven Ex Nihilo</p><h2 className="font-display text-4xl uppercase leading-none sm:text-6xl">Destacados<span className="ml-2 align-top text-sm tracking-normal">({featured.length.toString().padStart(2, "0")})</span></h2></div>
          <Link to="/catalogo" className="inline-flex shrink-0 items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.1em]">Ver todo <ArrowUpRight className="size-4" /></Link>
        </div>
        <ProductGrid products={featured} />
      </section>

      {settings.homeQuote && (
        <section className="border-t border-foreground bg-secondary">
          <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-16 sm:grid-cols-[1fr_3fr] sm:px-10 sm:py-24">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em]">Más que vestir.<br />Heaven Ex Nihilo.</p>
            <p className="font-display text-3xl font-bold uppercase leading-tight tracking-[-0.04em] sm:text-5xl">{settings.homeQuote}</p>
          </div>
        </section>
      )}
    </>
  );
}
