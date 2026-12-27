import { createFileRoute } from "@tanstack/react-router";
import { ShippingGuide } from "@/components/StoreGuide";
import { BRAND_NAME } from "@/lib/brand";
import { settingsQueryOptions } from "@/lib/catalog-queries";
import { pageMeta } from "@/lib/site-extras";

export const Route = createFileRoute("/envios")({
  loader: async ({ context }) => {
    const settings = await context.queryClient.ensureQueryData(settingsQueryOptions);
    return { brandName: settings.brandName, seo: settings.site.seo.shipping };
  },
  head: ({ loaderData }) => {
    const name = loaderData?.brandName ?? BRAND_NAME;
    return { meta: pageMeta(loaderData?.seo, `Envíos — ${name}`, `Consulta los envíos y coordina la entrega de tu pedido en ${name}.`) };
  },
  component: () => <ShippingGuide page />,
  errorComponent: () => (
    <p role="alert" className="py-32 text-center text-sm text-muted-foreground">
      No pudimos cargar esta página. Intenta de nuevo en un momento.
    </p>
  ),
  notFoundComponent: () => <p className="py-32 text-center text-sm text-muted-foreground">Página no encontrada.</p>,
});
