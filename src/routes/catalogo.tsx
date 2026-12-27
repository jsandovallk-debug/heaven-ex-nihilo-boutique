import { createFileRoute } from "@tanstack/react-router";
import { CatalogFilters } from "@/components/CatalogFilters";
import {
  activeFilterCount,
  filterOptions,
  filterProducts,
  groupByCollection,
  parseCatalogSearch,
  sortProducts,
  type CatalogSearch,
} from "@/lib/catalog-filters";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ProductGrid } from "@/components/ProductCard";
import { BRAND_NAME } from "@/lib/brand";
import { pageMeta } from "@/lib/site-extras";
import { useSettings } from "@/hooks/useSettings";
import { collectionsQueryOptions, productsQueryOptions, settingsQueryOptions } from "@/lib/catalog-queries";

export const Route = createFileRoute("/catalogo")({
  validateSearch: (search: Record<string, unknown>): CatalogSearch => parseCatalogSearch(search),
  loader: async ({ context }) => {
    const [settings] = await Promise.all([
      context.queryClient.ensureQueryData(settingsQueryOptions),
      context.queryClient.ensureQueryData(productsQueryOptions),
      context.queryClient.ensureQueryData(collectionsQueryOptions),
    ]);
    return { brandName: settings.brandName, seo: settings.site.seo.catalog };
  },
  head: ({ loaderData }) => {
    const name = loaderData?.brandName ?? BRAND_NAME;
    return { meta: pageMeta(loaderData?.seo, `Catálogo — ${name}`, `Explora todas las prendas de ${name} y compra en línea.`) };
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
  const { data: collections } = useSuspenseQuery(collectionsQueryOptions);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const view = useSettings().site.catalogView;
  const order = search.orden ?? view.defaultSort;
  const found = sortProducts(filterProducts(products, search, collections), order);
  const chosen = collections.find((c) => c.handle === search.coleccion);
  // Blocks per collection only make sense in the owner's order and when several are on screen.
  const groups = order === "colecciones" && !chosen && collections.length > 0 ? groupByCollection(found, collections) : null;
  const filtered = activeFilterCount(search) > 0;

  const change = (patch: { [K in keyof CatalogSearch]?: CatalogSearch[K] | undefined }) =>
    void navigate({
      to: ".",
      search: (prev) => {
        const next = parseCatalogSearch({ ...prev, ...patch });
        if (next.orden === view.defaultSort) delete next.orden;
        return next;
      },
      replace: true,
      resetScroll: false,
    });
  const clear = () =>
    void navigate({ to: ".", search: search.orden ? { orden: search.orden } : {}, replace: true, resetScroll: false });

  return (
    <section className="mx-auto max-w-[1440px] px-5 py-12 sm:px-10 sm:py-20">
      <header className="mb-10 border-b border-foreground pb-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          {chosen ? "Colección" : "Tienda"}
        </p>
        <h1 className="mt-4 font-display text-6xl font-bold uppercase leading-none sm:text-8xl">
          {chosen ? chosen.name : "Catálogo"}
        </h1>
        {chosen?.description && <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted-foreground">{chosen.description}</p>}
        <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
          {found.length} {found.length === 1 ? "prenda" : "prendas"}
          {filtered && found.length !== products.length ? ` de ${products.length}` : ""}
        </p>
      </header>
      <CatalogFilters
        view={view}
        search={search}
        options={filterOptions(products)}
        collections={collections}
        onChange={change}
        onClear={clear}
      />
      {found.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-sm text-muted-foreground">
            {filtered ? "Ninguna prenda coincide con estos filtros." : "Aún no hay prendas en el catálogo."}
          </p>
          {filtered && (
            <button
              type="button"
              onClick={clear}
              className="mt-6 inline-flex min-h-11 items-center rounded-full border border-border px-6 text-xs font-semibold"
            >
              Ver todas las prendas
            </button>
          )}
        </div>
      ) : groups ? (
        <div className="space-y-16">
          {groups.map((group) => (
            <section key={group.collection?.id ?? "rest"} aria-labelledby={`group-${group.collection?.id ?? "rest"}`}>
              <div className="mb-6 border-b border-border pb-4">
                <h2 id={`group-${group.collection?.id ?? "rest"}`} className="text-3xl leading-none sm:text-5xl">
                  {group.collection?.name ?? "Más prendas"}
                  <span className="ml-3 align-top text-sm tracking-normal">
                    ({group.products.length.toString().padStart(2, "0")})
                  </span>
                </h2>
                {group.collection?.description && (
                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">{group.collection.description}</p>
                )}
              </div>
              <ProductGrid products={group.products} preferredColor={search.color} />
            </section>
          ))}
        </div>
      ) : (
        <ProductGrid products={found} preferredColor={search.color} />
      )}
    </section>
  );
}
