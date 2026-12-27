import { Link } from "@tanstack/react-router";
import { useSettings } from "@/hooks/useSettings";
import { CartDrawer } from "@/components/CartDrawer";
import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { cn } from "@/lib/utils";

export function SiteHeader({ signedIn = false }: { signedIn?: boolean }) {
  const { brandName, site } = useSettings();
  const { announcement, appearance } = site;
  const lightBar = appearance.barStyle === "light";
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPlaying(!preference.matches);
    const update = () => setPlaying(!preference.matches);
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      {announcement.enabled && (
        <div
          className={cn(
            "grid grid-cols-[minmax(0,1fr)_auto]",
            lightBar
              ? "border-b border-foreground bg-background text-foreground"
              : "bg-primary text-primary-foreground",
          )}
        >
          <div className="overflow-hidden py-2.5" aria-label={`${brandName} — avisos`}>
            <div className="announcement-track" data-playing={playing}>
              {[0, 1].map((copy) => (
                <div
                  key={copy}
                  aria-hidden={copy === 1}
                  className="flex shrink-0 items-center gap-12 px-6 text-[10px] font-semibold uppercase tracking-[0.18em]"
                >
                  {[brandName, ...announcement.messages, brandName].flatMap((message, i) => [
                    <span key={`m${i}`}>{message}</span>,
                    <span key={`s${i}`}>✦</span>,
                  ])}
                </div>
              ))}
            </div>
          </div>
          <button
            type="button"
            aria-label={playing ? "Pausar avisos" : "Reanudar avisos"}
            onClick={() => setPlaying((value) => !value)}
            className={cn(
              "grid w-10 place-items-center border-l",
              lightBar ? "border-foreground" : "border-primary-foreground/30",
            )}
          >
            {playing ? <Pause className="size-3" /> : <Play className="size-3" />}
          </button>
        </div>
      )}
      <div className="mx-auto grid h-20 max-w-[1440px] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 sm:px-10">
        <div className="flex min-w-0 items-center gap-8">
          <Link to="/" aria-label={`${brandName} — Inicio`} className="min-w-0 shrink-0">
            <BrandLogo className="w-32 sm:w-44" />
          </Link>
          <nav className="ml-6 hidden items-center gap-4 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground lg:flex">
            <Link
              to="/"
              activeOptions={{ exact: true }}
              activeProps={{ className: "text-foreground" }}
              className="transition-colors hover:text-foreground"
            >
              Inicio
            </Link>
            <Link
              to="/catalogo"
              activeProps={{ className: "text-foreground" }}
              className="transition-colors hover:text-foreground"
            >
              Catálogo
            </Link>
            <Link to="/taller" className="hover:text-foreground">
              Taller
            </Link>
            <Link to="/como-pedir" className="hover:text-foreground">
              Cómo pedir
            </Link>
            <Link to="/envios" className="hover:text-foreground">
              Envíos
            </Link>
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <Link
            to="/catalogo"
            className="text-xs uppercase tracking-[0.2em] text-muted-foreground lg:hidden"
          >
            Catálogo
          </Link>
          <Link
            to={signedIn ? "/mi-cuenta" : "/auth"}
            aria-label={signedIn ? "Mi cuenta" : "Entrar"}
            className="rounded-full border px-3 py-2 text-xs font-semibold"
          >
            {signedIn ? "Mi cuenta" : "Entrar"}
          </Link>
          <CartDrawer />
        </div>
      </div>
      <nav
        aria-label="Información de compra"
        className="flex justify-center gap-8 border-t border-border py-3 text-xs font-semibold uppercase tracking-wider lg:hidden"
      >
        <Link to="/taller">Taller</Link>
        <Link to="/como-pedir">Cómo pedir</Link>
        <Link to="/envios">Envíos</Link>
      </nav>
    </header>
  );
}
