import { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { BRAND_NAME } from "@/lib/brand";
import { imageUrl } from "@/lib/catalog";
import { productQueryOptions, settingsQueryOptions } from "@/lib/catalog-queries";
import { formatPrice } from "@/lib/format";
import { useCartStore } from "@/stores/cartStore";
import { ProductImageZoom } from "@/components/ProductImageZoom";

export const Route = createFileRoute("/product/$handle")({
  loader: async ({ context, params }) => {
    const [product, settings] = await Promise.all([
      context.queryClient.ensureQueryData(productQueryOptions(params.handle)),
      context.queryClient.ensureQueryData(settingsQueryOptions),
    ]);
    if (!product) throw notFound();
    return {
      title: product.title,
      description: product.description,
      brandName: settings.brandName,
    };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [{ title: `Producto — ${BRAND_NAME}` }, { name: "robots", content: "noindex" }],
      };
    }
    const title = `${loaderData.title} — ${loaderData.brandName}`;
    return {
      meta: [
        { title },
        { name: "description", content: loaderData.description },
        { property: "og:title", content: title },
        { property: "og:description", content: loaderData.description },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: ProductPage,
  errorComponent: () => (
    <p className="py-32 text-center text-sm text-muted-foreground">
      No pudimos cargar este producto. Intenta de nuevo en un momento.
    </p>
  ),
  notFoundComponent: () => (
    <div className="py-32 text-center">
      <p className="text-sm text-muted-foreground">No encontramos este producto.</p>
      <Link
        to="/catalogo"
        className="mt-6 inline-block border-b border-foreground pb-1 text-xs uppercase tracking-[0.2em]"
      >
        Volver al catálogo
      </Link>
    </div>
  ),
});

function ProductPage() {
  const { handle } = Route.useParams();
  const { data: product } = useSuspenseQuery(productQueryOptions(handle));
  const addItem = useCartStore((state) => state.addItem);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [imageIndex, setImageIndex] = useState(0);

  if (!product) return null;
  const { variants, images } = product;
  const onlyVariant = variants.length === 1 ? variants[0] : undefined;
  const selected = onlyVariant ?? variants.find((v) => v.id === selectedId);
  const mainImage = images[imageIndex] ?? images[0];
  const allSoldOut = variants.every((v) => v.stock === 0);

  const handleAdd = () => {
    if (!selected) return;
    const added = addItem({
      variantId: selected.id,
      handle: product.handle,
      title: product.title,
      size: selected.size,
      price: product.price,
      image: images[0] ? imageUrl(images[0].path) : null,
      maxQuantity: selected.stock,
    });
    if (added) toast.success(`${product.title} agregado al carrito`);
    else toast.error("Ya tienes en el carrito todas las unidades disponibles.");
  };

  return (
    <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-16">
      <Link
        to="/catalogo"
        className="text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground"
      >
        ← Catálogo
      </Link>
      <div className="mt-8 grid gap-10 md:grid-cols-2 md:gap-16">
        <div>
          <div className="relative aspect-[4/5] overflow-hidden bg-secondary">
            {mainImage && (
              <img
                src={imageUrl(mainImage.path)}
                alt={mainImage.alt || product.title}
                fetchPriority="high"
                width={1152}
                height={1440}
                className="size-full object-cover"
              />
            )}
            {mainImage && <ProductImageZoom image={mainImage} title={product.title} />}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-3">
              {images.map((img, i) => (
                <button
                  key={img.path}
                  type="button"
                  aria-label={`Ver imagen ${i + 1}`}
                  onClick={() => setImageIndex(i)}
                  className={`h-20 w-16 overflow-hidden border ${i === imageIndex ? "border-foreground" : "border-transparent"}`}
                >
                  <img
                    src={imageUrl(img.path)}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="md:sticky md:top-28 md:self-start">
          {product.category && (
            <p className="mb-3 text-xs uppercase tracking-[0.25em] text-muted-foreground">
              {product.category}
            </p>
          )}
          <h1 className="font-display text-4xl font-bold uppercase leading-none sm:text-5xl">
            {product.title}
          </h1>
          <p className="mt-4 text-lg">{formatPrice(product.price)}</p>
          <p className="mt-6 max-w-md whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
            {product.description}
          </p>

          {variants.length > 1 && (
            <div className="mt-10">
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Talla</p>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Talla">
                {variants.map((variant) => (
                  <button
                    key={variant.id}
                    type="button"
                    aria-pressed={variant.id === selectedId}
                    disabled={variant.stock === 0}
                    onClick={() => setSelectedId(variant.id)}
                    className={`h-11 min-w-11 border px-4 text-sm transition-colors disabled:line-through disabled:opacity-40 ${
                      variant.id === selectedId
                        ? "border-foreground bg-foreground text-background"
                        : "border-border hover:border-foreground"
                    }`}
                  >
                    {variant.size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {selected && selected.stock > 0 && selected.stock <= 3 && (
            <p className="mt-4 text-xs text-muted-foreground">
              {selected.stock === 1 ? "Queda 1 unidad" : `Quedan ${selected.stock} unidades`}
            </p>
          )}

          {product.customizationEnabled && (
            <Link
              to="/taller"
              search={{ prenda: product.id }}
              className="mt-6 block text-sm font-semibold underline underline-offset-4"
            >
              Personalizar esta prenda en el taller
            </Link>
          )}

          {!product.workshopOnly && (
            <button
              type="button"
              onClick={handleAdd}
              disabled={allSoldOut || !selected || selected.stock === 0}
              className="mt-10 inline-flex h-13 w-full items-center justify-center bg-primary text-xs uppercase tracking-[0.25em] text-primary-foreground transition-colors hover:bg-primary/85 disabled:opacity-50 sm:max-w-sm"
            >
              {allSoldOut || selected?.stock === 0
                ? "Agotado"
                : !selected
                  ? "Elige una talla"
                  : "Agregar al carrito"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
