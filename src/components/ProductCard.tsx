import { Link } from "@tanstack/react-router";
import { imageUrl, totalStock, type Product } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";

export function ProductCard({ product }: { product: Product }) {
  const image = product.images[0];
  const soldOut = totalStock(product) === 0;

  return (
    <article className="group flex flex-col">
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
        {soldOut && (
          <span className="absolute left-3 top-3 bg-background/90 px-3 py-1 text-[10px] uppercase tracking-[0.2em]">
            Agotado
          </span>
        )}
      </Link>
      <div className="mt-4 flex flex-1 flex-col">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
          <h3 className="truncate text-sm font-medium">
            <Link to="/product/$handle" params={{ handle: product.handle }}>
              {product.title}
            </Link>
          </h3>
          <p className="shrink-0 text-sm text-muted-foreground">{formatPrice(product.price)}</p>
        </div>
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{product.description}</p>
        <Link
          to="/product/$handle"
          params={{ handle: product.handle }}
          className="mt-4 inline-flex h-10 items-center justify-center border border-foreground text-xs uppercase tracking-[0.2em] transition-colors hover:bg-foreground hover:text-background"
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
    <div className="grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-3 lg:gap-x-8">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
