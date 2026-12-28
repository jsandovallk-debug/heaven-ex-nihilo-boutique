import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { imageUrl, type ProductImage } from "@/lib/catalog";
import { ProductImageZoom } from "@/components/ProductImageZoom";

/** The owner's first two color-resolved photos are the principal and opposite views. */
export function ProductCardPhotos({ images, title, handle, hoverBack, zoom, soldOut }: {
  images: ProductImage[];
  title: string;
  handle: string;
  hoverBack: boolean;
  zoom: boolean;
  soldOut: boolean;
}) {
  const [main, opposite] = images;
  const [selected, setSelected] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const showOpposite = opposite != null && loaded && (hovered ? selected === 0 : selected === 1);
  const current = showOpposite && opposite ? opposite : main;

  return (
    <div className="relative bg-secondary" data-testid="product-card-photos"
      onPointerEnter={(event) => {
        if (hoverBack && event.pointerType === "mouse" && window.matchMedia("(hover: hover) and (pointer: fine)").matches) setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}>
      <Link to="/product/$handle" params={{ handle }} aria-label={`Ver detalles de ${title}`}
        className="relative block aspect-[4/5] overflow-hidden">
        {main && <img src={imageUrl(main.path)} alt={main.alt || title}
          loading="lazy" width={800} height={1000} aria-hidden={showOpposite}
          className={`size-full object-contain transition-opacity duration-200 ease-in-out motion-reduce:transition-none ${showOpposite ? "opacity-0" : "opacity-100"}`} />}
        {opposite && <img src={imageUrl(opposite.path)} alt={opposite.alt || title}
          ref={(node) => { if (node?.complete && node.naturalWidth > 0) setLoaded(true); }}
          loading="lazy" fetchPriority="low" width={800} height={1000} aria-hidden={!showOpposite}
          onLoad={() => setLoaded(true)} onError={() => { setLoaded(false); setSelected(0); }}
          className={`absolute inset-0 size-full object-contain transition-opacity duration-200 ease-in-out motion-reduce:transition-none ${showOpposite ? "opacity-100" : "opacity-0"}`} />}
      </Link>
      {soldOut && <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-background/85 px-2 py-1 text-[9px] font-medium">Agotado</span>}
      {opposite && <>
        <span className="product-view-badge pointer-events-none block px-3 py-1 text-[9px] font-medium text-foreground">Frente / Espalda</span>
        <div role="group" aria-label={`Vistas de ${title}`} className="product-view-dots absolute bottom-2 right-2 flex rounded-full bg-background/80 px-1 backdrop-blur-sm">
          {[0, 1].map((index) => <button key={index} type="button"
            aria-label={`Vista ${index + 1} de ${title}`} aria-pressed={showOpposite ? index === 1 : index === 0}
            disabled={index === 1 && !loaded}
            onClick={(event) => { event.preventDefault(); event.stopPropagation(); setHovered(false); setSelected(index); }}
            className="grid size-10 place-items-center rounded-full disabled:opacity-40">
            <span aria-hidden="true" className={`size-1.5 rounded-full ${showOpposite === (index === 1) ? "bg-foreground" : "bg-foreground/25"}`} />
          </button>)}
        </div>
      </>}
      {zoom && current && <ProductImageZoom image={current} title={title} onOpen={() => setHovered(false)} />}
    </div>
  );
}