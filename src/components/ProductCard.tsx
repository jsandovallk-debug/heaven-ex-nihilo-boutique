import { Link } from "@tanstack/react-router";
import { imageUrl, totalStock, type Product } from "@/lib/catalog";
import { useState } from "react";
import { toast } from "sonner";
import { useCartStore } from "@/stores/cartStore";
import { useSettings } from "@/hooks/useSettings";
import { formatBs, toBolivares, formatPrice } from "@/lib/format";
import { ArrowUpRight } from "lucide-react";
import { VariantSelector } from "@/components/VariantSelector";
import { colorKey, imagesForColor, variantsForColor } from "@/lib/product-variants";
import { ProductImageZoom } from "@/components/ProductImageZoom";

export function ProductCard({ product, preferredColor }: { product: Product; preferredColor?: string | undefined }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [chosenColor, setChosenColor] = useState<string | null>(null);
  const [hoveredColor, setHoveredColor] = useState<string | null>(null);
  const [loadedBack, setLoadedBack] = useState<string | null>(null);
  const { bsRate, site } = useSettings();
  const { hoverBack, zoom } = site.catalogView;
  // A color picked in the catalog filters is shown first, until the visitor chooses another.
  const preferred = preferredColor ? product.variants.find((v) => colorKey(v.color) === colorKey(preferredColor))?.color : undefined;
  const color = chosenColor ?? preferred ?? product.variants[0]?.color ?? "";
  const variants = variantsForColor(product.variants, color);
  const [image, backImage] = imagesForColor(product.images, color);
  const showBack = hoverBack && hoveredColor === color && backImage != null && loadedBack === backImage.path;
  const addItem = useCartStore((state) => state.addItem);
  const selected = variants.length === 1 ? variants[0] : variants.find((v) => v.id === selectedId);
  const handleAdd = () => {
    if (!selected) return;
    const added = addItem({ variantId: selected.id, handle: product.handle, title: product.title, size: selected.size, color: selected.color ?? "", price: product.price, image: image ? imageUrl(image.path) : null, maxQuantity: selected.stock });
    if (added) toast.success(`${product.title} agregado al carrito`);
    else toast.error("Ya tienes en el carrito todas las unidades disponibles.");
  };
  const soldOut = totalStock(product) === 0;

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border">
      <div className="relative"
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse" && window.matchMedia("(hover: hover) and (pointer: fine)").matches) setHoveredColor(color);
        }}
        onPointerLeave={() => setHoveredColor(null)}>
      <Link
        to="/product/$handle"
        params={{ handle: product.handle }}
        className="relative block aspect-[4/5] overflow-hidden bg-secondary"
      >
        {image && (
          <img
            src={imageUrl(image.path)}
            alt={image.alt || product.title}
            loading="lazy"
            width={800}
            height={1000}
            className="size-full object-cover transition-transform duration-700 ease-out motion-reduce:transition-none"
          />
        )}
        {hoverBack && backImage && (
          <img
            key={backImage.path}
            src={imageUrl(backImage.path)}
            alt={backImage.alt || product.title}
            aria-hidden={!showBack}
            loading="lazy"
            fetchPriority="low"
            width={800}
            height={1000}
            onLoad={() => setLoadedBack(backImage.path)}
            onError={() => setLoadedBack(null)}
            className={`absolute inset-0 size-full object-cover transition-opacity duration-300 ease-out motion-reduce:transition-none ${showBack ? "opacity-100" : "opacity-0"}`}
          />
        )}
        <span className="absolute left-3 top-3 border border-border bg-background px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em]">{soldOut ? "Agotado" : product.category || "Colección"}</span>
        <span className="absolute bottom-3 right-3 grid size-8 place-items-center bg-background text-foreground"><ArrowUpRight className="size-4" /></span>
      </Link>
      {zoom && image && <ProductImageZoom image={showBack && backImage ? backImage : image} title={product.title} onOpen={() => setHoveredColor(null)} />}
      </div>
      <div className="flex flex-1 flex-col border-t border-border p-3 sm:p-5" onPointerEnter={() => setHoveredColor(null)} onPointerMove={() => setHoveredColor(null)}>
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:justify-between sm:gap-3">
          <h3 className="min-w-0 text-xs font-bold tracking-tight sm:text-sm">
            <Link to="/product/$handle" params={{ handle: product.handle }}>
              {product.title}
            </Link>
          </h3>
          <p className="shrink-0 text-xs font-medium sm:text-sm">{formatPrice(product.price)}</p>
        </div>
        {bsRate != null && bsRate > 0 && <p className="mt-2 text-xs text-muted-foreground">{formatBs(toBolivares(product.price, bsRate))}</p>}
        <Link to="/product/$handle" params={{ handle: product.handle }} className="mt-3 text-[11px] text-muted-foreground underline underline-offset-4">Ver detalles</Link>
        <VariantSelector compact variants={product.variants} color={color} selectedId={selected?.id ?? null}
          onColor={(value) => { setChosenColor(value); setSelectedId(null); setHoveredColor(null); }} onVariant={setSelectedId} />
        <button type="button" onClick={handleAdd} disabled={soldOut || !selected || selected.stock === 0} className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-2 text-xs font-semibold text-primary-foreground disabled:opacity-40">{soldOut ? "Agotado" : !selected ? "Elige talla" : "Agregar al carrito"}</button>
      </div>
    </article>
  );
}

const MOBILE_COLUMNS = { 1: "grid-cols-1", 2: "grid-cols-2" } as const;
const DESKTOP_COLUMNS = { 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4" } as const;

export function ProductGrid({ products, preferredColor }: { products: Product[]; preferredColor?: string | undefined }) {
  const view = useSettings().site.catalogView;
  if (products.length === 0) {
    return (
      <p className="py-20 text-center text-sm text-muted-foreground">No se encontraron productos.</p>
    );
  }
  return (
    <div className={`grid gap-3 sm:gap-6 ${MOBILE_COLUMNS[view.columnsMobile]} ${DESKTOP_COLUMNS[view.columnsDesktop]}`}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} preferredColor={preferredColor} />
      ))}
    </div>
  );
}
