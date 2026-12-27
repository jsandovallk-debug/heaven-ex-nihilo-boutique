import { Link } from "@tanstack/react-router";
import { imageUrl, totalStock, type Product } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { ArrowUpRight } from "lucide-react";

export function ProductCard({ product }: { product: Product }) {
  const image = product.images[0];
  const soldOut = totalStock(product) === 0;

  return (
    <article className="group flex min-w-0 flex-col border border-foreground">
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
        <span className="absolute left-3 top-3 border border-foreground bg-background px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em]">{soldOut ? "Agotado" : product.category || "Colección"}</span>
        <span className="absolute bottom-3 right-3 grid size-8 place-items-center bg-background text-foreground"><ArrowUpRight className="size-4" /></span>
      </Link>
      <div className="flex flex-1 flex-col border-t border-foreground p-3 sm:p-5">
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:justify-between sm:gap-3">
          <h3 className="min-w-0 text-xs font-bold uppercase tracking-tight sm:text-sm">
            <Link to="/product/$handle" params={{ handle: product.handle }}>
              {product.title}
            </Link>
          </h3>
          <p className="shrink-0 text-xs font-medium sm:text-sm">{formatPrice(product.price)}</p>
        </div>
        <p className="mt-3 text-[10px] uppercase tracking-widest text-muted-foreground">{product.variants.map((variant) => variant.size).join(" / ")}</p>
        <Link
          to="/product/$handle"
          params={{ handle: product.handle }}
          className="mt-5 inline-flex h-10 items-center justify-center border border-foreground text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors hover:bg-foreground hover:text-background"
        >
          {soldOut ? "Ver prenda" : "Elegir talla"}
        </Link>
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
