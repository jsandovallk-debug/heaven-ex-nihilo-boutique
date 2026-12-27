import { useEffect, useState } from "react";
import { Loader2, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { formatPrice } from "@/lib/shopify";
import { useCartStore } from "@/stores/cartStore";

export function CartDrawer() {
  const [isOpen, setIsOpen] = useState(false);
  const { items, isLoading, isSyncing, updateQuantity, removeItem, getCheckoutUrl, syncCart } =
    useCartStore();
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce(
    (sum, item) => sum + Number.parseFloat(item.price.amount) * item.quantity,
    0,
  );
  const currencyCode = items[0]?.price.currencyCode;

  useEffect(() => {
    if (isOpen) void syncCart();
  }, [isOpen, syncCart]);

  const handleCheckout = () => {
    const checkoutUrl = getCheckoutUrl();
    if (checkoutUrl) {
      window.open(checkoutUrl, "_blank");
      setIsOpen(false);
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label={`Abrir carrito (${totalItems})`}
          className="relative inline-flex size-10 items-center justify-center text-foreground transition-colors hover:text-muted-foreground"
        >
          <ShoppingBag className="size-5" strokeWidth={1.5} />
          {totalItems > 0 && (
            <span className="absolute right-0 top-0 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-medium text-primary-foreground">
              {totalItems}
            </span>
          )}
        </button>
      </SheetTrigger>
      <SheetContent className="flex h-full w-full flex-col sm:max-w-md">
        <SheetHeader className="shrink-0">
          <SheetTitle className="font-display text-2xl font-normal">Tu carrito</SheetTitle>
          <SheetDescription>
            {totalItems === 0
              ? "Tu carrito está vacío"
              : `${totalItems} ${totalItems === 1 ? "artículo" : "artículos"}`}
          </SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col px-4 pb-4">
          {items.length === 0 ? (
            <div className="flex flex-1 items-center justify-center text-center">
              <div>
                <ShoppingBag className="mx-auto mb-4 size-10 text-muted-foreground" strokeWidth={1} />
                <p className="text-sm text-muted-foreground">Aún no has agregado prendas.</p>
              </div>
            </div>
          ) : (
            <>
              <ul className="min-h-0 flex-1 space-y-6 overflow-y-auto pr-1">
                {items.map((item) => {
                  const image = item.product.node.images.edges[0]?.node;
                  return (
                    <li key={item.variantId} className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-4">
                      <div className="h-24 w-20 shrink-0 overflow-hidden bg-secondary">
                        {image && (
                          <img
                            src={image.url}
                            alt={image.altText ?? item.product.node.title}
                            className="size-full object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="truncate text-sm font-medium">{item.product.node.title}</h4>
                        {item.variantTitle !== "Default Title" && (
                          <p className="text-xs text-muted-foreground">
                            {item.selectedOptions.map((o) => o.value).join(" · ")}
                          </p>
                        )}
                        <p className="mt-1 text-sm">{formatPrice(item.price)}</p>
                        <div className="mt-2 flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="icon"
                            className="size-7 rounded-none"
                            aria-label="Quitar uno"
                            disabled={isLoading}
                            onClick={() => void updateQuantity(item.variantId, item.quantity - 1)}
                          >
                            <Minus className="size-3" />
                          </Button>
                          <span className="w-8 text-center text-sm">{item.quantity}</span>
                          <Button
                            variant="outline"
                            size="icon"
                            className="size-7 rounded-none"
                            aria-label="Agregar uno"
                            disabled={isLoading}
                            onClick={() => void updateQuantity(item.variantId, item.quantity + 1)}
                          >
                            <Plus className="size-3" />
                          </Button>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 shrink-0"
                        aria-label={`Eliminar ${item.product.node.title}`}
                        disabled={isLoading}
                        onClick={() => void removeItem(item.variantId)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </li>
                  );
                })}
              </ul>
              <div className="shrink-0 space-y-4 border-t pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm uppercase tracking-widest">Total</span>
                  <span className="text-lg">
                    {currencyCode
                      ? formatPrice({ amount: totalPrice.toFixed(2), currencyCode })
                      : totalPrice.toFixed(2)}
                  </span>
                </div>
                <Button
                  onClick={handleCheckout}
                  className="h-12 w-full rounded-none text-xs uppercase tracking-[0.2em]"
                  disabled={items.length === 0 || isLoading || isSyncing}
                >
                  {isLoading || isSyncing ? <Loader2 className="size-4 animate-spin" /> : "Finalizar compra"}
                </Button>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
