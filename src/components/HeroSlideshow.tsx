import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import { imageUrl, type Product, type ProductImage } from "@/lib/catalog";
import { ProductImageZoom } from "@/components/ProductImageZoom";
import { useSettings } from "@/hooks/useSettings";

/** Cover photos that take turns. Visitors can stop them, and they never start with reduced motion. */
export function HeroSlideshow({ slides, seconds }: { slides: Array<{ product: Product; image: ProductImage }>; seconds: number }) {
  const { zoom } = useSettings().site.catalogView;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const many = slides.length > 1;

  // Decided after loading: the server cannot know the visitor's motion setting.
  useEffect(() => {
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (!playing || !many) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % slides.length), seconds * 1000);
    return () => clearInterval(id);
  }, [playing, many, slides.length, seconds]);

  const active = index < slides.length ? index : 0;
  const current = slides[active]?.product;
  const photo = slides[active]?.image;
  if (!current || !photo) return null;

  return (
    <div>
      <div className="relative">
        <Link
          to="/product/$handle"
          params={{ handle: current.handle }}
          className="group relative block aspect-[4/5] overflow-hidden rounded-3xl bg-secondary"
        >
          {slides.map(({ product: slide, image }, i) => {
            const shown = i === active;
            return (
              <img
                key={`${slide.id}:${image.path}`}
                src={imageUrl(image.path)}
                alt={shown ? image.alt || slide.title : ""}
                aria-hidden={!shown}
                width={800}
                height={1000}
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "low"}
                className={`absolute inset-0 size-full object-cover transition-opacity duration-700 ease-out motion-reduce:transition-none ${shown ? "opacity-100" : "opacity-0"}`}
              />
            );
          })}
          <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between gap-4 rounded-full bg-background px-5 py-4 text-sm font-semibold">
            <span className="min-w-0 truncate">{current.title}</span>
            <ArrowUpRight className="size-5 shrink-0" />
          </div>
        </Link>
        {zoom && <ProductImageZoom image={photo} title={current.title} onOpen={() => setPlaying(false)} />}
      </div>
      {many && (
        <div className="mt-3 flex items-center justify-between gap-3">
          <div role="group" aria-label="Fotos de la portada" className="flex flex-wrap">
            {slides.map(({ product: slide, image }, i) => (
              <button
                key={`${slide.id}:${image.path}`}
                type="button"
                aria-label={`Ver foto ${i + 1}: ${slide.title}`}
                aria-current={i === active ? "true" : undefined}
                onClick={() => {
                  setIndex(i);
                  setPlaying(false);
                }}
                className="grid size-11 place-items-center"
              >
                <span className={`h-1 w-7 rounded-full ${i === active ? "bg-foreground" : "bg-border"}`} />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPlaying((value) => !value)}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-border px-4 text-xs font-semibold"
          >
            {playing ? <Pause className="size-3.5" aria-hidden="true" /> : <Play className="size-3.5" aria-hidden="true" />}
            {playing ? "Pausar fotos" : "Reproducir fotos"}
          </button>
        </div>
      )}
    </div>
  );
}
