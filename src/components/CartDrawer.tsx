import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { formatPrice } from "@/lib/format";
import { addableQuantity, cartItemKey, cartTotal, useCartStore } from "@/stores/cartStore";

export function CartDrawer() {
  const [isOpen, setIsOpen] = useState(false);
  const { items, updateQuantity, removeItem } = useCartStore();
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cartTotal(items);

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
                <ShoppingBag
                  className="mx-auto mb-4 size-10 text-muted-foreground"
                  strokeWidth={1}
                />
                <p className="text-sm text-muted-foreground">Aún no has agregado prendas.</p>
              </div>
            </div>
          ) : (
            <>
              <ul className="min-h-0 flex-1 space-y-6 overflow-y-auto pr-1">
                {items.map((item) => (
                  <li
                    key={cartItemKey(item)}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-4"
                  >
                    <div className="h-24 w-20 shrink-0 overflow-hidden bg-secondary">
                      {item.image && (
                        <img src={item.image} alt={item.title} className="size-full object-cover" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h4 className="truncate text-sm font-medium">{item.title}</h4>
                      <p className="text-xs text-muted-foreground">{item.color ? `${item.color} · ` : ""}Talla {item.size}</p>
                      <p className="mt-1 text-sm">{formatPrice(item.price)}</p>
                      {item.designId && (
                        <p className="mt-1 break-words text-xs font-semibold">
                          Personalizada · {item.designName} ·{" "}
                          {item.designSide === "both"
                            ? "Frente + Espalda"
                            : item.designSide === "back"
                              ? "Espalda"
                              : "Frente"}
                        </p>
                      )}
                      {item.designNotes && (
                        <p className="mt-1 break-words text-xs text-muted-foreground">
                          {item.designNotes}
                        </p>
                      )}
                      <div className="mt-2 flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="icon"
                          className="size-7 rounded-none"
                          aria-label="Quitar uno"
                          onClick={() => updateQuantity(cartItemKey(item), item.quantity - 1)}
                        >
                          <Minus className="size-3" />
                        </Button>
                        <span className="w-8 text-center text-sm">{item.quantity}</span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="size-7 rounded-none"
                          aria-label="Agregar uno"
                          disabled={addableQuantity(items, item, item.maxQuantity) < 1}
                          onClick={() => updateQuantity(cartItemKey(item), item.quantity + 1)}
                        >
                          <Plus className="size-3" />
                        </Button>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 shrink-0"
                      aria-label={`Eliminar ${item.title}`}
                      onClick={() => removeItem(cartItemKey(item))}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </li>
                ))}
              </ul>
              <div className="shrink-0 space-y-4 border-t pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm uppercase tracking-widest">Total</span>
                  <span className="text-lg">{formatPrice(totalPrice)}</span>
                </div>
                <Button
                  asChild
                  className="h-12 w-full rounded-none text-xs uppercase tracking-[0.2em]"
                >
                  <Link to="/pagar" onClick={() => setIsOpen(false)}>
                    Finalizar compra
                  </Link>
                </Button>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
