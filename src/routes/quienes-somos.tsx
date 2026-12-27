import { createFileRoute, notFound } from "@tanstack/react-router";
import { AboutSection } from "@/components/AboutSection";
import { settingsQueryOptions } from "@/lib/catalog-queries";
import { BRAND_NAME } from "@/lib/brand";
import { pageMeta } from "@/lib/site-extras";

export const Route = createFileRoute("/quienes-somos")({
  loader: async ({ context }) => {
    const settings = await context.queryClient.ensureQueryData(settingsQueryOptions);
    if (!settings.site.about.enabled) throw notFound();
    return { brandName: settings.brandName, title: settings.site.about.title, seo: settings.site.seo.about };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? pageMeta(loaderData.seo, `${loaderData.title} — ${loaderData.brandName}`, `Conoce la marca ${loaderData.brandName}, su estilo y su propuesta.`)
      : [...pageMeta(undefined, `Quiénes somos — ${BRAND_NAME}`, `Conoce ${BRAND_NAME}.`), { name: "robots", content: "noindex" }],
  }),
  component: AboutPage,
  errorComponent: () => <p role="alert" className="py-32 text-center text-sm text-muted-foreground">No pudimos cargar esta página. Intenta de nuevo en un momento.</p>,
  notFoundComponent: () => <p className="py-32 text-center text-sm text-muted-foreground">Página no encontrada.</p>,
});

function AboutPage() {
  return <AboutSection page />;
}
