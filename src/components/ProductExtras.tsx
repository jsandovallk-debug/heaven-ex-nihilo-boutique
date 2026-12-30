import { Minus, Plus } from "lucide-react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ProductCard } from "@/components/ProductCard";
import { productsQueryOptions } from "@/lib/catalog-queries";
import type { Product } from "@/lib/catalog";
import { relatedProducts } from "@/lib/related";

const stepButton =
  "inline-flex size-11 items-center justify-center hover:bg-secondary disabled:opacity-30 disabled:hover:bg-transparent";

/** Units to add at once; `max` is what the cart can still take of the chosen size. */
export function QuantityPicker({ value, max, onChange }: { value: number; max: number; onChange: (value: number) => void }) {
  return (
    <div className="mt-8">
      <p className="mb-3 text-xs uppercase tracking-[0.2em] text-muted-foreground">Cantidad</p>
      <div className="inline-flex items-center border border-border" role="group" aria-label="Cantidad">
        <button type="button" className={stepButton} aria-label="Quitar uno" disabled={value <= 1} onClick={() => onChange(value - 1)}>
          <Minus className="size-4" />
        </button>
        <span className="w-12 text-center text-sm font-semibold tabular-nums" aria-live="polite">{value}</span>
        <button type="button" className={stepButton} aria-label="Agregar uno" disabled={value >= max} onClick={() => onChange(value + 1)}>
          <Plus className="size-4" />
        </button>
      </div>
      {max === 0 && <p className="mt-3 text-xs text-muted-foreground">Ya tienes en el carrito todas las unidades disponibles.</p>}
    </div>
  );
}

export function ProductCare({ title, body }: { title: string; body: string }) {
  return (
    <Accordion type="single" collapsible className="mt-10 border-t border-border sm:max-w-sm">
      <AccordionItem value="care" className="border-border">
        <AccordionTrigger className="text-xs uppercase tracking-[0.2em]">{title}</AccordionTrigger>
        <AccordionContent>
          <ul className="space-y-2 text-sm leading-relaxed text-muted-foreground">
            {body.split("\n").map((line) => line.trim()).filter(Boolean).map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

export function RelatedProducts({ product, title, count }: { product: Product; title: string; count: number }) {
  const { data: all } = useSuspenseQuery(productsQueryOptions);
  const related = relatedProducts(product, all, count);
  if (related.length === 0) return null;
  return (
    <section aria-labelledby="related-title" className="mt-20 border-t border-border pt-12 sm:mt-28 sm:pt-16">
      <h2 id="related-title" className="mb-8 text-3xl leading-none sm:text-5xl">{title}</h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
        {related.map((item) => (
          <ProductCard key={item.id} product={item} />
        ))}
      </div>
    </section>
  );
}
