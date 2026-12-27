import { useState } from "react";
import { ZoomIn, ZoomOut } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { imageUrl, type ProductImage } from "@/lib/catalog";

/** Uses the same public photo as the storefront; never requests private originals. */
export function ProductImageZoom({ image, title, onOpen }: { image: ProductImage; title: string; onOpen?: () => void }) {
  const [enlarged, setEnlarged] = useState(false);
  const [openedImage, setOpenedImage] = useState<ProductImage | null>(null);
  const zoomImage = openedImage ?? image;
  return (
    <Dialog onOpenChange={(open) => { setEnlarged(false); setOpenedImage(open ? image : null); if (open) onOpen?.(); }}>
      <DialogTrigger asChild>
        <button type="button" aria-label={`Ampliar foto de ${title}`} className="absolute right-3 top-3 z-10 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          <ZoomIn className="size-5" aria-hidden="true" />
        </button>
      </DialogTrigger>
      <DialogContent closeLabel="Cerrar foto" className="flex max-h-[94dvh] w-[calc(100%-2rem)] max-w-5xl flex-col gap-3 p-4 sm:p-6">
        <DialogTitle className="pr-8 text-base">{title}</DialogTitle>
        <DialogDescription className="text-xs">Foto ampliada. Acércala para ver los detalles y desplázate por la imagen.</DialogDescription>
        <div className="min-h-0 overflow-auto overscroll-contain border border-border bg-secondary" style={{ height: "70dvh" }}>
          <img src={imageUrl(zoomImage.path)} alt={zoomImage.alt || title} width={1152} height={1440} fetchPriority="high" className={enlarged ? "h-auto max-w-none object-contain" : "h-full w-full object-contain"} style={enlarged ? { width: "200%" } : undefined} />
        </div>
        <button type="button" aria-pressed={enlarged} onClick={() => setEnlarged((value) => !value)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border px-5 text-sm font-semibold">
          {enlarged ? <ZoomOut className="size-4" /> : <ZoomIn className="size-4" />}
          {enlarged ? "Ver foto completa" : "Acercar detalles"}
        </button>
      </DialogContent>
    </Dialog>
  );
}