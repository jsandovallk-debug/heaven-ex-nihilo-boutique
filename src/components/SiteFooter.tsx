import { Link } from "@tanstack/react-router";
import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/brand";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-12 sm:flex-row sm:items-end sm:justify-between sm:px-8">
        <div>
          <p className="font-display text-2xl">{BRAND_NAME}</p>
          <p className="mt-2 text-sm text-muted-foreground">{BRAND_TAGLINE}</p>
        </div>
        <nav className="flex gap-6 text-xs uppercase tracking-[0.2em] text-muted-foreground">
          <Link to="/" className="hover:text-foreground">
            Inicio
          </Link>
          <Link to="/catalogo" className="hover:text-foreground">
            Catálogo
          </Link>
        </nav>
      </div>
    </footer>
  );
}
