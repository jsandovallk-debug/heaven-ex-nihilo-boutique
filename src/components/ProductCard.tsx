import { Link } from "@tanstack/react-router";
import { imageUrl, totalStock, type Product } from "@/lib/catalog";
import { useState } from "react";
import { toast } from "sonner";
import { useCartStore } from "@/stores/cartStore";
import { useSettings } from "@/hooks/useSettings";
import { formatBs, toBolivares, formatPrice } from "@/lib/format";
import { ArrowUpRight } from "lucide-react";
import { ProductImageZoom } from "@/components/ProductImageZoom";

export function ProductCard({ product }: { product: Product }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const addItem = useCartStore((state) => state.addItem);
  const { bsRate } = useSettings();
  const selected = product.variants.length === 1 ? product.variants[0] : product.variants.find((v) => v.id === selectedId);
  const handleAdd = () => {
    if (!selected) return;
    const added = addItem({ variantId: selected.id, handle: product.handle, title: product.title, size: selected.size, price: product.price, image: product.images[0] ? imageUrl(product.images[0].path) : null, maxQuantity: selected.stock });
    if (added) toast.success(`${product.title} agregado al carrito`);
    else toast.error("Ya tienes en el carrito todas las unidades disponibles.");
  };
  const image = product.images[0];
  const soldOut = totalStock(product) === 0;

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border">
      <div className="relative">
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
            className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        )}
        <span className="absolute left-3 top-3 border border-border bg-background px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em]">{soldOut ? "Agotado" : product.category || "Colección"}</span>
        <span className="absolute bottom-3 right-3 grid size-8 place-items-center bg-background text-foreground"><ArrowUpRight className="size-4" /></span>
      </Link>
      {image && <ProductImageZoom image={image} title={product.title} />}
      </div>
      <div className="flex flex-1 flex-col border-t border-border p-3 sm:p-5">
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
        <div role="group" aria-label={`Talla de ${product.title}`} className="mt-5 flex flex-wrap gap-2">{product.variants.map((variant) => <button key={variant.id} type="button" aria-pressed={selected?.id === variant.id} disabled={variant.stock === 0} onClick={() => setSelectedId(variant.id)} className={`min-h-10 min-w-10 rounded-full border px-3 text-xs disabled:opacity-40 disabled:line-through ${selected?.id === variant.id ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-foreground"}`}>{variant.size}</button>)}</div>
        <button type="button" onClick={handleAdd} disabled={soldOut || !selected || selected.stock === 0} className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-2 text-xs font-semibold text-primary-foreground disabled:opacity-40">{soldOut ? "Agotado" : !selected ? "Elige talla" : "Agregar al carrito"}</button>
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return (
      <p className="py-20 text-center text-sm text-muted-foreground">No se encontraron productos.</p>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
