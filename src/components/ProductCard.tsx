import { Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { formatPrice, type ShopifyProduct } from "@/lib/shopify";
import { useCartStore } from "@/stores/cartStore";

export function ProductCard({ product }: { product: ShopifyProduct }) {
  const addItem = useCartStore((state) => state.addItem);
  const isLoading = useCartStore((state) => state.isLoading);
  const { node } = product;
  const image = node.images.edges[0]?.node;
  const variants = node.variants.edges.map((e) => e.node);
  const onlyVariant = variants.length === 1 ? variants[0] : undefined;

  const handleAdd = async () => {
    if (!onlyVariant) return;
    await addItem({
      product,
      variantId: onlyVariant.id,
      variantTitle: onlyVariant.title,
      price: onlyVariant.price,
      quantity: 1,
      selectedOptions: onlyVariant.selectedOptions,
    });
    toast.success(`${node.title} agregado al carrito`);
  };

  return (
    <article className="group flex flex-col">
      <Link
        to="/product/$handle"
        params={{ handle: node.handle }}
        className="block aspect-[4/5] overflow-hidden bg-secondary"
      >
        {image && (
          <img
            src={image.url}
            alt={image.altText ?? node.title}
            loading="lazy"
            width={800}
            height={1000}
            className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        )}
      </Link>
      <div className="mt-4 flex flex-1 flex-col">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
          <h3 className="truncate text-sm font-medium">
            <Link to="/product/$handle" params={{ handle: node.handle }}>
              {node.title}
            </Link>
          </h3>
          <p className="shrink-0 text-sm text-muted-foreground">
            {formatPrice(node.priceRange.minVariantPrice)}
          </p>
        </div>
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{node.description}</p>
        {onlyVariant ? (
          <button
            type="button"
            onClick={() => void handleAdd()}
            disabled={isLoading || !onlyVariant.availableForSale}
            className="mt-4 inline-flex h-10 items-center justify-center border border-foreground text-xs uppercase tracking-[0.2em] transition-colors hover:bg-foreground hover:text-background disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : onlyVariant.availableForSale ? (
              "Agregar al carrito"
            ) : (
              "Agotado"
            )}
          </button>
        ) : (
          <Link
            to="/product/$handle"
            params={{ handle: node.handle }}
            className="mt-4 inline-flex h-10 items-center justify-center border border-foreground text-xs uppercase tracking-[0.2em] transition-colors hover:bg-foreground hover:text-background"
          >
            Elegir talla
          </Link>
        )}
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: ShopifyProduct[] }) {
  if (products.length === 0) {
    return (
      <p className="py-20 text-center text-sm text-muted-foreground">No se encontraron productos.</p>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-3 lg:gap-x-8">
      {products.map((product) => (
        <ProductCard key={product.node.id} product={product} />
      ))}
    </div>
  );
}
