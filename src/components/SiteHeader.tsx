import { visibleNavItems } from "@/lib/site-content";
import { Link } from "@tanstack/react-router";
import { useSettings } from "@/hooks/useSettings";
import { CartDrawer } from "@/components/CartDrawer";
import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { cn } from "@/lib/utils";
import { NAV_PATHS } from "@/lib/site-extras";

const NAV_TEXT = { small: "text-[10px]", medium: "text-xs", large: "text-sm" } as const;
// The logo gives way on narrow phones instead of sliding under the buttons beside it.
const LOGO_WIDTH = { small: "w-full max-w-24 sm:max-w-32", medium: "w-full max-w-32 sm:max-w-44", large: "w-full max-w-40 sm:max-w-56" } as const;

export function SiteHeader({ signedIn = false }: { signedIn?: boolean }) {
  const { brandName, site } = useSettings();
  const { announcement, appearance, theme } = site;
  const links = visibleNavItems(site);
  const catalogLink = links.find((item) => item.key === "catalog");
  const secondary = links.filter((item) => item.key !== "home" && item.key !== "catalog");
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
                    <span key={`s${i}`}>{theme.separator}</span>,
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
          <Link to="/" aria-label={`${brandName} — Inicio`} className="min-w-0">
            <BrandLogo className={LOGO_WIDTH[theme.headerLogo]} />
          </Link>
          <nav className={cn("ml-6 hidden items-center gap-5 font-semibold uppercase tracking-[0.12em] text-muted-foreground lg:flex", NAV_TEXT[theme.navSize])}>
            {links.map((item) => (
              <Link
                key={item.key}
                to={NAV_PATHS[item.key]}
                activeOptions={{ exact: item.key === "home" }}
                activeProps={{ className: "text-foreground" }}
                className="transition-colors hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {catalogLink && (
            <Link to="/catalogo" className={cn("uppercase tracking-[0.2em] text-muted-foreground lg:hidden", NAV_TEXT[theme.navSize])}>
              {catalogLink.label}
            </Link>
          )}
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
      {secondary.length > 0 && (
        <nav
          aria-label="Información de compra"
          className={cn("flex flex-wrap justify-center gap-x-8 gap-y-2 border-t border-border px-4 py-3 font-semibold uppercase tracking-wider lg:hidden", NAV_TEXT[theme.navSize])}
        >
          {secondary.map((item) => (
            <Link key={item.key} to={NAV_PATHS[item.key]}>
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
